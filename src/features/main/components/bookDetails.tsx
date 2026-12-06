import React from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BookCard } from './books';
import type {
  BookDetailsAboutProps,
  BookDetailsActionsProps,
  BookDetailsHeaderProps,
  BookDetailsHeroProps,
  BookDetailsMetadataProps,
  BookDetailsShelfProps,
  BookReportModalProps,
} from '../types/bookDetails';

export function BookDetailsHeader({
  category,
  isSaved,
  onBack,
  onToggleBookmark,
}: BookDetailsHeaderProps) {
  return (
    <View className="flex-row items-center justify-between px-5 pt-4 pb-2">
      <TouchableOpacity
        onPress={onBack}
        activeOpacity={0.75}
        className="w-10 h-10 rounded-full bg-[#EFECE3] items-center justify-center"
      >
        <Ionicons name="arrow-back" size={18} color="#3B3731" />
      </TouchableOpacity>

      <View className="items-center flex-1 px-3">
        <Text className="text-[10px] font-poppins-semibold tracking-widest text-[#8C867E] uppercase">
          Digital Library Archive
        </Text>
        <Text
          numberOfLines={1}
          className="text-xs font-poppins-semibold text-[#1E1C1A] mt-0.5"
        >
          {category || 'Localib Collection'} Shelf
        </Text>
      </View>

      <TouchableOpacity
        onPress={onToggleBookmark}
        activeOpacity={0.75}
        className="w-10 h-10 rounded-full bg-[#EFECE3] items-center justify-center"
      >
        <Ionicons
          name={isSaved ? 'bookmark' : 'bookmark-outline'}
          size={18}
          color={isSaved ? '#D4AF37' : '#3B3731'}
        />
      </TouchableOpacity>
    </View>
  );
}

export function BookDetailsHero({ book, isSaved }: BookDetailsHeroProps) {
  return (
    <View className="items-center mt-4 px-5">
      <View className="w-44 h-64 rounded-2xl bg-[#EAE5DC] overflow-hidden shadow-md border border-[#E2DDD3] relative">
        {book.cover ? (
          <Image
            source={book.cover}
            className="w-full h-full"
            resizeMode="cover"
          />
        ) : (
          <View className="flex-1 items-center justify-center px-4 bg-[#EFECE3]">
            <Ionicons name="book-outline" size={40} color="#8C867E" />
            <Text
              numberOfLines={3}
              className="text-xs font-poppins-medium text-[#7A756D] text-center mt-2"
            >
              {book.title}
            </Text>
          </View>
        )}

        {isSaved && (
          <View className="absolute top-0 left-4 w-5 h-9 bg-[#D4AF37] rounded-b-md items-center justify-end pb-1.5 shadow-sm">
            <View className="w-1.5 h-1.5 rounded-full bg-[#FAF9F5]" />
          </View>
        )}
      </View>

      <Text className="text-2xl font-poppins-bold text-[#1E1C1A] text-center mt-5">
        {book.title}
      </Text>

      <Text className="text-xs font-poppins-medium text-[#7A756D] text-center mt-1">
        {book.author}
        {book.translator ? `  •  Trans. ${book.translator}` : ''}
      </Text>
    </View>
  );
}

