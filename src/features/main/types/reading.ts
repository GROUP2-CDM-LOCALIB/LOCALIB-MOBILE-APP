import type { ReadableBookItem } from './bookDetails';

export interface ReadingScreenProps {
  book: ReadableBookItem;
  onBack?: () => void;
}

export interface PageBookmark {
  page: number;
  note: string;
  createdAt: string;
}

export interface ReadingProgress {
  currentPage: number;
  totalPages?: number | null;
  updatedAt: number;
}

export interface PdfViewerHandle {
  jumpToPage: (page: number) => void;
}

export interface PdfViewerProps {
  pdfBase64: string;
  warmTint: boolean;
  onMessage: (message: string) => void;
}

export interface ReaderHeaderProps {
  book: ReadableBookItem;
  totalPages?: number;
  isBookmarked: boolean;
  bookmarkCount: number;
  onBack?: () => void;
  onOpenBookmarks: () => void;
  onEnterFocus: () => void;
}

export interface ReaderFocusExitProps {
  onExitFocus: () => void;
}

export interface ReaderControlsProps {
  currentPage: number;
  totalPages?: number;
  warmTint: boolean;
  onOpenJump: () => void;
  onToggleWarmTint: () => void;
  onReload: () => void;
}

export interface JumpPageModalProps {
  visible: boolean;
  pageInput: string;
  totalPages?: number;
  onChangePage: (value: string) => void;
  onClose: () => void;
  onSubmit: () => void;
}

export interface PageBookmarksModalProps {
  visible: boolean;
  currentPage: number;
  currentPageBookmarked: boolean;
  bookmarks: PageBookmark[];
  note: string;
  isSaving: boolean;
  onChangeNote: (value: string) => void;
  onClose: () => void;
  onSave: () => void;
  onSelect: (page: number) => void;
  onRemove: (page: number) => void;
}
