import { auth, getAppCheckToken } from "../firebase";
export { getAppCheckToken } from "../firebase";

export async function getAppCheckHeaders(): Promise<Record<string, string>> {
  const appCheckToken = await getAppCheckToken();
  return appCheckToken ? { 'X-Firebase-AppCheck': appCheckToken } : {};
}

export const BASE_URL = 'https://localib-rest-api-2.onrender.com';

export const COVER_BASE_URL = 'https://localib-rest-api.onrender.com';

export function getCoverUrl(coverPath?: string) {
  if (!coverPath) return undefined;
  return coverPath.startsWith('http')
    ? coverPath
    : `${COVER_BASE_URL}${coverPath.startsWith('/') ? '' : '/'}${coverPath}`;
}

export function resolveProfileFileUrl(fileEntry: unknown): string | null {
  const rawPath =
    typeof fileEntry === 'string'
      ? fileEntry
      : fileEntry && typeof fileEntry === 'object'
        ? (fileEntry as Record<string, unknown>).url ||
          (fileEntry as Record<string, unknown>).path ||
          (fileEntry as Record<string, unknown>).fileUrl
        : null;

  if (typeof rawPath !== 'string' || !rawPath || rawPath === 'string') {
    return null;
  }
  return rawPath.startsWith('http')
    ? rawPath
    : `${COVER_BASE_URL}${rawPath.startsWith('/') ? '' : '/'}${rawPath}`;
}

interface CacheEntry {
  data: any;
  timestamp: number;
}

const memoryCache = new Map<string, CacheEntry>();

const CACHE_TTL_MS = 5 * 60 * 1000;

export function getCached(key: string) {
  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
    memoryCache.delete(key);
    return null;
  }
  return entry.data;
}

export function setCached(key: string, data: any) {
  memoryCache.set(key, { data, timestamp: Date.now() });
}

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

export async function authFetch(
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

export function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

export function firstString(...values: unknown[]): string | undefined {
  return values.find(
    (value): value is string => typeof value === 'string' && value.length > 0
  );
}

export function firstText(...values: unknown[]): string | undefined {
  const value = values.find(
    (candidate) =>
      (typeof candidate === 'string' && candidate.length > 0) ||
      (typeof candidate === 'number' && Number.isFinite(candidate))
  );
  return value === undefined ? undefined : String(value);
}

export function firstFiniteNumber(...values: unknown[]): number | undefined {
  for (const value of values) {
    const number =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && value.trim()
          ? Number(value)
          : NaN;
    if (Number.isFinite(number)) return number;
  }
  return undefined;
}

export function uriToBlob(uri: string, mimeType?: string): Promise<Blob> {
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
