import AsyncStorage from "@react-native-async-storage/async-storage";
import { auth } from "../firebase";
import { authFetch, clearApiCache, COVER_BASE_URL, getCached, setCached, getCoverUrl, asRecord, firstString, firstText, firstFiniteNumber } from "./client";
import type { ActiveReadingItem, BookItem, BookReportPayload, CuratedBookItem, DashboardCategory, DashboardData, PageBookmark, ReadableBookItem, ReadingProgress, SearchCategoryQuickItem, SearchDiscoveryData } from "./types";

export async function toggleSaveBookApi(bookId: string, currentlySaved: boolean) {
  if (currentlySaved) {
    const res = await authFetch(`/app/books/${bookId}/unsave`, {
      method: 'DELETE',
    });
    clearApiCache('saved_books');
    clearApiCache('featured_books');
    return res;
  } else {
    const res = await authFetch(`/app/books/${bookId}/save`, {
      method: 'POST',
    });
    clearApiCache('saved_books');
    clearApiCache('featured_books');
    return res;
  }
}

export async function submitBookReportApi(payload: BookReportPayload) {
  return authFetch('/app/reports/', {
    method: 'POST',
    body: {
      ...payload,
      accountId: payload.accountId || auth.currentUser?.uid || null,
    },
  });
}

export async function getBookBookmarksApi(bookId: string) {
  return authFetch(`/api/books/${bookId}/bookmarks`);
}

export async function saveBookBookmarkApi(
  bookId: string,
  payload: {
    page: number;
    note: string;
    bookTitle: string;
    coverUrl: string;
  }
) {
  return authFetch(`/api/books/${bookId}/bookmarks`, {
    method: 'POST',
    body: payload,
  });
}

export async function deleteBookBookmarkApi(bookId: string, page: number) {
  return authFetch(`/api/books/${bookId}/bookmarks/${page}`, {
    method: 'DELETE',
  });
}

export async function getTopReadBooksApi(forceRefresh = false) {
  const cacheKey = 'top_read_books';
  if (!forceRefresh) {
    const cached = getCached(cacheKey);
    if (cached) return cached;
  }

  const data = await authFetch('/app/books/top-read');
  setCached(cacheKey, data);
  return data;
}

export async function getSearchHistoryApi() {
  return authFetch('/app/students/search-history');
}

function normalizeSearchBook(
  value: unknown,
  fallbackCategory = 'Digital Archive',
  index = 0
): BookItem {
  const book = asRecord(value);
  const details = asRecord(book.details);
  const files = asRecord(book.files);
  const cover = asRecord(files.cover);
  const directCover = asRecord(book.cover);
  const classification = asRecord(book.classification);
  const coverPath = firstString(
    cover.path,
    cover.url,
    directCover.path,
    directCover.url,
    book.coverUrl,
    book.cover_url,
    book.cover
  );
  const authors = details.authors ?? book.authors;
  const readCount = firstFiniteNumber(
    book.readCount,
    book.read_count,
    book.reads
  );
  const authorName =
    (Array.isArray(authors)
      ? authors
          .filter((author): author is string => typeof author === 'string')
          .join(', ')
      : '') ||
    firstString(
      details.author,
      details.authorName,
      book.author,
      book.authorName
    ) ||
    'Unknown Author';
  const coverUrl =
    coverPath && coverPath !== 'string' ? getCoverUrl(coverPath) : undefined;

  return {
    id: String(book.id ?? `${fallbackCategory}-${index}`),
    title: firstString(details.title, book.title) || 'Untitled Book',
    author: authorName,
    category:
      firstString(
        classification.categoryName,
        classification.category,
        book.category,
        book.categoryName
      ) ||
      fallbackCategory,
    cover: coverUrl ? { uri: coverUrl } : undefined,
    isSaved: Boolean(book.is_saved ?? book.isSaved),
    description: firstString(details.description),
    readCount,
    yearPublished: firstText(
      details.publicationYear,
      book.publicationYear,
      book.yearPublished
    ),
  };
}

