export type AiProvider = 'openai' | 'gemini' | 'deepseek';

export interface AiSettings {
  aiEnabled: boolean;
  provider: AiProvider;
  apiKey: string;
  model: string;
}

const SETTINGS_KEY = 'todoflow_ai_settings';

export const PROVIDER_ORIGINS: Record<AiProvider, string> = {
  openai: 'https://api.openai.com/*',
  gemini: 'https://generativelanguage.googleapis.com/*',
  deepseek: 'https://api.deepseek.com/*',
};

export const DEFAULT_MODELS: Record<AiProvider, string> = {
  openai: 'gpt-4o-mini',
  gemini: 'gemini-flash-latest',
  deepseek: 'deepseek-chat',
};

export const DEFAULT_AI_SETTINGS: AiSettings = {
  aiEnabled: false,
  provider: 'gemini',
  apiKey: '',
  model: DEFAULT_MODELS.gemini,
};

export async function loadAiSettings(): Promise<AiSettings> {
  if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    const data = await chrome.storage.local.get(SETTINGS_KEY);
    const saved = data[SETTINGS_KEY] as Partial<AiSettings> | undefined;
    if (saved) {
      return { ...DEFAULT_AI_SETTINGS, ...saved };
    }
  }
  return { ...DEFAULT_AI_SETTINGS };
}

export async function saveAiSettings(settings: AiSettings): Promise<void> {
  if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    await chrome.storage.local.set({ [SETTINGS_KEY]: settings });
  }
}

export async function requestAiHostPermission(provider: AiProvider): Promise<boolean> {
  if (typeof chrome === 'undefined' || !chrome.permissions?.request) {
    return true;
  }
  return chrome.permissions.request({
    origins: [PROVIDER_ORIGINS[provider]],
  });
}

const CATEGORIES_KEY = 'todoflow_custom_categories';

export async function loadCustomCategories(): Promise<string[]> {
  if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    const data = await chrome.storage.local.get(CATEGORIES_KEY);
    const saved = data[CATEGORIES_KEY];
    if (Array.isArray(saved)) {
      return saved.filter((item): item is string => typeof item === 'string');
    }
  }
  return [];
}

export async function saveCustomCategories(categories: string[]): Promise<void> {
  if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    await chrome.storage.local.set({ [CATEGORIES_KEY]: categories });
  }
}

export type ThemePreset = 'slate' | 'midnight' | 'light';
export type AccentColor = 'blue' | 'emerald' | 'violet' | 'rose' | 'pink' | 'amber';

export interface ThemeSettings {
  theme: ThemePreset;
  accent: AccentColor;
}

const THEME_KEY = 'todoflow_theme_settings';

export const DEFAULT_THEME_SETTINGS: ThemeSettings = {
  theme: 'slate',
  accent: 'blue',
};

export function applyThemeToDocument(settings: ThemeSettings): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.theme = settings.theme;
  root.dataset.accent = settings.accent;
  if (settings.theme === 'light') {
    root.classList.remove('dark');
  } else {
    root.classList.add('dark');
  }
}

export async function loadThemeSettings(): Promise<ThemeSettings> {
  if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    const data = await chrome.storage.local.get(THEME_KEY);
    const saved = data[THEME_KEY] as Partial<ThemeSettings> | undefined;
    if (saved) {
      return { ...DEFAULT_THEME_SETTINGS, ...saved };
    }
  }
  return { ...DEFAULT_THEME_SETTINGS };
}

export async function saveThemeSettings(settings: ThemeSettings): Promise<void> {
  if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    await chrome.storage.local.set({ [THEME_KEY]: settings });
  }
}
