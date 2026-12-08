import React from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { BottomNavigation } from '../components/bottomNavigation';
import {
  ReadingHistorySection,
  SavedQueueSection,
} from '../components/currentRead';
import { TopNavigation } from '../components/topNavigation';
import { useReadTabScreen } from '../hooks/useReadTabScreen';
import type { ReadTabScreenProps } from '../types/currentRead';

export function ReadTabScreen({
  onSignOut,
  onSidebarNavigate,
  onNavigateToSearch,
  onNavigateTab,
  onContinueReading,
  onSelectBookDetails,
  onBrowseSaved,
  onOpenAi,
}: ReadTabScreenProps) {
  const {
    earlierBooks,
    handleDeleteHistoryItem,
    handleExploreLibrary,
    handleTabPress,
    handleWipeAllHistory,
    isLoading,
    latestBook,
    readingList,
    upNextQueue,
  } = useReadTabScreen({ onNavigateTab });

  return (
    <View className="flex-1 bg-[#FAF9F5]">
      <StatusBar style="dark" />
      <TopNavigation
        onSignOut={onSignOut}
        onSidebarNavigate={onSidebarNavigate}
        onSearchBarPress={onNavigateToSearch}
        showFilterPills={false}
      />

      {isLoading ? (
        <View className="flex-1 items-center justify-center px-6">
          <ActivityIndicator size="large" color="#6E5C2E" />
          <Text className="text-sm font-poppins-medium text-[#5C5346] mt-3">
            Loading your reading desk...
          </Text>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 110 }}
        >
          <ReadingHistorySection
            readingList={readingList}
            latestBook={latestBook}
            earlierBooks={earlierBooks}
            onClearHistory={handleWipeAllHistory}
            onDeleteHistoryItem={handleDeleteHistoryItem}
            onContinueReading={onContinueReading}
            onSelectBookDetails={onSelectBookDetails}
            onExploreLibrary={handleExploreLibrary}
          />
          <SavedQueueSection
            books={upNextQueue}
            onBrowseSaved={onBrowseSaved}
            onSelectBookDetails={onSelectBookDetails}
          />
        </ScrollView>
      )}

      <BottomNavigation
        activeTab="Read"
        onTabPress={handleTabPress}
        onAiPress={onOpenAi}
      />
    </View>
  );
}
