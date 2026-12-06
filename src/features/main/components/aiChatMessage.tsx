import React from 'react';
import { Image, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BookItem } from './books';
import { ChatMessage } from '../types/aiAssistant';

interface AiChatMessageProps {
  message: ChatMessage;
  onSelectBook?: (book: BookItem) => void;
}

export function AiChatMessage({ message, onSelectBook }: AiChatMessageProps) {
  if (message.role === 'user') {
    return (
      <View className="self-end max-w-[82%] bg-[#1E1C1A] px-4 py-3.5 rounded-3xl rounded-br-md shadow-xs">
        <Text className="text-sm font-poppins-medium text-white leading-5">
          {message.text}
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-row items-start">
      <View className="w-8 h-8 rounded-full bg-[#1E1C1A] items-center justify-center mr-2.5 mt-1">
        <Ionicons name="sparkles" size={14} color="#D4AF37" />
      </View>

      <View className="flex-1 gap-2.5">
        <View className="bg-[#FAF9F5] border border-[#E2DAD0] rounded-3xl rounded-tl-md p-4 shadow-xs">
          <Text className="text-sm font-poppins-regular text-[#1E1C1A] leading-6">
            {message.text}
          </Text>
        </View>

        {/* REFERENCED BOOKS */}
        {message.referencedBooks?.map((refBook) => (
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
                    <Ionicons name="book-outline" size={17} color="#7A6532" />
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

            <Ionicons name="open-outline" size={18} color="#6E5C2E" />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}