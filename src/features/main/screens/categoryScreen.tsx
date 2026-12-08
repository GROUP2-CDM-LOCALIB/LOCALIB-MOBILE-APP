import React from 'react';
import { ScrollView, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { BottomNavigation } from '../components/bottomNavigation';
import {
  CategoryBookGrid,
  CategoryHeader,
  CategorySortBar,
} from '../components/category';
import { TopNavigation } from '../components/topNavigation';
import { useCategoryScreen } from '../hooks/useCategoryScreen';
import type { CategoryScreenProps } from '../types/category';

export function CategoryScreen({
  categoryName,
  books,
  onBack,
  onSignOut,
  onNavigateToSearch,
  onNavigateTab,
  onSelectBook,
  onOpenAi,
  onSidebarNavigate,
  onSelectCategory,
}: CategoryScreenProps) {
  const {
    displayedBooks,
    handleTabPress, 
    selectedFilter,
    setSelectedFilter,
    activeRoute,
  } = useCategoryScreen({
    books,
    categoryName,
    onNavigateTab,
  });

  return (
    <View className="flex-1 bg-[#FAF9F5]">
      <StatusBar style="dark" />
      <TopNavigation
        onSignOut={onSignOut}
        onSearchBarPress={onNavigateToSearch}
        activeRoute={activeRoute}
        activeCategoryName={categoryName}
        onSidebarNavigate={onSidebarNavigate}
        onSelectCategory={onSelectCategory}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        <CategoryHeader
          categoryName={categoryName}
          bookCount={displayedBooks.length}
          onBack={onBack}
        />
        <CategorySortBar
          selectedFilter={selectedFilter}
          onSelectFilter={setSelectedFilter}
        />
        <CategoryBookGrid
          books={displayedBooks}
          selectedFilter={selectedFilter}
          onSelectBook={onSelectBook}
        />
      </ScrollView>

      <BottomNavigation
        activeTab="Explore"
        onTabPress={handleTabPress}
        onAiPress={onOpenAi}
      />
    </View>
  );
}
