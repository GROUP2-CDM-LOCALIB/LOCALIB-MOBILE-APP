import { useCallback, useEffect, useState } from 'react';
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
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    getDashboardDataApi()
      .then((data) => {
        if (isMounted) setDashboardData(data);
      })
      .catch((error: unknown) => {
        console.error('Failed to load books from API:', error);
        if (isMounted) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : 'Could not connect to Localib server.'
          );
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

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
    handleSelectBook,
    handleSelectCategory,
    handleTabPress,
    isLoading,
    savedBooks: dashboardData.savedBooks,
    setActiveFilterTab,
    topReadBooks: dashboardData.topReadBooks,
  };
}
