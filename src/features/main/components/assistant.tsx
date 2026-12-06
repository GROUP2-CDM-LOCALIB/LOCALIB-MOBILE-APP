import React, { useRef } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  type ScrollViewInstance,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type {
  AssistantChatProps,
  AssistantHeaderProps,
  AssistantInputProps,
} from '../types/aiAssistant';
import { AiChatMessage } from './aiChatMessage';

export function AssistantHeader({
  onOpenHistory,
  onBack,
}: AssistantHeaderProps) {
  return (
    <View className="flex-row items-center justify-between px-5 py-3 border-b border-[#ECE7DC] bg-[#FAF9F5]">
      <TouchableOpacity
        onPress={onOpenHistory}
        activeOpacity={0.75}
        className="w-10 h-10 rounded-full bg-[#EFECE3] items-center justify-center"
      >
        <Ionicons name="chatbubbles-outline" size={19} color="#3B3731" />
      </TouchableOpacity>

      <View className="items-center flex-1 px-3">
        <Text className="text-base font-poppins-bold text-[#1E1C1A]">
          Localib AI
        </Text>
        <Text className="text-xs font-poppins-regular text-[#7A756D]">
          Study Companion
        </Text>
      </View>

      <TouchableOpacity
        onPress={onBack}
        activeOpacity={0.75}
        className="w-10 h-10 rounded-full bg-[#EFECE3] items-center justify-center"
      >
        <Ionicons name="close" size={20} color="#3B3731" />
      </TouchableOpacity>
    </View>
  );
}

export function AssistantChat({
  messages,
  isLoading,
  isSending,
  onSelectBook,
}: AssistantChatProps) {
  const scrollViewRef = useRef<ScrollViewInstance>(null);

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator size="large" color="#7A6532" />
        <Text className="text-sm font-poppins-medium text-[#7A756D] mt-3">
          Loading conversation...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      ref={scrollViewRef}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        flexGrow: 1,
        paddingHorizontal: 18,
        paddingTop: 18,
        paddingBottom: 24,
      }}
      onContentSizeChange={() =>
        scrollViewRef.current?.scrollToEnd({ animated: true })
      }
    >
      {messages.length === 0 ? (
        <View className="flex-1 items-center justify-center px-6 py-10">
          <View className="w-16 h-16 rounded-full bg-[#EFE9D5] border border-[#E2D9BE] items-center justify-center mb-4">
            <Ionicons name="sparkles" size={28} color="#8C6D1F" />
          </View>
          <Text className="text-lg font-poppins-bold text-[#1E1C1A] text-center">
            Ask Localib AI
          </Text>
          <Text className="text-sm font-poppins-regular text-[#7A756D] text-center leading-5 mt-2">
            Summarize books, explore study topics, or find cited sources from
            the library.
          </Text>
        </View>
      ) : (
        <View className="gap-4">
          {messages.map((message) => (
            <AiChatMessage
              key={message.id}
              message={message}
              onSelectBook={onSelectBook}
            />
          ))}

          {isSending && (
            <View className="flex-row items-center">
              <View className="w-8 h-8 rounded-full bg-[#1E1C1A] items-center justify-center mr-2.5">
                <Ionicons name="sparkles" size={14} color="#D4AF37" />
              </View>
              <View className="bg-[#F3EFE4] border border-[#E6E0D4] px-4 py-3 rounded-2xl rounded-tl-md flex-row items-center">
                <ActivityIndicator size="small" color="#7A6532" />
                <Text className="text-sm font-poppins-regular text-[#7A756D] ml-2.5">
                  Consulting the archive...
                </Text>
              </View>
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}

export function AssistantInput({
  value,
  isSending,
  onChange,
  onSend,
}: AssistantInputProps) {
  const canSend = Boolean(value.trim()) && !isSending;

  return (
    <View className="px-4 pt-3 pb-7 bg-[#FAF9F5] border-t border-[#ECE7DC]">
      <View className="flex-row items-center gap-2.5">
        <View className="flex-1 flex-row items-center bg-[#F3F0E6] border border-[#E2DDD3] rounded-full px-4 h-12">
          <TextInput
            value={value}
            onChangeText={onChange}
            onSubmitEditing={() => onSend()}
            returnKeyType="send"
            placeholder="Ask Localib AI..."
            placeholderTextColor="#8C867E"
            className="flex-1 text-sm text-[#1E1C1A]"
          />
        </View>

        <TouchableOpacity
          onPress={() => onSend()}
          activeOpacity={0.85}
          disabled={!canSend}
          className={`w-12 h-12 rounded-full items-center justify-center ${
            canSend ? 'bg-[#1E1C1A]' : 'bg-[#EFECE3]'
          }`}
        >
          <Ionicons
            name="arrow-up"
            size={20}
            color={canSend ? '#D4AF37' : '#9A948B'}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}
