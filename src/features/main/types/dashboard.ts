import type { MainTab } from '../components/bottomNavigation';
import type { BookItem } from '../components/books';
import type { SidebarRoute } from '../components/sideBar';

export interface CuratedBookItem extends BookItem {
  readCount?: number;
}

export interface DashboardCategory {
  id: string;
  name: string;
  books: CuratedBookItem[];
}

export interface DashboardData {
  categories: DashboardCategory[];
  topReadBooks: CuratedBookItem[];
  savedBooks: CuratedBookItem[];
}

export interface DashboardScreenProps {
  onSignOut?: () => void;
  onNavigateToSearch?: () => void;
  onNavigateTab?: (tab: MainTab) => void;
  onSelectCategory?: (categoryName: string, books: BookItem[]) => void;
  onSelectBook?: (book: BookItem) => void;
  onOpenAi?: () => void;
  onSidebarNavigate?: (route: SidebarRoute) => void;
}

export interface DashboardSavedBooksProps {
  books: CuratedBookItem[];
  onBrowseMore?: () => void;
  onSelectBook?: (book: BookItem) => void;
}

export interface DashboardFeaturedBooksProps {
  books: CuratedBookItem[];
  onSelectBook?: (book: BookItem) => void;
}

export interface DashboardCategoriesProps {
  categories: DashboardCategory[];
  onSelectCategory?: (category: DashboardCategory) => void;
  onSelectBook?: (book: BookItem) => void;
}

export interface DashboardErrorProps {
  message: string;
}