export async function getSearchDiscoveryDataApi(): Promise<SearchDiscoveryData> {
  const [featuredResult, historyResult] = await Promise.all([
    getFeaturedBooksByCategory().catch((error: unknown) => {
      console.error('Failed to load search shelves:', error);
      return null;
    }),
    getSearchHistoryApi().catch((error: unknown) => {
      console.error('Failed to load recent searches:', error);
      return null;
    }),
  ]);
  const featured = asRecord(featuredResult);
  const rawCategories = Array.isArray(featured.categories)
    ? featured.categories
    : [];
  const categories: SearchCategoryQuickItem[] = rawCategories.map(
    (value, index) => {
      const category = asRecord(value);
      const name = firstString(category.name) || `Shelf ${index + 1}`;
      const rawBooks = Array.isArray(category.books) ? category.books : [];

      return {
        id: String(category.id ?? index),
        name,
        books: rawBooks.map((book, bookIndex) =>
          normalizeSearchBook(book, name, bookIndex)
        ),
      };
    }
  );

  const history = asRecord(historyResult);
  const rawTerms = Array.isArray(historyResult)
    ? historyResult
    : Array.isArray(history.items)
      ? history.items
      : Array.isArray(history.history)
        ? history.history
        : [];
  const recentSearches = rawTerms
    .map((value) => {
      if (typeof value === 'string') return value;
      const term = asRecord(value);
      return firstString(term.search_term, term.term, term.query);
    })
    .filter((term): term is string => Boolean(term));

  return {
    categories,
    recentSearches: Array.from(new Set(recentSearches)),
  };
}

export async function searchBooksForScreenApi(
  query: string
): Promise<BookItem[]> {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return [];

  let result: unknown;
  let searchError: unknown;
  try {
    result = await searchBooksApi(query.trim());
  } catch (error) {
    searchError = error;
    console.error('Book search endpoint failed:', error);
  }
  const response = asRecord(result);
  let rawBooks = Array.isArray(result)
    ? result
    : Array.isArray(response.items)
      ? response.items
      : Array.isArray(response.books)
        ? response.books
        : Array.isArray(response.results)
          ? response.results
          : [];

  const cacheKey = 'book_search_index';
  let indexItems: unknown[] = [];
  try {
    let searchIndex = getCached(cacheKey);
    if (!searchIndex) {
      searchIndex = await authFetch('/app/books/search-index');
      setCached(cacheKey, searchIndex);
    }
    const items = asRecord(searchIndex).items;
    indexItems = Array.isArray(items) ? items : [];
  } catch (error) {
    console.error('Failed to load search index:', error);
  }

  const indexedMatches = indexItems.filter((item: unknown) => {
    const book = asRecord(item);
    const details = asRecord(book.details);
    const classification = asRecord(book.classification);
    const rawAuthors = details.authors ?? book.authors;
    const authors = Array.isArray(rawAuthors)
      ? rawAuthors.filter(
          (author): author is string => typeof author === 'string'
        )
      : [];
    const searchableValues = [
      book.title,
      ...authors,
      classification.categoryName,
      classification.category,
      book.category,
      book.categoryName,
      book.readCount,
      book.read_count,
      book.reads,
      details.publicationYear,
      book.publicationYear,
      book.yearPublished,
    ];
    return searchableValues.some(
      (value) =>
        value !== undefined &&
        String(value).toLowerCase().includes(normalizedQuery)
    );
  });
  if (searchError && rawBooks.length === 0 && indexedMatches.length === 0) {
    throw searchError;
  }
  const uniqueRawBooks = Array.from(
    new Map(
      [...indexedMatches, ...rawBooks].map((book: unknown, index) => {
        const id = asRecord(book).id;
        return [String(id ?? `search-result-${index}`), book] as const;
      })
    ).values()
  );
  const books = uniqueRawBooks.map((book, index) =>
    normalizeSearchBook(book, undefined, index)
  );
  return Promise.all(
    books.map(async (book, index) => {
      if (book.cover) return book;

      try {
        const details = await getBookById(book.id);
        const detailedBook = normalizeSearchBook(
          { ...asRecord(details), id: book.id },
          book.category,
          index
        );
        return {
          ...detailedBook,
          author:
            detailedBook.author === 'Unknown Author'
              ? book.author
              : detailedBook.author,
          category: book.category || detailedBook.category,
          isSaved: book.isSaved ?? detailedBook.isSaved,
          readCount: detailedBook.readCount ?? book.readCount,
          yearPublished:
            detailedBook.yearPublished ?? book.yearPublished,
        };
      } catch (error) {
        console.error(
          `Failed to load search result details for ${book.id}:`,
          error
        );
        return book;
      }
    })
  );
}

