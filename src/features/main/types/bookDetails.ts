import type { MainTab } from '../components/bottomNavigation';
import type { BookItem } from '../components/books';
import type { SidebarRoute } from '../components/sideBar';

export type ReportCategory =
  | 'book'
  | 'account'
  | 'app'
  | 'user_interface'
  | 'suggestion'
  | 'other';

export interface BookReportPayload {
  category: ReportCategory;
  description: string;
  bookId: string | null;
  accountId: string | null;
}

export interface DetailedBookItem extends BookItem {
  yearPublished?: string;
  languages?: string;
  translator?: string;
  synopsis?: string;
  tags?: string[];
  status?: string;
  readCount?: number;
}

export interface ReadableBookItem extends DetailedBookItem {
  pdfUrl?: string;
  pageCount?: number;
}

export interface BookDetailsProps {
  book: DetailedBookItem;
  onBack?: () => void;
  onSignOut?: () => void;
  onNavigateToSearch?: () => void;
  onNavigateTab?: (tab: MainTab) => void;
  onSelectBook?: (book: BookItem) => void;
  onExploreShelf?: (categoryName: string, books: BookItem[]) => void;
  onSidebarNavigate?: (route: SidebarRoute) => void;
  onOpenAi?: () => void;
  onReadOnline?: (book: ReadableBookItem) => void;
  onSelectCategory?: (categoryName: string, books: BookItem[]) => void;
}

export interface BookDetailsHeaderProps {
  category?: string;
  isSaved: boolean;
  onBack?: () => void;
  onToggleBookmark: () => void;
}

export interface BookDetailsHeroProps {
  book: ReadableBookItem;
  isSaved: boolean;
}

export interface BookDetailsMetadataProps {
  book: ReadableBookItem;
}

export interface BookDetailsActionsProps {
  isSaved: boolean;
  onRead: () => void;
  onReport: () => void;
  onToggleBookmark: () => void;
}

export interface BookDetailsAboutProps {
  synopsis: string;
  genreTags: string[];
  isExpanded: boolean;
  isLoading: boolean;
  onToggleExpanded: () => void;
}

export interface BookDetailsShelfProps {
  category?: string;
  books: BookItem[];
  onExplore?: () => void;
  onSelectBook?: (book: BookItem) => void;
}

export interface BookReportModalProps {
  visible: boolean;
  bookTitle: string;
  category: ReportCategory;
  description: string;
  isSubmitting: boolean;
  options: typeof BOOK_REPORT_OPTIONS;
  onClose: () => void;
  onDialogPress: () => void;
  onSelectCategory: (category: ReportCategory) => void;
  onChangeDescription: (description: string) => void;
  onSubmit: () => void;
}

export const BOOK_REPORT_OPTIONS: {
  label: string;
  value: ReportCategory;
}[] = [
  { label: 'Book Issue', value: 'book' },
  { label: 'Display / Reader', value: 'user_interface' },
  { label: 'Suggestion', value: 'suggestion' },
  { label: 'Other', value: 'other' },
];
