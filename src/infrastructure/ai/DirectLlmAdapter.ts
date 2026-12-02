import { UI_TEXT } from '../../constants/i18n';
import { AiBreakdownResponseSchema } from '../../domain/schemas/todoSchemas';
import type {
  AiSubtaskSuggestion,
  IAiAssistantService,
} from '../../domain/services/IAiAssistantService';
import type { AiSettings } from '../storage/settingsStorage';

function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const match = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return match?.[1] ? match[1].trim() : trimmed;
}

export function parseAiBreakdownOutput(rawContent: string): AiSubtaskSuggestion[] {
  const cleaned = stripCodeFences(rawContent);
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error(UI_TEXT.errors.aiRequestFailed);
  }

  const validated = AiBreakdownResponseSchema.safeParse(parsed);
  if (!validated.success) {
    throw new Error(UI_TEXT.errors.aiRequestFailed);
  }

  return validated.data.subtasks;
}

async function extractApiErrorMessage(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { error?: { message?: string } };
    if (body.error?.message) {
      return `HTTP ${res.status}: ${body.error.message}`;
    }
  } catch {
    // Ignore non-JSON error body
  }
  return `HTTP ${res.status} ${res.statusText}`.trim();
}

async function fetchWithRetry(
  url: string,
  init: RequestInit,
  maxRetries = 2
): Promise<Response> {
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const res = await fetch(url, init);
    if ((res.status === 503 || res.status === 429) && attempt < maxRetries) {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(resolve, 1000 * (attempt + 1));
        init.signal?.addEventListener(
          'abort',
          () => {
            clearTimeout(timer);
            reject(new DOMException('Aborted', 'AbortError'));
          },
          { once: true }
        );
      });
      continue;
    }
    return res;
  }
  return fetch(url, init);
}

export class DirectLlmAdapter implements IAiAssistantService {
  private readonly settings: AiSettings;

  constructor(settings: AiSettings) {
    this.settings = settings;
  }

  async breakdownTask(
    taskTitle: string,
    taskNote?: string,
    signal?: AbortSignal,
    customPrompt?: string
  ): Promise<AiSubtaskSuggestion[]> {
    if (!this.settings.aiEnabled || !this.settings.apiKey.trim()) {
      throw new Error(UI_TEXT.errors.aiRequestFailed);
    }

    const cleanCustomPrompt = customPrompt?.normalize('NFC').trim();
    const prompt = [
      'Break down this task into 3 to 7 concrete, actionable subtasks in Vietnamese.',
      'Respond strictly with JSON matching: {"subtasks":[{"title":"...","estimatedMinutes":15,"suggestedTag":"..."}]}',
      `Task: ${taskTitle}`,
      taskNote ? `Notes: ${taskNote}` : '',
      cleanCustomPrompt ? `Additional user instruction: ${cleanCustomPrompt}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const model = this.settings.model.trim();
    const apiKey = this.settings.apiKey.trim();

    if (this.settings.provider === 'gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent`;

      const res = await fetchWithRetry(url, {
        method: 'POST',
        signal,
        headers: {
          'Content-Type': 'application/json',
          'X-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      });
      if (!res.ok) {
        const detail = await extractApiErrorMessage(res);
        const prefix =
          res.status === 503
            ? 'Máy chủ AI đang quá tải tạm thời, vui lòng thử lại sau vài giây.'
            : UI_TEXT.errors.aiRequestFailed;
        throw new Error(`${prefix} (${detail})`);
      }
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
      return parseAiBreakdownOutput(text);
    }

    const endpoint =
      this.settings.provider === 'deepseek'
        ? 'https://api.deepseek.com/v1/chat/completions'
        : 'https://api.openai.com/v1/chat/completions';

    const res = await fetchWithRetry(endpoint, {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: 'You are a concise task planning assistant.' },
          { role: 'user', content: prompt },
        ],
      }),
    });

    if (!res.ok) {
      const detail = await extractApiErrorMessage(res);
      const prefix =
        res.status === 503
          ? 'Máy chủ AI đang quá tải tạm thời, vui lòng thử lại sau vài giây.'
          : UI_TEXT.errors.aiRequestFailed;
      throw new Error(`${prefix} (${detail})`);
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content ?? '';
    return parseAiBreakdownOutput(text);
  }
}
