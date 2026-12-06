import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { auth } from '../../../lib/firebase';
import { TopNavigation } from '../components/topNavigation';
import { BottomNavigation, MainTab } from '../components/bottomNavigation';
import { BookCard, BookItem } from '../components/books';
import {
  getBookById,
  getFeaturedBooksByCategory,
  getSavedBooksApi,
  getStudentProfile,
  ReportCategory,
  submitBookReportApi,
  toggleSaveBookApi,
} from '../api';
import { ReadableBookItem } from './readingScreen';
import { FontScale, SidebarRoute } from '../components/sideBar';



export interface DetailedBookItem extends BookItem {
  yearPublished?: string;
  languages?: string;
  translator?: string;
  synopsis?: string;
  tags?: string[];
  status?: string;
  readCount?: number;
}

interface BookDetailsProps {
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
  fontScale?: FontScale;
  onChangeFontScale?: (scale: FontScale) => void;
  isDarkMode?: boolean;
  onToggleDarkMode?: (enabled: boolean) => void;
}

const BOOK_REPORT_OPTIONS: { label: string; value: ReportCategory }[] = [
  { label: 'Book Issue', value: 'book' },
  { label: 'Display / Reader', value: 'user_interface' },
  { label: 'Suggestion', value: 'suggestion' },
  { label: 'Other', value: 'other' },
];

