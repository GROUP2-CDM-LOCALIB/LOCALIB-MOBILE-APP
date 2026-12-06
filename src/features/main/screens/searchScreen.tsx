import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Image,
  Keyboard,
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
import { BookItem } from '../components/books';
import {
  deleteSearchHistoryTermApi,
  getFeaturedBooksByCategory,
  getSearchHistoryApi,
  searchBooksApi,
  wipeSearchHistoryApi,
} from '../api';
import { SidebarRoute } from '../components/sideBar';

const BASE_URL = 'https://localib-rest-api.onrender.com';

const SCREEN_WIDTH = Dimensions.get('window').width;
const HORIZONTAL_PADDING = 20;
const GRID_GAP = 12;
const CARD_WIDTH = Math.floor(
  (SCREEN_WIDTH - HORIZONTAL_PADDING * 2 - GRID_GAP * 2) / 3
);

interface SearchScreenProps {
  onSignOut?: () => void;
  onSelectBook?: (book: BookItem) => void;
  onSelectCategory?: (categoryName: string, books: BookItem[]) => void;
  onNavigateTab?: (tab: MainTab) => void;
  onOpenAi?: () => void;
  onSidebarNavigate?: (route: SidebarRoute) => void;
}

interface CategoryQuickItem {
  id: string;
  name: string;
  books: BookItem[];
}

function normalizeBook(book: any, fallbackCategory = 'Digital Archive'): BookItem {
  const coverPath = book.files?.cover?.path;
  const fullCoverUrl =
    coverPath && coverPath !== 'string'
      ? coverPath.startsWith('http')
        ? coverPath
        : `${BASE_URL}${coverPath.startsWith('/') ? '' : '/'}${coverPath}`
      : undefined;

  const authorName = Array.isArray(book.details?.authors)
    ? book.details.authors.join(', ')
    : book.details?.author || book.author || 'Unknown Author';

  return {
    id: String(book.id),
    title: book.details?.title || book.title || 'Untitled Book',
    author: authorName,
    category:
      book.classification?.categoryName || book.category || fallbackCategory,
    cover: fullCoverUrl ? { uri: fullCoverUrl } : undefined,
    isSaved: Boolean(book.is_saved ?? book.isSaved),
    description: book.details?.description,
  };
}

