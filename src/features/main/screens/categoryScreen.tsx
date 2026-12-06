import React, { useMemo, useState } from 'react';
import {
  Dimensions,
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
import { BookItem } from '../components/books';
import { SidebarRoute } from '../components/sideBar';

type SortFilter = 'A-Z' | 'author' | 'saved';
type FontScale = 'small' | 'medium' | 'large';

// 1. Add these to CategoryScreenProps in categoryScreen.tsx:
interface CategoryScreenProps {
  categoryName: string;
  books: BookItem[];
  onBack?: () => void;
  onSignOut?: () => void;
  onNavigateToSearch?: () => void;
  onNavigateTab?: (tab: MainTab) => void;
  onSelectBook?: (book: BookItem) => void;
  onOpenAi?: () => void;
  onSidebarNavigate?: (route: SidebarRoute) => void;
  onSelectCategory?: (categoryName: string, books: BookItem[]) => void;
  fontScale?: FontScale;
  onChangeFontScale?: (scale: FontScale) => void;
  isDarkMode?: boolean;
  onToggleDarkMode?: (enabled: boolean) => void;
}

const SCREEN_WIDTH = Dimensions.get('window').width;
const HORIZONTAL_PADDING = 20; // px-5
const GRID_GAP = 12;
const CARD_WIDTH = Math.floor(
  (SCREEN_WIDTH - HORIZONTAL_PADDING * 2 - GRID_GAP * 2) / 3
);

export function CategoryScreen({
  categoryName,
  books,
  onBack,
  onSignOut,
  onNavigateToSearch,
  onNavigateTab,
  onSelectBook,
  onOpenAi,
  onSidebarNavigate,
  onSelectCategory,
  fontScale,
  onChangeFontScale,
  isDarkMode,
  onToggleDarkMode,
}: CategoryScreenProps) {
  const [selectedFilter, setSelectedFilter] = useState<SortFilter>('A-Z');

  // Filter and sort books based on the selected sort pill
  const displayedBooks = useMemo(() => {
    const list = [...books];

    if (selectedFilter === 'saved') {
      return list.filter((b) => b.isSaved);
    }

    if (selectedFilter === 'author') {
      return list.sort((a, b) => a.author.localeCompare(b.author));
    }

    // Default: 'A-Z' by title
    return list.sort((a, b) => a.title.localeCompare(b.title));
  }, [books, selectedFilter]);

  return (
    <View className="flex-1 bg-[#FAF9F5]">
      <StatusBar style="dark" />

<TopNavigation
  onSignOut={onSignOut}
  onSearchBarPress={onNavigateToSearch}
  activeRoute={categoryName.trim().toLowerCase() === 'saved books' ? 'saved' : 'dashboard'}
  activeCategoryName={categoryName}
  onSidebarNavigate={onSidebarNavigate}
  onSelectCategory={onSelectCategory}
  fontScale={
    fontScale === 'small' ? 'S' : fontScale === 'large' ? 'L' : 'M'
  }
  onChangeFontScale={(scale) =>
    onChangeFontScale?.(
      scale === 'S' ? 'small' : scale === 'L' ? 'large' : 'medium',
    )
  }
  isDarkMode={isDarkMode}
  onToggleDarkMode={onToggleDarkMode}
/>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* 1. Centered Sub-Header Bar (Matches BookDetails) */}
        <View className="flex-row items-center justify-between px-5 pt-4 pb-2">
          {onBack ? (
            <TouchableOpacity
              onPress={onBack}
              activeOpacity={0.75}
              className="w-10 h-10 rounded-full bg-[#EFECE3] items-center justify-center"
            >
              <Ionicons name="arrow-back" size={18} color="#3B3731" />
            </TouchableOpacity>
          ) : (
            <View className="w-10 h-10" />
          )}

          <View className="items-center flex-1 px-3">
            <Text className="text-[10px] font-poppins-semibold tracking-widest text-[#8C867E] uppercase">
              Digital Library Archive
            </Text>
            <Text
              numberOfLines={1}
              className="text-base font-poppins-bold text-[#1E1C1A] mt-0.5 text-center"
            >
              {categoryName} Shelf
            </Text>
          </View>

          {/* Right: Item Count Badge (Balances the Back Button so title stays centered) */}
          <View className="min-w-[40px] h-8 px-2.5 rounded-full bg-[#EFE9D5] border border-[#E6DFC8] items-center justify-center">
            <Text className="text-[11px] font-poppins-semibold text-[#7A6532]">
              {displayedBooks.length}
            </Text>
          </View>
        </View>

        {/* 2. Clean Segmented Sort Bar */}
        <View className="px-5 mt-3 mb-5">
          <View className="flex-row items-center bg-[#F4F1EA] border border-[#E6E0D4] rounded-2xl p-1">
            {(['A-Z', 'author', 'saved'] as SortFilter[]).map((filter) => {
              const isActive = selectedFilter === filter;
              const label =
                filter === 'A-Z'
                  ? 'Title A–Z'
                  : filter === 'author'
                  ? 'By Author'
                  : 'Saved';

              return (
                <Pressable
                  key={filter}
                  onPress={() => setSelectedFilter(filter)}
                  className={`flex-1 py-2 rounded-xl items-center justify-center ${
                    isActive ? 'bg-[#1E1C1A] shadow-xs' : 'bg-transparent'
                  }`}
                >
                  <Text
                    className={`text-xs font-poppins-semibold ${
                      isActive ? 'text-white' : 'text-[#6E685F]'
                    }`}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* 3. 3-Column Book Grid */}
        <View className="px-5">
          {displayedBooks.length > 0 ? (
            <View
              style={{ gap: GRID_GAP }}
              className="flex-row flex-wrap justify-start"
            >
              {displayedBooks.map((book) => (
                <TouchableOpacity
                  key={book.id}
                  onPress={() => onSelectBook?.(book)}
                  activeOpacity={0.85}
                  style={{ width: CARD_WIDTH }}
                  className="mb-2"
                >
                  {/* Book Cover (2:3 Archival Aspect Ratio) */}
                  <View
                    style={{ width: CARD_WIDTH, height: Math.round(CARD_WIDTH * 1.48) }}
                    className="rounded-2xl bg-[#EAE5DC] overflow-hidden shadow-sm relative border border-[#E2DDD3]"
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

                    {/* Gold Bookmark Ribbon */}
                    {book.isSaved && (
                      <View className="absolute top-0 right-2.5 w-4 h-7 bg-[#D4AF37] rounded-b-md items-center justify-end pb-1 shadow-sm">
                        <View className="w-1 h-1 rounded-full bg-[#FAF9F5]" />
                      </View>
                    )}
                  </View>

                  {/* Book Title */}
                  <Text
                    numberOfLines={1}
                    className="text-xs font-poppins-bold text-[#1E1C1A] mt-2"
                  >
                    {book.title}
                  </Text>

                  {/* Author */}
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
            <View className="h-52 rounded-2xl border border-dashed border-[#D6CFC2] bg-[#F4F1EA] items-center justify-center px-6 mt-2">
              <View className="w-12 h-12 rounded-full bg-[#EFE6C8] items-center justify-center mb-2.5">
                <Ionicons name="book-outline" size={22} color="#7A6532" />
              </View>
              <Text className="text-sm font-poppins-semibold text-[#1E1C1A] text-center">
                No Books Found
              </Text>
              <Text className="text-xs font-poppins-regular text-[#7A756D] mt-1 text-center">
                {selectedFilter === 'saved'
                  ? 'You have not bookmarked any titles on this shelf yet.'
                  : 'No titles are currently catalogued in this shelf.'}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Shared Bottom Navigation */}
      <BottomNavigation
        activeTab="Explore"
        onTabPress={(tab) => onNavigateTab?.(tab)}
        onAiPress={onOpenAi}
      />
    </View>
  );
}