import React from 'react';
import { ScrollView, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { TopNavigation } from '../components/topNavigation';
import { BottomNavigation } from '../components/bottomNavigation';
import { SearchDiscovery, SearchResults } from '../components/search';
import { useSearchScreen } from '../hooks/useSearchScreen';
import type { SearchScreenProps } from '../types/search';

export function SearchScreen({
  onSignOut,
  onSelectBook,
  onSelectCategory,
  onNavigateTab,
  onOpenAi,
  onSidebarNavigate,
}: SearchScreenProps) {
  const {
    categories,
    handleClearSearch,
    handleDeleteSearchTerm,
    handleSearchSubmit,
    handleSelectCategory,
    handleTabPress,
    handleWipeAllHistory,
    hasSearched,
    inputText,
    isLoadingShelves,
    isSearching,
    recentSearches,
    searchResults,
    setInputText,
    submittedQuery,
  } = useSearchScreen({ onNavigateTab, onSelectCategory });

  return (
    <View className="flex-1 bg-[#FAF9F5]">
      <StatusBar style="dark" />
      <TopNavigation
        onSignOut={onSignOut}
        isSearchInput
        searchValue={inputText}
        onChangeSearch={setInputText}
        onSubmitSearch={handleSearchSubmit}
        onClearSearch={handleClearSearch}
        showFilterPills={false}
        onSidebarNavigate={onSidebarNavigate}
        onSelectCategory={onSelectCategory}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 105 }}
      >
        {hasSearched ? (
          <SearchResults
            query={submittedQuery}
            results={searchResults}
            isSearching={isSearching}
            onSelectBook={onSelectBook}
            onClear={handleClearSearch}
          />
        ) : (
          <SearchDiscovery
            categories={categories}
            isLoading={isLoadingShelves}
            recentSearches={recentSearches}
            onClearHistory={handleWipeAllHistory}
            onDeleteSearch={handleDeleteSearchTerm}
            onSearch={handleSearchSubmit}
            onSelectCategory={handleSelectCategory}
          />
        )}
      </ScrollView>

      <BottomNavigation
        activeTab="Search"
        onTabPress={handleTabPress}
        onAiPress={onOpenAi}
      />
    </View>
  );
}
