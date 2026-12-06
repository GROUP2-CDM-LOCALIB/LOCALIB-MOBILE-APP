import React from 'react';
import { ScrollView, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { BottomNavigation } from '../components/bottomNavigation';
import {
  DashboardCategories,
  DashboardErrorState,
  DashboardFeaturedBooks,
  DashboardLoadingState,
  DashboardSavedBooks,
} from '../components/dashboard';
import { TopNavigation } from '../components/topNavigation';
import { useDashboard } from '../hooks/useDashboard';
import type { DashboardScreenProps } from '../types/dashboard';

export function DashboardScreen(props: DashboardScreenProps) {
  const view = useDashboard(props);
  const {
    activeFilterTab,
    categories,
    errorMessage,
    handleBrowseSavedBooks,
    handleSelectBook,
    handleSelectCategory,
    handleTabPress,
    isLoading,
    savedBooks,
    setActiveFilterTab,
    topReadBooks,
  } = view;
  const {
    onSignOut,
    onNavigateToSearch,
    onSelectCategory,
    onOpenAi,
    onSidebarNavigate,
  } = props;

  return (
    <View className="flex-1 bg-[#FAF9F5]">
      <StatusBar style="dark" />
      <TopNavigation
        onSignOut={onSignOut}
        onSearchBarPress={onNavigateToSearch}
        activeTab={activeFilterTab}
        onSelectTab={setActiveFilterTab}
        onSidebarNavigate={onSidebarNavigate}
        onSelectCategory={onSelectCategory}
      />

      {isLoading ? (
        <DashboardLoadingState />
      ) : errorMessage ? (
        <DashboardErrorState message={errorMessage} />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 95 }}
        >
          <DashboardSavedBooks
            books={savedBooks}
            onBrowseMore={handleBrowseSavedBooks}
            onSelectBook={handleSelectBook}
          />
          <DashboardFeaturedBooks
            books={topReadBooks}
            onSelectBook={handleSelectBook}
          />
          <DashboardCategories
            categories={categories}
            onSelectCategory={handleSelectCategory}
            onSelectBook={handleSelectBook}
          />
        </ScrollView>
      )}

      <BottomNavigation
        activeTab="Explore"
        onTabPress={handleTabPress}
        onAiPress={onOpenAi}
      />
    </View>
  );
}
