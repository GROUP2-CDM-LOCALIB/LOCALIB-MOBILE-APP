import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { TopNavigation } from '../components/topNavigation';
import { BottomNavigation, MainTab } from '../components/bottomNavigation';
import { BookCard, BookItem } from '../components/books';
import {
  getBookById,
  getFeaturedBooksByCategory,
  getSavedBooksApi,
  getTopReadBooksApi,
} from '../api';
import { SidebarRoute } from '../components/sideBar';

const BASE_URL = 'https://localib-rest-api.onrender.com';

interface DashboardScreenProps {
  onSignOut?: () => void;
  onNavigateToSearch?: () => void;
  onNavigateTab?: (tab: MainTab) => void;
  onSelectCategory?: (categoryName: string, books: BookItem[]) => void;
  onSelectBook?: (book: BookItem) => void;
  onOpenAi?: () => void;
  onSidebarNavigate?: (route: SidebarRoute) => void;
}

interface CuratedBookItem extends BookItem {
  readCount?: number;
}

interface CategorySection {
  id: string;
  name: string;
  books: CuratedBookItem[];
}

export function DashboardScreen({
  onSignOut,
  onNavigateToSearch,
  onNavigateTab,
  onSelectCategory,
  onSelectBook,
  onOpenAi,
  onSidebarNavigate,
}: DashboardScreenProps) {
  const [activeFilterTab, setActiveFilterTab] = useState('All Shelves');
  const [categories, setCategories] = useState<CategorySection[]>([]);
  const [topReadBooks, setTopReadBooks] = useState<CuratedBookItem[]>([]);
  const [savedBooks, setSavedBooks] = useState<CuratedBookItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  

  useEffect(() => {
    let isMounted = true;

    async function loadBooksFromApi() {
      try {
        setIsLoading(true);
        setErrorMessage(null);

        const [featuredRaw, topReadRaw, savedBookIds] = await Promise.all([
          getFeaturedBooksByCategory(),
          getTopReadBooksApi().catch(() => ({ items: [] })),
          getSavedBooksApi().catch(() => [] as string[]),
        ]);

        const savedIdSet = new Set<string>(savedBookIds);

        


        const rawList = featuredRaw?.categories || [];

        // Build a lookup map of categoryId -> categoryName
        const categoryNameById = new Map<string, string>();
        rawList.forEach((cat: any, idx: number) => {
          if (cat.id !== undefined) {
            categoryNameById.set(String(cat.id), cat.name || `Shelf ${idx + 1}`);
          }
        });

        // 1. Format Category Shelves
        const formattedCategories: CategorySection[] = rawList.map(
          (cat: any, idx: number) => {
            const categoryName = cat.name || `Shelf ${idx + 1}`;
            const rawBooks = cat.books || [];

            return {
              id: String(cat.id ?? idx),
              name: categoryName,
              books: rawBooks.map((book: any, bookIdx: number) => {
                const coverPath = book.files?.cover?.path;
                const fullCoverUrl = coverPath
                  ? coverPath.startsWith('http')
                    ? coverPath
                    : `${BASE_URL}${coverPath.startsWith('/') ? '' : '/'}${coverPath}`
                  : undefined;

                const authorName = Array.isArray(book.details?.authors)
                  ? book.details.authors.join(', ')
                  : book.details?.author || book.author || 'Unknown Author';

                const rawReadCount = book.readCount ?? book.read_count;

                return {
                  id: String(book.id ?? `${idx}-${bookIdx}`),
                  title: book.details?.title || book.title || 'Untitled Book',
                  author: authorName,
                  category: categoryName,
                  cover: fullCoverUrl ? { uri: fullCoverUrl } : undefined,
                  isSaved: savedIdSet.has(String(book.id)) || Boolean(book.saved ?? book.is_saved ?? book.isSaved),
                  description: book.details?.description,
                  readCount:
                    typeof rawReadCount === 'number' ? rawReadCount : undefined,
                };
              }),
            };
          }
        );

        // 2. Format Top Read Books from GET /app/books/top-read
        const rawTopItems: any[] = Array.isArray(topReadRaw)
          ? topReadRaw
          : topReadRaw?.items || topReadRaw?.books || [];

        const mappedTopBooks: CuratedBookItem[] = rawTopItems.map(
          (book: any, idx: number) => {
            const coverPath = book.files?.cover?.path;
            const fullCoverUrl = coverPath
              ? coverPath.startsWith('http')
                ? coverPath
                : `${BASE_URL}${coverPath.startsWith('/') ? '' : '/'}${coverPath}`
              : undefined;

            const authorName = Array.isArray(book.details?.authors)
              ? book.details.authors.join(', ')
              : book.details?.author || book.author || 'Unknown Author';

            const catId = book.classification?.categoryId;
            const resolvedCategory =
              book.classification?.categoryName ||
              (catId ? categoryNameById.get(String(catId)) : undefined) ||
              book.category ||
              'Top Read';

            const rawReadCount =
              book.readCount ?? book.read_count ?? book.reads;

            return {
              id: String(book.id ?? `top-${idx}`),
              title: book.details?.title || book.title || 'Untitled Book',
              author: authorName,
              category: resolvedCategory,
              cover: fullCoverUrl ? { uri: fullCoverUrl } : undefined,
              isSaved: Boolean(book.saved ?? book.is_saved ?? book.isSaved),
              description: book.details?.description,
              readCount:
                typeof rawReadCount === 'number' ? rawReadCount : undefined,
            };
          }
        );

        

        // Enrich any top-read books missing description or readCount via cached getBookById
        const enrichedTopBooks = await Promise.all(
          mappedTopBooks.slice(0, 15).map(async (item) => {
            if (
              item.description &&
              typeof item.readCount === 'number'
            ) {
              return item;
            }
            try {
              const fullData = await getBookById(item.id);
              const detailReadCount =
                fullData?.readCount ?? fullData?.read_count ?? fullData?.reads;

              return {
                ...item,
                description:
                  fullData?.details?.description ||
                  fullData?.description ||
                  item.description,
                readCount:
                  typeof detailReadCount === 'number'
                    ? detailReadCount
                    : item.readCount,
              };
            } catch {
              return item;
            }
          })
        );

                const sortedTopFifteen = enrichedTopBooks
          .sort((a, b) => (b.readCount ?? 0) - (a.readCount ?? 0))
          .slice(0, 15);

        const catalogById = new Map<string, CuratedBookItem>();
        formattedCategories.forEach((cat) =>
          cat.books.forEach((b) => catalogById.set(b.id, b))
        );
        sortedTopFifteen.forEach((b) => {
          if (!catalogById.has(b.id)) catalogById.set(b.id, b);
        });

        const resolvedSavedBooks: CuratedBookItem[] = (
          await Promise.all(
            savedBookIds.map(async (id) => {
              const existing = catalogById.get(id);
              if (existing) return { ...existing, isSaved: true };

              try {
                const fullData = await getBookById(id);
                const details = fullData?.details || {};
                const coverPath = fullData?.files?.cover?.path;
                const fullCoverUrl =
                  coverPath && coverPath !== 'string'
                    ? coverPath.startsWith('http')
                      ? coverPath
                      : `${BASE_URL}${coverPath.startsWith('/') ? '' : '/'}${coverPath}`
                    : undefined;

                const authorName = Array.isArray(details.authors)
                  ? details.authors.join(', ')
                  : details.author || 'Unknown Author';

                return {
                  id,
                  title: details.title || 'Untitled Book',
                  author: authorName,
                  category:
                    fullData?.classification?.categoryName || 'Saved Archive',
                  cover: fullCoverUrl ? { uri: fullCoverUrl } : undefined,
                  isSaved: true,
                  description: details.description,
                } as CuratedBookItem;
              } catch {
                return null;
              }
            })
          )
        ).filter(Boolean) as CuratedBookItem[];

        
        

        // Sort strictly from highest reads to lowest reads and limit to 15 books


        if (isMounted) {
          setCategories(formattedCategories);
          setTopReadBooks(sortedTopFifteen);
          setSavedBooks(resolvedSavedBooks);
        }
      } catch (err: any) {
        console.log('Failed to load books from API:', err);
        if (isMounted) {
          setErrorMessage(
            err?.message || 'Could not connect to Localib server.'
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }
    

    loadBooksFromApi();

    return () => {
      isMounted = false;
    };
  }, []);



  return (
    <View className="flex-1 bg-[#FAF9F5]">
      <StatusBar style="dark" />

      {/* Top Navigation */}
      <TopNavigation
        onSignOut={onSignOut}
        onSearchBarPress={onNavigateToSearch}
        activeTab={activeFilterTab}
        onSelectTab={setActiveFilterTab}
        onSidebarNavigate={onSidebarNavigate}
        onSelectCategory={onSelectCategory}
      />

      {/* Loading State */}
      {isLoading ? (
        <View className="flex-1 items-center justify-center px-6">
          <ActivityIndicator size="large" color="#6E5C2E" />
          <Text className="text-sm font-poppins-medium text-[#5C5346] mt-3">
            Loading library catalog...
          </Text>
          <Text className="text-xs font-poppins-regular text-[#8C867E] text-center mt-1">
            First load may take a few seconds if the server is waking up.
          </Text>
        </View>
      ) : errorMessage ? (
        /* Error State */
        <View className="flex-1 items-center justify-center px-6">
          <Ionicons name="cloud-offline-outline" size={34} color="#8C867E" />
          <Text className="text-sm font-poppins-semibold text-[#1E1C1A] mt-3">
            Unable to load books
          </Text>
          <Text className="text-xs font-poppins-regular text-[#7A756D] text-center mt-1">
            {errorMessage}
          </Text>
        </View>
      ) : (
        /* Main Scroll Content */
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 95 }}
        >
          {/* 1. Saved Books */}
          <View className="px-5 mt-6">
            <View className="flex-row items-center justify-between mb-3.5">
              <View className="flex-row items-center">
                <Text className="text-lg font-poppins-bold text-[#1E1C1A]">
                  Saved Books
                </Text>
                <View className="bg-[#EFE9D5] px-2.5 py-0.5 rounded-full ml-2.5">
                  <Text className="text-[11px] font-poppins-medium text-[#7A6532]">
                    {savedBooks.length}{' '}
                    {savedBooks.length === 1 ? 'item' : 'items'}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={() => onSelectCategory?.('Saved Books', savedBooks)}
                activeOpacity={0.7}
              >
                <Text className="text-xs font-poppins-medium text-[#7A756D]">
                  Browse more ›
                </Text>
              </TouchableOpacity>
            </View>

            {savedBooks.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingRight: 20 }}
              >
                {savedBooks.map((book) => (
                  <BookCard
                    key={book.id}
                    book={book}
                    onPress={(selected) => onSelectBook?.(selected)}
                  />
                ))}
              </ScrollView>
            ) : (
              <View className="h-48 rounded-2xl border border-dashed border-[#D6CFC2] bg-[#F4F1EA] items-center justify-center px-6">
                <Ionicons name="bookmarks-outline" size={26} color="#9A948B" />
                <Text className="text-xs font-poppins-medium text-[#7A756D] mt-2 text-center">
                  No saved books yet
                </Text>
              </View>
            )}
          </View>

          {/* 2. Featured Archive (Top Read Books, Sorted Highest -> Lowest, Max 15) */}
          {topReadBooks.length > 0 && (
            <View className="mt-9 py-6 bg-[#F3EFE4] border-y border-[#E6DFD1]">
              <View className="flex-row items-center justify-between px-5 mb-4">
                <View>
                  <Text className="text-[10px] font-poppins-semibold tracking-widest text-[#9C7D2C] uppercase">
                    Featured Archive • Most Read
                  </Text>
                </View>

                <View className="bg-[#FAF9F5] border border-[#E5DEC9] px-3 py-1 rounded-full">
                  <Text className="text-[10px] font-poppins-semibold text-[#7A6532]">
                    Top {topReadBooks.length}
                  </Text>
                </View>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 20, gap: 16 }}
              >
                {topReadBooks.map((book, index) => (
                  <Pressable
                    key={book.id}
                    onPress={() => onSelectBook?.(book)}
                    className="w-[335px] flex-row bg-[#FAF9F5] border border-[#E2DBD0] rounded-3xl p-4 shadow-sm"
                  >
                    {/* Cover Thumbnail with Rank Badge */}
                    <View className="w-28 h-44 rounded-2xl bg-[#EAE5DC] overflow-hidden border border-[#DDD6C9] relative">
                      {book.cover ? (
                        <Image
                          source={book.cover}
                          className="w-full h-full"
                          resizeMode="cover"
                        />
                      ) : (
                        <View className="flex-1 items-center justify-center px-2.5">
                          <Ionicons
                            name="book-outline"
                            size={28}
                            color="#8C867E"
                          />
                          <Text
                            numberOfLines={3}
                            className="text-[10px] font-poppins-medium text-[#7A756D] text-center mt-1.5"
                          >
                            {book.title}
                          </Text>
                        </View>
                      )}

                      {/* Rank Pill (#1, #2, ...) */}
                      <View className="absolute top-2 left-2 bg-[#1E1C1A]/90 px-2 py-0.5 rounded-full">
                        <Text className="text-[10px] font-poppins-bold text-[#D4AF37]">
                          #{index + 1}
                        </Text>
                      </View>
                    </View>

                    {/* Details + Read Count + CTA */}
                    <View className="flex-1 ml-4 justify-between">
                      <View>
                        <View className="self-start bg-[#EFE6C8] px-2.5 py-0.5 rounded-full mb-1.5">
                          <Text
                            numberOfLines={1}
                            className="text-[9px] font-poppins-semibold tracking-wider text-[#7A6532] uppercase"
                          >
                            {book.category || 'Top Read'}
                          </Text>
                        </View>

                        <Text
                          numberOfLines={2}
                          className="text-[15px] font-poppins-bold text-[#1E1C1A] leading-5"
                        >
                          {book.title}
                        </Text>

                        <Text
                          numberOfLines={1}
                          className="text-xs font-poppins-medium text-[#7A756D] mt-0.5"
                        >
                          {book.author}
                        </Text>

                        <Text
                          numberOfLines={3}
                          className="text-[11px] font-poppins-regular text-[#5C5346] leading-4 mt-2"
                        >
                          {book.description ||
                            `A top-read Localib selection exploring key insights by ${book.author}.`}
                        </Text>
                      </View>

                      {/* Bottom Row: Read Count + Explore Button */}
                      <View className="flex-row items-center justify-between pt-2.5 mt-2.5 border-t border-[#ECE6DA]">
                        <View className="flex-row items-center">
                          <Ionicons
                            name="eye-outline"
                            size={14}
                            color="#8C6D1F"
                          />
                          <Text className="text-[11px] font-poppins-semibold text-[#5C5346] ml-1">
                            {book.readCount !== undefined
                              ? `${book.readCount} ${
                                  book.readCount === 1 ? 'read' : 'reads'
                                }`
                              : '— reads'}
                          </Text>
                        </View>

                        <TouchableOpacity
                          onPress={() => onSelectBook?.(book)}
                          activeOpacity={0.85}
                          className="flex-row items-center bg-[#1E1C1A] px-3.5 py-1.5 rounded-full"
                        >
                          <Text className="text-[11px] font-poppins-semibold text-white">
                            Explore
                          </Text>
                          <Ionicons
                            name="arrow-forward"
                            size={12}
                            color="#D4AF37"
                            style={{ marginLeft: 4 }}
                          />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}

          {/* 3. Dynamic Categories from API */}
          <View className="mt-4">
            {categories.map((category) => (
              <View key={category.id} className="px-5 mt-8">
                <View className="flex-row items-center justify-between mb-3.5">
                  <Pressable
                    onPress={() =>
                      onSelectCategory?.(category.name, category.books)
                    }
                    className="flex-row items-center flex-1 pr-2"
                  >
                    <View className="w-2 h-2 rounded-full bg-[#D4AF37] mr-2" />
                    <Text className="text-lg font-poppins-bold text-[#1E1C1A]">
                      {category.name}
                    </Text>
                  </Pressable>

                  <TouchableOpacity
                    onPress={() =>
                      onSelectCategory?.(category.name, category.books)
                    }
                    activeOpacity={0.7}
                  >
                    <Text className="text-xs font-poppins-medium text-[#7A756D]">
                      Browse more ›
                    </Text>
                  </TouchableOpacity>
                </View>

                {category.books.length > 0 ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ paddingRight: 20 }}
                  >
                    {category.books.map((book) => (
                      <BookCard
                        key={book.id}
                        book={book}
                        onPress={(selected) => onSelectBook?.(selected)}
                      />
                    ))}
                  </ScrollView>
                ) : (
                  <View className="h-48 rounded-2xl border border-dashed border-[#D6CFC2] bg-[#F4F1EA] items-center justify-center px-6">
                    <Ionicons
                      name="library-outline"
                      size={26}
                      color="#9A948B"
                    />
                    <Text className="text-xs font-poppins-medium text-[#7A756D] mt-2 text-center">
                      No books in {category.name} yet
                    </Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        </ScrollView>
      )}

      {/* Bottom Navigation */}
      <BottomNavigation
        activeTab="Explore"
        onTabPress={(tab) => onNavigateTab?.(tab)}
        onAiPress={onOpenAi}
      />
    </View>
  );
}