export function BookDetailsMetadata({ book }: BookDetailsMetadataProps) {
  return (
    <View className="mx-5 mt-5 bg-[#F4F1EA] rounded-2xl p-1.5 flex-row gap-1.5">
      <View className="flex-1 bg-[#FAF9F5] border border-[#E6E0D4] rounded-xl py-2.5 px-1.5 items-center justify-center">
        <View className="flex-row items-center">
          <Ionicons name="eye" size={13} color="#B8962E" />
          <Text className="text-xs font-poppins-bold text-[#B8962E] ml-1">
            {book.readCount !== undefined ? book.readCount : '—'}
          </Text>
        </View>
        <Text className="text-[10px] font-poppins-regular text-[#8C867E] text-center mt-0.5 leading-3.5">
          Read Count
        </Text>
      </View>

      <View className="flex-1 bg-[#FAF9F5] border border-[#E6E0D4] rounded-xl py-2.5 px-1.5 items-center justify-center">
        <Text className="text-xs font-poppins-bold text-[#1E1C1A]">
          {book.pageCount || '—'}
        </Text>
        <Text className="text-[10px] font-poppins-regular text-[#8C867E] text-center mt-0.5 leading-3.5">
          Pages
        </Text>
      </View>

      <View className="flex-1 bg-[#FAF9F5] border border-[#E6E0D4] rounded-xl py-2.5 px-1.5 items-center justify-center">
        <Text className="text-xs font-poppins-bold text-[#1E1C1A]">
          {book.yearPublished || '—'}
        </Text>
        <Text className="text-[10px] font-poppins-regular text-[#8C867E] text-center mt-0.5 leading-3.5">
          Published
        </Text>
      </View>

      <View className="flex-1 bg-[#FAF9F5] border border-[#E6E0D4] rounded-xl py-2.5 px-1.5 items-center justify-center">
        <View className="flex-row items-center">
          <Ionicons name="language-outline" size={12} color="#1E1C1A" />
          <Text className="text-xs font-poppins-bold text-[#1E1C1A] ml-1 uppercase">
            {book.languages || 'EN'}
          </Text>
        </View>
        <Text className="text-[10px] font-poppins-regular text-[#8C867E] text-center mt-0.5 leading-3.5">
          Language
        </Text>
      </View>
    </View>
  );
}

export function BookDetailsActions({
  isSaved,
  onRead,
  onReport,
  onToggleBookmark,
}: BookDetailsActionsProps) {
  return (
    <View className="flex-row items-center gap-2.5 px-5 mt-5">
      <TouchableOpacity
        onPress={onRead}
        activeOpacity={0.85}
        className="flex-1 flex-row items-center justify-center bg-[#1E1C1A] h-12 rounded-2xl px-3"
      >
        <Ionicons name="book-outline" size={16} color="#D4AF37" />
        <Text className="text-sm font-poppins-semibold text-white ml-2">
          Read Now
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={onReport}
        activeOpacity={0.85}
        className="w-12 h-12 rounded-2xl bg-[#F4F1EA] border border-[#E2DDD3] items-center justify-center"
      >
        <Ionicons name="flag-outline" size={16} color="#C83E37" />
      </TouchableOpacity>

      <TouchableOpacity
        onPress={onToggleBookmark}
        activeOpacity={0.85}
        className="w-12 h-12 rounded-2xl bg-[#F4F1EA] border border-[#E2DDD3] items-center justify-center"
      >
        <Ionicons
          name={isSaved ? 'checkmark' : 'add'}
          size={20}
          color="#3B3731"
        />
      </TouchableOpacity>
    </View>
  );
}

