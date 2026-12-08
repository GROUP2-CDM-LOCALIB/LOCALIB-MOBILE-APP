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

function getShelfSearchMatches(
  categories: SearchCategoryQuickItem[],
  query: string
): BookItem[] {
  const normalizedQuery = query.trim().toLowerCase();
  const matchingBooks = categories.flatMap((category) => {
    const matchesCategory = category.name
      .toLowerCase()
      .includes(normalizedQuery);
    return category.books.filter(
      (book) =>
        matchesCategory ||
        [
          book.title,
          book.author,
          book.category,
          book.readCount,
          book.yearPublished,
        ].some(
          (value) =>
            value !== undefined &&
            String(value).toLowerCase().includes(normalizedQuery)
        )
    );
  });

  return Array.from(
    new Map(matchingBooks.map((book) => [book.id, book])).values()
  );
}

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
      const shelfMatches = getShelfSearchMatches(categories, finalQuery);
      setSearchResults(
        Array.from(
          new Map(
            [...shelfMatches, ...results].map((book) => [book.id, book])
          ).values()
        )
      );
    } catch (error) {
      console.error('Search request failed; using cached shelf results:', error);
      setSearchResults(getShelfSearchMatches(categories, finalQuery));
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
