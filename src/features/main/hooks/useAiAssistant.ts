import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Keyboard } from 'react-native';
import {
  createAiConversationApi,
  deleteAiConversationApi,
  getAiConversationMessagesWithReferencesApi,
  getAiConversationSummariesApi,
  getAiReferencedBooksApi,
  sendAiMessageApi,
} from '../api';
import type {
  AiConversationSummary,
  ChatMessage,
  ReferencedBook,
} from '../types/aiAssistant';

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

      const missingIds = bookIds.filter(
        (id) => !bookCacheRef.current.has(id)
      );
      const fetchedBooks = await getAiReferencedBooksApi(missingIds);
      fetchedBooks.forEach((book) => bookCacheRef.current.set(book.id, book));
      return bookIds
        .map((id) => bookCacheRef.current.get(id))
        .filter((book): book is ReferencedBook => Boolean(book));
    },
    []
  );

  useEffect(() => {
    let isMounted = true;
    getAiConversationSummariesApi()
      .then((summaries) => {
        if (isMounted) setConversations(summaries);
      })
      .catch((error: unknown) => {
        console.error('Failed to load AI conversations:', error);
      })
      .finally(() => {
        if (isMounted) setIsLoadingConversations(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const loadConversations = useCallback(async () => {
    setIsLoadingConversations(true);
    try {
      const summaries = await getAiConversationSummariesApi();
      setConversations(summaries);
    } catch (error: unknown) {
      console.error('Failed to load AI conversations:', error);
    } finally {
      setIsLoadingConversations(false);
    }
  }, []);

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
      const hydratedMessages =
        await getAiConversationMessagesWithReferencesApi(conversationId);

      if (hydratedMessages.length > 0) {
        sessionMessagesRef.current.set(conversationId, hydratedMessages);
        setMessages(hydratedMessages);
      } else if (!cachedLocal || cachedLocal.length === 0) {
        setMessages([]);
      }
    } catch (error: unknown) {
      console.error('Failed to load conversation messages:', error);
    } finally {
      setIsLoadingMessages(false);
    }
  };

  // NEW CONVERSATION
  const handleNewConversation = useCallback(() => {
    if (isSending) return;
    setActiveConversationId(null);
    setMessages([]);
    setInputText('');
  }, [isSending]);

  // DELETE CONVERSATION
  const handleDeleteConversation = useCallback((conversationId: string) => {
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
            } catch (error: unknown) {
              console.error('Failed to delete AI conversation:', error);
              Alert.alert(
                'Error',
                error instanceof Error
                  ? error.message
                  : 'Could not delete conversation.'
              );
            }
          },
        },
      ]
    );
  }, [activeConversationId]);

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
    } catch (error: unknown) {
      const rawError =
        error instanceof Error
          ? error.message
          : 'Could not reach Localib AI.';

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

  const handleOpenSidebar = useCallback(() => {
    loadConversations();
    setIsSidebarOpen(true);
  }, [loadConversations]);
  const handleCloseSidebar = useCallback(() => {
    setIsSidebarOpen(false);
  }, []);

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
    handleOpenSidebar,
    handleCloseSidebar,
    handleSelectConversation,
    handleNewConversation,
    handleDeleteConversation,
    handleSend,
  };
}