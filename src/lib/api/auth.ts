import AsyncStorage from "@react-native-async-storage/async-storage";
import { authFetch, BASE_URL, getAppCheckHeaders, uriToBlob } from "./client";
import type { RegistrationPayload, RegistrationResubmissionPayload } from "./types";

export async function resetPasswordApi(payload: {
  otp: string;
  otpReturnToken: string;
}) {
  return authFetch('/app/students/password/reset', {
    method: 'PATCH',
    body: payload,
  });
}

export async function forgotPasswordApi(payload: {
  otp: string;
  otpReturnToken: string;
}) {
  return authFetch('/app/students/password/forgot', {
    method: 'PATCH',
    body: payload,
  });
}

export async function logoutOtherDevicesApi() {
  return authFetch('/app/students/logout-others', {
    method: 'PATCH',
  });
}

const REGISTRATION_RETURN_TOKEN_KEY = 'registration_return_token';

export async function getStoredRegistrationReturnToken(): Promise<string | null> {
  return AsyncStorage.getItem(REGISTRATION_RETURN_TOKEN_KEY);
}

export async function storeRegistrationReturnToken(token: string): Promise<void> {
  await AsyncStorage.setItem(REGISTRATION_RETURN_TOKEN_KEY, token);
}

export async function clearStoredRegistrationReturnToken(): Promise<void> {
  await AsyncStorage.removeItem(REGISTRATION_RETURN_TOKEN_KEY);
}

export async function getRegistrationStatus(returnToken: string): Promise<unknown> {
  const response = await fetch(`${BASE_URL}/app/registrations/status`, {
    headers: { Authorization: `Bearer ${returnToken}` },
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(
      `Could not get registration status (${response.status}): ${errText}`
    );
  }

  if (response.status === 204) return null;
  const responseText = await response.text();
  if (!responseText) return null;

  try {
    return JSON.parse(responseText) as unknown;
  } catch {
    return responseText;
  }
}

export async function resubmitStudentRegistration(
  returnToken: string,
  payload: RegistrationResubmissionPayload
): Promise<unknown> {
  const formData = new FormData();
  const textFields = [
    'firstName',
    'lastName',
    'studentNum',
    'institute',
    'program',
    'year',
  ] as const;

  for (const field of textFields) {
    const value = payload[field];
    if (typeof value === 'string') formData.append(field, value);
  }

  const files = [
    ['id_photo', payload.id_photo],
    ['id_selfie', payload.id_selfie],
    ['ovrf_photo', payload.ovrf_photo],
  ] as const;

  await Promise.all(
    files.map(async ([field, file]) => {
      if (!file) return;
      const blob = await uriToBlob(file.uri, file.type);
      formData.append(field, blob, file.name);
    })
  );

  const response = await fetch(`${BASE_URL}/app/registrations/resubmit`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${returnToken}` },
    body: formData,
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(
      `Registration resubmission failed (${response.status}): ${errText}`
    );
  }

  if (response.status === 204) return null;
  const responseText = await response.text();
  if (!responseText) return null;

  try {
    return JSON.parse(responseText) as unknown;
  } catch {
    return responseText;
  }
}

export async function sendRegistrationOtp(email: string) {
  const response = await fetch(`${BASE_URL}/app/otp/codes`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(await getAppCheckHeaders()),
    },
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
    headers: await getAppCheckHeaders(),
    body: formData,
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Registration failed (${response.status}): ${errText}`);
  }

  return await response.json();
}
