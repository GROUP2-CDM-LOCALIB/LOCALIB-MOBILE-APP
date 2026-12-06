import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth } from '../../../lib/firebase';
import { TopNavigation } from '../components/topNavigation';
import { BottomNavigation, MainTab } from '../components/bottomNavigation';
import { BookItem } from '../components/books';
import {
  deleteReadHistoryItemApi,
  getBookById,
  getReadHistoryApi,
  getSavedBooksApi,
  wipeReadHistoryApi,
} from '../api';
import { ReadableBookItem } from './readingScreen';

const BASE_URL = 'https://localib-rest-api.onrender.com';

interface ReadTabScreenProps {
  onSignOut?: () => void;
  onNavigateToSearch?: () => void;
  onNavigateTab?: (tab: MainTab) => void;
  onContinueReading?: (book: ReadableBookItem) => void;
  onSelectBookDetails?: (book: BookItem) => void;
  onBrowseSaved?: (books: BookItem[]) => void;
  onOpenAi?: () => void;
}

interface ActiveReadingItem extends ReadableBookItem {
  currentPage: number;
  totalPages?: number;
  progressPercent: number;
  lastReadAt: number;
}

function formatCoverUrl(coverPath?: string) {
  if (!coverPath || coverPath === 'string') return undefined;
  return coverPath.startsWith('http')
    ? coverPath
    : `${BASE_URL}${coverPath.startsWith('/') ? '' : '/'}${coverPath}`;
}