export function SearchScreen({
  onSignOut,
  onSelectBook,
  onSelectCategory,
  onNavigateTab,
  onOpenAi,
  onSidebarNavigate,
}: SearchScreenProps) {
  const [inputText, setInputText] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<BookItem[]>([]);

  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [categories, setCategories] = useState<CategoryQuickItem[]>([]);
  const [isLoadingShelves, setIsLoadingShelves] = useState(true);

  // Load live categories (instant from cache) & recent search history on mount
  useEffect(() => {
    let isMounted = true;

    async function loadInitialSearchData() {
      try {
        setIsLoadingShelves(true);

        const [featuredRes, historyRes] = await Promise.all([
          getFeaturedBooksByCategory().catch(() => ({ categories: [] })),
          getSearchHistoryApi().catch(() => null),
        ]);

        if (!isMounted) return;

        // 1. Live categories from API
        const rawCats: any[] = featuredRes?.categories || [];
        const formattedCats: CategoryQuickItem[] = rawCats.map(
          (cat: any, idx: number) => {
            const catName = cat.name || `Shelf ${idx + 1}`;
            const books = (cat.books || []).map((b: any) =>
              normalizeBook(b, catName)
            );
            return {
              id: String(cat.id ?? idx),
              name: catName,
              books,
            };
          }
        );
        setCategories(formattedCats);

        // 2. Recent search terms if returned by API
        const rawTerms: any[] = Array.isArray(historyRes)
          ? historyRes
          : historyRes?.items || historyRes?.history || [];

        if (rawTerms.length > 0) {
          const cleanTerms = rawTerms
            .map((t: any) =>
              typeof t === 'string' ? t : t.search_term || t.term || t.query
            )
            .filter(Boolean);
          setRecentSearches(Array.from(new Set(cleanTerms)));
        }
      } finally {
        if (isMounted) {
          setIsLoadingShelves(false);
        }
      }
    }

    loadInitialSearchData();

    return () => {
      isMounted = false;
    };
  }, []);

  // Execute live API search via GET /app/books?q=...
  const handleSearchSubmit = async (customTerm?: string) => {
    const finalQuery = (customTerm ?? inputText).trim();
    if (!finalQuery) return;

    if (customTerm) {
      setInputText(customTerm);
    }

    setSubmittedQuery(finalQuery);
    setHasSearched(true);
    setIsSearching(true);
    Keyboard.dismiss();

    // Add to recent searches list at the top (deduplicated)
    setRecentSearches((prev) => [
      finalQuery,
      ...prev.filter((item) => item.toLowerCase() !== finalQuery.toLowerCase()),
    ]);

    try {
      const res = await searchBooksApi(finalQuery);
      const rawItems: any[] = Array.isArray(res)
        ? res
        : res?.items || res?.books || res?.results || [];

      const mapped = rawItems.map((item: any) => normalizeBook(item));
      setSearchResults(mapped);
    } catch (err) {
      console.log('Search API failed, falling back to local catalog filter:', err);
      // Fallback: filter cached category books if search endpoint errors
      const q = finalQuery.toLowerCase();
      const fallbackMatches = categories
        .flatMap((c) => c.books)
        .filter(
          (b) =>
            b.title.toLowerCase().includes(q) ||
            b.author.toLowerCase().includes(q) ||
            (b.category && b.category.toLowerCase().includes(q))
        );
      setSearchResults(fallbackMatches);
    } finally {
      setIsSearching(false);
    }
  };

  const handleClearSearch = () => {
    setInputText('');
    setSubmittedQuery('');
    setHasSearched(false);
    setSearchResults([]);
  };

  // Delete a single search term via DELETE /app/students/search-history/{search_term}
  const handleDeleteSearchTerm = async (termToRemove: string) => {
    const previous = recentSearches;
    setRecentSearches((prev) => prev.filter((item) => item !== termToRemove));

    try {
      await deleteSearchHistoryTermApi(termToRemove);
    } catch (err) {
      console.log('Failed to delete search term:', err);
      setRecentSearches(previous);
    }
  };

  // Wipe all search history via DELETE /app/students/search-history/wipe
  const handleWipeAllHistory = () => {
    Alert.alert(
      'Clear Search History',
      'Remove all recent search terms from your history?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            const previous = recentSearches;
            setRecentSearches([]);
            try {
              await wipeSearchHistoryApi();
            } catch (err) {
              console.log('Failed to wipe search history:', err);
              setRecentSearches(previous);
            }
          },
        },
      ]
    );
  };

  return (
    <View className="flex-1 bg-[#FAF9F5]">
      <StatusBar style="dark" />

      {/* Top Navigation in Live Search Input Mode */}
      <TopNavigation
        onSignOut={onSignOut}
        isSearchInput={true}
        searchValue={inputText}
        onChangeSearch={setInputText}
        onSubmitSearch={() => handleSearchSubmit()}
        onClearSearch={handleClearSearch}
        showFilterPills={false}
        onSidebarNavigate={onSidebarNavigate}
        onSelectCategory={onSelectCategory}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 105 }}
      >
        {!hasSearched ? (
          /* STATE A: Discovery & Recent Search History */
          <View className="px-5 mt-6">
            {/* 1. Recent Searches with Individual Delete (×) */}
            {recentSearches.length > 0 && (
              <View className="mb-7">
                <View className="flex-row items-center justify-between mb-3">
                  <View className="flex-row items-center">
                    <View className="w-2 h-2 rounded-full bg-[#D4AF37] mr-2" />
                    <Text className="text-base font-poppins-bold text-[#1E1C1A]">
                      Recent Searches
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={handleWipeAllHistory}
                    activeOpacity={0.7}
                  >
                    <Text className="text-xs font-poppins-semibold text-[#8C6D1F]">
                      Clear all
                    </Text>
                  </TouchableOpacity>
                </View>

                <View className="flex-row flex-wrap gap-2">
                  {recentSearches.map((term) => (
                    <View
                      key={term}
                      className="flex-row items-center bg-[#F3EFE4] border border-[#E2DAD0] pl-3.5 pr-2 py-1.5 rounded-full"
                    >
                      <Pressable
                        onPress={() => handleSearchSubmit(term)}
                        className="flex-row items-center pr-1.5"
                      >
                        <Ionicons
                          name="time-outline"
                          size={14}
                          color="#8C6D1F"
                        />
                        <Text className="text-xs font-poppins-medium text-[#1E1C1A] ml-1.5">
                          {term}
                        </Text>
                      </Pressable>

                      <TouchableOpacity
                        onPress={() => handleDeleteSearchTerm(term)}
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                        activeOpacity={0.7}
                        className="w-5 h-5 rounded-full bg-[#E6DFD1] items-center justify-center ml-1"
                      >
                        <Ionicons name="close" size={12} color="#5C5346" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* 2. Browse Archive Shelves (Live Categories from API) */}
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-row items-center">
                <View className="w-2 h-2 rounded-full bg-[#D4AF37] mr-2" />
                <Text className="text-base font-poppins-bold text-[#1E1C1A]">
                  Browse Archive Shelves
                </Text>
              </View>

              <Text className="text-[11px] font-poppins-medium text-[#8C867E]">
                {categories.length} shelves
              </Text>
            </View>

            {isLoadingShelves ? (
              <View className="py-10 items-center">
                <ActivityIndicator size="small" color="#7A6532" />
              </View>
            ) : (
              <View className="gap-2.5">
                {categories.map((cat) => (
                  <TouchableOpacity
                    key={cat.id}
                    onPress={() => {
                      if (onSelectCategory) {
                        onSelectCategory(cat.name, cat.books);
                      } else {
                        handleSearchSubmit(cat.name);
                      }
                    }}
                    activeOpacity={0.8}
                    className="flex-row items-center justify-between bg-[#FAF9F5] border border-[#E6E0D4] px-4 py-3.5 rounded-2xl"
                  >
                    <View className="flex-row items-center flex-1 pr-3">
                      <View className="w-9 h-9 rounded-xl bg-[#F3EFE4] items-center justify-center mr-3">
                        <Ionicons
                          name="library-outline"
                          size={17}
                          color="#8C6D1F"
                        />
                      </View>
                      <View className="flex-1">
                        <Text
                          numberOfLines={1}
                          className="text-sm font-poppins-bold text-[#1E1C1A]"
                        >
                          {cat.name}
                        </Text>
                        <Text className="text-[11px] font-poppins-regular text-[#7A756D]">
                          {cat.books.length}{' '}
                          {cat.books.length === 1 ? 'volume' : 'volumes'} in
                          shelf
                        </Text>
                      </View>
                    </View>

                    <Ionicons
                      name="chevron-forward"
                      size={17}
                      color="#8C867E"
                    />
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        ) : (
          /* STATE B: Live Search Results (3-Column Archival Grid) */
          <View className="px-5 mt-6">
            <View className="flex-row items-center justify-between mb-4">
              <View className="flex-1 pr-2">
                <Text className="text-[10px] font-poppins-semibold tracking-widest text-[#8C867E] uppercase">
                  Search Results
                </Text>
                <Text
                  numberOfLines={1}
                  className="text-base font-poppins-bold text-[#1E1C1A] mt-0.5"
                >
                  “{submittedQuery}”
                </Text>
              </View>

              <View className="bg-[#EFE9D5] border border-[#E5DEC9] px-3 py-1 rounded-full">
                <Text className="text-[11px] font-poppins-semibold text-[#7A6532]">
                  {searchResults.length}{' '}
                  {searchResults.length === 1 ? 'match' : 'matches'}
                </Text>
              </View>
            </View>

            {isSearching ? (
              <View className="py-16 items-center">
                <ActivityIndicator size="large" color="#7A6532" />
                <Text className="text-xs font-poppins-medium text-[#7A756D] mt-3">
                  Searching Localib archive...
                </Text>
              </View>
            ) : searchResults.length > 0 ? (
              <View
                style={{ gap: GRID_GAP }}
                className="flex-row flex-wrap justify-start"
              >
                {searchResults.map((book) => (
                  <TouchableOpacity
                    key={book.id}
                    onPress={() => onSelectBook?.(book)}
                    activeOpacity={0.85}
                    style={{ width: CARD_WIDTH }}
                    className="mb-2"
                  >
                    <View
                      style={{
                        width: CARD_WIDTH,
                        height: Math.round(CARD_WIDTH * 1.48),
                      }}
                      className="rounded-2xl bg-[#EAE5DC] overflow-hidden shadow-xs relative border border-[#E2DDD3]"
                    >
                      {book.cover ? (
                        <Image
                          source={book.cover}
                          className="w-full h-full"
                          resizeMode="cover"
                        />
                      ) : (
                        <View className="flex-1 items-center justify-center px-2.5 bg-[#EFECE3]">
                          <Ionicons
                            name="book-outline"
                            size={22}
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

                      {book.isSaved && (
                        <View className="absolute top-0 right-2.5 w-4 h-7 bg-[#D4AF37] rounded-b-md items-center justify-end pb-1 shadow-sm">
                          <View className="w-1 h-1 rounded-full bg-[#FAF9F5]" />
                        </View>
                      )}
                    </View>

                    <Text
                      numberOfLines={1}
                      className="text-xs font-poppins-bold text-[#1E1C1A] mt-2"
                    >
                      {book.title}
                    </Text>

                    <Text
                      numberOfLines={1}
                      className="text-[10px] font-poppins-regular text-[#7A756D] mt-0.5"
                    >
                      {book.author}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <View className="h-56 rounded-3xl border border-dashed border-[#D6CFC2] bg-[#F4F1EA] items-center justify-center px-6 mt-2">
                <View className="w-12 h-12 rounded-full bg-[#EFE6C8] items-center justify-center mb-3">
                  <Ionicons name="search-outline" size={22} color="#7A6532" />
                </View>
                <Text className="text-sm font-poppins-bold text-[#1E1C1A]">
                  No matching books found
                </Text>
                <Text className="text-xs font-poppins-regular text-[#7A756D] text-center mt-1 leading-5">
                  Try searching another title, author, or browse an archive
                  shelf below.
                </Text>
                <TouchableOpacity
                  onPress={handleClearSearch}
                  activeOpacity={0.85}
                  className="mt-4 bg-[#1E1C1A] px-5 py-2.5 rounded-full"
                >
                  <Text className="text-xs font-poppins-semibold text-white">
                    Back to Shelves
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Bottom Navigation with Search Active */}
      <BottomNavigation
        activeTab="Search"
        onTabPress={(tab) => onNavigateTab?.(tab)}
        onAiPress={onOpenAi}
      />
    </View>
  );
}