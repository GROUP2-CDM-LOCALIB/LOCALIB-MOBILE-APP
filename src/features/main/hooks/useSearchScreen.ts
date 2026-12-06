import { useEffect, useState } from 'react';
import { Alert, Keyboard } from 'react-native';
import {
  deleteSearchHistoryTermApi,
  getSearchDiscoveryDataApi,
  searchBooksForScreenApi,
  wipeSearchHistoryApi,
} from '../api';
import type { MainTab } from '../components/bottomNavigation';
import type { BookItem } from '../components/books';
import type {
  SearchCategoryQuickItem,
  SearchScreenProps,
} from '../types/search';

export function useSearchScreen({
  onNavigateTab,
  onSelectCategory,
}: Pick<SearchScreenProps, 'onNavigateTab' | 'onSelectCategory'>) {
  const [inputText, setInputText] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<BookItem[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [categories, setCategories] = useState<SearchCategoryQuickItem[]>([]);
  const [isLoadingShelves, setIsLoadingShelves] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadInitialSearchData() {
      try {
        const data = await getSearchDiscoveryDataApi();
        if (!isMounted) return;
        setCategories(data.categories);
        setRecentSearches(data.recentSearches);
      } catch (error) {
        console.error('Failed to load search discovery data:', error);
      } finally {
        if (isMounted) setIsLoadingShelves(false);
      }
    }

    void loadInitialSearchData();
    return () => {
      isMounted = false;
    };
  }, []);

  async function handleSearchSubmit(customTerm?: string) {
    const finalQuery = (customTerm ?? inputText).trim();
    if (!finalQuery) return;

    if (customTerm) setInputText(customTerm);
    setSubmittedQuery(finalQuery);
    setHasSearched(true);
    setIsSearching(true);
    Keyboard.dismiss();
    setRecentSearches((previous) => [
      finalQuery,
      ...previous.filter(
        (term) => term.toLowerCase() !== finalQuery.toLowerCase()
      ),
    ]);

    try {
      const results = await searchBooksForScreenApi(finalQuery);
      setSearchResults(results);
    } catch (error) {
      console.error('Search request failed; using cached shelf results:', error);
      const query = finalQuery.toLowerCase();
      const fallbackResults = categories
        .flatMap((category) => category.books)
        .filter(
          (book) =>
            book.title.toLowerCase().includes(query) ||
            book.author.toLowerCase().includes(query) ||
            Boolean(book.category?.toLowerCase().includes(query))
        );
      setSearchResults(fallbackResults);
    } finally {
      setIsSearching(false);
    }
  }

  function handleClearSearch() {
    setInputText('');
    setSubmittedQuery('');
    setHasSearched(false);
    setSearchResults([]);
  }

  async function handleDeleteSearchTerm(termToRemove: string) {
    const previous = recentSearches;
    setRecentSearches((terms) => terms.filter((term) => term !== termToRemove));

    try {
      await deleteSearchHistoryTermApi(termToRemove);
    } catch (error) {
      console.error('Failed to delete search term:', error);
      setRecentSearches(previous);
      Alert.alert('Unable to Delete Search', 'Please try again.');
    }
  }

  function handleWipeAllHistory() {
    Alert.alert(
      'Clear Search History',
      'Remove all recent search terms from your history?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            const previous = recentSearches;
            setRecentSearches([]);
            try {
              await wipeSearchHistoryApi();
            } catch (error) {
              console.error('Failed to wipe search history:', error);
              setRecentSearches(previous);
              Alert.alert('Unable to Clear History', 'Please try again.');
            }
          },
        },
      ]
    );
  }

  function handleSelectCategory(category: SearchCategoryQuickItem) {
    if (onSelectCategory) {
      onSelectCategory(category.name, category.books);
      return;
    }
    void handleSearchSubmit(category.name);
  }

  function handleTabPress(tab: MainTab) {
    onNavigateTab?.(tab);
  }

  return {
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
  };
}