export function ReadTabScreen({
  onSignOut,
  onNavigateToSearch,
  onNavigateTab,
  onContinueReading,
  onSelectBookDetails,
  onBrowseSaved,
  onOpenAi,
}: ReadTabScreenProps) {
  const [readingList, setReadingList] = useState<ActiveReadingItem[]>([]);
  const [upNextQueue, setUpNextQueue] = useState<ReadableBookItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadReadingShelf = useCallback(async () => {
    try {
      setIsLoading(true);
      const userId = auth.currentUser?.uid || 'guest';

      const [historyRes, savedIds] = await Promise.all([
        getReadHistoryApi(30, true).catch(() => ({ items: [] })),
        getSavedBooksApi().catch(() => [] as string[]),
      ]);

      const rawHistory: any[] = Array.isArray(historyRes)
        ? historyRes
        : historyRes?.items || historyRes?.books || [];

      // Deduplicate IDs while keeping API order
      const uniqueHistoryIds: string[] = [];
      const seen = new Set<string>();
      rawHistory.forEach((entry) => {
        const id =
          typeof entry === 'string'
            ? entry
            : String(entry.bookId || entry.book_id || entry.id || '');
        if (id && !seen.has(id)) {
          seen.add(id);
          uniqueHistoryIds.push(id);
        }
      });

      const savedSet = new Set<string>(savedIds);

      // Hydrate read history books from API + page progress from AsyncStorage
      const hydratedHistory = (
        await Promise.all(
          uniqueHistoryIds.map(async (bookId, idx) => {
            try {
              const progressKey = `@localib_progress_${userId}_${bookId}`;
              const [bookData, rawProgress] = await Promise.all([
                getBookById(bookId),
                AsyncStorage.getItem(progressKey).catch(() => null),
              ]);

              const details = bookData?.details || {};
              const files = bookData?.files || {};
              const coverUrl = formatCoverUrl(files.cover?.path);
              const authorName = Array.isArray(details.authors)
                ? details.authors.join(', ')
                : details.author || 'Unknown Author';

              let parsedProgress: {
                currentPage?: number;
                totalPages?: number;
                updatedAt?: number;
              } | null = null;

              if (rawProgress) {
                try {
                  parsedProgress = JSON.parse(rawProgress);
                } catch {}
              }

              const totalPages =
                parsedProgress?.totalPages ||
                details.pageCount ||
                files.pdf?.pages ||
                undefined;

              const currentPage = Math.max(
                1,
                Number(parsedProgress?.currentPage) || 1
              );

              const progressPercent = totalPages
                ? Math.min(
                    100,
                    Math.max(1, Math.round((currentPage / totalPages) * 100))
                  )
                : currentPage > 1
                ? 25
                : 5;

              return {
                id: bookId,
                title: details.title || 'Untitled Book',
                author: authorName,
                cover: coverUrl ? { uri: coverUrl } : undefined,
                isSaved: savedSet.has(bookId),
                description:
                  details.description ||
                  `Written by ${authorName}. Tap Continue Reading to pick up where you left off.`,
                yearPublished: details.publicationYear,
                languages: details.language,
                pageCount: totalPages,
                totalPages,
                currentPage,
                progressPercent,
                lastReadAt:
                  parsedProgress?.updatedAt || Date.now() - idx * 1000,
              } as ActiveReadingItem;
            } catch {
              return null;
            }
          })
        )
      ).filter(Boolean) as ActiveReadingItem[];

      // Sort strictly by most recently read first
      hydratedHistory.sort((a, b) => b.lastReadAt - a.lastReadAt);

      // Hydrate Saved Books not yet in Read History for "Saved Queue"
      const queueIds = savedIds.filter((id) => !seen.has(id)).slice(0, 10);
      const hydratedQueue = (
        await Promise.all(
          queueIds.map(async (bookId) => {
            try {
              const bookData = await getBookById(bookId);
              const details = bookData?.details || {};
              const files = bookData?.files || {};
              const coverUrl = formatCoverUrl(files.cover?.path);
              const authorName = Array.isArray(details.authors)
                ? details.authors.join(', ')
                : details.author || 'Unknown Author';

              return {
                id: bookId,
                title: details.title || 'Untitled Book',
                author: authorName,
                cover: coverUrl ? { uri: coverUrl } : undefined,
                isSaved: true,
                description: details.description,
                pageCount: details.pageCount || files.pdf?.pages || undefined,
              } as ReadableBookItem;
            } catch {
              return null;
            }
          })
        )
      ).filter(Boolean) as ReadableBookItem[];

      setReadingList(hydratedHistory);
      setUpNextQueue(hydratedQueue);
    } catch (err) {
      console.log('Failed to load Read tab:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReadingShelf();
  }, [loadReadingShelf]);

  // Delete single book from read history (API + local progress)
  const handleDeleteHistoryItem = (item: ActiveReadingItem) => {
    Alert.alert(
      'Remove from History',
      `Remove "${item.title}" from your reading history?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            const userId = auth.currentUser?.uid || 'guest';
            const previous = readingList;
            setReadingList((prev) => prev.filter((b) => b.id !== item.id));
            try {
              await deleteReadHistoryItemApi(item.id);
              await AsyncStorage.removeItem(
                `@localib_progress_${userId}_${item.id}`
              ).catch(() => {});
            } catch {
              setReadingList(previous);
              Alert.alert('Error', 'Could not remove book from history.');
            }
          },
        },
      ]
    );
  };

  // Wipe entire read history (API + local progress)
  const handleWipeAllHistory = () => {
    Alert.alert(
      'Clear Reading History',
      'Remove all books from your reading history?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            const userId = auth.currentUser?.uid || 'guest';
            const previous = readingList;
            setReadingList([]);
            try {
              await wipeReadHistoryApi();
              await Promise.all(
                previous.map((b) =>
                  AsyncStorage.removeItem(
                    `@localib_progress_${userId}_${b.id}`
                  ).catch(() => {})
                )
              );
            } catch {
              setReadingList(previous);
              Alert.alert('Error', 'Could not clear reading history.');
            }
          },
        },
      ]
    );
  };

  const latestBook = readingList[0];
  const earlierBooks = readingList.slice(1);

  return (
    <View className="flex-1 bg-[#FAF9F5]">
      <StatusBar style="dark" />

      <TopNavigation
        onSignOut={onSignOut}
        onSearchBarPress={onNavigateToSearch}
        showFilterPills={false}
      />

      {isLoading ? (
        <View className="flex-1 items-center justify-center px-6">
          <ActivityIndicator size="large" color="#6E5C2E" />
          <Text className="text-sm font-poppins-medium text-[#5C5346] mt-3">
            Loading your reading desk...
          </Text>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 110 }}
        >
          {/* 1. Continue Reading (Last Read Book on Top) */}
          <View className="px-5 mt-6">
            <View className="flex-row items-center justify-between mb-3.5">
              <View className="flex-row items-center">
                <View className="w-2 h-2 rounded-full bg-[#D4AF37] mr-2" />
                <Text className="text-lg font-poppins-bold text-[#1E1C1A]">
                  Continue Reading
                </Text>
              </View>

              {readingList.length > 0 && (
                <TouchableOpacity
                  onPress={handleWipeAllHistory}
                  activeOpacity={0.7}
                >
                  <Text className="text-xs font-poppins-semibold text-[#8C6D1F]">
                    Clear history
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {latestBook ? (
              <View className="gap-4">
                {/* Featured Last-Read Book Card */}
                <View className="bg-[#FAF9F5] border border-[#E2DAD0] rounded-3xl p-4 shadow-xs">
                  <View className="flex-row">
                    {/* Book Cover */}
                    <View className="w-24 h-36 rounded-2xl bg-[#EAE5DC] overflow-hidden border border-[#DDD6C9]">
                      {latestBook.cover ? (
                        <Image
                          source={latestBook.cover}
                          className="w-full h-full"
                          resizeMode="cover"
                        />
                      ) : (
                        <View className="flex-1 items-center justify-center px-2">
                          <Ionicons
                            name="book-outline"
                            size={24}
                            color="#8C867E"
                          />
                        </View>
                      )}
                    </View>

                    {/* Title, Author, Short Description & Delete Icon */}
                    <View className="flex-1 ml-4 justify-between">
                      <View>
                        <View className="flex-row items-start justify-between">
                          <Text
                            numberOfLines={2}
                            className="text-base font-poppins-bold text-[#1E1C1A] leading-5 flex-1 pr-2"
                          >
                            {latestBook.title}
                          </Text>

                          <TouchableOpacity
                            onPress={() => handleDeleteHistoryItem(latestBook)}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            className="w-7 h-7 rounded-full bg-[#F3EFE4] items-center justify-center"
                          >
                            <Ionicons
                              name="trash-outline"
                              size={14}
                              color="#8C867E"
                            />
                          </TouchableOpacity>
                        </View>

                        <Text
                          numberOfLines={1}
                          className="text-xs font-poppins-medium text-[#7A756D] mt-0.5"
                        >
                          {latestBook.author}
                        </Text>

                        <Text
                          numberOfLines={2}
                          className="text-[11px] font-poppins-regular text-[#5C5346] leading-4 mt-2"
                        >
                          {latestBook.description}
                        </Text>
                      </View>

                      {/* Exact Stopped Page & Percentage */}
                      <View className="flex-row items-center justify-between mt-2">
                        <Text className="text-[11px] font-poppins-semibold text-[#3B3731]">
                          {latestBook.totalPages
                            ? `Page ${latestBook.currentPage} of ${latestBook.totalPages}`
                            : `Page ${latestBook.currentPage}`}
                        </Text>

                        {latestBook.totalPages && (
                          <Text className="text-[11px] font-poppins-bold text-[#8C6D1F]">
                            {latestBook.progressPercent}%
                          </Text>
                        )}
                      </View>
                    </View>
                  </View>

                  {/* Accurate Progress Bar */}
                  <View className="w-full h-1.5 bg-[#EAE4D7] rounded-full overflow-hidden mt-3.5">
                    <View
                      style={{ width: `${latestBook.progressPercent}%` }}
                      className="h-full bg-[#D4AF37] rounded-full"
                    />
                  </View>

                  {/* Primary Actions */}
                  <View className="flex-row items-center gap-2.5 mt-4">
                    <TouchableOpacity
                      onPress={() => onContinueReading?.(latestBook)}
                      activeOpacity={0.85}
                      className="flex-1 h-11 rounded-full bg-[#1E1C1A] flex-row items-center justify-center px-4"
                    >
                      <Ionicons
                        name="book-outline"
                        size={15}
                        color="#D4AF37"
                      />
                      <Text className="text-xs font-poppins-semibold text-white ml-2">
                        Continue Reading
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => onSelectBookDetails?.(latestBook)}
                      activeOpacity={0.8}
                      className="h-11 px-5 rounded-full bg-[#F3EFE4] border border-[#E2DDD3] items-center justify-center"
                    >
                      <Text className="text-xs font-poppins-semibold text-[#3B3731]">
                        Details
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Earlier Read Books */}
                {earlierBooks.length > 0 && (
                  <View className="mt-2 gap-3">
                    <Text className="text-xs font-poppins-semibold tracking-wider text-[#8C867E] uppercase px-1">
                      Earlier in History ({earlierBooks.length})
                    </Text>

                    {earlierBooks.map((item) => (
                      <View
                        key={item.id}
                        className="bg-[#FAF9F5] border border-[#E6E0D4] rounded-3xl p-3.5"
                      >
                        <View className="flex-row items-start">
                          <TouchableOpacity
                            onPress={() => onContinueReading?.(item)}
                            activeOpacity={0.85}
                            className="w-16 h-24 rounded-xl bg-[#EAE5DC] overflow-hidden border border-[#DDD6C9]"
                          >
                            {item.cover ? (
                              <Image
                                source={item.cover}
                                className="w-full h-full"
                                resizeMode="cover"
                              />
                            ) : (
                              <View className="flex-1 items-center justify-center">
                                <Ionicons
                                  name="book-outline"
                                  size={20}
                                  color="#8C867E"
                                />
                              </View>
                            )}
                          </TouchableOpacity>

                          <View className="flex-1 ml-3.5">
                            <View className="flex-row items-start justify-between">
                              <TouchableOpacity
                                onPress={() => onContinueReading?.(item)}
                                className="flex-1 pr-2"
                              >
                                <Text
                                  numberOfLines={1}
                                  className="text-sm font-poppins-bold text-[#1E1C1A]"
                                >
                                  {item.title}
                                </Text>
                                <Text
                                  numberOfLines={1}
                                  className="text-xs font-poppins-regular text-[#7A756D] mt-0.5"
                                >
                                  {item.author}
                                </Text>
                              </TouchableOpacity>

                              <View className="flex-row items-center gap-1.5">
                                <TouchableOpacity
                                  onPress={() => onContinueReading?.(item)}
                                  activeOpacity={0.85}
                                  className="w-8 h-8 rounded-full bg-[#1E1C1A] items-center justify-center"
                                >
                                  <Ionicons
                                    name="play"
                                    size={13}
                                    color="#D4AF37"
                                    style={{ marginLeft: 1.5 }}
                                  />
                                </TouchableOpacity>

                                <TouchableOpacity
                                  onPress={() => handleDeleteHistoryItem(item)}
                                  hitSlop={{
                                    top: 6,
                                    bottom: 6,
                                    left: 6,
                                    right: 6,
                                  }}
                                  className="w-8 h-8 rounded-full bg-[#F3EFE4] items-center justify-center"
                                >
                                  <Ionicons
                                    name="trash-outline"
                                    size={14}
                                    color="#8C867E"
                                  />
                                </TouchableOpacity>
                              </View>
                            </View>

                            <Text
                              numberOfLines={2}
                              className="text-[11px] font-poppins-regular text-[#5C5346] leading-4 mt-1.5"
                            >
                              {item.description}
                            </Text>

                            <View className="flex-row items-center justify-between mt-2">
                              <Text className="text-[11px] font-poppins-semibold text-[#3B3731]">
                                {item.totalPages
                                  ? `Page ${item.currentPage} of ${item.totalPages}`
                                  : `Page ${item.currentPage}`}
                              </Text>

                              {item.totalPages && (
                                <Text className="text-[11px] font-poppins-bold text-[#8C6D1F]">
                                  {item.progressPercent}%
                                </Text>
                              )}
                            </View>
                          </View>
                        </View>

                        {/* Progress Bar */}
                        <View className="w-full h-1.5 bg-[#EAE4D7] rounded-full overflow-hidden mt-3">
                          <View
                            style={{ width: `${item.progressPercent}%` }}
                            className="h-full bg-[#D4AF37] rounded-full"
                          />
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            ) : (
              /* Empty State */
              <View className="rounded-3xl border border-dashed border-[#D6CFC2] bg-[#F4F1EA] py-9 px-6 items-center">
                <View className="w-12 h-12 rounded-full bg-[#EFE6C8] items-center justify-center mb-3">
                  <Ionicons name="book-outline" size={22} color="#7A6532" />
                </View>
                <Text className="text-sm font-poppins-bold text-[#1E1C1A] text-center">
                  No Reading History Yet
                </Text>
                <Text className="text-xs font-poppins-regular text-[#7A756D] text-center mt-1 leading-5">
                  Open any book and tap Read Now to track your progress here.
                </Text>
                <TouchableOpacity
                  onPress={() => onNavigateTab?.('Explore')}
                  activeOpacity={0.85}
                  className="mt-4 bg-[#1E1C1A] px-5 py-2.5 rounded-full"
                >
                  <Text className="text-xs font-poppins-semibold text-white">
                    Explore Library
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* 2. Saved Reading Queue */}
          <View className="px-5 mt-8">
            <View className="flex-row items-center justify-between mb-3.5">
              <View className="flex-row items-center">
                <View className="w-2 h-2 rounded-full bg-[#D4AF37] mr-2" />
                <Text className="text-base font-poppins-bold text-[#1E1C1A]">
                  Saved Queue
                </Text>
              </View>

              {upNextQueue.length > 0 && (
                <TouchableOpacity
                  onPress={() => onBrowseSaved?.(upNextQueue)}
                  activeOpacity={0.7}
                >
                  <Text className="text-xs font-poppins-medium text-[#7A756D]">
                    Browse more ›
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {upNextQueue.length > 0 ? (
              <View className="gap-2.5">
                {upNextQueue.map((queuedBook) => (
                  <TouchableOpacity
                    key={queuedBook.id}
                    onPress={() => onSelectBookDetails?.(queuedBook)}
                    activeOpacity={0.8}
                    className="bg-[#FAF9F5] border border-[#E6E0D4] rounded-2xl p-3 flex-row items-center justify-between"
                  >
                    <View className="flex-row items-center flex-1 pr-3">
                      <View className="w-12 h-16 rounded-xl bg-[#EAE5DC] overflow-hidden border border-[#DDD6C9] mr-3.5">
                        {queuedBook.cover ? (
                          <Image
                            source={queuedBook.cover}
                            className="w-full h-full"
                            resizeMode="cover"
                          />
                        ) : (
                          <View className="flex-1 items-center justify-center">
                            <Ionicons
                              name="book-outline"
                              size={16}
                              color="#8C867E"
                            />
                          </View>
                        )}
                      </View>

                      <View className="flex-1">
                        <Text
                          numberOfLines={1}
                          className="text-sm font-poppins-bold text-[#1E1C1A]"
                        >
                          {queuedBook.title}
                        </Text>
                        <Text
                          numberOfLines={1}
                          className="text-xs font-poppins-regular text-[#7A756D] mt-0.5"
                        >
                          {queuedBook.author}
                          {queuedBook.pageCount
                            ? `  •  ${queuedBook.pageCount} pages`
                            : ''}
                        </Text>
                      </View>
                    </View>

                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color="#8C867E"
                    />
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <View className="rounded-2xl border border-dashed border-[#D6CFC2] bg-[#F4F1EA] py-6 px-5 items-center">
                <Text className="text-xs font-poppins-medium text-[#7A756D] text-center">
                  Bookmark books to build your reading queue.
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
      )}

      <BottomNavigation
        activeTab="Read"
        onTabPress={(tab) => onNavigateTab?.(tab)}
        onAiPress={onOpenAi}
      />
    </View>
  );
}