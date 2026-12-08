import React from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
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
    handleRefresh,
    handleSelectBook,
    handleSelectCategory,
    handleTabPress,
    hasLoaded,
    isLoading,
    isRefreshing,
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
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingBottom: 95,
            flexGrow: errorMessage && !hasLoaded ? 1 : undefined,
          }}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor="#6E5C2E"
              colors={['#6E5C2E']}
              progressBackgroundColor="#FAF9F5"
            />
          }
        >
          {errorMessage && !hasLoaded ? (
            <DashboardErrorState message={errorMessage} />
          ) : (
            <>
              {errorMessage ? (
                <View className="mx-5 mt-4 rounded-xl bg-[#F4E8E5] px-4 py-3">
                  <Text className="text-xs font-poppins-medium text-[#7A3F35]">
                    Refresh failed: {errorMessage}
                  </Text>
                </View>
              ) : null}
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
            </>
          )}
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
