import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth } from '../../../lib/firebase';
import { DetailedBookItem } from './bookDetails';
import {
  deleteBookBookmarkApi,
  getBookBookmarksApi,
  getBookReadUrl,
  recordBookReadHistory,
  saveBookBookmarkApi,
} from '../api';

const BASE_URL = 'https://localib-rest-api.onrender.com';

export interface ReadableBookItem extends DetailedBookItem {
  pdfUrl?: string;
  pageCount?: number;
}

interface PageBookmark {
  page: number;
  note: string;
  createdAt: string;
}

interface ReadingScreenProps {
  book: ReadableBookItem;
  onBack?: () => void;
}

// Helper: Fetch PDF in React Native (bypasses WebView CORS) and convert to Base64
async function fetchPdfAsBase64(url: string): Promise<string> {
  const user = auth.currentUser;
  const token = user ? await user.getIdToken() : null;

  // Only attach Authorization header if pointing to our own backend
  const headers: Record<string, string> = {};
  if (token && url.startsWith(BASE_URL)) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(url, { headers });
  if (!response.ok) {
    throw new Error(`Failed to download PDF (${response.status})`);
  }

  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = reader.result as string;
      // Strip "data:application/pdf;base64," prefix so PDF.js gets pure Base64
      const base64 = dataUrl.split(',')[1];
      if (!base64) {
        reject(new Error('Empty PDF data'));
        return;
      }
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read PDF blob'));
    reader.readAsDataURL(blob);
  });
}

// Builds an interactive PDF.js viewer HTML using raw Base64 data (Zero CORS errors!)
function buildPdfJsHtml(pdfBase64: string, initialPage: number): string {
  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=3.0, user-scalable=yes" />
  <script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background-color: #F3F0E6;
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
      padding: 12px 10px 40px 10px;
    }
    #viewer {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
    }
    .page-wrapper {
      background: #FFFFFF;
      box-shadow: 0 2px 8px rgba(30, 28, 26, 0.08);
      border-radius: 6px;
      overflow: hidden;
      width: 100%;
      display: flex;
      justify-content: center;
      position: relative;
      min-height: 220px;
    }
    canvas {
      display: block;
      width: 100% !important;
      height: auto !important;
    }
    .page-badge {
      position: absolute;
      bottom: 8px;
      right: 10px;
      background: rgba(30, 28, 26, 0.65);
      color: #FAF9F5;
      font-size: 10px;
      padding: 2px 8px;
      border-radius: 999px;
    }
    #error-box {
      display: none;
      text-align: center;
      padding: 40px 20px;
      color: #5C5346;
      font-size: 13px;
    }
  </style>
</head>
<body>
  <div id="viewer"></div>
  <div id="error-box">Unable to render PDF inline. Use the external open button below.</div>

  <script>
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

    const PDF_BASE64 = "${pdfBase64}";
    let pdfDoc = null;
    let totalPages = 0;
    const renderedPages = new Set();

    function base64ToUint8Array(base64) {
      const binary = atob(base64);
      const len = binary.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      return bytes;
    }

    function postToApp(payload) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify(payload));
      }
    }

    async function renderSinglePage(pageNum) {
      if (!pdfDoc || renderedPages.has(pageNum)) return;
      renderedPages.add(pageNum);

      const page = await pdfDoc.getPage(pageNum);
      const containerWidth = Math.max(window.innerWidth - 20, 300);
      const unscaledViewport = page.getViewport({ scale: 1 });
      const scale = (containerWidth / unscaledViewport.width) * (window.devicePixelRatio || 1.5);
      const viewport = page.getViewport({ scale });

      const wrapper = document.getElementById('page-' + pageNum);
      if (!wrapper) return;

      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      wrapper.innerHTML = '';
      wrapper.appendChild(canvas);

      const badge = document.createElement('div');
      badge.className = 'page-badge';
      badge.textContent = pageNum + ' / ' + totalPages;
      wrapper.appendChild(badge);

      const ctx = canvas.getContext('2d');
      await page.render({ canvasContext: ctx, viewport }).promise;
    }

    function renderVisibleRange(centerPage) {
      const start = Math.max(1, centerPage - 2);
      const end = Math.min(totalPages, centerPage + 3);
      for (let p = start; p <= end; p++) {
        renderSinglePage(p);
      }
    }

    window.jumpToPage = function(pageNum) {
      const target = Math.min(Math.max(1, parseInt(pageNum, 10) || 1), totalPages || 1);
      renderVisibleRange(target);
      const el = document.getElementById('page-' + target);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        postToApp({ type: 'PAGE_CHANGED', page: target, totalPages });
      }
    };

    let scrollTimer = null;
    window.addEventListener('scroll', function() {
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(function() {
        const wrappers = document.querySelectorAll('.page-wrapper');
        let closestPage = 1;
        let minDistance = Infinity;
        wrappers.forEach(function(el) {
          const rect = el.getBoundingClientRect();
          const dist = Math.abs(rect.top - 20);
          if (dist < minDistance) {
            minDistance = dist;
            closestPage = parseInt(el.dataset.page, 10);
          }
        });
        renderVisibleRange(closestPage);
        postToApp({ type: 'PAGE_CHANGED', page: closestPage, totalPages });
      }, 120);
    });

    (async function init() {
      try {
        const pdfBytes = base64ToUint8Array(PDF_BASE64);
        pdfDoc = await pdfjsLib.getDocument({ data: pdfBytes }).promise;
        totalPages = pdfDoc.numPages;

        const viewer = document.getElementById('viewer');
        for (let i = 1; i <= totalPages; i++) {
          const div = document.createElement('div');
          div.className = 'page-wrapper';
          div.id = 'page-' + i;
          div.dataset.page = String(i);
          viewer.appendChild(div);
        }

        const startPage = Math.min(Math.max(1, ${initialPage}), totalPages);
        renderVisibleRange(startPage);
        postToApp({ type: 'LOADED', totalPages, page: startPage });

        if (startPage > 1) {
          setTimeout(() => window.jumpToPage(startPage), 250);
        }
      } catch (err) {
        document.getElementById('error-box').style.display = 'block';
        postToApp({ type: 'ERROR', message: String(err) });
      }
    })();
  </script>
