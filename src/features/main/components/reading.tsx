import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type {
  JumpPageModalProps,
  PageBookmarksModalProps,
  ReaderControlsProps,
  ReaderFocusExitProps,
  ReaderHeaderProps,
} from '../types/reading';

export function ReaderHeader({
  book,
  totalPages,
  isBookmarked,
  bookmarkCount,
  onBack,
  onOpenBookmarks,
  onEnterFocus,
}: ReaderHeaderProps) {
  return (
    <View className="pt-12 pb-3 px-4 bg-[#FAF9F5] border-b border-[#E6E0D4] flex-row items-center justify-between">
      <TouchableOpacity
        onPress={onBack}
        activeOpacity={0.75}
        className="w-10 h-10 rounded-full bg-[#EFECE3] items-center justify-center"
      >
        <Ionicons name="arrow-back" size={18} color="#3B3731" />
      </TouchableOpacity>

      <View className="flex-1 px-3 items-center">
        <Text
          numberOfLines={1}
          className="text-sm font-poppins-bold text-[#1E1C1A]"
        >
          {book.title}
        </Text>
        <Text
          numberOfLines={1}
          className="text-[11px] font-poppins-regular text-[#7A756D]"
        >
          {book.author}
          {totalPages ? `  •  ${totalPages} pages` : ''}
        </Text>
      </View>

      <View className="flex-row items-center gap-2">
        <TouchableOpacity
          onPress={onOpenBookmarks}
          activeOpacity={0.75}
          className={`w-10 h-10 rounded-full items-center justify-center relative ${
            isBookmarked || bookmarkCount > 0
              ? 'bg-[#EFE6C8] border border-[#D4AF37]'
              : 'bg-[#EFECE3]'
          }`}
        >
          <Ionicons
            name={isBookmarked ? 'bookmark' : 'bookmarks-outline'}
            size={18}
            color={isBookmarked || bookmarkCount > 0 ? '#7A6532' : '#3B3731'}
          />
          {bookmarkCount > 0 && (
            <View className="min-w-[16px] h-4 px-1 rounded-full bg-[#1E1C1A] items-center justify-center absolute -top-1 -right-1">
              <Text className="text-[9px] font-poppins-bold text-[#D4AF37]">
                {bookmarkCount}
              </Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onEnterFocus}
          activeOpacity={0.75}
          className="w-10 h-10 rounded-full bg-[#EFECE3] items-center justify-center"
        >
          <Ionicons name="expand-outline" size={18} color="#3B3731" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

export function ReaderFocusExit({ onExitFocus }: ReaderFocusExitProps) {
  return (
    <TouchableOpacity
      onPress={onExitFocus}
      activeOpacity={0.85}
      className="absolute top-12 right-4 z-30 flex-row items-center bg-[#1E1C1A]/90 px-3.5 py-2 rounded-full shadow-md"
    >
      <Ionicons name="contract-outline" size={15} color="#D4AF37" />
      <Text className="text-[11px] font-poppins-semibold text-white ml-1.5">
        Exit Focus
      </Text>
    </TouchableOpacity>
  );
}

export function ReaderControls({
  currentPage,
  totalPages,
  warmTint,
  onOpenJump,
  onToggleWarmTint,
  onReload,
}: ReaderControlsProps) {
  return (
    <View className="bg-[#FAF9F5] border-t border-[#E6E0D4] px-5 pt-3 pb-7 flex-row items-center justify-between">
      <TouchableOpacity
        onPress={onOpenJump}
        activeOpacity={0.8}
        className="flex-row items-center bg-[#F3F0E6] border border-[#E6E0D4] px-3.5 py-2 rounded-full"
      >
        <Ionicons name="document-text-outline" size={14} color="#8C6D1F" />
        <Text className="text-xs font-poppins-semibold text-[#1E1C1A] ml-1.5">
          Page {currentPage}
          {totalPages ? ` of ${totalPages}` : ''}
        </Text>
      </TouchableOpacity>

      <View className="flex-row items-center gap-2.5">
        <TouchableOpacity
          onPress={onToggleWarmTint}
          activeOpacity={0.8}
          className={`flex-row items-center px-3.5 py-2 rounded-full border ${
            warmTint
              ? 'bg-[#EFE6C8] border-[#D4AF37]'
              : 'bg-[#F3F0E6] border-[#E6E0D4]'
          }`}
        >
          <Ionicons
            name={warmTint ? 'sunny' : 'sunny-outline'}
            size={15}
            color={warmTint ? '#7A6532' : '#5C5346'}
          />
          <Text
            className={`text-xs font-poppins-medium ml-1.5 ${
              warmTint ? 'text-[#7A6532]' : 'text-[#5C5346]'
            }`}
          >
            Warm
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onReload}
          activeOpacity={0.8}
          className="w-9 h-9 rounded-full bg-[#F3F0E6] border border-[#E6E0D4] items-center justify-center"
        >
          <Ionicons name="refresh" size={16} color="#3B3731" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

export function JumpPageModal({
  visible,
  pageInput,
  totalPages,
  onChangePage,
  onClose,
  onSubmit,
}: JumpPageModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        onPress={onClose}
        className="flex-1 bg-black/45 justify-center px-8"
      >
        <Pressable
          onPress={() => {}}
          className="bg-[#FAF9F5] rounded-3xl p-5 border border-[#E6E0D4]"
        >
          <Text className="text-base font-poppins-bold text-[#1E1C1A] text-center">
            Go to Page
          </Text>
          <Text className="text-xs font-poppins-regular text-[#7A756D] text-center mt-1">
            {totalPages
              ? `Enter a page number (1 – ${totalPages})`
              : 'Enter a page number'}
          </Text>
          <View className="bg-[#EFECE3] rounded-2xl px-4 py-3 mt-4">
            <TextInput
              value={pageInput}
              onChangeText={onChangePage}
              onSubmitEditing={onSubmit}
              keyboardType="numeric"
              textAlign="center"
              autoFocus
              selectTextOnFocus
              className="text-base font-poppins-bold text-[#1E1C1A]"
            />
          </View>
          <View className="flex-row gap-2.5 mt-4">
            <TouchableOpacity
              onPress={onClose}
              className="flex-1 py-3 rounded-2xl bg-[#EFECE3] items-center"
            >
              <Text className="text-xs font-poppins-semibold text-[#5C5346]">
                Cancel
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onSubmit}
              className="flex-1 py-3 rounded-2xl bg-[#1E1C1A] items-center"
            >
              <Text className="text-xs font-poppins-semibold text-white">
                Jump
              </Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function PageBookmarksModal({
  visible,
  currentPage,
  currentPageBookmarked,
  bookmarks,
  note,
  isSaving,
  onChangeNote,
  onClose,
  onSave,
  onSelect,
  onRemove,
}: PageBookmarksModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable
        onPress={onClose}
        className="flex-1 bg-black/45 justify-end"
      >
        <Pressable className="bg-[#FAF9F5] rounded-t-3xl p-5 pb-9 border-t border-[#E6E0D4] max-h-[80%]">
          <View className="flex-row items-center justify-between mb-4">
            <View>
              <Text className="text-base font-poppins-bold text-[#1E1C1A]">
                Page Bookmarks
              </Text>
              <Text className="text-[11px] font-poppins-regular text-[#7A756D]">
                Save specific pages to revisit anytime
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              className="w-8 h-8 rounded-full bg-[#EFECE3] items-center justify-center"
            >
              <Ionicons name="close" size={16} color="#3B3731" />
            </TouchableOpacity>
          </View>

          <View className="bg-[#F3EFE4] border border-[#E2DAD0] rounded-2xl p-3.5 mb-4">
            <Text className="text-xs font-poppins-bold text-[#1E1C1A] mb-2">
              Current Page (Page {currentPage})
            </Text>
            <View className="flex-row items-center gap-2">
              <TextInput
                value={note}
                onChangeText={onChangeNote}
                placeholder="Label name"
                placeholderTextColor="#8C867E"
                className="flex-1 bg-[#FAF9F5] border border-[#E2DAD0] rounded-xl px-3 h-10 text-xs text-[#1E1C1A]"
              />
              <TouchableOpacity
                onPress={onSave}
                disabled={isSaving}
                activeOpacity={0.85}
                className="bg-[#1E1C1A] px-4 h-10 rounded-xl items-center justify-center"
              >
                <Text className="text-xs font-poppins-semibold text-[#D4AF37]">
                  {currentPageBookmarked ? 'Update' : 'Save Page'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {bookmarks.length > 0 ? (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingBottom: 12 }}
            >
              {bookmarks.map((bookmark) => (
                <View
                  key={bookmark.page}
                  className="bg-[#FAF9F5] border border-[#E6E0D4] rounded-2xl px-3.5 py-3 flex-row items-center justify-between"
                >
                  <TouchableOpacity
                    onPress={() => onSelect(bookmark.page)}
                    activeOpacity={0.75}
                    className="flex-row items-center flex-1 pr-2"
                  >
                    <View className="px-2.5 py-1 rounded-lg bg-[#EFE6C8] mr-3">
                      <Text className="text-xs font-poppins-bold text-[#7A6532]">
                        P. {bookmark.page}
                      </Text>
                    </View>
                    <View className="flex-1">
                      <Text
                        numberOfLines={1}
                        className="text-xs font-poppins-bold text-[#1E1C1A]"
                      >
                        {bookmark.note}
                      </Text>
                      <Text className="text-[10px] font-poppins-regular text-[#8C867E]">
                        Saved {bookmark.createdAt} • Tap to jump
                      </Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => onRemove(bookmark.page)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    className="w-8 h-8 rounded-full bg-[#F3EFE4] items-center justify-center"
                  >
                    <Ionicons name="trash-outline" size={14} color="#B5443C" />
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          ) : (
            <View className="py-6 items-center border border-dashed border-[#D6CFC2] rounded-2xl bg-[#F4F1EA] mb-3">
              <Text className="text-xs font-poppins-medium text-[#7A756D]">
                No bookmarked pages yet for this book.
              </Text>
            </View>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}
