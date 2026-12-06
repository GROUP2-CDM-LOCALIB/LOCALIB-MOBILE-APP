import React from 'react';
import {
  Dimensions,
  Image,
  Pressable,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type {
  CategoryBookGridProps,
  CategoryHeaderProps,
  CategorySortBarProps,
  CategorySortFilter,
} from '../types/category';

const screenWidth = Dimensions.get('window').width;
const cardWidth = Math.floor((screenWidth - 40 - 24) / 3);
const sortOptions: { value: CategorySortFilter; label: string }[] = [
  { value: 'A-Z', label: 'Title A–Z' },
  { value: 'author', label: 'By Author' },
  { value: 'saved', label: 'Saved' },
];

export function CategoryHeader({
  categoryName,
  bookCount,
  onBack,
}: CategoryHeaderProps) {
  return (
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

      <View className="min-w-[40px] h-8 px-2.5 rounded-full bg-[#EFE9D5] border border-[#E6DFC8] items-center justify-center">
        <Text className="text-[11px] font-poppins-semibold text-[#7A6532]">
          {bookCount}
        </Text>
      </View>
    </View>
  );
}

export function CategorySortBar({
  selectedFilter,
  onSelectFilter,
}: CategorySortBarProps) {
  return (
    <View className="px-5 mt-3 mb-5">
      <View className="flex-row items-center bg-[#F4F1EA] border border-[#E6E0D4] rounded-2xl p-1">
        {sortOptions.map((option) => {
          const isActive = selectedFilter === option.value;
          return (
            <Pressable
              key={option.value}
              onPress={() => onSelectFilter(option.value)}
              className={`flex-1 py-2 rounded-xl items-center justify-center ${
                isActive ? 'bg-[#1E1C1A] shadow-xs' : 'bg-transparent'
              }`}
            >
              <Text
                className={`text-xs font-poppins-semibold ${
                  isActive ? 'text-white' : 'text-[#6E685F]'
                }`}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function CategoryBookGrid({
  books,
  selectedFilter,
  onSelectBook,
}: CategoryBookGridProps) {
  return (
    <View className="px-5">
      {books.length > 0 ? (
        <View style={{ gap: 12 }} className="flex-row flex-wrap justify-start">
          {books.map((book) => (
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
  );
}
