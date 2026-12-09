import { useEffect, useRef, useState } from 'react';
import { Alert, Linking } from 'react-native';
import {
  downloadBookPdfApi,
  getReaderPdfUrl,
  getStoredPageBookmarks,
  getStoredReadingProgress,
  recordBookReadHistory,
  saveBookBookmarkApi,
  saveStoredPageBookmarks,
  saveStoredReadingProgress,
} from '../api';
import type { ReadableBookItem } from '../types/bookDetails';
import type { PageBookmark, PdfViewerHandle } from '../types/reading';

export function useReadingScreen(book: ReadableBookItem) {
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [warmTint, setWarmTint] = useState(false);
  const [fetchedPdfUrl, setFetchedPdfUrl] = useState<string | null>(
    book.pdfUrl || null
  );
  const [pdfBase64, setPdfBase64] = useState<string | null>(null);
  const [isFetchingUrl, setIsFetchingUrl] = useState(true);
  const [hasPdfLoadError, setHasPdfLoadError] = useState(false);
  const [isPdfReady, setIsPdfReady] = useState(false);
  const [webKey, setWebKey] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState<number | undefined>(
    book.pageCount
  );
  const [showJumpModal, setShowJumpModal] = useState(false);
  const [pageInput, setPageInput] = useState('1');
  const [showBookmarksModal, setShowBookmarksModal] = useState(false);
  const [pageBookmarks, setPageBookmarks] = useState<PageBookmark[]>([]);
  const [isSavingBookmark, setIsSavingBookmark] = useState(false);
  const [bookmarkNoteInput, setBookmarkNoteInput] = useState('');
  const pdfViewerRef = useRef<PdfViewerHandle>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadBookmarks() {
      try {
        const bookmarks = await getStoredPageBookmarks(book.id);
        if (isMounted) setPageBookmarks(bookmarks);
      } catch (error) {
        console.error('Failed to load page bookmarks:', error);
        if (isMounted) setPageBookmarks([]);
      }
    }

    void loadBookmarks();
    return () => {
      isMounted = false;
    };
  }, [book.id]);

  useEffect(() => {
    let isMounted = true;

    async function loadReadableBook() {
      setIsFetchingUrl(true);
      setHasPdfLoadError(false);
      setPdfBase64(null);
      setIsPdfReady(false);

      try {
        const url = await getReaderPdfUrl(book.id, book.pdfUrl);
        if (!isMounted) return;
        setFetchedPdfUrl(url);
        if (!url) return;

        const base64 = await downloadBookPdfApi(url);
        if (!isMounted) return;
        setPdfBase64(base64);
        try {
          await recordBookReadHistory(book.id);
        } catch (error) {
          console.error('Failed to record book read history:', error);
        }
        try {
          const progress = await getStoredReadingProgress(book.id);
          await saveStoredReadingProgress(book.id, {
            currentPage: progress?.currentPage || 1,
            totalPages: progress?.totalPages ?? book.pageCount ?? null,
            updatedAt: Date.now(),
          });
        } catch (error) {
          console.error('Failed to update last-read time:', error);
        }
      } catch {
        if (isMounted) setHasPdfLoadError(true);
      } finally {
        if (isMounted) setIsFetchingUrl(false);
      }
    }

    void loadReadableBook();
    return () => {
      isMounted = false;
    };
  }, [book.id, book.pageCount, book.pdfUrl, webKey]);

  useEffect(() => {
    if (!isPdfReady || currentPage < 1) return;

    void saveStoredReadingProgress(book.id, {
      currentPage,
      totalPages: totalPages || book.pageCount || null,
      updatedAt: Date.now(),
    }).catch((error: unknown) => {
      console.error('Failed to save reading progress:', error);
    });
  }, [book.id, book.pageCount, currentPage, isPdfReady, totalPages]);

  function jumpToPdfPage(pageNumber: number) {
    const maxPage = totalPages || 9999;
    const page = Math.min(Math.max(1, pageNumber), maxPage);
    setCurrentPage(page);
    pdfViewerRef.current?.jumpToPage(page);
  }

  function handleJumpSubmit() {
    const page = Number.parseInt(pageInput, 10);
    if (!Number.isInteger(page) || page < 1) {
      Alert.alert('Invalid Page', 'Please enter a valid page number.');
      return;
    }
    if (totalPages && page > totalPages) {
      Alert.alert(
        'Out of Range',
        `This book has ${totalPages} pages. Jumping to page ${totalPages}.`
      );
    }
    jumpToPdfPage(page);
    setShowJumpModal(false);
  }

  async function handlePdfMessage(message: string) {
    try {
      const parsed: unknown = JSON.parse(message);
      if (!parsed || typeof parsed !== 'object' || !('type' in parsed)) return;

      if (parsed.type === 'LOADED') {
        setIsPdfReady(true);
        if ('totalPages' in parsed && typeof parsed.totalPages === 'number') {
          setTotalPages(parsed.totalPages);
        }

        try {
          const progress = await getStoredReadingProgress(book.id);
          if (progress && progress.currentPage > 1) {
            jumpToPdfPage(progress.currentPage);
          }
        } catch (error) {
          console.error('Failed to load reading progress:', error);
        }
      } else if (parsed.type === 'PAGE_CHANGED') {
        if ('page' in parsed && typeof parsed.page === 'number') {
          setCurrentPage(parsed.page);
        }
        if ('totalPages' in parsed && typeof parsed.totalPages === 'number') {
          setTotalPages(parsed.totalPages);
        }
      } else if (parsed.type === 'ERROR') {
        setIsPdfReady(true);
        if ('message' in parsed && typeof parsed.message === 'string') {
          console.error('PDF viewer failed to render:', parsed.message);
        }
      }
    } catch (error) {
      console.error('Failed to process PDF viewer message:', error);
    }
  }

  async function handleSaveCurrentPageBookmark() {
    const cleanNote =
      bookmarkNoteInput.trim() || `Page ${currentPage} Bookmark`;
    const previous = pageBookmarks;
    const next = [
      {
        page: currentPage,
        note: cleanNote,
        createdAt: new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        }),
      },
      ...pageBookmarks.filter((bookmark) => bookmark.page !== currentPage),
    ].sort((a, b) => a.page - b.page);
    const coverUrl =
      typeof book.cover === 'object' && book.cover && 'uri' in book.cover
        ? String(book.cover.uri || '')
        : '';

    setPageBookmarks(next);
    setBookmarkNoteInput('');
    setIsSavingBookmark(true);

    try {
      await saveBookBookmarkApi(book.id, {
        page: currentPage,
        note: cleanNote,
        bookTitle: book.title,
        coverUrl,
      });
    } catch (error) {
      setPageBookmarks(previous);
      Alert.alert(
        'Bookmark Not Saved',
        error instanceof Error ? error.message : 'Could not save bookmark to server.'
      );
      setIsSavingBookmark(false);
      return;
    }

    try {
      await saveStoredPageBookmarks(book.id, next);
    } catch (error) {
      console.error('Failed to persist page bookmark:', error);
      Alert.alert(
        'Bookmark Saved Online',
        'The bookmark was saved online but could not be saved on this device.'
      );
    } finally {
      setIsSavingBookmark(false);
    }
  }

  async function handleRemovePageBookmark(pageNumber: number) {
    const previous = pageBookmarks;
    const next = previous.filter((bookmark) => bookmark.page !== pageNumber);
    setPageBookmarks(next);

    try {
      await saveStoredPageBookmarks(book.id, next);
    } catch (error) {
      setPageBookmarks(previous);
      console.error('Failed to remove page bookmark:', error);
      Alert.alert(
        'Bookmark Not Removed',
        'Could not update saved bookmarks on this device.'
      );
    }
  }

  async function openExternalPdf() {
    if (!fetchedPdfUrl) return;
    try {
      await Linking.openURL(fetchedPdfUrl);
    } catch (error) {
      console.error('Failed to open PDF externally:', error);
      Alert.alert('Unable to Open PDF', 'Could not open this PDF in another app.');
    }
  }

  function openJumpModal() {
    setPageInput(String(currentPage));
    setShowJumpModal(true);
  }

  function closeJumpModal() {
    setShowJumpModal(false);
  }

  function openBookmarksModal() {
    setShowBookmarksModal(true);
  }

  function closeBookmarksModal() {
    setShowBookmarksModal(false);
  }

  function selectBookmark(pageNumber: number) {
    setShowBookmarksModal(false);
    jumpToPdfPage(pageNumber);
  }

  function reloadPdf() {
    setHasPdfLoadError(false);
    setIsPdfReady(false);
    setWebKey((key) => key + 1);
  }

  function toggleWarmTint() {
    setWarmTint((current) => !current);
  }

  return {
    bookmarkNoteInput,
    currentPage,
    closeBookmarksModal,
    closeJumpModal,
    enterFocusMode: () => setIsFocusMode(true),
    exitFocusMode: () => setIsFocusMode(false),
    fetchedPdfUrl,
    hasPdfLoadError,
    handleJumpSubmit,
    handlePdfMessage,
    handleRemovePageBookmark,
    handleSaveCurrentPageBookmark,
    isCurrentPageBookmarked: pageBookmarks.some(
      (bookmark) => bookmark.page === currentPage
    ),
    isFetchingUrl,
    isFocusMode,
    isPdfReady,
    isSavingBookmark,
    openBookmarksModal,
    openExternalPdf,
    openJumpModal,
    pageBookmarks,
    pageInput,
    pdfBase64,
    pdfViewerRef,
    setBookmarkNoteInput,
    setPageInput,
    selectBookmark,
    reloadPdf,
    showBookmarksModal,
    showJumpModal,
    totalPages,
    warmTint,
    toggleWarmTint,
    webKey,
  };
}
