import type { MainTab } from '../components/bottomNavigation';
import type { BookItem } from '../components/books';
import type { SidebarRoute } from '../components/sideBar';

export interface SearchScreenProps {
  onSignOut?: () => void;
  onSelectBook?: (book: BookItem) => void;
  onSelectCategory?: (categoryName: string, books: BookItem[]) => void;
  onNavigateTab?: (tab: MainTab) => void;
  onOpenAi?: () => void;
  onSidebarNavigate?: (route: SidebarRoute) => void;
}

export interface SearchCategoryQuickItem {
  id: string;
  name: string;
  books: BookItem[];
}

export interface SearchDiscoveryData {
  categories: SearchCategoryQuickItem[];
  recentSearches: string[];
}

export interface SearchDiscoveryProps {
  categories: SearchCategoryQuickItem[];
  isLoading: boolean;
  recentSearches: string[];
  onClearHistory: () => void;
  onDeleteSearch: (term: string) => void;
  onSearch: (term: string) => void;
  onSelectCategory: (category: SearchCategoryQuickItem) => void;
}

export interface SearchResultsProps {
  isSearching: boolean;
  query: string;
  results: BookItem[];
  onClear: () => void;
  onSelectBook?: (book: BookItem) => void;
}
