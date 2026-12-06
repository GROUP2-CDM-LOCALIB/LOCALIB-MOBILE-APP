import type { MainTab } from '../components/bottomNavigation';
import type { BookItem } from '../components/books';
import type { SidebarRoute } from '../components/sideBar';

export type CategorySortFilter = 'A-Z' | 'author' | 'saved';

export interface CategoryScreenProps {
  categoryName: string;
  books: BookItem[];
  onBack?: () => void;
  onSignOut?: () => void;
  onNavigateToSearch?: () => void;
  onNavigateTab?: (tab: MainTab) => void;
  onSelectBook?: (book: BookItem) => void;
  onOpenAi?: () => void;
  onSidebarNavigate?: (route: SidebarRoute) => void;
  onSelectCategory?: (categoryName: string, books: BookItem[]) => void;
}

export interface CategoryHeaderProps {
  categoryName: string;
  bookCount: number;
  onBack?: () => void;
}

export interface CategorySortBarProps {
  selectedFilter: CategorySortFilter;
  onSelectFilter: (filter: CategorySortFilter) => void;
}

export interface CategoryBookGridProps {
  books: BookItem[];
  selectedFilter: CategorySortFilter;
  onSelectBook?: (book: BookItem) => void;
}
