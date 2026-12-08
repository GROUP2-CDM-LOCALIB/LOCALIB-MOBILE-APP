import type { MainTab } from '../components/bottomNavigation';
import type { BookItem } from '../components/books';
import type { ReadableBookItem } from './bookDetails';
import type { SidebarRoute } from '../components/sideBar';

export interface ActiveReadingItem extends ReadableBookItem {
  currentPage: number;
  totalPages?: number;
  progressPercent: number;
  lastReadAt: number;
}

export interface ReadTabScreenProps {
  onSignOut?: () => void;
  onSidebarNavigate?: (route: SidebarRoute) => void;
  onNavigateToSearch?: () => void;
  onNavigateTab?: (tab: MainTab) => void;
  onContinueReading?: (book: ReadableBookItem) => void;
  onSelectBookDetails?: (book: BookItem) => void;
  onBrowseSaved?: () => void;
  onOpenAi?: () => void;
}

export interface ReadingHistorySectionProps {
  readingList: ActiveReadingItem[];
  latestBook?: ActiveReadingItem;
  earlierBooks: ActiveReadingItem[];
  onClearHistory: () => void;
  onDeleteHistoryItem: (item: ActiveReadingItem) => void;
  onContinueReading?: (book: ReadableBookItem) => void;
  onSelectBookDetails?: (book: BookItem) => void;
  onExploreLibrary: () => void;
}

export interface SavedQueueSectionProps {
  books: ReadableBookItem[];
  onBrowseSaved?: () => void;
  onSelectBookDetails?: (book: BookItem) => void;
}
