import { auth } from '../../lib/firebase';

const BASE_URL = 'https://localib-rest-api-2.onrender.com';

// ==========================================
// IN-MEMORY CACHE (Makes screen switches instant!)
// ==========================================
interface CacheEntry {
  data: any;
  timestamp: number;
}

const memoryCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 5 * 60 * 1000; // Keep cached data fresh for 5 minutes

function getCached(key: string) {
  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
    memoryCache.delete(key);
    return null;
  }
  return entry.data;
}

function setCached(key: string, data: any) {
  memoryCache.set(key, { data, timestamp: Date.now() });
}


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

// ==========================================
// 6. REPORTS ENDPOINT (/app/reports/)
// ==========================================

// ==========================================
// 6. REPORTS ENDPOINT (/app/reports/)
// ==========================================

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

export async function submitBookReportApi(payload: BookReportPayload) {
  return authFetch('/app/reports/', {
    method: 'POST',
    body: payload,
  });
}

// ==========================================
// STUDENT SETTINGS & ACCOUNT ENDPOINTS
// ==========================================

export async function addStudentPhoneApi(phoneNumber: string) {
  const res = await authFetch(
    `/app/students/phone?phone_number=${encodeURIComponent(phoneNumber)}`,
    { method: 'POST' }
  );
  clearApiCache('student_profile');
  return res;
}

export async function changeStudentEmailApi(payload: {
  email: string;
  otp: string;
  otpReturnToken: string;
}) {
  const res = await authFetch('/app/students/email', {
    method: 'PATCH',
    body: payload,
  });
  clearApiCache('student_profile');
  return res;
}

export async function addStudentExtraEmailApi(payload: {
  email: string;
  otp: string;
  otpReturnToken: string;
}) {
  const res = await authFetch('/app/students/extra-email', {
    method: 'PATCH',
    body: payload,
  });
  clearApiCache('student_profile');
  return res;
}

export async function deactivateStudentAccountApi() {
  const res = await authFetch('/app/students/deactivate', {
    method: 'POST',
  });
  clearApiCache();
  return res;
}

// ==========================================
// 5. PAGE BOOKMARKS ENDPOINTS (/api/books/...)
// ==========================================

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

// Call this whenever data changes (e.g., saving a book, reading a book, or signing out)
export function clearApiCache(prefix?: string) {
  if (!prefix) {
    memoryCache.clear();
    return;
  }
  for (const key of memoryCache.keys()) {
    if (key.startsWith(prefix)) {
      memoryCache.delete(key);
    }
  }
}

// Helper for authenticated requests
// Helper for authenticated requests (auto-refreshes token on 401!)
async function authFetch(
  endpoint: string,
  options: { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: any } = {}
) {
  const user = auth.currentUser;
  let token = user ? await user.getIdToken() : null;

  const makeRequest = (authToken: string | null) =>
    fetch(`${BASE_URL}${endpoint}`, {
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      ...(options.body ? { body: JSON.stringify(options.body) } : {}),
    });

  let response = await makeRequest(token);

  // If token expired, force-refresh Firebase token once and retry
  if (response.status === 401 && user) {
    token = await user.getIdToken(true);
    response = await makeRequest(token);
  }

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API Error (${response.status}): ${errorText}`);
  }

  if (response.status === 204) return null;
  return await response.json();
}

export async function getSearchHistoryApi() {
  return authFetch('/app/students/search-history');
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


// ==========================================
// 1. PROFILE (Cached)
// ==========================================
export async function resetPasswordApi(payload: {
  otp: string;
  otpReturnToken: string;
}) {
  return authFetch('/app/students/password/reset', {
    method: 'PATCH',
    body: payload,
  });
}

export async function logoutOtherDevicesApi() {
  return authFetch('/app/students/logout-others', {
    method: 'PATCH',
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

export async function uploadProfilePictureApi(file: SelectedFile) {
  const user = auth.currentUser;
  const token = user ? await user.getIdToken(true) : null;

  const formData = new FormData();
  const blob = await uriToBlob(file.uri, file.type);
  // Backend expects field name "profile_picture"
  formData.append('profile_picture', blob, file.name);

  const response = await fetch(`${BASE_URL}/app/students/me/profile-picture`, {
    method: 'PATCH',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Upload failed (${response.status}): ${errText}`);
  }

  clearApiCache('student_profile');
  return await response.json();
}



