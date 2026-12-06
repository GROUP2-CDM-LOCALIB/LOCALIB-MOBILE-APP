import type { MainTab } from '../components/bottomNavigation';
import type { BookItem } from '../components/books';
import type { ReadableBookItem } from './bookDetails';

export interface ActiveReadingItem extends ReadableBookItem {
  currentPage: number;
  totalPages?: number;
  progressPercent: number;
  lastReadAt: number;
}

export interface ReadTabScreenProps {
  onSignOut?: () => void;
  onNavigateToSearch?: () => void;
  onNavigateTab?: (tab: MainTab) => void;
  onContinueReading?: (book: ReadableBookItem) => void;
  onSelectBookDetails?: (book: BookItem) => void;
  onBrowseSaved?: (books: BookItem[]) => void;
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
  onBrowseSaved?: (books: BookItem[]) => void;
  onSelectBookDetails?: (book: BookItem) => void;
}
