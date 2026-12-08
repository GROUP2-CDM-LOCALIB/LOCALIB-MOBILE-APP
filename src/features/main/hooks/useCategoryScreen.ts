import { useMemo, useState } from 'react';
import type { MainTab } from '../components/bottomNavigation';
import type { SidebarRoute } from '../components/sideBar';
import type { CategoryScreenProps, CategorySortFilter } from '../types/category';

export function useCategoryScreen({
  books,
  categoryName,
  onNavigateTab,
}: Pick<
  CategoryScreenProps,
  'books' | 'categoryName' | 'onNavigateTab'
>) { 
  const [selectedFilter, setSelectedFilter] =
    useState<CategorySortFilter>('A-Z');

  const displayedBooks = useMemo(() => {
    const list = [...books];

    if (selectedFilter === 'saved') {
      return list.filter((book) => book.isSaved);
    }

    if (selectedFilter === 'author') {
      return list.sort((left, right) => left.author.localeCompare(right.author));
    }

    return list.sort((left, right) => left.title.localeCompare(right.title));
  }, [books, selectedFilter]);

  function handleTabPress(tab: MainTab) {
    onNavigateTab?.(tab);
  }

  const activeRoute: SidebarRoute =
    categoryName.trim().toLowerCase() === 'saved books'
      ? 'saved'
      : 'dashboard';
  return {
    displayedBooks,
    handleTabPress,
    selectedFilter,
    setSelectedFilter,
    activeRoute,
  };
}
