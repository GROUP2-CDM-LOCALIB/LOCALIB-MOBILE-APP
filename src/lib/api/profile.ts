import { auth } from "../firebase";
import { authFetch, BASE_URL, COVER_BASE_URL, clearApiCache, getCached, setCached, resolveProfileFileUrl, asRecord, uriToBlob } from "./client";
import type { ProfileDocument, ProfileSettingsData, SelectedFile, StudentProfileData } from "./types";

export async function getProfileSettingsData(): Promise<ProfileSettingsData> {
  const data = await getStudentProfile(true);
  const first = data?.personalInfo?.firstName || '';
  const last = data?.personalInfo?.lastName || '';
  const fullName = `${first} ${last}`.trim() || 'Student Reader';
  const contact = data?.contactInfo || {};

  return {
    fullName,
    studentNum: data?.academicInfo?.studentNum || '—',
    avatarUrl: resolveProfileFileUrl(data?.files?.profilePicture),
    primaryEmail:
      contact.email && contact.email !== 'string'
        ? contact.email
        : getCurrentUserEmail(),
    extraEmail:
      contact.extraEmail && contact.extraEmail !== 'string'
        ? contact.extraEmail
        : '',
    phone: contact.phone && contact.phone !== 'string' ? contact.phone : '',
  };
}

export function getCurrentUserEmail(): string {
  return auth.currentUser?.email || '';
}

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
  const responseText = await response.text();
  if (!responseText.trim()) return null;

  const responseData: unknown = JSON.parse(responseText);
  return asRecord(responseData);
}

export async function uploadProfileSettingsPicture(
  file: SelectedFile
): Promise<string> {
  const response = await uploadProfilePictureApi(file);
  const files = asRecord(response?.files);
  return (
    resolveProfileFileUrl(files.profilePicture) ||
    resolveProfileFileUrl(response?.profilePicture) ||
    file.uri
  );
}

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

function formatStudentYear(rawYear?: string) {
  if (!rawYear) return 'Student';
  const yearOnly = rawYear.slice(0, 4);
  const yearLabels: Record<string, string> = {
    '2026': '1st Year',
    '2025': '2nd Year',
    '2024': '3rd Year',
    '2023': '4th Year',
  };
  return yearLabels[yearOnly] || yearOnly;
}

function getProfileFileUrl(fileEntry: unknown): string | null {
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

function getProfileDocument(
  key: string,
  title: string,
  fallbackName: string,
  fileEntry: unknown,
  studentNum: string,
  status: string,
  token: string | null
): ProfileDocument {
  const fileUrl = getProfileFileUrl(fileEntry);
  const cleanUrl = fileUrl?.split('?')[0];
  const fileName = cleanUrl?.split('/').pop() || fallbackName;
  const headers =
    token && fileUrl?.startsWith(COVER_BASE_URL)
      ? { Authorization: `Bearer ${token}` }
      : undefined;

  return {
    key,
    title,
    fileName: fileUrl ? fileName : fallbackName.replace('{studentNum}', studentNum),
    fileUrl,
    isVerified: Boolean(fileUrl || status === 'Verified'),
    headers,
  };
}

export async function getProfileScreenData(): Promise<StudentProfileData> {
  const [data, token] = await Promise.all([
    getStudentProfile(),
    auth.currentUser ? auth.currentUser.getIdToken() : Promise.resolve(null),
  ]);
  const first = data?.personalInfo?.firstName || data?.firstName || '';
  const last = data?.personalInfo?.lastName || data?.lastName || '';
  const fullName = `${first} ${last}`.trim() || 'Student Reader';
  const studentNum = data?.academicInfo?.studentNum || data?.studentNum || '—';
  const yearLevel = formatStudentYear(data?.academicInfo?.year || data?.year);
  const program = data?.academicInfo?.program || data?.program || 'Student';
  const institute =
    data?.academicInfo?.institute ||
    data?.institute ||
    'Institute of Computing Studies';
  const email =
    data?.contactInfo?.email ||
    data?.email ||
    auth.currentUser?.email ||
    '—';
  const rawStatus = data?.status || 'active';
  const status =
    String(rawStatus).toLowerCase() === 'active' ? 'Verified' : String(rawStatus);
  const files = data?.files || data?.documents || {};

  return {
    fullName,
    studentNum,
    yearLevel,
    email,
    program,
    institute,
    status,
    profilePictureUrl: getProfileFileUrl(
      files.profilePicture || files.profile_picture || data?.profilePictureUrl
    ),
    documents: [
      getProfileDocument(
        'id_photo',
        'Student ID Card',
        'student_id_{studentNum}.jpg',
        files.idPhoto || files.id_photo || files.studentId || files.id,
        studentNum,
        status,
        token
      ),
      getProfileDocument(
        'id_selfie',
        'Selfie with Student ID',
        'selfie_verify_{studentNum}.jpg',
        files.idSelfie || files.id_selfie || files.selfie,
        studentNum,
        status,
        token
      ),
      getProfileDocument(
        'ovrf_photo',
        'OVRF (Registration)',
        'ovrf_{studentNum}.jpg',
        files.ovrfPhoto || files.ovrf_photo || files.ovrf,
        studentNum,
        status,
        token
      ),
    ],
  };
}

export async function getStudentAccountId(): Promise<string | null> {
  const profile = await getStudentProfile();
  return (
    profile?.id ||
    profile?.accountId ||
    profile?.studentId ||
    auth.currentUser?.uid ||
    null
  );
}
