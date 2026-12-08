import React from 'react';
import {
  ActivityIndicator,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { PdfReader } from '../components/pdfReader';
import {
  JumpPageModal,
  PageBookmarksModal,
  ReaderControls,
  ReaderFocusExit,
  ReaderHeader,
} from '../components/reading';
import { useReadingScreen } from '../hooks/useReadingScreen';
import type { ReadingScreenProps } from '../types/reading';

export function ReadingScreen({ book, onBack }: ReadingScreenProps) {
  const {
    bookmarkNoteInput,
    closeBookmarksModal,
    closeJumpModal,
    currentPage,
    enterFocusMode,
    exitFocusMode,
    fetchedPdfUrl,
    hasPdfLoadError,
    handleJumpSubmit,
    handlePdfMessage,
    handleRemovePageBookmark,
    handleSaveCurrentPageBookmark,
    isCurrentPageBookmarked,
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
    reloadPdf,
    selectBookmark,
    setBookmarkNoteInput,
    setPageInput,
    showBookmarksModal,
    showJumpModal,
    toggleWarmTint,
    totalPages,
    warmTint,
    webKey,
  } = useReadingScreen(book);

  return (
    <View className="flex-1 bg-[#FAF9F5]">
      <StatusBar style="dark" />

      {!isFocusMode && (
        <ReaderHeader
          book={book}
          totalPages={totalPages}
          isBookmarked={isCurrentPageBookmarked}
          bookmarkCount={pageBookmarks.length}
          onBack={onBack}
          onOpenBookmarks={openBookmarksModal}
          onEnterFocus={enterFocusMode}
        />
      )}

      {isFocusMode && (
        <ReaderFocusExit onExitFocus={exitFocusMode} />
      )}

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
        ) : pdfBase64 ? (
          <>
            <PdfReader
              key={webKey}
              ref={pdfViewerRef}
              pdfBase64={pdfBase64}
              warmTint={warmTint}
              onMessage={handlePdfMessage}
            />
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
              <Ionicons
                name="document-text-outline"
                size={30}
                color="#7A6532"
              />
            </View>
            <Text className="text-base font-poppins-bold text-[#1E1C1A] text-center">
              PDF File Unavailable
            </Text>
            <Text className="text-xs font-poppins-regular text-[#7A756D] text-center mt-1.5 leading-5">
              {hasPdfLoadError
                ? "We couldn't download this book. Please check your connection and try again."
                : 'This catalogue entry could not be downloaded inline.'}
            </Text>
            <TouchableOpacity
              onPress={reloadPdf}
              activeOpacity={0.85}
              className="mt-5 bg-[#4A3E20] px-6 py-3 rounded-full"
            >
              <Text className="text-xs font-poppins-semibold text-white">
                Try Again
              </Text>
            </TouchableOpacity>
            {fetchedPdfUrl ? (
              <TouchableOpacity
                onPress={openExternalPdf}
                activeOpacity={0.85}
                className="mt-3 bg-[#1E1C1A] px-6 py-3 rounded-full"
              >
                <Text className="text-xs font-poppins-semibold text-white">
                  Open in External Reader
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                onPress={onBack}
                activeOpacity={0.85}
                className="mt-3 bg-[#4A3E20] px-6 py-3 rounded-full"
              >
                <Text className="text-xs font-poppins-semibold text-white">
                  Back to Details
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      {!isFocusMode && pdfBase64 && (
        <ReaderControls
          currentPage={currentPage}
          totalPages={totalPages}
          warmTint={warmTint}
          onOpenJump={openJumpModal}
          onToggleWarmTint={toggleWarmTint}
          onReload={reloadPdf}
        />
      )}

      <JumpPageModal
        visible={showJumpModal}
        pageInput={pageInput}
        totalPages={totalPages}
        onChangePage={setPageInput}
        onClose={closeJumpModal}
        onSubmit={handleJumpSubmit}
      />

      <PageBookmarksModal
        visible={showBookmarksModal}
        currentPage={currentPage}
        currentPageBookmarked={isCurrentPageBookmarked}
        bookmarks={pageBookmarks}
        note={bookmarkNoteInput}
        isSaving={isSavingBookmark}
        onChangeNote={setBookmarkNoteInput}
        onClose={closeBookmarksModal}
        onSave={handleSaveCurrentPageBookmark}
        onSelect={selectBookmark}
        onRemove={handleRemovePageBookmark}
      />
    </View>
  );
}