export function BookDetailsAbout({
  synopsis,
  genreTags,
  isExpanded,
  isLoading,
  onToggleExpanded,
}: BookDetailsAboutProps) {
  return (
    <View className="px-5 mt-7">
      <View className="flex-row items-center justify-between mb-2.5">
        <Text className="text-base font-poppins-bold text-[#1E1C1A]">
          About the Work
        </Text>
        <View className="flex-row items-center">
          {isLoading && (
            <ActivityIndicator
              size="small"
              color="#8C6D1F"
              style={{ marginRight: 6 }}
            />
          )}
          <Text className="text-[10px] font-poppins-semibold tracking-wider text-[#8C867E] uppercase">
            Catalogue Entry
          </Text>
        </View>
      </View>

      <View className="bg-[#F4F1EA] border border-[#E6E0D4] rounded-2xl p-4">
        <Text
          numberOfLines={isExpanded ? undefined : 6}
          className="text-sm font-poppins-regular text-[#4A453E] leading-5"
        >
          {synopsis}
        </Text>

        <TouchableOpacity
          onPress={onToggleExpanded}
          activeOpacity={0.7}
          className="flex-row items-center mt-2"
        >
          <Text className="text-xs font-poppins-semibold text-[#8C6D1F]">
            {isExpanded ? 'Show less' : 'Read more'}
          </Text>
          <Ionicons
            name={isExpanded ? 'chevron-up' : 'chevron-down'}
            size={14}
            color="#8C6D1F"
            style={{ marginLeft: 3 }}
          />
        </TouchableOpacity>

        <View className="flex-row flex-wrap gap-2 mt-4">
          {genreTags.map((tag, index) => (
            <View
              key={`${tag}-${index}`}
              className={`px-4 py-1 rounded-full ${
                index === genreTags.length - 1
                  ? 'bg-[#EFE6C8]'
                  : 'bg-[#EAE5DC]'
              }`}
            >
              <Text
                className={`text-[11px] capitalize font-poppins-medium ${
                  index === genreTags.length - 1
                    ? 'text-[#7A6532]'
                    : 'text-[#5C5346]'
                }`}
              >
                {tag}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

export function BookDetailsShelf({
  category,
  books,
  onExplore,
  onSelectBook,
}: BookDetailsShelfProps) {
  if (books.length === 0) return null;

  return (
    <View className="px-5 mt-7">
      <View className="flex-row items-center justify-between mb-3.5">
        <View className="flex-1 pr-2">
          <Text className="text-base font-poppins-bold text-[#1E1C1A]">
            From the Same Shelves
          </Text>
          <Text className="text-[11px] font-poppins-regular text-[#8C867E]">
            More works in {category}
          </Text>
        </View>

        {category && onExplore && (
          <TouchableOpacity onPress={onExplore} activeOpacity={0.7}>
            <Text className="text-xs font-poppins-semibold text-[#8C6D1F]">
              Explore Shelf
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingRight: 20 }}
      >
        {books.map((relatedBook) => (
          <BookCard
            key={relatedBook.id}
            book={relatedBook}
            onPress={onSelectBook}
          />
        ))}
      </ScrollView>
    </View>
  );
}

export function BookReportModal({
  visible,
  bookTitle,
  category,
  description,
  isSubmitting,
  options,
  onClose,
  onDialogPress,
  onSelectCategory,
  onChangeDescription,
  onSubmit,
}: BookReportModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <Pressable
          onPress={onClose}
          className="flex-1 bg-black/50 justify-center px-6"
        >
          <Pressable
            onPress={onDialogPress}
            className="bg-[#FAF9F5] rounded-3xl p-5 border border-[#E6E0D4]"
          >
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-base font-poppins-bold text-[#1E1C1A]">
                Report Book
              </Text>
              <TouchableOpacity
                onPress={onClose}
                className="w-8 h-8 rounded-full bg-[#EFECE3] items-center justify-center"
              >
                <Ionicons name="close" size={18} color="#3B3731" />
              </TouchableOpacity>
            </View>

            <Text
              numberOfLines={1}
              className="text-sm font-poppins-medium text-[#7A756D] mb-4"
            >
              {bookTitle}
            </Text>

            <Text className="text-sm font-poppins-semibold text-[#1E1C1A] mb-2">
              Category
            </Text>
            <View className="flex-row flex-wrap gap-2 mb-4">
              {options.map((item) => {
                const selected = category === item.value;
                return (
                  <TouchableOpacity
                    key={item.value}
                    onPress={() => onSelectCategory(item.value)}
                    activeOpacity={0.8}
                    className={`px-3.5 py-2 rounded-full border ${
                      selected
                        ? 'bg-[#1E1C1A] border-[#1E1C1A]'
                        : 'bg-[#F3EFE4] border-[#E2DAD0]'
                    }`}
                  >
                    <Text
                      className={`text-xs font-poppins-semibold ${
                        selected ? 'text-[#D4AF37]' : 'text-[#3B3731]'
                      }`}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View className="flex-row items-center justify-between mb-1.5">
              <Text className="text-sm font-poppins-semibold text-[#1E1C1A]">
                Description
              </Text>
              <Text className="text-xs font-poppins-regular text-[#8C867E]">
                {description.length}/500
              </Text>
            </View>

            <TextInput
              value={description}
              onChangeText={onChangeDescription}
              maxLength={500}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              placeholder="Describe what is wrong with this book..."
              placeholderTextColor="#9A948B"
              className="h-24 bg-[#F3EFE4] border border-[#E2DAD0] rounded-2xl p-3.5 text-sm text-[#1E1C1A]"
            />

            <View className="flex-row gap-2.5 mt-4">
              <TouchableOpacity
                onPress={onClose}
                className="flex-1 h-12 rounded-2xl bg-[#EFECE3] items-center justify-center"
              >
                <Text className="text-sm font-poppins-semibold text-[#5C5346]">
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={onSubmit}
                disabled={isSubmitting}
                className="flex-1 h-12 rounded-2xl bg-[#C83E37] items-center justify-center"
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text className="text-sm font-poppins-semibold text-white">
                    Submit Report
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}
