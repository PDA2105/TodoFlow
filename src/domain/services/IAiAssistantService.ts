export interface AiSubtaskSuggestion {
  title: string;
  estimatedMinutes?: number;
  suggestedTag?: string;
}

export interface IAiAssistantService {
  breakdownTask(
    taskTitle: string,
    taskNote?: string,
    signal?: AbortSignal,
    customPrompt?: string
  ): Promise<AiSubtaskSuggestion[]>;
  extractTasksFromImage?(
    imageBlob: Blob,
    signal?: AbortSignal
  ): Promise<AiSubtaskSuggestion[]>;
}
