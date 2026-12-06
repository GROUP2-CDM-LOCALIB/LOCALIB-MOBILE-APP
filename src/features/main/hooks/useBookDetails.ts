import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import {
  getBookDetailsData,
  getSameShelfBooksData,
  getStudentAccountId,
  submitBookReportApi,
  toggleSaveBookApi,
} from '../api';
import type { BookItem } from '../components/books';
import {
  BOOK_REPORT_OPTIONS,
  type BookDetailsProps,
  type ReadableBookItem,
  type ReportCategory,
} from '../types/bookDetails';
import type { SidebarRoute } from '../components/sideBar';

export function useBookDetails({
  book,
  onExploreShelf,
  onNavigateTab,
  onReadOnline,
  onSelectBook,
}: BookDetailsProps) {
  const bookId = String(book.id);
  const shelfKey = `${bookId}:${book.category || ''}`;
  const [bookData, setBookData] = useState<{
    bookId: string;
    book: ReadableBookItem;
  }>({ bookId, book });
  const [savedData, setSavedData] = useState({
    bookId,
    isSaved: Boolean(book.isSaved),
  });
  const [expandedBookId, setExpandedBookId] = useState<string | null>(null);
  const [detailsStatus, setDetailsStatus] = useState({
    bookId,
    isLoading: true,
  });
  const [shelfData, setShelfData] = useState<{
    shelfKey: string;
    books: BookItem[];
  }>({ shelfKey, books: [] });
  const [accountId, setAccountId] = useState<string | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportCategory, setReportCategory] = useState<ReportCategory>('book');
  const [reportDescription, setReportDescription] = useState('');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);

  useEffect(() => {
    let isMounted = true;

    getStudentAccountId()
      .then((resolvedId) => {
        if (isMounted && resolvedId) setAccountId(String(resolvedId));
      })
      .catch((error: unknown) => {
        console.error('Failed to load student account ID:', error);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const initialBook: ReadableBookItem = book;

    async function loadBookDetails() {
      try {
        const details = await getBookDetailsData(initialBook);
        if (!isMounted) return;

        setBookData({ bookId, book: details.book });
        setSavedData({ bookId, isSaved: details.isSaved });
      } catch (error: unknown) {
        console.error('Failed to load book details:', error);
      } finally {
        if (isMounted) setDetailsStatus({ bookId, isLoading: false });
      }
    }

    loadBookDetails();
    return () => {
      isMounted = false;
    };
  }, [book, bookId]);

  useEffect(() => {
    let isMounted = true;
    if (!book.category) {
      return () => {
        isMounted = false;
      };
    }

    getSameShelfBooksData(book.category, bookId)
      .then((books) => {
        if (isMounted) setShelfData({ shelfKey, books });
      })
      .catch((error: unknown) => {
        console.error('Failed to load companion books:', error);
      });

    return () => {
      isMounted = false;
    };
  }, [bookId, book.category, shelfKey]);

  const fullBook: ReadableBookItem =
    bookData.bookId === bookId ? bookData.book : book;
  const isSaved =
    savedData.bookId === bookId ? savedData.isSaved : Boolean(book.isSaved);
  const isExpanded = expandedBookId === bookId;
  const isLoadingDetails =
    detailsStatus.bookId !== bookId || detailsStatus.isLoading;
  const sameShelfBooks = useMemo(
    () => (shelfData.shelfKey === shelfKey ? shelfData.books : []),
    [shelfData, shelfKey]
  );

  const synopsisText = useMemo(
    () =>
      fullBook.synopsis ||
      fullBook.description ||
      `Explore "${fullBook.title}" by ${fullBook.author} in the Localib Digital Library Archive.`,
    [fullBook]
  );
  const genreTags = useMemo(
    () =>
      fullBook.tags && fullBook.tags.length > 0
        ? fullBook.tags
        : [fullBook.category || 'General Archive', 'Digital Edition'],
    [fullBook.category, fullBook.tags]
  );
  const activeRoute: SidebarRoute =
    book.category?.trim().toLowerCase() === 'saved books'
      ? 'saved'
      : 'dashboard';

  const handleToggleBookmark = useCallback(async () => {
    const previousState = isSaved;
    setSavedData({ bookId, isSaved: !previousState });
    try {
      await toggleSaveBookApi(fullBook.id, previousState);
    } catch (error: unknown) {
      setSavedData({ bookId, isSaved: previousState });
      console.error('Failed to update bookmark:', error);
    }
  }, [bookId, fullBook.id, isSaved]);

  const handleSubmitReport = useCallback(async () => {
    const cleanDescription = reportDescription.trim();
    if (!cleanDescription) {
      Alert.alert(
        'Missing Details',
        'Please describe the issue with this book (1–500 characters).'
      );
      return;
    }

    try {
      setIsSubmittingReport(true);
      await submitBookReportApi({
        category: reportCategory,
        description: cleanDescription.slice(0, 500),
        bookId: fullBook.id ? String(fullBook.id) : null,
        accountId,
      });
      setReportDescription('');
      setReportCategory('book');
      setShowReportModal(false);
      Alert.alert(
        'Report Submitted',
        'Thank you. Your report has been sent to the library admins.'
      );
    } catch (error: unknown) {
      Alert.alert(
        'Report Failed',
        error instanceof Error
          ? error.message
          : 'Could not submit your report. Please try again.'
      );
    } finally {
      setIsSubmittingReport(false);
    }
  }, [accountId, fullBook.id, reportCategory, reportDescription]);

  const handleExploreShelf = useCallback(() => {
    if (fullBook.category) onExploreShelf?.(fullBook.category, sameShelfBooks);
  }, [fullBook.category, onExploreShelf, sameShelfBooks]);

  const handleToggleExpanded = useCallback(() => {
    setExpandedBookId((previous) => (previous === bookId ? null : bookId));
  }, [bookId]);

  const handleOpenReport = useCallback(() => {
    setShowReportModal(true);
  }, []);

  const handleCloseReport = useCallback(() => {
    setShowReportModal(false);
  }, []);

  const handleReadOnline = useCallback(() => {
    onReadOnline?.(fullBook);
  }, [fullBook, onReadOnline]);

  const handleTabPress = useCallback(
    (tab: Parameters<NonNullable<BookDetailsProps['onNavigateTab']>>[0]) => {
      onNavigateTab?.(tab);
    },
    [onNavigateTab]
  );

  const handleReportDialogPress = useCallback(() => {}, []);

  return {
    activeRoute,
    book: fullBook,
    bookReportOptions: BOOK_REPORT_OPTIONS,
    genreTags,
    handleExploreShelf,
    handleCloseReport,
    handleReadOnline,
    handleOpenReport,
    handleReportDialogPress,
    handleSubmitReport,
    handleTabPress,
    handleToggleBookmark,
    handleToggleExpanded,
    isExpanded,
    isLoadingDetails,
    isSaved,
    isSubmittingReport,
    onSelectBook,
    reportCategory,
    reportDescription,
    sameShelfBooks,
    setReportCategory,
    setReportDescription,
    showReportModal,
    synopsisText,
  };
}