// ==========================================
// 1. PROFILE (Cached)
// ==========================================

export async function getStudentProfile(forceRefresh = false) {
  const cacheKey = 'student_profile';
  if (!forceRefresh) {
    const cached = getCached(cacheKey);
    if (cached) return cached;
  }

  const data = await authFetch('/app/students/me');
  setCached(cacheKey, data);
  return data;
}

// ==========================================
// 2. BOOKS & DASHBOARD ENDPOINTS (Cached)
// ==========================================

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

  const data = await authFetch(`/app/books?q=${encodeURIComponent(query)}`);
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

export async function recordBookReadHistory(bookId: string) {
  const res = await authFetch(`/app/books/${bookId}/save`, {
    method: 'POST',
  });
  // Clear read-history cache so the Read tab updates with this newly opened book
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

// ==========================================
// 3. REGISTRATION & OTP ENDPOINTS
// ==========================================

export interface SelectedFile {
  uri: string;
  name: string;
  type: string;
}

export interface RegistrationPayload {
  otp: string;
  returnToken: string;
  firstName: string;
  lastName: string;
  studentNum: string;
  institute: string;
  program: string;
  year: string;
  id_photo: SelectedFile;
  id_selfie: SelectedFile;
  ovrf_photo: SelectedFile;
}

export async function sendRegistrationOtp(email: string) {
  const response = await fetch(`${BASE_URL}/app/otp/codes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contact: email,
      type: 'email',
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Failed to send OTP (${response.status}): ${errText}`);
  }

  return await response.json();
}

function uriToBlob(uri: string, mimeType?: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.onload = function () {
      const rawBlob = xhr.response;
      const typedBlob = new Blob([rawBlob], { type: mimeType || 'image/jpeg' });
      resolve(typedBlob);
    };
    xhr.onerror = function () {
      reject(new Error('Failed to read local file into Blob'));
    };
    xhr.responseType = 'blob';
    xhr.open('GET', uri, true);
    xhr.send(null);
  });
}

// ==========================================
// 4. AI CHAT ENDPOINTS
// ==========================================



export async function getAiConversationsApi() {
  return authFetch('/app/ai-chat/conversations');
}

export async function createAiConversationApi() {
  const data = await authFetch('/app/ai-chat/conversations', {
    method: 'POST',
  });
  console.log('CREATE CONVERSATION RESPONSE:', JSON.stringify(data));
  return data;
}

export async function getAiConversationMessagesApi(conversationId: string) {
  return authFetch(`/app/ai-chat/conversations/${conversationId}/messages`);
}

export async function sendAiMessageApi(
  conversationId: string,
  message: string
) {
  return authFetch(`/app/ai-chat/conversations/${conversationId}/messages`, {
    method: 'POST',
    body: { message },
  });
}

export async function deleteAiConversationApi(conversationId: string) {
  return authFetch(`/app/ai-chat/conversations/${conversationId}`, {
    method: 'DELETE',
  });
}

export async function submitStudentRegistration(payload: RegistrationPayload) {
  const formData = new FormData();

  formData.append('otp', payload.otp);
  formData.append('returnToken', payload.returnToken);
  formData.append('firstName', payload.firstName);
  formData.append('lastName', payload.lastName);
  formData.append('studentNum', payload.studentNum);
  formData.append('institute', payload.institute);
  formData.append('program', payload.program);
  formData.append('year', payload.year);

  const [idPhotoBlob, idSelfieBlob, ovrfPhotoBlob] = await Promise.all([
    uriToBlob(payload.id_photo.uri, payload.id_photo.type),
    uriToBlob(payload.id_selfie.uri, payload.id_selfie.type),
    uriToBlob(payload.ovrf_photo.uri, payload.ovrf_photo.type),
  ]);

  formData.append('id_photo', idPhotoBlob, payload.id_photo.name);
  formData.append('id_selfie', idSelfieBlob, payload.id_selfie.name);
  formData.append('ovrf_photo', ovrfPhotoBlob, payload.ovrf_photo.name);

  const response = await fetch(`${BASE_URL}/app/registrations/`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Registration failed (${response.status}): ${errText}`);
  }

  return await response.json();
}