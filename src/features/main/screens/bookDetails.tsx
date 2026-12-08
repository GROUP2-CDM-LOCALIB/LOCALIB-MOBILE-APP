import React from 'react';
import { ScrollView, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { BottomNavigation } from '../components/bottomNavigation';
import {
  BookDetailsAbout,
  BookDetailsActions,
  BookDetailsHeader,
  BookDetailsHero,
  BookDetailsMetadata,
  BookDetailsShelf,
  BookReportModal,
} from '../components/bookDetails';
import { TopNavigation } from '../components/topNavigation';
import { useBookDetails } from '../hooks/useBookDetails';
import type { BookDetailsProps } from '../types/bookDetails';

export function BookDetails(props: BookDetailsProps) {
  const view = useBookDetails(props);
  const {
    book,
    isSaved,
    isExpanded,
    isLoadingDetails,
    sameShelfBooks,
    showReportModal,
    reportCategory,
    reportDescription,
    isSubmittingReport,
    genreTags,
    synopsisText,
    activeRoute,
    bookReportOptions,
    handleToggleBookmark,
    handleToggleExpanded,
    handleOpenReport,
    handleCloseReport,
    handleReportDialogPress,
    handleSubmitReport,
    handleExploreShelf,
    handleReadOnline,
    handleTabPress,
    onSelectBook,
    setReportCategory,
    setReportDescription,
  } = view;
  const {
    onBack,
    onSignOut,
    onNavigateToSearch,
    onSidebarNavigate,
    onSelectCategory,
    onOpenAi,
  } = props;

  return (
    <View className="flex-1 bg-[#FAF9F5]">
      <StatusBar style="dark" />
      <TopNavigation
        onSignOut={onSignOut}
        onSearchBarPress={onNavigateToSearch}
        activeRoute={activeRoute}
        activeCategoryName={book.category}
        onSidebarNavigate={onSidebarNavigate}
        onSelectCategory={onSelectCategory}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        <BookDetailsHeader
          category={book.category}
          isSaved={isSaved}
          onBack={onBack} 
          onToggleBookmark={handleToggleBookmark}
        />
        <BookDetailsHero book={book} isSaved={isSaved} />
        <BookDetailsMetadata book={book} />
        <BookDetailsActions
          isSaved={isSaved}
          onRead={handleReadOnline}
          onReport={handleOpenReport}
          onToggleBookmark={handleToggleBookmark}
        />
        <BookDetailsAbout
          synopsis={synopsisText}
          genreTags={genreTags}
          isExpanded={isExpanded}
          isLoading={isLoadingDetails}
          onToggleExpanded={handleToggleExpanded}
        />
        <BookDetailsShelf
          category={book.category}
          books={sameShelfBooks}
          onExplore={handleExploreShelf}
          onSelectBook={onSelectBook}
        />
      </ScrollView>

      <BookReportModal
        visible={showReportModal}
        bookTitle={book.title}
        category={reportCategory}
        description={reportDescription}
        isSubmitting={isSubmittingReport}
        options={bookReportOptions}
        onClose={handleCloseReport}
        onDialogPress={handleReportDialogPress}
        onSelectCategory={setReportCategory}
        onChangeDescription={setReportDescription}
        onSubmit={handleSubmitReport}
      />

      <BottomNavigation
        activeTab="Explore"
        onTabPress={handleTabPress}
        onAiPress={onOpenAi}
      />
    </View>
  );
}