export function BookDetails({
  book,
  onBack,
  onSignOut,
  onNavigateToSearch,
  onNavigateTab,
  onSelectBook,
  onExploreShelf,
  onSidebarNavigate,
  onOpenAi,
  onReadOnline,
  onSelectCategory,
  fontScale,
  onChangeFontScale,
  isDarkMode,
  onToggleDarkMode,
}: BookDetailsProps) {
  const [fullBook, setFullBook] = useState<ReadableBookItem>(book);
  const [isSaved, setIsSaved] = useState(Boolean(book.isSaved));
  const [isExpanded, setIsExpanded] = useState(false);
  const [isLoadingDetails, setIsLoadingDetails] = useState(true);
  const [sameShelfBooks, setSameShelfBooks] = useState<BookItem[]>([]);

  // Student Account ID for POST /app/reports/
  const [accountId, setAccountId] = useState<string | null>(
    auth.currentUser?.uid || null
  );

  // Report Modal State
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportCategory, setReportCategory] = useState<ReportCategory>('book');
  const [reportDescription, setReportDescription] = useState('');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);

  // Fetch student account ID for report payload
  useEffect(() => {
    let isMounted = true;
    getStudentProfile()
      .then((profile) => {
        if (!isMounted || !profile) return;
        const resolvedId =
          profile.id ||
          profile.accountId ||
          profile.studentId ||
          auth.currentUser?.uid ||
          null;
        if (resolvedId) setAccountId(String(resolvedId));
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  // 1. Fetch full book details from GET /app/books/{book_id}
  useEffect(() => {
    let isMounted = true;

    setFullBook(book);
    setIsSaved(Boolean(book.isSaved));
    setIsExpanded(false);

    async function loadBookDetails() {
      try {
        setIsLoadingDetails(true);

        const [data, savedIds] = await Promise.all([
          getBookById(book.id),
          getSavedBooksApi().catch(() => [] as string[]),
        ]);

        if (isMounted) {
          const isBookCurrentlySaved =
            savedIds.includes(String(book.id)) ||
            Boolean(data?.saved ?? data?.isSaved ?? book.isSaved);
          setIsSaved(isBookCurrentlySaved);
        }

        const details = data?.details || {};
        const classification = data?.classification || {};
        const files = data?.files || {};

        const pdfPath =
          files.book?.path ||
          files.pdf?.path ||
          files.document?.path ||
          files.file?.path;

        const authorName = Array.isArray(details.authors)
          ? details.authors.join(', ')
          : book.author;

        if (isMounted) {
          setFullBook((prev) => ({
            ...prev,
            title: details.title || prev.title,
            author: authorName || prev.author,
            synopsis:
              details.description || prev.description || prev.synopsis,
            yearPublished: details.publicationYear || prev.yearPublished,
            languages: details.language || prev.languages,
            pageCount:
              details.pageCount || files.pdf?.pages || prev.pageCount,
            pdfUrl: pdfPath || prev.pdfUrl,
            tags:
              Array.isArray(classification.tags) &&
              classification.tags.length > 0
                ? classification.tags
                : prev.tags,
          }));
        }
      } catch (err) {
        console.log('Failed to load book details:', err);
      } finally {
        if (isMounted) {
          setIsLoadingDetails(false);
        }
      }
    }

    loadBookDetails();

    return () => {
      isMounted = false;
    };
  }, [book]);

  // 2. Fetch companion books from the same category via live API
  useEffect(() => {
    let isMounted = true;

    async function loadSameShelf() {
      if (!book.category) return;

      try {
        const raw = await getFeaturedBooksByCategory();
        const categories = raw?.categories || [];
        const matched = categories.find(
          (cat: any) => cat.name === book.category
        );

        if (!matched || !isMounted) return;

        const companions: BookItem[] = (matched.books || [])
          .filter((item: any) => String(item.id) !== book.id)
          .map((item: any) => {
            const coverPath = item.files?.cover?.path;
            const fullCoverUrl = coverPath
              ? coverPath.startsWith('http')
                ? coverPath
                : `https://localib-rest-api.onrender.com${
                    coverPath.startsWith('/') ? '' : '/'
                  }${coverPath}`
              : undefined;

            const authorName = Array.isArray(item.details?.authors)
              ? item.details.authors.join(', ')
              : 'Unknown Author';

            return {
              id: String(item.id),
              title: item.details?.title || 'Untitled Book',
              author: authorName,
              category: matched.name,
              cover: fullCoverUrl ? { uri: fullCoverUrl } : undefined,
              isSaved: Boolean(item.is_saved ?? item.isSaved),
            };
          });

        setSameShelfBooks(companions);
      } catch (err) {
        console.log('Failed to load companion books:', err);
      }
    }

    loadSameShelf();

    return () => {
      isMounted = false;
    };
  }, [book.id, book.category]);

  const synopsisText =
    fullBook.synopsis ||
    fullBook.description ||
    `Explore "${fullBook.title}" by ${fullBook.author} in the Localib Digital Library Archive.`;

  const genreTags =
    fullBook.tags && fullBook.tags.length > 0
      ? fullBook.tags
      : [fullBook.category || 'General Archive', 'Digital Edition'];

  const handleToggleBookmark = async () => {
    const previousState = isSaved;
    setIsSaved(!previousState);

    try {
      await toggleSaveBookApi(fullBook.id, previousState);
    } catch (error) {
      setIsSaved(previousState);
      console.log('Failed to update bookmark:', error);
    }
  };

  // Submit report to POST /app/reports/
  const handleSubmitReport = async () => {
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
        accountId: accountId || auth.currentUser?.uid || null,
      });

      setReportDescription('');
      setReportCategory('book');
      setShowReportModal(false);
      Alert.alert(
        'Report Submitted',
        'Thank you. Your report has been sent to the library admins.'
      );
    } catch (err: any) {
      Alert.alert(
        'Report Failed',
        err?.message || 'Could not submit your report. Please try again.'
      );
    } finally {
      setIsSubmittingReport(false);
    }
  };

  return (
    <View className="flex-1 bg-[#FAF9F5]">
      <StatusBar style="dark" />

<TopNavigation
  onSignOut={onSignOut}
  onSearchBarPress={onNavigateToSearch}
  activeRoute={book.category?.trim().toLowerCase() === 'saved books' ? 'saved' : 'dashboard'}
  activeCategoryName={book.category}
  onSidebarNavigate={onSidebarNavigate}
  onSelectCategory={onSelectCategory}
  fontScale={fontScale}
  onChangeFontScale={onChangeFontScale}
  isDarkMode={isDarkMode}
  onToggleDarkMode={onToggleDarkMode}
/>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* 1. Sub-Header Bar */}
        <View className="flex-row items-center justify-between px-5 pt-4 pb-2">
          <TouchableOpacity
            onPress={onBack}
            activeOpacity={0.75}
            className="w-10 h-10 rounded-full bg-[#EFECE3] items-center justify-center"
          >
            <Ionicons name="arrow-back" size={18} color="#3B3731" />
          </TouchableOpacity>

          <View className="items-center flex-1 px-3">
            <Text className="text-[10px] font-poppins-semibold tracking-widest text-[#8C867E] uppercase">
              Digital Library Archive
            </Text>
            <Text
              numberOfLines={1}
              className="text-xs font-poppins-semibold text-[#1E1C1A] mt-0.5"
            >
              {fullBook.category || 'Localib Collection'} Shelf
            </Text>
          </View>

          <TouchableOpacity
            onPress={handleToggleBookmark}
            activeOpacity={0.75}
            className="w-10 h-10 rounded-full bg-[#EFECE3] items-center justify-center"
          >
            <Ionicons
              name={isSaved ? 'bookmark' : 'bookmark-outline'}
              size={18}
              color={isSaved ? '#D4AF37' : '#3B3731'}
            />
          </TouchableOpacity>
        </View>

        {/* 2. Centered Book Cover with Gold Ribbon */}
        <View className="items-center mt-4 px-5">
          <View className="w-44 h-64 rounded-2xl bg-[#EAE5DC] overflow-hidden shadow-md border border-[#E2DDD3] relative">
            {fullBook.cover ? (
              <Image
                source={fullBook.cover}
                className="w-full h-full"
                resizeMode="cover"
              />
            ) : (
              <View className="flex-1 items-center justify-center px-4 bg-[#EFECE3]">
                <Ionicons name="book-outline" size={40} color="#8C867E" />
                <Text
                  numberOfLines={3}
                  className="text-xs font-poppins-medium text-[#7A756D] text-center mt-2"
                >
                  {fullBook.title}
                </Text>
              </View>
            )}

            {isSaved && (
              <View className="absolute top-0 left-4 w-5 h-9 bg-[#D4AF37] rounded-b-md items-center justify-end pb-1.5 shadow-sm">
                <View className="w-1.5 h-1.5 rounded-full bg-[#FAF9F5]" />
              </View>
            )}
          </View>

          {/* Book Title & Author */}
          <Text className="text-2xl font-poppins-bold text-[#1E1C1A] text-center mt-5">
            {fullBook.title}
          </Text>

          <Text className="text-xs font-poppins-medium text-[#7A756D] text-center mt-1">
            {fullBook.author}
            {fullBook.translator ? `  •  Trans. ${fullBook.translator}` : ''}
          </Text>
        </View>

        {/* 3. 4-Box Metadata Strip */}
        <View className="mx-5 mt-5 bg-[#F4F1EA] rounded-2xl p-1.5 flex-row gap-1.5">
          <View className="flex-1 bg-[#FAF9F5] border border-[#E6E0D4] rounded-xl py-2.5 px-1.5 items-center justify-center">
            <View className="flex-row items-center">
              <Ionicons name="eye" size={13} color="#B8962E" />
              <Text className="text-xs font-poppins-bold text-[#B8962E] ml-1">
                {fullBook.readCount !== undefined ? fullBook.readCount : '—'}
              </Text>
            </View>
            <Text className="text-[10px] font-poppins-regular text-[#8C867E] text-center mt-0.5 leading-3.5">
              Read Count
            </Text>
          </View>

          <View className="flex-1 bg-[#FAF9F5] border border-[#E6E0D4] rounded-xl py-2.5 px-1.5 items-center justify-center">
            <Text className="text-xs font-poppins-bold text-[#1E1C1A]">
              {fullBook.pageCount || '—'}
            </Text>
            <Text className="text-[10px] font-poppins-regular text-[#8C867E] text-center mt-0.5 leading-3.5">
              Pages
            </Text>
          </View>

          <View className="flex-1 bg-[#FAF9F5] border border-[#E6E0D4] rounded-xl py-2.5 px-1.5 items-center justify-center">
            <Text className="text-xs font-poppins-bold text-[#1E1C1A]">
              {fullBook.yearPublished || '—'}
            </Text>
            <Text className="text-[10px] font-poppins-regular text-[#8C867E] text-center mt-0.5 leading-3.5">
              Published
            </Text>
          </View>

          <View className="flex-1 bg-[#FAF9F5] border border-[#E6E0D4] rounded-xl py-2.5 px-1.5 items-center justify-center">
            <View className="flex-row items-center">
              <Ionicons name="language-outline" size={12} color="#1E1C1A" />
              <Text className="text-xs font-poppins-bold text-[#1E1C1A] ml-1 uppercase">
                {fullBook.languages || 'EN'}
              </Text>
            </View>
            <Text className="text-[10px] font-poppins-regular text-[#8C867E] text-center mt-0.5 leading-3.5">
              Language
            </Text>
          </View>
        </View>

        {/* 4. Primary Action Buttons (Read Now + Report + Bookmark) */}
        <View className="flex-row items-center gap-2.5 px-5 mt-5">
          <TouchableOpacity
            onPress={() => onReadOnline?.(fullBook)}
            activeOpacity={0.85}
            className="flex-1 flex-row items-center justify-center bg-[#1E1C1A] h-12 rounded-2xl px-3"
          >
            <Ionicons name="book-outline" size={16} color="#D4AF37" />
            <Text className="text-sm font-poppins-semibold text-white ml-2">
              Read Now
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setShowReportModal(true)}
            activeOpacity={0.85}
            className="w-12 h-12 rounded-2xl bg-[#F4F1EA] border border-[#E2DDD3] items-center justify-center"
          >
            <Ionicons name="flag-outline" size={16} color="#C83E37" />
            {/* <Text className="text-sm font-poppins-semibold text-[#C83E37] ml-1.5">
              Report
            </Text> */}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleToggleBookmark}
            activeOpacity={0.85}
            className="w-12 h-12 rounded-2xl bg-[#F4F1EA] border border-[#E2DDD3] items-center justify-center"
          >
            <Ionicons
              name={isSaved ? 'checkmark' : 'add'}
              size={20}
              color="#3B3731"
            />
          </TouchableOpacity>
        </View>

        {/* 5. About the Work Card */}
        <View className="px-5 mt-7">
          <View className="flex-row items-center justify-between mb-2.5">
            <Text className="text-base font-poppins-bold text-[#1E1C1A]">
              About the Work
            </Text>
            <View className="flex-row items-center">
              {isLoadingDetails && (
                <ActivityIndicator
                  size="small"
                  color="#8C6D1F"
                  style={{ marginRight: 6 }}
                />
              )}
              <Text className="text-[10px] font-poppins-semibold tracking-wider text-[#8C867E] uppercase">
                Catalogue Entry
              </Text>
            </View>
          </View>

          <View className="bg-[#F4F1EA] border border-[#E6E0D4] rounded-2xl p-4">
            <Text
              numberOfLines={isExpanded ? undefined : 6}
              className="text-sm font-poppins-regular text-[#4A453E] leading-5"
            >
              {synopsisText}
            </Text>

            <TouchableOpacity
              onPress={() => setIsExpanded((prev) => !prev)}
              activeOpacity={0.7}
              className="flex-row items-center mt-2"
            >
              <Text className="text-xs font-poppins-semibold text-[#8C6D1F]">
                {isExpanded ? 'Show less' : 'Read more'}
              </Text>
              <Ionicons
                name={isExpanded ? 'chevron-up' : 'chevron-down'}
                size={14}
                color="#8C6D1F"
                style={{ marginLeft: 3 }}
              />
            </TouchableOpacity>

            <View className="flex-row flex-wrap gap-2 mt-4">
              {genreTags.map((tag, index) => (
                <View
                  key={`${tag}-${index}`}
                  className={`px-4 py-1 rounded-full ${
                    index === genreTags.length - 1
                      ? 'bg-[#EFE6C8]'
                      : 'bg-[#EAE5DC]'
                  }`}
                >
                  <Text
                    className={`text-[11px] capitalize font-poppins-medium ${
                      index === genreTags.length - 1
                        ? 'text-[#7A6532]'
                        : 'text-[#5C5346]'
                    }`}
                  >
                    {tag}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* 6. From the Same Shelves */}
        {sameShelfBooks.length > 0 && (
          <View className="px-5 mt-7">
            <View className="flex-row items-center justify-between mb-3.5">
              <View className="flex-1 pr-2">
                <Text className="text-base font-poppins-bold text-[#1E1C1A]">
                  From the Same Shelves
                </Text>
                <Text className="text-[11px] font-poppins-regular text-[#8C867E]">
                  More works in {fullBook.category}
                </Text>
              </View>

              {fullBook.category && onExploreShelf && (
                <TouchableOpacity
                  onPress={() =>
                    onExploreShelf(fullBook.category!, sameShelfBooks)
                  }
                  activeOpacity={0.7}
                >
                  <Text className="text-xs font-poppins-semibold text-[#8C6D1F]">
                    Explore Shelf
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingRight: 20 }}
            >
              {sameShelfBooks.map((relatedBook) => (
                <BookCard
                  key={relatedBook.id}
                  book={relatedBook}
                  onPress={(selected) => onSelectBook?.(selected)}
                />
              ))}
            </ScrollView>
          </View>
        )}
      </ScrollView>

      {/* Report Book Modal (POST /app/reports/) */}
      <Modal
        visible={showReportModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowReportModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1"
        >
          <Pressable
            onPress={() => setShowReportModal(false)}
            className="flex-1 bg-black/50 justify-center px-6"
          >
            <Pressable
              onPress={() => {}}
              className="bg-[#FAF9F5] rounded-3xl p-5 border border-[#E6E0D4]"
            >
              <View className="flex-row items-center justify-between mb-2">
                <Text className="text-base font-poppins-bold text-[#1E1C1A]">
                  Report Book
                </Text>
                <TouchableOpacity
                  onPress={() => setShowReportModal(false)}
                  className="w-8 h-8 rounded-full bg-[#EFECE3] items-center justify-center"
                >
                  <Ionicons name="close" size={18} color="#3B3731" />
                </TouchableOpacity>
              </View>

              <Text
                numberOfLines={1}
                className="text-sm font-poppins-medium text-[#7A756D] mb-4"
              >
                {fullBook.title}
              </Text>

              {/* Category Pills (Matches ReportCategory Enum) */}
              <Text className="text-sm font-poppins-semibold text-[#1E1C1A] mb-2">
                Category
              </Text>
              <View className="flex-row flex-wrap gap-2 mb-4">
                {BOOK_REPORT_OPTIONS.map((item) => {
                  const selected = reportCategory === item.value;
                  return (
                    <TouchableOpacity
                      key={item.value}
                      onPress={() => setReportCategory(item.value)}
                      activeOpacity={0.8}
                      className={`px-3.5 py-2 rounded-full border ${
                        selected
                          ? 'bg-[#1E1C1A] border-[#1E1C1A]'
                          : 'bg-[#F3EFE4] border-[#E2DAD0]'
                      }`}
                    >
                      <Text
                        className={`text-xs font-poppins-semibold ${
                          selected ? 'text-[#D4AF37]' : 'text-[#3B3731]'
                        }`}
                      >
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Description Input (1 - 500 characters) */}
              <View className="flex-row items-center justify-between mb-1.5">
                <Text className="text-sm font-poppins-semibold text-[#1E1C1A]">
                  Description
                </Text>
                <Text className="text-xs font-poppins-regular text-[#8C867E]">
                  {reportDescription.length}/500
                </Text>
              </View>

              <TextInput
                value={reportDescription}
                onChangeText={setReportDescription}
                maxLength={500}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                placeholder="Describe what is wrong with this book..."
                placeholderTextColor="#9A948B"
                className="h-24 bg-[#F3EFE4] border border-[#E2DAD0] rounded-2xl p-3.5 text-sm text-[#1E1C1A]"
              />

              {/* Submit / Cancel Buttons */}
              <View className="flex-row gap-2.5 mt-4">
                <TouchableOpacity
                  onPress={() => setShowReportModal(false)}
                  className="flex-1 h-12 rounded-2xl bg-[#EFECE3] items-center justify-center"
                >
                  <Text className="text-sm font-poppins-semibold text-[#5C5346]">
                    Cancel
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleSubmitReport}
                  disabled={isSubmittingReport}
                  className="flex-1 h-12 rounded-2xl bg-[#C83E37] items-center justify-center"
                >
                  {isSubmittingReport ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text className="text-sm font-poppins-semibold text-white">
                      Submit Report
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      {/* Shared Bottom Navigation */}
      <BottomNavigation
        activeTab="Explore"
        onTabPress={(tab) => onNavigateTab?.(tab)}
        onAiPress={onOpenAi}
      />
    </View>
  );
}