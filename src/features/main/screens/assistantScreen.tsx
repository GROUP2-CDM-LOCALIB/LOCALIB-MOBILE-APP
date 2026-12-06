import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  type ScrollViewInstance,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import {
  createAiConversationApi,
  deleteAiConversationApi,
  getAiConversationMessagesApi,
  getAiConversationsApi,
  getBookById,
  sendAiMessageApi,
} from '../api';
import {
  AiConversationSidebar,
  AiConversationSummary,
} from '../components/aiSidebar';
import { BookItem } from '../components/books';
import { TopNavigation } from '../components/topNavigation';
import { SidebarRoute } from '../components/sideBar';

const BASE_URL = 'https://localib-rest-api.onrender.com';

interface ReferencedBook {
  id: string;
  title: string;
  author: string;
  cover?: { uri: string };
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  referencedBooks?: ReferencedBook[];
}

interface AiAssistantScreenProps {
  onBack?: () => void;
  onSignOut?: () => void;
  onSelectBook?: (book: BookItem) => void;
  onSidebarNavigate?: (route: SidebarRoute) => void;
}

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

export function AiAssistantScreen({
  onBack,
  onSignOut,
  onSelectBook,
  onSidebarNavigate,
}: AiAssistantScreenProps) {
  const [inputText, setInputText] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isSending, setIsSending] = useState(false);

  // Conversation & Sidebar state
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [conversations, setConversations] = useState<AiConversationSummary[]>(
    []
  );
  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(null);
  const [isLoadingConversations, setIsLoadingConversations] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);

  // Keep a local session cache of messages per conversationId so failed/in-flight chats never vanish
  const sessionMessagesRef = useRef<Map<string, ChatMessage[]>>(new Map());
  const bookCacheRef = useRef(new Map<string, ReferencedBook>());
  const scrollViewRef = useRef<ScrollViewInstance>(null);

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

  // Load conversation list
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

  // Load messages when clicking a conversation in the sidebar
  const handleSelectConversation = async (conversationId: string) => {
    setActiveConversationId(conversationId);

    // Show locally cached messages immediately while fetching from backend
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

      // Only overwrite local messages if the server actually has saved messages for this session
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

  // Start a clean blank chat (only creates on backend when first message is sent)
  const handleNewConversation = () => {
    if (isSending) return;
    setActiveConversationId(null);
    setMessages([]);
    setInputText('');
  };

  // Delete a conversation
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

  // Send message to Localib AI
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
      // 1. Create conversation if starting fresh
      if (!convId) {
        const created = await createAiConversationApi();
        convId = extractConversationId(created);
        if (!convId) {
          throw new Error('Server did not return a conversationId.');
        }
        setActiveConversationId(convId);

        // Immediately add to sidebar list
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

      // 2. Send prompt to POST /app/ai-chat/conversations/{conversation_id}/messages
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

      // Update sidebar preview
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

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-[#FAF9F5]"
    >
      <StatusBar style="dark" />

      {/* 1. Shared TopNavigation */}
      <TopNavigation
        onSignOut={onSignOut}
        onSidebarNavigate={onSidebarNavigate}
        showSearchBar={false}
        showMenuButton={false}
        showFilterPills={false}
      />

      {/* 2. Simple Sub-Header Bar */}
      <View className="flex-row items-center justify-between px-5 py-3 border-b border-[#ECE7DC] bg-[#FAF9F5]">
        <TouchableOpacity
          onPress={() => {
            loadConversations();
            setIsSidebarOpen(true);
          }}
          activeOpacity={0.75}
          className="w-10 h-10 rounded-full bg-[#EFECE3] items-center justify-center"
        >
          <Ionicons name="chatbubbles-outline" size={19} color="#3B3731" />
        </TouchableOpacity>

        <View className="items-center flex-1 px-3">
          <Text className="text-base font-poppins-bold text-[#1E1C1A]">
            Localib AI
          </Text>
          <Text className="text-xs font-poppins-regular text-[#7A756D]">
            Study Companion
          </Text>
        </View>

        <TouchableOpacity
          onPress={onBack}
          activeOpacity={0.75}
          className="w-10 h-10 rounded-full bg-[#EFECE3] items-center justify-center"
        >
          <Ionicons name="close" size={20} color="#3B3731" />
        </TouchableOpacity>
      </View>

      {/* 3. Main Chat Area */}
      {isLoadingMessages ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#7A6532" />
          <Text className="text-sm font-poppins-medium text-[#7A756D] mt-3">
            Loading conversation...
          </Text>
        </View>
      ) : (
        <ScrollView
          ref={scrollViewRef}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: 18,
            paddingTop: 18,
            paddingBottom: 24,
          }}
          onContentSizeChange={() =>
            scrollViewRef.current?.scrollToEnd({ animated: true })
          }
        >
          {messages.length === 0 ? (
            <View className="flex-1 items-center justify-center px-6 py-10">
              <View className="w-16 h-16 rounded-full bg-[#EFE9D5] border border-[#E2D9BE] items-center justify-center mb-4">
                <Ionicons name="sparkles" size={28} color="#8C6D1F" />
              </View>

              <Text className="text-lg font-poppins-bold text-[#1E1C1A] text-center">
                Ask Localib AI
              </Text>

              <Text className="text-sm font-poppins-regular text-[#7A756D] text-center leading-5 mt-2">
                Summarize books, explore study topics, or find cited sources from
                the library.
              </Text>
            </View>
          ) : (
            <View className="gap-4">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';

                if (isUser) {
                  return (
                    <View
                      key={msg.id}
                      className="self-end max-w-[82%] bg-[#1E1C1A] px-4 py-3.5 rounded-3xl rounded-br-md shadow-xs"
                    >
                      <Text className="text-sm font-poppins-medium text-white leading-5">
                        {msg.text}
                      </Text>
                    </View>
                  );
                }

                return (
                  <View key={msg.id} className="flex-row items-start">
                    <View className="w-8 h-8 rounded-full bg-[#1E1C1A] items-center justify-center mr-2.5 mt-1">
                      <Ionicons name="sparkles" size={14} color="#D4AF37" />
                    </View>

                    <View className="flex-1 gap-2.5">
                      <View className="bg-[#FAF9F5] border border-[#E2DAD0] rounded-3xl rounded-tl-md p-4 shadow-xs">
                        <Text className="text-sm font-poppins-regular text-[#1E1C1A] leading-6">
                          {msg.text}
                        </Text>
                      </View>

                      {msg.referencedBooks &&
                        msg.referencedBooks.map((refBook) => (
                          <TouchableOpacity
                            key={refBook.id}
                            onPress={() =>
                              onSelectBook?.({
                                id: refBook.id,
                                title: refBook.title,
                                author: refBook.author,
                                cover: refBook.cover,
                              })
                            }
                            activeOpacity={0.85}
                            className="bg-[#EFE8D5] border border-[#E2D7BD] rounded-2xl p-3 flex-row items-center justify-between"
                          >
                            <View className="flex-row items-center flex-1 pr-2">
                              <View className="w-11 h-14 rounded-lg bg-[#DDD4BE] overflow-hidden mr-3">
                                {refBook.cover ? (
                                  <Image
                                    source={refBook.cover}
                                    className="w-full h-full"
                                    resizeMode="cover"
                                  />
                                ) : (
                                  <View className="flex-1 items-center justify-center">
                                    <Ionicons
                                      name="book-outline"
                                      size={17}
                                      color="#7A6532"
                                    />
                                  </View>
                                )}
                              </View>

                              <View className="flex-1">
                                <Text className="text-[11px] font-poppins-bold tracking-wider text-[#8C6D1F] uppercase">
                                  Referenced Source
                                </Text>
                                <Text
                                  numberOfLines={1}
                                  className="text-sm font-poppins-bold text-[#1E1C1A] mt-0.5"
                                >
                                  {refBook.title}
                                </Text>
                                <Text
                                  numberOfLines={1}
                                  className="text-xs font-poppins-regular text-[#6E685F]"
                                >
                                  {refBook.author}
                                </Text>
                              </View>
                            </View>

                            <Ionicons
                              name="open-outline"
                              size={18}
                              color="#6E5C2E"
                            />
                          </TouchableOpacity>
                        ))}
                    </View>
                  </View>
                );
              })}

              {isSending && (
                <View className="flex-row items-center">
                  <View className="w-8 h-8 rounded-full bg-[#1E1C1A] items-center justify-center mr-2.5">
                    <Ionicons name="sparkles" size={14} color="#D4AF37" />
                  </View>
                  <View className="bg-[#F3EFE4] border border-[#E6E0D4] px-4 py-3 rounded-2xl rounded-tl-md flex-row items-center">
                    <ActivityIndicator size="small" color="#7A6532" />
                    <Text className="text-sm font-poppins-regular text-[#7A756D] ml-2.5">
                      Consulting the archive...
                    </Text>
                  </View>
                </View>
              )}
            </View>
          )}
        </ScrollView>
      )}

      {/* 4. Bottom Input Bar */}
      <View className="px-4 pt-3 pb-7 bg-[#FAF9F5] border-t border-[#ECE7DC]">
        <View className="flex-row items-center gap-2.5">
          <View className="flex-1 flex-row items-center bg-[#F3F0E6] border border-[#E2DDD3] rounded-full px-4 h-12">
            <TextInput
              value={inputText}
              onChangeText={setInputText}
              onSubmitEditing={() => handleSend()}
              returnKeyType="send"
              placeholder="Ask Localib AI..."
              placeholderTextColor="#8C867E"
              className="flex-1 text-sm text-[#1E1C1A]"
            />
          </View>

          <TouchableOpacity
            onPress={() => handleSend()}
            activeOpacity={0.85}
            disabled={!inputText.trim() || isSending}
            className={`w-12 h-12 rounded-full items-center justify-center ${
              inputText.trim() && !isSending ? 'bg-[#1E1C1A]' : 'bg-[#EFECE3]'
            }`}
          >
            <Ionicons
              name="arrow-up"
              size={20}
              color={inputText.trim() && !isSending ? '#D4AF37' : '#9A948B'}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Slide-out Conversation History Sidebar */}
      <AiConversationSidebar
        visible={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        conversations={conversations}
        activeConversationId={activeConversationId}
        isLoading={isLoadingConversations}
        onSelectConversation={handleSelectConversation}
        onNewConversation={handleNewConversation}
        onDeleteConversation={handleDeleteConversation}
      />
    </KeyboardAvoidingView>
  );
}