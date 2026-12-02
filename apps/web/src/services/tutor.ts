import { apiRequest } from './api';

export type TutorMode = 'chat' | 'teacher';

export interface ConversationDto {
  id: string;
  notebookId: string;
  title: string | null;
  mode: TutorMode;
  createdAt: string;
  updatedAt: string;
}

export interface CitationDto {
  index: number;
  chunkId: string | null;
  sourceId: string | null;
  /** null when the source was deleted after the answer. */
  sourceTitle: string | null;
  quote: string | null;
  pageNumber: number | null;
  slideNumber: number | null;
}

export interface MessageDto {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  selectedSourceIds: string[];
  answeredFromSources: boolean | null;
  citations: CitationDto[];
  createdAt: string;
}

export interface AskResult {
  conversation: ConversationDto;
  question: MessageDto;
  answer: MessageDto;
}

export const tutorApi = {
  list: (notebookId: string) =>
    apiRequest<ConversationDto[]>(`/notebooks/${notebookId}/conversations`),
  create: (notebookId: string, mode: TutorMode) =>
    apiRequest<ConversationDto>(`/notebooks/${notebookId}/conversations`, {
      method: 'POST',
      body: JSON.stringify({ mode }),
    }),
  messages: (conversationId: string) =>
    apiRequest<MessageDto[]>(`/conversations/${conversationId}/messages`),
  ask: (conversationId: string, content: string, sourceIds: string[]) =>
    apiRequest<AskResult>(`/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content, ...(sourceIds.length && { sourceIds }) }),
    }),
  remove: (conversationId: string) =>
    apiRequest<void>(`/conversations/${conversationId}`, { method: 'DELETE' }),
};

export const MODE_LABEL: Record<TutorMode, string> = { chat: 'Chat', teacher: 'Professor' };