</body>
</html>`;
}

export function ReadingScreen({ book, onBack }: ReadingScreenProps) {
  const [isBookSaved, setIsBookSaved] = useState(Boolean(book.isSaved));
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [warmTint, setWarmTint] = useState(false);

  const [fetchedPdfUrl, setFetchedPdfUrl] = useState<string | null>(
    book.pdfUrl || null
  );
  const [pdfBase64, setPdfBase64] = useState<string | null>(null);
  const [isFetchingUrl, setIsFetchingUrl] = useState(true);
  const [isPdfReady, setIsPdfReady] = useState(false);
  const [webKey, setWebKey] = useState(0);

  // Page state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState<number | undefined>(
    book.pageCount
  );

  // Jump-to-page modal state
  const [showJumpModal, setShowJumpModal] = useState(false);
  const [pageInput, setPageInput] = useState('1');

  // Page Bookmarks modal state
  const [showBookmarksModal, setShowBookmarksModal] = useState(false);
  const [pageBookmarks, setPageBookmarks] = useState<PageBookmark[]>([]);
  const [isLoadingBookmarks, setIsLoadingBookmarks] = useState(false);
  const [isSavingBookmark, setIsSavingBookmark] = useState(false);  
  const [bookmarkNoteInput, setBookmarkNoteInput] = useState('');

  const webViewRef = useRef<WebView>(null);
  const userId = auth.currentUser?.uid || 'guest';
  const progressStorageKey = `@localib_progress_${userId}_${book.id}`;
  const storageKey = `@localib_page_bookmarks_${userId}_${book.id}`;

  useEffect(() => {
    AsyncStorage.getItem(storageKey)
      .then((raw) => {
        if (raw) {
          setPageBookmarks(JSON.parse(raw));
        } else {
          setPageBookmarks([]);
        }
      })
      .catch(() => {});
  }, [storageKey]);

  const persistBookmarks = async (next: PageBookmark[]) => {
    setPageBookmarks(next);
    await AsyncStorage.setItem(storageKey, JSON.stringify(next)).catch(() => {});
  };

  // 1. Fetch PDF URL from API, then download PDF bytes in React Native (bypasses CORS)
  useEffect(() => {
    let isMounted = true;

    async function loadReadableBook() {
      try {
        setIsFetchingUrl(true);
        setPdfBase64(null);

        const rawUrl = (await getBookReadUrl(book.id)) || book.pdfUrl;
        if (!rawUrl) {
          if (isMounted) setFetchedPdfUrl(null);
          return;
        }

        const fullUrl = rawUrl.startsWith('http')
          ? rawUrl
          : `${BASE_URL}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`;

        if (isMounted) {
          setFetchedPdfUrl(fullUrl);
        }

        // Download the PDF bytes in React Native so WebView has zero CORS blocks
        const base64Data = await fetchPdfAsBase64(fullUrl);
        if (isMounted) {
          setPdfBase64(base64Data);
        }

        recordBookReadHistory(book.id).catch(() => {});
      } catch (err) {
        console.log('Failed to load PDF inline:', err);
      } finally {
        if (isMounted) {
          setIsFetchingUrl(false);
        }
      }
    }

    loadReadableBook();

    return () => {
      isMounted = false;
    };
  }, [book.id, book.pdfUrl, webKey]);

  const pdfHtml = useMemo(() => {
    if (!pdfBase64) return null;
    return buildPdfJsHtml(pdfBase64, 1);
  }, [pdfBase64]);

  const jumpToPdfPage = (pageNum: number) => {
    const max = totalPages || 9999;
    const clamped = Math.min(Math.max(1, pageNum), max);
    setCurrentPage(clamped);
    webViewRef.current?.injectJavaScript(
      `window.jumpToPage && window.jumpToPage(${clamped}); true;`
    );
  };

  const handleJumpSubmit = () => {
    const parsed = parseInt(pageInput, 10);
    if (isNaN(parsed) || parsed < 1) {
      Alert.alert('Invalid Page', 'Please enter a valid page number.');
      return;
    }
    if (totalPages && parsed > totalPages) {
      Alert.alert(
        'Out of Range',
        `This book has ${totalPages} pages. Jumping to page ${totalPages}.`
      );
    }
    jumpToPdfPage(parsed);
    setShowJumpModal(false);
  };

const handleWebMessage = (event: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data);
      if (msg.type === 'LOADED') {
        setIsPdfReady(true);
        if (msg.totalPages) setTotalPages(msg.totalPages);

        AsyncStorage.getItem(progressStorageKey)
          .then((raw) => {
            if (!raw) return;
            const saved = JSON.parse(raw);
            if (saved?.currentPage && saved.currentPage > 1) {
              jumpToPdfPage(saved.currentPage);
            }
          })
          .catch(() => {});
      } else if (msg.type === 'PAGE_CHANGED') {
        if (msg.page) setCurrentPage(msg.page);
        if (msg.totalPages) setTotalPages(msg.totalPages);
      } else if (msg.type === 'ERROR') {
        setIsPdfReady(true);
      }
    } catch {}
  };

  

  const handleSaveCurrentPageBookmark = async () => {
    const cleanNote =
      bookmarkNoteInput.trim() || `Page ${currentPage} Bookmark`;
    const previous = pageBookmarks;

    const optimistic = [
      {
        page: currentPage,
        note: cleanNote,
        createdAt: new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        }),
      },
      ...pageBookmarks.filter((b) => b.page !== currentPage),
    ].sort((a, b) => a.page - b.page);

    setPageBookmarks(optimistic);
    setBookmarkNoteInput('');

    // Extract cover URL string if available
    const resolvedCoverUrl =
      typeof book.cover === 'object' && book.cover && 'uri' in book.cover
        ? String(book.cover.uri || '')
        : '';

    try {
      setIsSavingBookmark(true);
      await saveBookBookmarkApi(book.id, {
        page: currentPage,
        note: cleanNote,
        bookTitle: book.title,
        coverUrl: resolvedCoverUrl,
      });
    } catch (err: any) {
      setPageBookmarks(previous);
      Alert.alert(
        'Bookmark Not Saved',
        err?.message || 'Could not save bookmark to server.'
      );
    } finally {
      setIsSavingBookmark(false);
    }
  };

  const handleRemovePageBookmark = async (pageNum: number) => {
    const updated = pageBookmarks.filter((b) => b.page !== pageNum);
    await persistBookmarks(updated);
  };


  const isCurrentPageBookmarked = pageBookmarks.some(
    (b) => b.page === currentPage
  );

  useEffect(() => {
  if (!isPdfReady || currentPage < 1) return;
  AsyncStorage.setItem(
    progressStorageKey,
    JSON.stringify({
      currentPage,
      totalPages: totalPages || book.pageCount || null,
      updatedAt: Date.now(),
    })
  ).catch(() => {});
}, [currentPage, totalPages, isPdfReady, progressStorageKey, book.pageCount]);

  return (
    <View className="flex-1 bg-[#FAF9F5]">
      <StatusBar style="dark" />

      {/* 1. Top Archival Reader Bar */}
      {!isFocusMode && (
        <View className="pt-12 pb-3 px-4 bg-[#FAF9F5] border-b border-[#E6E0D4] flex-row items-center justify-between">
          <TouchableOpacity
            onPress={onBack}
            activeOpacity={0.75}
            className="w-10 h-10 rounded-full bg-[#EFECE3] items-center justify-center"
          >
            <Ionicons name="arrow-back" size={18} color="#3B3731" />
          </TouchableOpacity>

          <View className="flex-1 px-3 items-center">
            <Text
              numberOfLines={1}
              className="text-sm font-poppins-bold text-[#1E1C1A]"
            >
              {book.title}
            </Text>
            <Text
              numberOfLines={1}
              className="text-[11px] font-poppins-regular text-[#7A756D]"
            >
              {book.author}
              {totalPages ? `  •  ${totalPages} pages` : ''}
            </Text>
          </View>

          <View className="flex-row items-center gap-2">
            {/* Page Bookmarks Button */}
            <TouchableOpacity
              onPress={() => setShowBookmarksModal(true)}
              activeOpacity={0.75}
              className={`w-10 h-10 rounded-full items-center justify-center relative ${
                isCurrentPageBookmarked || pageBookmarks.length > 0
                  ? 'bg-[#EFE6C8] border border-[#D4AF37]'
                  : 'bg-[#EFECE3]'
              }`}
            >
              <Ionicons
                name={
                  isCurrentPageBookmarked ? 'bookmark' : 'bookmarks-outline'
                }
                size={18}
                color={
                  isCurrentPageBookmarked || pageBookmarks.length > 0
                    ? '#7A6532'
                    : '#3B3731'
                }
              />
              {pageBookmarks.length > 0 && (
                <View className="min-w-[16px] h-4 px-1 rounded-full bg-[#1E1C1A] items-center justify-center absolute -top-1 -right-1">
                  <Text className="text-[9px] font-poppins-bold text-[#D4AF37]">
                    {pageBookmarks.length}
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setIsFocusMode(true)}
              activeOpacity={0.75}
              className="w-10 h-10 rounded-full bg-[#EFECE3] items-center justify-center"
            >
              <Ionicons name="expand-outline" size={18} color="#3B3731" />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Floating Exit-Focus Pill */}
      {isFocusMode && (
        <TouchableOpacity
          onPress={() => setIsFocusMode(false)}
          activeOpacity={0.85}
          className="absolute top-12 right-4 z-30 flex-row items-center bg-[#1E1C1A]/90 px-3.5 py-2 rounded-full shadow-md"
        >
          <Ionicons name="contract-outline" size={15} color="#D4AF37" />
          <Text className="text-[11px] font-poppins-semibold text-white ml-1.5">
            Exit Focus
          </Text>
        </TouchableOpacity>
      )}

      {/* 2. PDF Reading Area */}
      <View className="flex-1 bg-[#F3F0E6] relative">
        {isFetchingUrl ? (
          <View className="flex-1 items-center justify-center px-6">
            <View className="w-14 h-14 rounded-2xl bg-[#EFE6C8] items-center justify-center mb-3">
              <ActivityIndicator size="small" color="#7A6532" />
            </View>
            <Text className="text-sm font-poppins-semibold text-[#1E1C1A]">
              Fetching Digital Volume...
            </Text>
            <Text className="text-xs font-poppins-regular text-[#7A756D] text-center mt-1">
              Downloading book pages from Localib
            </Text>
          </View>
        ) : pdfHtml ? (
          <>
            <WebView
              key={webKey}
              ref={webViewRef}
              source={{ html: pdfHtml }}
              originWhitelist={['*']}
              onMessage={handleWebMessage}
              javaScriptEnabled
              domStorageEnabled
              style={{ flex: 1, backgroundColor: '#F3F0E6' }}
            />

            {warmTint && (
              <View
                pointerEvents="none"
                className="absolute inset-0 bg-[#E8C872]/15"
              />
            )}

            {!isPdfReady && (
              <View className="absolute inset-0 bg-[#FAF9F5]/95 items-center justify-center px-6">
                <View className="w-14 h-14 rounded-2xl bg-[#EFE6C8] items-center justify-center mb-3">
                  <ActivityIndicator size="small" color="#7A6532" />
                </View>
                <Text className="text-sm font-poppins-semibold text-[#1E1C1A]">
                  Opening Digital Volume...
                </Text>
                <Text className="text-xs font-poppins-regular text-[#7A756D] text-center mt-1">
                  Rendering pages for your screen
                </Text>
              </View>
            )}
          </>
        ) : (
          <View className="flex-1 items-center justify-center px-8">
            <View className="w-16 h-16 rounded-full bg-[#EFE6C8] items-center justify-center mb-4">
              <Ionicons name="document-text-outline" size={30} color="#7A6532" />
            </View>
            <Text className="text-base font-poppins-bold text-[#1E1C1A] text-center">
              PDF File Unavailable
            </Text>
            <Text className="text-xs font-poppins-regular text-[#7A756D] text-center mt-1.5 leading-5">
              This catalogue entry could not be downloaded inline.
            </Text>
            {fetchedPdfUrl ? (
              <TouchableOpacity
                onPress={() => Linking.openURL(fetchedPdfUrl)}
                activeOpacity={0.85}
                className="mt-5 bg-[#1E1C1A] px-6 py-3 rounded-full"
              >
                <Text className="text-xs font-poppins-semibold text-white">
                  Open in External Reader
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                onPress={onBack}
                activeOpacity={0.85}
                className="mt-5 bg-[#4A3E20] px-6 py-3 rounded-full"
              >
                <Text className="text-xs font-poppins-semibold text-white">
                  Back to Details
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      {/* 3. Bottom Reader Controls */}
      {!isFocusMode && pdfHtml && (
        <View className="bg-[#FAF9F5] border-t border-[#E6E0D4] px-5 pt-3 pb-7 flex-row items-center justify-between">
          {/* Page Jump Pill */}
          <TouchableOpacity
            onPress={() => {
              setPageInput(String(currentPage));
              setShowJumpModal(true);
            }}
            activeOpacity={0.8}
            className="flex-row items-center bg-[#F3F0E6] border border-[#E6E0D4] px-3.5 py-2 rounded-full"
          >
            <Ionicons name="document-text-outline" size={14} color="#8C6D1F" />
            <Text className="text-xs font-poppins-semibold text-[#1E1C1A] ml-1.5">
              Page {currentPage}
              {totalPages ? ` of ${totalPages}` : ''}
            </Text>
          </TouchableOpacity>

          <View className="flex-row items-center gap-2.5">
            {/* Eye-Comfort Warm Tint Toggle */}
            <TouchableOpacity
              onPress={() => setWarmTint((prev) => !prev)}
              activeOpacity={0.8}
              className={`flex-row items-center px-3.5 py-2 rounded-full border ${
                warmTint
                  ? 'bg-[#EFE6C8] border-[#D4AF37]'
                  : 'bg-[#F3F0E6] border-[#E6E0D4]'
              }`}
            >
              <Ionicons
                name={warmTint ? 'sunny' : 'sunny-outline'}
                size={15}
                color={warmTint ? '#7A6532' : '#5C5346'}
              />
              <Text
                className={`text-xs font-poppins-medium ml-1.5 ${
                  warmTint ? 'text-[#7A6532]' : 'text-[#5C5346]'
                }`}
              >
                Warm
              </Text>
            </TouchableOpacity>

            {/* Reload Document */}
            <TouchableOpacity
              onPress={() => {
                setIsPdfReady(false);
                setWebKey((k) => k + 1);
              }}
              activeOpacity={0.8}
              className="w-9 h-9 rounded-full bg-[#F3F0E6] border border-[#E6E0D4] items-center justify-center"
            >
              <Ionicons name="refresh" size={16} color="#3B3731" />
            </TouchableOpacity>

          </View>
        </View>
      )}

      {/* Jump to Page Modal */}
      <Modal
        visible={showJumpModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowJumpModal(false)}
      >
        <Pressable
          onPress={() => setShowJumpModal(false)}
          className="flex-1 bg-black/45 justify-center px-8"
        >
          <Pressable
            onPress={() => {}}
            className="bg-[#FAF9F5] rounded-3xl p-5 border border-[#E6E0D4]"
          >
            <Text className="text-base font-poppins-bold text-[#1E1C1A] text-center">
              Go to Page
            </Text>
            <Text className="text-xs font-poppins-regular text-[#7A756D] text-center mt-1">
              {totalPages
                ? `Enter a page number (1 – ${totalPages})`
                : 'Enter a page number'}
            </Text>

            <View className="bg-[#EFECE3] rounded-2xl px-4 py-3 mt-4">
              <TextInput
                value={pageInput}
                onChangeText={setPageInput}
                onSubmitEditing={handleJumpSubmit}
                keyboardType="numeric"
                textAlign="center"
                autoFocus
                selectTextOnFocus
                className="text-base font-poppins-bold text-[#1E1C1A]"
              />
            </View>

            <View className="flex-row gap-2.5 mt-4">
              <TouchableOpacity
                onPress={() => setShowJumpModal(false)}
                className="flex-1 py-3 rounded-2xl bg-[#EFECE3] items-center"
              >
                <Text className="text-xs font-poppins-semibold text-[#5C5346]">
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleJumpSubmit}
                className="flex-1 py-3 rounded-2xl bg-[#1E1C1A] items-center"
              >
                <Text className="text-xs font-poppins-semibold text-white">
                  Jump
                </Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Page Bookmarks Modal */}
      <Modal
        visible={showBookmarksModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowBookmarksModal(false)}
      >
        <Pressable
          onPress={() => setShowBookmarksModal(false)}
          className="flex-1 bg-black/45 justify-end"
        >
          <Pressable
            onPress={() => {}}
            className="bg-[#FAF9F5] rounded-t-3xl p-5 pb-9 border-t border-[#E6E0D4] max-h-[80%]"
          >
            <View className="flex-row items-center justify-between mb-4">
              <View>
                <Text className="text-base font-poppins-bold text-[#1E1C1A]">
                  Page Bookmarks
                </Text>
                <Text className="text-[11px] font-poppins-regular text-[#7A756D]">
                  Save specific pages to revisit anytime
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => setShowBookmarksModal(false)}
                className="w-8 h-8 rounded-full bg-[#EFECE3] items-center justify-center"
              >
                <Ionicons name="close" size={16} color="#3B3731" />
              </TouchableOpacity>
            </View>

            {/* Save Current Page Card */}
            <View className="bg-[#F3EFE4] border border-[#E2DAD0] rounded-2xl p-3.5 mb-4">
              <Text className="text-xs font-poppins-bold text-[#1E1C1A] mb-2">
                Current Page (Page {currentPage})
              </Text>

              <View className="flex-row items-center gap-2">
                <TextInput
                  value={bookmarkNoteInput}
                  onChangeText={setBookmarkNoteInput}
                  placeholder="Label name"
                  placeholderTextColor="#8C867E"
                  className="flex-1 bg-[#FAF9F5] border border-[#E2DAD0] rounded-xl px-3 h-10 text-xs text-[#1E1C1A]"
                />

                <TouchableOpacity
                  onPress={handleSaveCurrentPageBookmark}
                  activeOpacity={0.85}
                  className="bg-[#1E1C1A] px-4 h-10 rounded-xl items-center justify-center"
                >
                  <Text className="text-xs font-poppins-semibold text-[#D4AF37]">
                    {isCurrentPageBookmarked ? 'Update' : 'Save Page'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Saved Pages List */}
            {pageBookmarks.length > 0 ? (
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, paddingBottom: 12 }}
              >
                {pageBookmarks.map((bm) => (
                  <View
                    key={bm.page}
                    className="bg-[#FAF9F5] border border-[#E6E0D4] rounded-2xl px-3.5 py-3 flex-row items-center justify-between"
                  >
                    <TouchableOpacity
                      onPress={() => {
                        setShowBookmarksModal(false);
                        jumpToPdfPage(bm.page);
                      }}
                      activeOpacity={0.75}
                      className="flex-row items-center flex-1 pr-2"
                    >
                      <View className="px-2.5 py-1 rounded-lg bg-[#EFE6C8] mr-3">
                        <Text className="text-xs font-poppins-bold text-[#7A6532]">
                          P. {bm.page}
                        </Text>
                      </View>

                      <View className="flex-1">
                        <Text
                          numberOfLines={1}
                          className="text-xs font-poppins-bold text-[#1E1C1A]"
                        >
                          {bm.note}
                        </Text>
                        <Text className="text-[10px] font-poppins-regular text-[#8C867E]">
                          Saved {bm.createdAt} • Tap to jump
                        </Text>
                      </View>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => handleRemovePageBookmark(bm.page)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      className="w-8 h-8 rounded-full bg-[#F3EFE4] items-center justify-center"
                    >
                      <Ionicons
                        name="trash-outline"
                        size={14}
                        color="#B5443C"
                      />
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            ) : (
              <View className="py-6 items-center border border-dashed border-[#D6CFC2] rounded-2xl bg-[#F4F1EA] mb-3">
                <Text className="text-xs font-poppins-medium text-[#7A756D]">
                  No bookmarked pages yet for this book.
                </Text>
              </View>
            )}

          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}