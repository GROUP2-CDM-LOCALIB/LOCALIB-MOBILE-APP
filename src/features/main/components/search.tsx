import React from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Image,
  Pressable,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type {
  SearchDiscoveryProps,
  SearchResultsProps,
} from '../types/search';

const screenWidth = Dimensions.get('window').width;
const cardWidth = Math.floor((screenWidth - 40 - 24) / 3);

export function SearchDiscovery({
  categories,
  isLoading,
  recentSearches,
  onClearHistory,
  onDeleteSearch,
  onSearch,
  onSelectCategory,
}: SearchDiscoveryProps) {
  return (
    <View className="px-5 mt-6">
      {recentSearches.length > 0 && (
        <View className="mb-7">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center">
              <View className="w-2 h-2 rounded-full bg-[#D4AF37] mr-2" />
              <Text className="text-base font-poppins-bold text-[#1E1C1A]">
                Recent Searches
              </Text>
            </View>
            <TouchableOpacity onPress={onClearHistory} activeOpacity={0.7}>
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
                  onPress={() => onSearch(term)}
                  className="flex-row items-center pr-1.5"
                >
                  <Ionicons name="time-outline" size={14} color="#8C6D1F" />
                  <Text className="text-xs font-poppins-medium text-[#1E1C1A] ml-1.5">
                    {term}
                  </Text>
                </Pressable>
                <TouchableOpacity
                  onPress={() => onDeleteSearch(term)}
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

      {isLoading ? (
        <View className="py-10 items-center">
          <ActivityIndicator size="small" color="#7A6532" />
        </View>
      ) : (
        <View className="gap-2.5">
          {categories.map((category) => (
            <TouchableOpacity
              key={category.id}
              onPress={() => onSelectCategory(category)}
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
                    {category.name}
                  </Text>
                  <Text className="text-[11px] font-poppins-regular text-[#7A756D]">
                    {category.books.length}{' '}
                    {category.books.length === 1 ? 'volume' : 'volumes'} in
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
  );
}

export function SearchResults({
  isSearching,
  query,
  results,
  onClear,
  onSelectBook,
}: SearchResultsProps) {
  return (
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
            “{query}”
          </Text>
        </View>
        <View className="bg-[#EFE9D5] border border-[#E5DEC9] px-3 py-1 rounded-full">
          <Text className="text-[11px] font-poppins-semibold text-[#7A6532]">
            {results.length} {results.length === 1 ? 'match' : 'matches'}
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
      ) : results.length > 0 ? (
        <View
          style={{ gap: 12 }}
          className="flex-row flex-wrap justify-start"
        >
          {results.map((book) => (
            <TouchableOpacity
              key={book.id}
              onPress={() => onSelectBook?.(book)}
              activeOpacity={0.85}
              style={{ width: cardWidth }}
              className="mb-2"
            >
              <View
                style={{
                  width: cardWidth,
                  height: Math.round(cardWidth * 1.48),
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
                    <Ionicons name="book-outline" size={22} color="#8C867E" />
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
              {(book.category || book.yearPublished) && (
                <Text
                  numberOfLines={1}
                  className="text-[9px] font-poppins-medium text-[#8C6D1F] mt-0.5"
                >
                  {[book.category, book.yearPublished]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              )}
              {book.readCount !== undefined && (
                <Text
                  numberOfLines={1}
                  className="text-[9px] font-poppins-regular text-[#7A756D] mt-0.5"
                >
                  {book.readCount.toLocaleString()} reads
                </Text>
              )}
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
            Try searching another title, author, or browse an archive shelf
            below.
          </Text>
          <TouchableOpacity
            onPress={onClear}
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
  );
}
