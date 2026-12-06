import React from 'react';
import { Image, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type {
  ReadingHistorySectionProps,
  SavedQueueSectionProps,
} from '../types/currentRead';

export function ReadingHistorySection({
  readingList,
  latestBook,
  earlierBooks,
  onClearHistory,
  onDeleteHistoryItem,
  onContinueReading,
  onSelectBookDetails,
  onExploreLibrary,
}: ReadingHistorySectionProps) {
  return (
    <View className="px-5 mt-6">
      <View className="flex-row items-center justify-between mb-3.5">

        {readingList.length > 0 && (
          <TouchableOpacity onPress={onClearHistory} activeOpacity={0.7}>
            <Text className="text-xs font-poppins-semibold text-[#8C6D1F]">
              Clear history
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {latestBook ? (
        <View className="gap-4">
          <View className="bg-[#FAF9F5] border border-[#E2DAD0] rounded-3xl p-4 shadow-xs">
            <View className="flex-row">
              <View className="w-24 h-36 rounded-2xl bg-[#EAE5DC] overflow-hidden border border-[#DDD6C9]">
                {latestBook.cover ? (
                  <Image
                    source={latestBook.cover}
                    className="w-full h-full"
                    resizeMode="cover"
                  />
                ) : (
                  <View className="flex-1 items-center justify-center px-2">
                    <Ionicons name="book-outline" size={24} color="#8C867E" />
                  </View>
                )}
              </View>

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
                      onPress={() => onDeleteHistoryItem(latestBook)}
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

            <View className="w-full h-1.5 bg-[#EAE4D7] rounded-full overflow-hidden mt-3.5">
              <View
                style={{ width: `${latestBook.progressPercent}%` }}
                className="h-full bg-[#D4AF37] rounded-full"
              />
            </View>

            <View className="flex-row items-center gap-2.5 mt-4">
              <TouchableOpacity
                onPress={() => onContinueReading?.(latestBook)}
                activeOpacity={0.85}
                className="flex-1 h-11 rounded-full bg-[#1E1C1A] flex-row items-center justify-center px-4"
              >
                <Ionicons name="book-outline" size={15} color="#D4AF37" />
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
                            onPress={() => onDeleteHistoryItem(item)}
                            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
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
            onPress={onExploreLibrary}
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
  );
}

export function SavedQueueSection({
  books,
  onBrowseSaved,
  onSelectBookDetails,
}: SavedQueueSectionProps) {
  return (
    <View className="px-5 mt-8">
      <View className="flex-row items-center justify-between mb-3.5">
        <View className="flex-row items-center">
          <Text className="text-base font-poppins-bold text-[#1E1C1A]">
            Saved Queue
          </Text>
        </View>
        {books.length > 0 && (
          <TouchableOpacity
            onPress={() => onBrowseSaved?.(books)}
            activeOpacity={0.7}
          >
            <Text className="text-xs font-poppins-medium text-[#7A756D]">
              Browse more ›
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {books.length > 0 ? (
        <View className="gap-2.5">
          {books.map((book) => (
            <TouchableOpacity
              key={book.id}
              onPress={() => onSelectBookDetails?.(book)}
              activeOpacity={0.8}
              className="bg-[#FAF9F5] border border-[#E6E0D4] rounded-2xl p-3 flex-row items-center justify-between"
            >
              <View className="flex-row items-center flex-1 pr-3">
                <View className="w-12 h-16 rounded-xl bg-[#EAE5DC] overflow-hidden border border-[#DDD6C9] mr-3.5">
                  {book.cover ? (
                    <Image
                      source={book.cover}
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
                    {book.title}
                  </Text>
                  <Text
                    numberOfLines={1}
                    className="text-xs font-poppins-regular text-[#7A756D] mt-0.5"
                  >
                    {book.author}
                    {book.pageCount ? `  •  ${book.pageCount} pages` : ''}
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
  );
}
