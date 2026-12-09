import { useCallback, useEffect, useRef, useState } from 'react';
import { getDashboardDataApi } from '../api';
import type { MainTab } from '../components/bottomNavigation';
import type { BookItem } from '../components/books';
import type {
  DashboardCategory,
  DashboardData,
  DashboardScreenProps,
} from '../types/dashboard';

const EMPTY_DASHBOARD: DashboardData = {
  categories: [],
  topReadBooks: [],
  savedBooks: [],
};

export function useDashboard({
  onNavigateTab,
  onSelectBook,
  onSelectCategory,
}: DashboardScreenProps) {
  const [activeFilterTab, setActiveFilterTab] = useState('All Shelves');
  const [dashboardData, setDashboardData] =
    useState<DashboardData>(EMPTY_DASHBOARD);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isMounted = useRef(true);

  const loadDashboard = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) {
      setIsRefreshing(true);
    }

    try {
      const data = await getDashboardDataApi(forceRefresh);
      if (isMounted.current) {
        setDashboardData(data);
        setHasLoaded(true);
      }
    } catch (error: unknown) {
      console.error('Failed to load books from API:', error);
      if (isMounted.current) {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : 'Could not connect to Localib server.'
        );
      }
    } finally {
      if (isMounted.current) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, []);

  const handleRefresh = useCallback(() => {
    setErrorMessage(null);
    void loadDashboard(true);
  }, [loadDashboard]);

  useEffect(() => {
    isMounted.current = true;
    // The initial load does not update state until the API request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadDashboard();

    return () => {
      isMounted.current = false;
    };
  }, [loadDashboard]);

  const handleBrowseSavedBooks = useCallback(() => {
    onSelectCategory?.('Saved Books', dashboardData.savedBooks);
  }, [dashboardData.savedBooks, onSelectCategory]);

  const handleSelectCategory = useCallback(
    (category: DashboardCategory) => {
      onSelectCategory?.(category.name, category.books);
    },
    [onSelectCategory]
  );

  const handleSelectBook = useCallback(
    (book: BookItem) => {
      onSelectBook?.(book);
    },
    [onSelectBook]
  );

  const handleTabPress = useCallback(
    (tab: MainTab) => {
      onNavigateTab?.(tab);
    },
    [onNavigateTab]
  );

  return {
    activeFilterTab,
    categories: dashboardData.categories,
    errorMessage,
    handleBrowseSavedBooks,
    handleRefresh,
    handleSelectBook,
    handleSelectCategory,
    handleTabPress,
    hasLoaded,
    isLoading,
    isRefreshing,
    savedBooks: dashboardData.savedBooks,
    setActiveFilterTab,
    topReadBooks: dashboardData.topReadBooks,
  };
}
