import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Keyboard } from 'react-native';
import {
  createAiConversationApi,
  deleteAiConversationApi,
  getAiConversationMessagesApi,
  getAiConversationsApi,
  getBookById,
  sendAiMessageApi,
} from '../api';
import { AiConversationSummary } from '../components/aiSidebar';
import { ChatMessage, ReferencedBook } from '../types/aiAssistant';

const BASE_URL = 'https://localib-rest-api.onrender.com';

function extractConversationId(created: any): string | null {
  if (!created) return null;
  if (typeof created === 'string') return created;
  const raw =
    created?.conversationId ??
    created?.conversation_id ??
    created?.id ??
    created?.data?.conversationId ??
    created?.data?.id;
  return raw ? String(raw) : null;
}

export function useAiAssistant() {
  const [inputText, setInputText] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isSending, setIsSending] = useState(false);

  // SIDEBAR STATE
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [conversations, setConversations] = useState<AiConversationSummary[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [isLoadingConversations, setIsLoadingConversations] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);

  // SESSION CACHES
  const sessionMessagesRef = useRef<Map<string, ChatMessage[]>>(new Map());
  const bookCacheRef = useRef(new Map<string, ReferencedBook>());

  // FETCH BOOK DETAILS
  const hydrateBookIds = useCallback(
    async (bookIds?: string[]): Promise<ReferencedBook[]> => {
      if (!Array.isArray(bookIds) || bookIds.length === 0) return [];

      const validIds = bookIds.filter(
        (id) => typeof id === 'string' && id.trim() !== '' && id !== 'string'
      );
      if (validIds.length === 0) return [];

      const results = await Promise.all(
        validIds.map(async (id) => {
          if (bookCacheRef.current.has(id)) {
            return bookCacheRef.current.get(id)!;
          }

          try {
            const data = await getBookById(id);
            const details = data?.details || {};
            const coverPath = data?.files?.cover?.path;
            const fullCoverUrl =
              coverPath && coverPath !== 'string'
                ? coverPath.startsWith('http')
                  ? coverPath
                  : `${BASE_URL}${coverPath.startsWith('/') ? '' : '/'}${coverPath}`
                : undefined;

            const authorName = Array.isArray(details.authors)
              ? details.authors.join(', ')
              : details.author || 'Localib Archive';

            const refBook: ReferencedBook = {
              id: String(id),
              title: details.title || 'Referenced Volume',
              author: authorName,
              cover: fullCoverUrl ? { uri: fullCoverUrl } : undefined,
            };

            bookCacheRef.current.set(id, refBook);
            return refBook;
          } catch {
            return null;
          }
        })
      );

      return results.filter(Boolean) as ReferencedBook[];
    },
    []
  );

  // LOAD CONVERSATIONS
  const loadConversations = useCallback(async () => {
    try {
      setIsLoadingConversations(true);
      const res = await getAiConversationsApi();
      const rawItems: any[] = Array.isArray(res) ? res : res?.items || [];

      const formatted: AiConversationSummary[] = rawItems.map((c: any) => ({
        conversationId: String(c.conversationId || c.id),
        title: c.title || 'Study Session',
        lastMessage: c.lastMessage || '',
        updatedAt: c.updatedAt || c.createdAt,
      }));

      setConversations(formatted);
    } catch (err) {
      console.log('Failed to load AI conversations:', err);
    } finally {
      setIsLoadingConversations(false);
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // SELECT CONVERSATION
  const handleSelectConversation = async (conversationId: string) => {
    setActiveConversationId(conversationId);

    const cachedLocal = sessionMessagesRef.current.get(conversationId);
    if (cachedLocal && cachedLocal.length > 0) {
      setMessages(cachedLocal);
    } else {
      setMessages([]);
    }

    try {
      setIsLoadingMessages(!cachedLocal || cachedLocal.length === 0);
      const res = await getAiConversationMessagesApi(conversationId);
      const rawMsgs: any[] = Array.isArray(res) ? res : res?.items || [];

      const hydratedMessages: ChatMessage[] = await Promise.all(
        rawMsgs.map(async (m: any, idx: number) => {
          const isUser = m.role === 'user';
          const refs = !isUser ? await hydrateBookIds(m.bookIds) : [];

          return {
            id: String(m.messageId || m.id || idx),
            role: isUser ? 'user' : 'assistant',
            text: m.text || '',
            referencedBooks: refs,
          };
        })
      );

      if (hydratedMessages.length > 0) {
        sessionMessagesRef.current.set(conversationId, hydratedMessages);
        setMessages(hydratedMessages);
      } else if (!cachedLocal || cachedLocal.length === 0) {
        setMessages([]);
      }
    } catch (err) {
      console.log('Failed to load conversation messages:', err);
    } finally {
      setIsLoadingMessages(false);
    }
  };

  // NEW CONVERSATION
  const handleNewConversation = () => {
    if (isSending) return;
    setActiveConversationId(null);
    setMessages([]);
    setInputText('');
  };

  // DELETE CONVERSATION
  const handleDeleteConversation = (conversationId: string) => {
    Alert.alert(
      'Delete Conversation',
      'Remove this study conversation permanently?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAiConversationApi(conversationId);
              sessionMessagesRef.current.delete(conversationId);
              setConversations((prev) =>
                prev.filter((c) => c.conversationId !== conversationId)
              );
              if (activeConversationId === conversationId) {
                setActiveConversationId(null);
                setMessages([]);
              }
            } catch {
              Alert.alert('Error', 'Could not delete conversation.');
            }
          },
        },
      ]
    );
  };

  // SEND MESSAGE
  const handleSend = async (customPrompt?: string) => {
    const query = (customPrompt ?? inputText).trim();
    if (!query || isSending) return;

    const tempUserId = `temp-user-${Date.now()}`;
    const optimisticUserMsg: ChatMessage = {
      id: tempUserId,
      role: 'user',
      text: query,
    };

    const nextWithUser = [...messages, optimisticUserMsg];
    setMessages(nextWithUser);
    setInputText('');
    setIsSending(true);
    Keyboard.dismiss();

    let convId = activeConversationId;

    try {
      if (!convId) {
        const created = await createAiConversationApi();
        convId = extractConversationId(created);
        if (!convId) {
          throw new Error('Server did not return a conversationId.');
        }
        setActiveConversationId(convId);

        setConversations((prev) => [
          {
            conversationId: convId!,
            title:
              created?.title && created.title !== 'New Conversation'
                ? created.title
                : query.slice(0, 36),
            lastMessage: query,
            updatedAt: created?.updatedAt || new Date().toISOString(),
          },
          ...prev.filter((c) => c.conversationId !== convId),
        ]);
      }

      sessionMessagesRef.current.set(convId, nextWithUser);

      const response = await sendAiMessageApi(convId, query);
      console.log('AI SEND RESPONSE:', JSON.stringify(response));

      const userPayload = response?.userMessage;
      const assistantPayload = response?.assistantMessage;

      const replyText =
        assistantPayload?.text ||
        response?.text ||
        response?.reply ||
        'I have processed your request from the Localib archive.';

      const refs = await hydrateBookIds(assistantPayload?.bookIds);

      const aiReply: ChatMessage = {
        id: String(assistantPayload?.messageId || `ai-${Date.now()}`),
        role: 'assistant',
        text: replyText,
        referencedBooks: refs,
      };

      const finalizedMessages = nextWithUser
        .map((m) =>
          m.id === tempUserId && userPayload?.messageId
            ? { ...m, id: String(userPayload.messageId) }
            : m
        )
        .concat(aiReply);

      sessionMessagesRef.current.set(convId, finalizedMessages);
      setMessages(finalizedMessages);

      setConversations((prev) =>
        prev.map((c) =>
          c.conversationId === convId
            ? {
                ...c,
                title:
                  c.title === 'New Conversation' || c.title === 'Study Session'
                    ? query.slice(0, 36)
                    : c.title,
                lastMessage: replyText,
                updatedAt: new Date().toISOString(),
              }
            : c
        )
      );
    } catch (err: any) {
      const rawError = err?.message || 'Could not reach Localib AI.';
      console.log('AI Chat send error:', rawError);

      const errorReply: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        text: `Failed to get response: ${rawError}`,
      };

      const withError = [...nextWithUser, errorReply];
      if (convId) {
        sessionMessagesRef.current.set(convId, withError);
      }
      setMessages(withError);
    } finally {
      setIsSending(false);
    }
  };

  return {
    inputText,
    setInputText,
    messages,
    isSending,
    isSidebarOpen,
    setIsSidebarOpen,
    conversations,
    activeConversationId,
    isLoadingConversations,
    isLoadingMessages,
    loadConversations,
    handleSelectConversation,
    handleNewConversation,
    handleDeleteConversation,
    handleSend,
  };
}