import React from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type {
  ProfileDocumentModalProps,
  ProfileDocumentsProps,
  ProfileIdentityProps,
} from '../types/profile';

export function ProfileIdentity({
  profile,
  firstLetter,
}: ProfileIdentityProps) {
  return (
    <View className="mx-5 mt-5 bg-[#EFEAE0] border border-[#E2DAD0] rounded-3xl p-4 overflow-hidden relative">
      <View className="w-28 h-28 rounded-full bg-[#E5DEC9]/60 absolute -right-8 -top-8" />
      <View className="flex-row items-center">
        <View className="w-16 h-16 rounded-full bg-[#DDD6C7] border-2 border-[#FAF9F5] items-center justify-center relative mr-4 shadow-xs">
          {profile.profilePictureUrl ? (
            <Image
              source={{ uri: profile.profilePictureUrl }}
              className="w-full h-full rounded-full"
              resizeMode="cover"
            />
          ) : (
            <Text className="text-2xl font-poppins-bold text-[#4A3E20]">
              {firstLetter}
            </Text>
          )}
          <View className="w-4 h-4 rounded-full bg-[#D4AF37] border-2 border-[#EFEAE0] absolute bottom-0 right-0" />
        </View>

        <View className="flex-1">
          <Text
            numberOfLines={1}
            className="text-lg font-poppins-bold text-[#1E1C1A]"
          >
            {profile.fullName}
          </Text>
          <Text
            numberOfLines={1}
            className="text-xs font-poppins-medium text-[#5C5346] mt-0.5"
          >
            {profile.studentNum} • {profile.yearLevel}
          </Text>
          <Text
            numberOfLines={1}
            className="text-xs font-poppins-regular text-[#7A756D] mt-0.5"
          >
            {profile.email}
          </Text>
        </View>
      </View>

      <View className="mt-4 bg-[#FAF9F5] border border-[#E6E0D4] rounded-2xl px-3.5 py-2.5 flex-row items-center justify-between">
        <Text
          numberOfLines={1}
          className="text-sm font-poppins-medium capitalize text-[#3B3731] flex-1 pr-2"
        >
          {profile.program}
        </Text>
        <View className="flex-row items-center bg-[#EFE6C8] px-3 py-1 rounded-full">
          <Ionicons name="checkmark-circle" size={14} color="#7A6532" />
          <Text className="text-xs font-poppins-semibold text-[#7A6532] ml-1">
            {profile.status}
          </Text>
        </View>
      </View>
    </View>
  );
}

export function ProfileDocuments({
  documents,
  onOpenDocument,
}: ProfileDocumentsProps) {
  return (
    <View className="px-5 mt-7">
      <View className="flex-row items-center justify-between mb-3">
        <Text className="text-base font-poppins-bold text-[#1E1C1A]">
          Your profile is up to date
        </Text>
        <Ionicons name="checkmark-circle" size={22} color="#8C6D1F" />
      </View>

      <View className="bg-[#FAF9F5] border border-[#E6E0D4] rounded-3xl overflow-hidden">
        {documents.map((document, index) => (
          <TouchableOpacity
            key={document.key}
            onPress={() => onOpenDocument(document)}
            activeOpacity={0.75}
            className={`px-4 py-4 flex-row items-center justify-between ${
              index !== documents.length - 1
                ? 'border-b border-[#ECE6DA]'
                : ''
            }`}
          >
            <View className="flex-1 pr-3">
              <Text className="text-base font-poppins-bold text-[#1E1C1A]">
                {document.title}
              </Text>
              <View className="self-start mt-2 px-3 py-1 rounded-lg bg-[#EFE6C8]">
                <Text className="text-xs font-poppins-semibold text-[#7A6532]">
                  {document.isVerified ? 'Verified' : 'Missing Information'}
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#7A756D" />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

export function ProfileDocumentModal({
  document,
  isImageLoading,
  imageLoadError,
  onClose,
  onImageLoadStart,
  onImageLoadEnd,
  onImageError,
}: ProfileDocumentModalProps) {
  const imageAvailable = Boolean(document?.fileUrl) && !imageLoadError;

  return (
    <Modal
      visible={document !== null}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        onPress={onClose}
        className="flex-1 bg-black/55 justify-center px-6"
      >
        <Pressable
          onPress={() => {}}
          className="bg-[#FAF9F5] rounded-3xl p-5 border border-[#E6E0D4]"
        >
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-base font-poppins-bold text-[#1E1C1A]">
              {document?.title}
            </Text>
            <TouchableOpacity
              onPress={onClose}
              className="w-8 h-8 rounded-full bg-[#EFECE3] items-center justify-center"
            >
              <Ionicons name="close" size={18} color="#3B3731" />
            </TouchableOpacity>
          </View>

          {imageAvailable ? (
            <View className="w-full h-72 rounded-2xl bg-[#EFEAE0] overflow-hidden border border-[#E2DAD0] items-center justify-center relative">
              <Image
                source={{
                  uri: document?.fileUrl || undefined,
                  ...(document?.headers ? { headers: document.headers } : {}),
                }}
                onLoadStart={onImageLoadStart}
                onLoadEnd={onImageLoadEnd}
                onError={onImageError}
                className="w-full h-full"
                resizeMode="contain"
              />
              {isImageLoading && (
                <View className="absolute inset-0 bg-[#EFEAE0]/80 items-center justify-center">
                  <ActivityIndicator size="small" color="#7A6532" />
                  <Text className="text-sm font-poppins-medium text-[#5C5346] mt-2">
                    Loading file...
                  </Text>
                </View>
              )}
            </View>
          ) : (
            <View className="w-full py-10 px-4 rounded-2xl bg-[#F3EFE4] border border-[#E6E0D4] items-center">
              <View className="w-12 h-12 rounded-full bg-[#EFE6C8] items-center justify-center mb-2.5">
                <Ionicons name="document-text" size={24} color="#7A6532" />
              </View>
              <Text className="text-sm font-poppins-bold text-[#1E1C1A] text-center">
                {document?.fileName}
              </Text>
              <Text className="text-sm font-poppins-regular text-[#7A756D] text-center mt-1">
                Verified on file.
              </Text>
            </View>
          )}

          <View className="flex-row items-center justify-between mt-4 pt-3 border-t border-[#ECE6DA]">
            <Text className="text-sm font-poppins-medium text-[#7A756D]">
              Status
            </Text>
            <View className="bg-[#EFE6C8] px-3 py-1 rounded-full">
              <Text className="text-xs font-poppins-semibold text-[#7A6532]">
                {document?.isVerified ? 'Verified' : 'Pending'}
              </Text>
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
