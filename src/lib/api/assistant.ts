import { authFetch, getCoverUrl } from "./client";
import { getBookById } from "./books";
import type { AiConversationSummary, ChatMessage, ReferencedBook } from "./types";

export async function getAiConversationsApi() {
  return authFetch('/app/ai-chat/conversations');
}

export async function getAiConversationSummariesApi(): Promise<
  AiConversationSummary[]
> {
  const response = await getAiConversationsApi();
  const rawItems: any[] = Array.isArray(response)
    ? response
    : response?.items || [];
  return rawItems.map((item: any) => ({
    conversationId: String(item.conversationId || item.id),
    title: item.title || 'Study Session',
    lastMessage: item.lastMessage || '',
    updatedAt: item.updatedAt || item.createdAt,
  }));
}

export async function getAiReferencedBooksApi(
  bookIds: string[]
): Promise<ReferencedBook[]> {
  const validIds = bookIds.filter(
    (id) => typeof id === 'string' && id.trim() !== '' && id !== 'string'
  );
  const results = await Promise.all(
    validIds.map(async (id): Promise<ReferencedBook | null> => {
      try {
        const data = await getBookById(id);
        const details = data?.details || {};
        const coverPath = data?.files?.cover?.path;
        const coverUrl =
          coverPath && coverPath !== 'string'
            ? getCoverUrl(coverPath)
            : undefined;
        return {
          id,
          title: details.title || 'Referenced Volume',
          author: Array.isArray(details.authors)
            ? details.authors.join(', ')
            : details.author || 'Localib Archive',
          cover: coverUrl ? { uri: coverUrl } : undefined,
        };
      } catch (error: unknown) {
        console.error(`Failed to load referenced book ${id}:`, error);
        return null;
      }
    })
  );
  return results.filter((book): book is ReferencedBook => book !== null);
}

export async function createAiConversationApi() {
  const data = await authFetch('/app/ai-chat/conversations', {
    method: 'POST',
  });
  console.log('CREATE CONVERSATION RESPONSE:', JSON.stringify(data));
  return data;
}

export async function getAiConversationMessagesApi(conversationId: string) {
  return authFetch(`/app/ai-chat/conversations/${conversationId}/messages`);
}

export async function getAiConversationMessagesWithReferencesApi(
  conversationId: string
): Promise<ChatMessage[]> {
  const response = await getAiConversationMessagesApi(conversationId);
  const rawMessages: any[] = Array.isArray(response)
    ? response
    : response?.items || [];

  return Promise.all(
    rawMessages.map(async (item: any, index: number) => {
      const isUser = item.role === 'user';
      const referencedBooks =
        !isUser && Array.isArray(item.bookIds)
          ? await getAiReferencedBooksApi(item.bookIds)
          : [];
      return {
        id: String(item.messageId || item.id || index),
        role: isUser ? 'user' : 'assistant',
        text: item.text || '',
        referencedBooks,
      };
    })
  );
}

export async function sendAiMessageApi(
  conversationId: string,
  message: string
) {
  return authFetch(`/app/ai-chat/conversations/${conversationId}/messages`, {
    method: 'POST',
    body: { message },
  });
}

export async function deleteAiConversationApi(conversationId: string) {
  return authFetch(`/app/ai-chat/conversations/${conversationId}`, {
    method: 'DELETE',
  });
}
