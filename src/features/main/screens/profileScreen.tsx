import React from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { TopNavigation } from '../components/topNavigation';
import { BottomNavigation } from '../components/bottomNavigation';
import {
  ProfileDocumentModal,
  ProfileDocuments,
  ProfileIdentity,
} from '../components/profile';
import { useProfile } from '../hooks/useProfile';
import type { ProfileScreenProps } from '../types/profile';

export function ProfileScreen(props: ProfileScreenProps) {
  const profileView = useProfile(props);
  const {
    closeDocument,
    confirmSignOut,
    firstLetter,
    handleImageError,
    handleImageLoadEnd,
    handleImageLoadStart,
    handleTabPress,
    imageLoadError,
    isImageLoading,
    isLoading,
    openDocument,
    profile,
    selectedDocument,
  } = profileView;
  const { onNavigateToSearch, onOpenSettings, onSignOut } = props;

  return (
    <View className="flex-1 bg-[#FAF9F5]">
      <StatusBar style="dark" />
      <TopNavigation
        onSignOut={onSignOut}
        onSearchBarPress={onNavigateToSearch}
        showSearchBar={false}
        showMenuButton={false}
        showFilterPills={false}
      />

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#7A6532" />
          <Text className="text-xs font-poppins-medium text-[#7A756D] mt-3">
            Loading student profile...
          </Text>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 110 }}
        >
          <ProfileIdentity profile={profile} firstLetter={firstLetter} />
          <ProfileDocuments
            documents={profile.documents}
            onOpenDocument={openDocument}
          />

          <View className="px-5 mt-6 gap-3">
            <TouchableOpacity
              onPress={onOpenSettings}
              activeOpacity={0.85}
              className="w-full h-12 rounded-2xl bg-[#1E1C1A] flex-row items-center justify-center"
            >
              <Ionicons name="settings-outline" size={18} color="#D4AF37" />
              <Text className="text-xs font-poppins-semibold text-white ml-2">
                Go to profile Settings
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={confirmSignOut}
              activeOpacity={0.85}
              className="w-full h-12 rounded-2xl bg-[#FAF9F5] border border-[#E6D5D2] flex-row items-center justify-center"
            >
              <Ionicons name="log-out-outline" size={16} color="#C83E37" />
              <Text className="text-xs font-poppins-semibold text-[#C83E37] ml-2">
                Sign Out
              </Text>
            </TouchableOpacity>

            <Text className="text-sm font-poppins-regular text-[#8C867E] text-center mt-3">
              Version: v1.2.0-release
            </Text>
          </View>
        </ScrollView>
      )}

      <ProfileDocumentModal
        document={selectedDocument}
        isImageLoading={isImageLoading}
        imageLoadError={imageLoadError}
        onClose={closeDocument}
        onImageLoadStart={handleImageLoadStart}
        onImageLoadEnd={handleImageLoadEnd}
        onImageError={handleImageError}
      />

      <BottomNavigation
        activeTab="Profile"
        onTabPress={handleTabPress}
        showFloatingButton={false}
      />
    </View>
  );
}
