import type {
  AiSubtaskSuggestion,
  IAiAssistantService,
} from '../../domain/services/IAiAssistantService';

/**
 * v2.0 Extension Stub — Reserved for Backend AI Proxy.
 * Intentionally unimplemented in v1.0.0 (BYOK DirectLlmAdapter only).
 */
export class BackendAiProxyAdapter implements IAiAssistantService {
  breakdownTask(): Promise<AiSubtaskSuggestion[]> {
    return Promise.reject(new Error('BackendAiProxyAdapter is not implemented in v1.0.0'));
  }
}