export async function deleteSearchHistoryTermApi(searchTerm: string) {
  return authFetch(
    `/app/students/search-history/${encodeURIComponent(searchTerm)}`,
    {
      method: 'DELETE',
    }
  );
}

export async function wipeSearchHistoryApi() {
  return authFetch('/app/students/search-history/wipe', {
    method: 'DELETE',
  });
}

export async function deleteReadHistoryItemApi(bookId: string) {
  const res = await authFetch(`/app/students/read-history/${bookId}`, {
    method: 'DELETE',
  });
  clearApiCache('read_history');
  return res;
}

export async function wipeReadHistoryApi() {
  const res = await authFetch('/app/students/read-history/wipe', {
    method: 'DELETE',
  });
  clearApiCache('read_history');
  return res;
}

export async function getFeaturedBooksByCategory(forceRefresh = false) {
  const cacheKey = 'featured_books';
  if (!forceRefresh) {
    const cached = getCached(cacheKey);
    if (cached) return cached;
  }

  const data = await authFetch('/app/books/featured');
  setCached(cacheKey, data);
  return data;
}

export async function getBookById(bookId: string, forceRefresh = false) {
  const cacheKey = `book_${bookId}`;
  if (!forceRefresh) {
    const cached = getCached(cacheKey);
    if (cached) return cached;
  }

  const data = await authFetch(`/app/books/${bookId}`);
  setCached(cacheKey, data);
  return data;
}

export async function searchBooksApi(query: string) {
  const cacheKey = `search_${query.trim().toLowerCase()}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const data = await authFetch(
    `/app/books/search?searchQuery=${encodeURIComponent(query)}`
  );
  setCached(cacheKey, data);
  return data;
}

export async function getBookReadUrl(bookId: string): Promise<string | null> {
  const cacheKey = `read_url_${bookId}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const data = await authFetch(`/app/books/${bookId}/read`);
  const url = data?.bookUrl || null;
  if (url) setCached(cacheKey, url);
  return url;
}

export async function getReaderPdfUrl(
  bookId: string,
  fallbackUrl?: string
): Promise<string | null> {
  const rawUrl = (await getBookReadUrl(bookId)) || fallbackUrl;
  if (!rawUrl) return null;

  return rawUrl.startsWith('http')
    ? rawUrl
    : `${COVER_BASE_URL}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`;
}

