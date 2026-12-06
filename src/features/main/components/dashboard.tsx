import React from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BookCard } from './books';
import type {
  DashboardCategoriesProps,
  DashboardErrorProps,
  DashboardFeaturedBooksProps,
  DashboardSavedBooksProps,
} from '../types/dashboard';

export function DashboardLoadingState() {
  return (
    <View className="flex-1 items-center justify-center px-6">
      <ActivityIndicator size="large" color="#6E5C2E" />
      <Text className="text-sm font-poppins-medium text-[#5C5346] mt-3">
        Loading library catalog...
      </Text>
      <Text className="text-xs font-poppins-regular text-[#8C867E] text-center mt-1">
        First load may take a few seconds if the server is waking up.
      </Text>
    </View>
  );
}

export function DashboardErrorState({ message }: DashboardErrorProps) {
  return (
    <View className="flex-1 items-center justify-center px-6">
      <Ionicons name="cloud-offline-outline" size={34} color="#8C867E" />
      <Text className="text-sm font-poppins-semibold text-[#1E1C1A] mt-3">
        Unable to load books
      </Text>
      <Text className="text-xs font-poppins-regular text-[#7A756D] text-center mt-1">
        {message}
      </Text>
    </View>
  );
}

export function DashboardSavedBooks({
  books,
  onBrowseMore,
  onSelectBook,
}: DashboardSavedBooksProps) {
  return (
    <View className="px-5 mt-6">
      <View className="flex-row items-center justify-between mb-3.5">
        <View className="flex-row items-center">
          <Text className="text-lg font-poppins-bold text-[#1E1C1A]">
            Saved Books
          </Text>
          <View className="bg-[#EFE9D5] px-2.5 py-0.5 rounded-full ml-2.5">
            <Text className="text-[11px] font-poppins-medium text-[#7A6532]">
              {books.length} {books.length === 1 ? 'item' : 'items'}
            </Text>
          </View>
        </View>

        <TouchableOpacity onPress={onBrowseMore} activeOpacity={0.7}>
          <Text className="text-xs font-poppins-medium text-[#7A756D]">
            Browse more ›
          </Text>
        </TouchableOpacity>
      </View>

      {books.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingRight: 20 }}
        >
          {books.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              onPress={onSelectBook}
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
  );
}

export function DashboardFeaturedBooks({
  books,
  onSelectBook,
}: DashboardFeaturedBooksProps) {
  if (books.length === 0) return null;

  return (
    <View className="mt-9 py-6 bg-[#F3EFE4] border-y border-[#E6DFD1]">
      <View className="flex-row items-center justify-between px-5 mb-4">
        <View>
          <Text className="text-[10px] font-poppins-semibold tracking-widest text-[#9C7D2C] uppercase">
            Featured Archive • Most Read
          </Text>
        </View>

        <View className="bg-[#FAF9F5] border border-[#E5DEC9] px-3 py-1 rounded-full">
          <Text className="text-[10px] font-poppins-semibold text-[#7A6532]">
            Top {books.length}
          </Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, gap: 16 }}
      >
        {books.map((book, index) => (
          <Pressable
            key={book.id}
            onPress={() => onSelectBook?.(book)}
            className="w-[335px] flex-row bg-[#FAF9F5] border border-[#E2DBD0] rounded-3xl p-4 shadow-sm"
          >
            <View className="w-28 h-44 rounded-2xl bg-[#EAE5DC] overflow-hidden border border-[#DDD6C9] relative">
              {book.cover ? (
                <Image
                  source={book.cover}
                  className="w-full h-full"
                  resizeMode="cover"
                />
              ) : (
                <View className="flex-1 items-center justify-center px-2.5">
                  <Ionicons name="book-outline" size={28} color="#8C867E" />
                  <Text
                    numberOfLines={3}
                    className="text-[10px] font-poppins-medium text-[#7A756D] text-center mt-1.5"
                  >
                    {book.title}
                  </Text>
                </View>
              )}

              <View className="absolute top-2 left-2 bg-[#1E1C1A]/90 px-2 py-0.5 rounded-full">
                <Text className="text-[10px] font-poppins-bold text-[#D4AF37]">
                  #{index + 1}
                </Text>
              </View>
            </View>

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

              <View className="flex-row items-center justify-between pt-2.5 mt-2.5 border-t border-[#ECE6DA]">
                <View className="flex-row items-center">
                  <Ionicons name="eye-outline" size={14} color="#8C6D1F" />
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
  );
}

export function DashboardCategories({
  categories,
  onSelectCategory,
  onSelectBook,
}: DashboardCategoriesProps) {
  return (
    <View className="mt-4">
      {categories.map((category) => (
        <View key={category.id} className="px-5 mt-8">
          <View className="flex-row items-center justify-between mb-3.5">
            <Pressable
              onPress={() => onSelectCategory?.(category)}
              className="flex-row items-center flex-1 pr-2"
            >
              <View className="w-2 h-2 rounded-full bg-[#D4AF37] mr-2" />
              <Text className="text-lg font-poppins-bold text-[#1E1C1A]">
                {category.name}
              </Text>
            </Pressable>

            <TouchableOpacity
              onPress={() => onSelectCategory?.(category)}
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
                  onPress={onSelectBook}
                />
              ))}
            </ScrollView>
          ) : (
            <View className="h-48 rounded-2xl border border-dashed border-[#D6CFC2] bg-[#F4F1EA] items-center justify-center px-6">
              <Ionicons name="library-outline" size={26} color="#9A948B" />
              <Text className="text-xs font-poppins-medium text-[#7A756D] mt-2 text-center">
                No books in {category.name} yet
              </Text>
            </View>
          )}
        </View>
      ))}
    </View>
  );
}