export async function downloadBookPdfApi(url: string): Promise<string> {
  const user = auth.currentUser;
  const token = user ? await user.getIdToken() : null;
  const headers: Record<string, string> = {};

  if (token && url.startsWith(COVER_BASE_URL)) {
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
      const dataUrl = reader.result;
      if (typeof dataUrl !== 'string') {
        reject(new Error('Failed to read PDF data'));
        return;
      }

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

function getReaderStorageKey(bookId: string, type: 'progress' | 'bookmarks') {
  const userId = auth.currentUser?.uid || 'guest';
  return type === 'progress'
    ? `@localib_progress_${userId}_${bookId}`
    : `@localib_page_bookmarks_${userId}_${bookId}`;
}

function isPageBookmark(value: unknown): value is PageBookmark {
  return (
    typeof value === 'object' &&
    value !== null &&
    'page' in value &&
    typeof value.page === 'number' &&
    'note' in value &&
    typeof value.note === 'string' &&
    'createdAt' in value &&
    typeof value.createdAt === 'string'
  );
}

function isReadingProgress(value: unknown): value is ReadingProgress {
  return (
    typeof value === 'object' &&
    value !== null &&
    'currentPage' in value &&
    typeof value.currentPage === 'number' &&
    'updatedAt' in value &&
    typeof value.updatedAt === 'number' &&
    (!('totalPages' in value) ||
      typeof value.totalPages === 'number' ||
      value.totalPages === null)
  );
}

export async function getStoredPageBookmarks(
  bookId: string
): Promise<PageBookmark[]> {
  const raw = await AsyncStorage.getItem(getReaderStorageKey(bookId, 'bookmarks'));
  if (!raw) return [];

  const bookmarks: unknown = JSON.parse(raw);
  if (!Array.isArray(bookmarks) || !bookmarks.every(isPageBookmark)) {
    throw new Error('Stored page bookmarks are invalid');
  }
  return bookmarks.filter(isPageBookmark);
}

export async function saveStoredPageBookmarks(
  bookId: string,
  bookmarks: PageBookmark[]
): Promise<void> {
  await AsyncStorage.setItem(
    getReaderStorageKey(bookId, 'bookmarks'),
    JSON.stringify(bookmarks)
  );
}

export async function getStoredReadingProgress(
  bookId: string
): Promise<ReadingProgress | null> {
  const raw = await AsyncStorage.getItem(getReaderStorageKey(bookId, 'progress'));
  if (!raw) return null;

  const progress: unknown = JSON.parse(raw);
  if (!isReadingProgress(progress)) {
    throw new Error('Stored reading progress is invalid');
  }
  return progress;
}

export async function saveStoredReadingProgress(
  bookId: string,
  progress: ReadingProgress
): Promise<void> {
  await AsyncStorage.setItem(
    getReaderStorageKey(bookId, 'progress'),
    JSON.stringify(progress)
  );
}

export async function recordBookReadHistory(bookId: string) {
  const res = await authFetch(`/app/students/read-history/${bookId}`, {
    method: 'POST',
  });
  clearApiCache('read_history');
  return res;
}

export async function getReadHistoryApi(pageSize = 30, forceRefresh = false) {
  const cacheKey = `read_history_${pageSize}`;
  if (!forceRefresh) {
    const cached = getCached(cacheKey);
    if (cached) return cached;
  }

  const data = await authFetch(`/app/students/read-history?pageSize=${pageSize}`);
  setCached(cacheKey, data);
  return data;
}

function getPositiveNumber(value: unknown): number | undefined {
  const numberValue =
    typeof value === 'number'
      ? value
      : typeof value === 'string'
        ? Number(value)
        : Number.NaN;
  return Number.isFinite(numberValue) && numberValue > 0
    ? numberValue
    : undefined;
}

function getId(value: unknown): string | undefined {
  if (typeof value === 'string' && value.length > 0) return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return undefined;
}

async function hydrateReadHistoryBook(
  bookId: string,
  index: number,
  savedIds: Set<string>
): Promise<ActiveReadingItem | null> {
  try {
    const bookData = asRecord(await getBookById(bookId));
    const details = asRecord(bookData.details);
    const files = asRecord(bookData.files);
    const cover = asRecord(files.cover);
    const pdf = asRecord(files.pdf);
    let progress: ReadingProgress | null = null;
    try {
      progress = await getStoredReadingProgress(bookId);
    } catch (error) {
      console.error(`Failed to load local progress for book ${bookId}:`, error);
    }

    const rawAuthors = details.authors;
    const authorName = Array.isArray(rawAuthors)
      ? rawAuthors
          .filter((author): author is string => typeof author === 'string')
          .join(', ')
      : firstString(details.author) || 'Unknown Author';
    const coverPath = firstString(cover.path);
    const coverUrl =
      coverPath && coverPath !== 'string' ? getCoverUrl(coverPath) : undefined;
    const totalPages =
      getPositiveNumber(progress?.totalPages) ||
      getPositiveNumber(details.pageCount) ||
      getPositiveNumber(pdf.pages);
    const currentPage = Math.max(1, progress?.currentPage || 1);
    const progressPercent = totalPages
      ? Math.min(100, Math.max(1, Math.round((currentPage / totalPages) * 100)))
      : currentPage > 1
        ? 25
        : 5;

    return {
      id: bookId,
      title: firstString(details.title) || 'Untitled Book',
      author: authorName,
      cover: coverUrl ? { uri: coverUrl } : undefined,
      isSaved: savedIds.has(bookId),
      description:
        firstString(details.description) ||
        `Written by ${authorName}. Tap Continue Reading to pick up where you left off.`,
      yearPublished: getId(details.publicationYear),
      languages: firstString(details.language),
      pageCount: totalPages,
      totalPages,
      currentPage,
      progressPercent,
      lastReadAt: progress?.updatedAt || Date.now() - index * 1000,
    };
  } catch (error) {
    console.error(`Failed to load read-history book ${bookId}:`, error);
    return null;
  }
}

async function hydrateSavedQueueBook(
  bookId: string
): Promise<ReadableBookItem | null> {
  try {
    const bookData = asRecord(await getBookById(bookId));
    const details = asRecord(bookData.details);
    const files = asRecord(bookData.files);
    const cover = asRecord(files.cover);
    const pdf = asRecord(files.pdf);
    const rawAuthors = details.authors;
    const authorName = Array.isArray(rawAuthors)
      ? rawAuthors
          .filter((author): author is string => typeof author === 'string')
          .join(', ')
      : firstString(details.author) || 'Unknown Author';
    const coverPath = firstString(cover.path);
    const coverUrl =
      coverPath && coverPath !== 'string' ? getCoverUrl(coverPath) : undefined;

    return {
      id: bookId,
      title: firstString(details.title) || 'Untitled Book',
      author: authorName,
      cover: coverUrl ? { uri: coverUrl } : undefined,
      isSaved: true,
      description: firstString(details.description),
      pageCount:
        getPositiveNumber(details.pageCount) || getPositiveNumber(pdf.pages),
    };
  } catch (error) {
    console.error(`Failed to load saved queue book ${bookId}:`, error);
    return null;
  }
}

export async function getReadTabDataApi(): Promise<{
  readingList: ActiveReadingItem[];
  upNextQueue: ReadableBookItem[];
}> {
  const [historyResult, savedResult] = await Promise.all([
    getReadHistoryApi(30, true).catch((error: unknown) => {
      console.error('Failed to load read history:', error);
      return { items: [] };
    }),
    getSavedBooksApi().catch((error: unknown) => {
      console.error('Failed to load saved books:', error);
      return [] as string[];
    }),
  ]);
  const history = asRecord(historyResult);
  const rawEntries = Array.isArray(historyResult)
    ? historyResult
    : Array.isArray(history.items)
      ? history.items
      : Array.isArray(history.books)
        ? history.books
        : [];
  const historyIds = Array.from(
    new Set(
      rawEntries
        .map((entry) => {
          if (typeof entry === 'string' || typeof entry === 'number') {
            return getId(entry);
          }
          const record = asRecord(entry);
          return (
            getId(record.bookId) ||
            getId(record.book_id) ||
            getId(record.id)
          );
        })
        .filter((id): id is string => Boolean(id))
    )
  );
  const savedIds = Array.isArray(savedResult) ? savedResult : [];
  const savedIdSet = new Set(savedIds);
  const readingItems = await Promise.all(
    historyIds.map((bookId, index) =>
      hydrateReadHistoryBook(bookId, index, savedIdSet)
    )
  );
  const readingList = readingItems
    .filter((item): item is ActiveReadingItem => item !== null)
    .sort((left, right) => right.lastReadAt - left.lastReadAt);
  const historyIdSet = new Set(historyIds);
  const queueIds = savedIds.filter((id) => !historyIdSet.has(id)).slice(0, 10);
  const queueItems = await Promise.all(queueIds.map(hydrateSavedQueueBook));

  return {
    readingList,
    upNextQueue: queueItems.filter(
      (item): item is ReadableBookItem => item !== null
    ),
  };
}

export async function removeReadHistoryItemDataApi(bookId: string) {
  await deleteReadHistoryItemApi(bookId);
  try {
    await AsyncStorage.removeItem(getReaderStorageKey(bookId, 'progress'));
  } catch (error) {
    console.error(`Failed to remove local progress for book ${bookId}:`, error);
  }
}

export async function clearReadHistoryDataApi(bookIds: string[]) {
  await wipeReadHistoryApi();
  await Promise.all(
    bookIds.map(async (bookId) => {
      try {
        await AsyncStorage.removeItem(getReaderStorageKey(bookId, 'progress'));
      } catch (error) {
        console.error(`Failed to remove local progress for book ${bookId}:`, error);
      }
    })
  );
}

export async function getSavedBooksApi(pageSize = 50, forceRefresh = false): Promise<string[]> {
  const cacheKey = `saved_books_${pageSize}`;
  if (!forceRefresh) {
    const cached = getCached(cacheKey);
    if (cached) return cached;
  }

  const data = await authFetch(`/app/students/saved?page_size=${pageSize}`);
  const rawItems: any[] = Array.isArray(data)
    ? data
    : data?.items || data?.books || [];

  const savedIds = rawItems
    .map((entry: any) =>
      typeof entry === 'string'
        ? entry
        : String(entry.bookId || entry.book_id || entry.id || '')
    )
    .filter(Boolean);

  setCached(cacheKey, savedIds);
  return savedIds;
}

async function hydrateSavedBooks(
  savedBookIds: string[],
  catalogById: Map<string, CuratedBookItem> = new Map(),
  forceRefresh = false
): Promise<CuratedBookItem[]> {
  const resolvedBooks = await Promise.all(
    savedBookIds.map(async (id): Promise<CuratedBookItem | null> => {
      const existing = catalogById.get(id);
      if (existing) return { ...existing, isSaved: true };

      try {
        const fullData = await getBookById(id, forceRefresh);
        const details = fullData?.details || {};
        const coverPath = fullData?.files?.cover?.path;
        const coverUrl =
          coverPath === 'string' ? undefined : getCoverUrl(coverPath);
        const authorName = Array.isArray(details.authors)
          ? details.authors.join(', ')
          : details.author || 'Unknown Author';

        return {
          id,
          title: details.title || 'Untitled Book',
          author: authorName,
          category:
            fullData?.classification?.categoryName || 'Saved Archive',
          cover: coverUrl ? { uri: coverUrl } : undefined,
          isSaved: true,
          description: details.description,
          readCount: firstFiniteNumber(
            fullData?.readCount,
            fullData?.read_count,
            fullData?.reads,
            details.readCount,
            details.read_count,
            details.reads
          ),
        };
      } catch (error: unknown) {
        console.error(`Failed to load saved book ${id}:`, error);
        return null;
      }
    })
  );

  return resolvedBooks.filter(
    (book): book is CuratedBookItem => book !== null
  );
}

export async function getSavedBooksDataApi(): Promise<{
  books: CuratedBookItem[];
  count: number;
}> {
  const savedBookIds = await getSavedBooksApi();
  return {
    books: await hydrateSavedBooks(savedBookIds),
    count: savedBookIds.length,
  };
}

export async function getDashboardDataApi(
  forceRefresh = false
): Promise<DashboardData> {
  const [featuredRaw, topReadRaw, savedBookIds] = await Promise.all([
    getFeaturedBooksByCategory(forceRefresh),
    getTopReadBooksApi(forceRefresh).catch(() => ({ items: [] })),
    getSavedBooksApi(50, forceRefresh).catch(() => [] as string[]),
  ]);
  const savedIdSet = new Set<string>(savedBookIds);
  const rawCategories = featuredRaw?.categories || [];
  const categoryNameById = new Map<string, string>();

  rawCategories.forEach((category: any, index: number) => {
    if (category.id !== undefined) {
      categoryNameById.set(
        String(category.id),
        category.name || `Shelf ${index + 1}`
      );
    }
  });

  const categories: DashboardCategory[] = rawCategories.map(
    (category: any, index: number) => {
      const categoryName = category.name || `Shelf ${index + 1}`;
      const rawBooks = category.books || [];

      return {
        id: String(category.id ?? index),
        name: categoryName,
        books: rawBooks.map((book: any, bookIndex: number) => {
          const authorName = Array.isArray(book.details?.authors)
            ? book.details.authors.join(', ')
            : book.details?.author || book.author || 'Unknown Author';
          const rawReadCount = book.readCount ?? book.read_count;
          const coverUrl = getCoverUrl(book.files?.cover?.path);

          return {
            id: String(book.id ?? `${index}-${bookIndex}`),
            title: book.details?.title || book.title || 'Untitled Book',
            author: authorName,
            category: categoryName,
            cover: coverUrl ? { uri: coverUrl } : undefined,
            isSaved:
              savedIdSet.has(String(book.id)) ||
              Boolean(book.saved ?? book.is_saved ?? book.isSaved),
            description: book.details?.description,
            readCount:
              typeof rawReadCount === 'number' ? rawReadCount : undefined,
          };
        }),
      };
    }
  );

  const rawTopBooks: any[] = Array.isArray(topReadRaw)
    ? topReadRaw
    : topReadRaw?.items || topReadRaw?.books || [];
  const mappedTopBooks: CuratedBookItem[] = rawTopBooks.map(
    (book: any, index: number) => {
      const authorName = Array.isArray(book.details?.authors)
        ? book.details.authors.join(', ')
        : book.details?.author || book.author || 'Unknown Author';
      const categoryId = book.classification?.categoryId;
      const category =
        book.classification?.categoryName ||
        (categoryId ? categoryNameById.get(String(categoryId)) : undefined) ||
        book.category ||
        'Top Read';
      const rawReadCount =
        book.readCount ?? book.read_count ?? book.reads;
      const coverUrl = getCoverUrl(book.files?.cover?.path);

      return {
        id: String(book.id ?? `top-${index}`),
        title: book.details?.title || book.title || 'Untitled Book',
        author: authorName,
        category,
        cover: coverUrl ? { uri: coverUrl } : undefined,
        isSaved: Boolean(book.saved ?? book.is_saved ?? book.isSaved),
        description: book.details?.description,
        readCount:
          typeof rawReadCount === 'number' ? rawReadCount : undefined,
      };
    }
  );

  const enrichedTopBooks = await Promise.all(
    mappedTopBooks.slice(0, 15).map(async (item) => {
      if (item.description && typeof item.readCount === 'number') return item;
      try {
        const fullData = await getBookById(item.id, forceRefresh);
        const readCount =
          fullData?.readCount ?? fullData?.read_count ?? fullData?.reads;
        return {
          ...item,
          description:
            fullData?.details?.description ||
            fullData?.description ||
            item.description,
          readCount:
            typeof readCount === 'number' ? readCount : item.readCount,
        };
      } catch {
        return item;
      }
    })
  );
  const topReadBooks = enrichedTopBooks
    .sort((first, second) => (second.readCount ?? 0) - (first.readCount ?? 0))
    .slice(0, 15);

  const catalogById = new Map<string, CuratedBookItem>();
  categories.forEach((category) => {
    category.books.forEach((book) => catalogById.set(book.id, book));
  });
  topReadBooks.forEach((book) => {
    if (!catalogById.has(book.id)) catalogById.set(book.id, book);
  });

  const resolvedSavedBooks = await hydrateSavedBooks(
    savedBookIds,
    catalogById,
    forceRefresh
  );

  return { categories, topReadBooks, savedBooks: resolvedSavedBooks };
}

export async function getBookDetailsData(book: ReadableBookItem) {
  const bookId = String(book.id);
  const [response, savedIds] = await Promise.all([
    getBookById(bookId),
    getSavedBooksApi().catch(() => [] as string[]),
  ]);
  const details = response?.details || {};
  const classification = response?.classification || {};
  const files = response?.files || {};
  const pdfPath =
    files.book?.path ||
    files.pdf?.path ||
    files.document?.path ||
    files.file?.path;
  const authorName = Array.isArray(details.authors)
    ? details.authors.join(', ')
    : book.author;

  return {
    book: {
      ...book,
      title: details.title || book.title,
      author: authorName || book.author,
      synopsis: details.description || book.description || book.synopsis,
      yearPublished: details.publicationYear || book.yearPublished,
      languages: details.language || book.languages,
      pageCount: details.pageCount || files.pdf?.pages || book.pageCount,
      pdfUrl: pdfPath || book.pdfUrl,
      readCount: firstFiniteNumber(
        response?.readCount,
        response?.read_count,
        response?.reads,
        details.readCount,
        details.read_count,
        details.reads,
        book.readCount
      ),
      tags:
        Array.isArray(classification.tags) && classification.tags.length > 0
          ? classification.tags
          : book.tags,
    },
    isSaved:
      savedIds.includes(bookId) ||
      Boolean(response?.saved ?? response?.isSaved ?? book.isSaved),
  };
}

export async function getSameShelfBooksData(
  categoryName: string,
  currentBookId: string
): Promise<BookItem[]> {
  const raw = await getFeaturedBooksByCategory();
  const categories = raw?.categories || [];
  const matched = categories.find((category: any) => category.name === categoryName);
  if (!matched) return [];

  return (matched.books || [])
    .filter((item: any) => String(item.id) !== currentBookId)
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
}
