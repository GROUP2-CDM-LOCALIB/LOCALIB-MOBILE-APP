import React, { useEffect, useRef, useState } from 'react';
import { Alert, TextInput } from 'react-native';
import {
  clearStoredRegistrationReturnToken,
  getRegistrationStatus,
  getStoredRegistrationReturnToken,
  RegistrationResubmissionPayload,
  SelectedFile,
  sendRegistrationOtp,
  storeRegistrationReturnToken,
  submitStudentRegistration,
  resubmitStudentRegistration,
} from '../../main/api';
import {
  DropdownType,
  INSTITUTES,
  PROGRAMS,
  RegisterScreenProps,
  RegistrationStep,
  YEAR_LEVELS,
  YEAR_MAP,
} from './register.constants';
import {
  pickOvrfImage,
  pickStudentIdImage,
  snapSelfieWithId,
} from './register.utils';

type RegistrationField =
  | 'firstName'
  | 'lastName'
  | 'studentNum'
  | 'institute'
  | 'program'
  | 'year'
  | 'id_photo'
  | 'id_selfie'
  | 'ovrf_photo';

type RegistrationMode =
  | 'checking'
  | 'new'
  | 'resubmission'
  | 'pending'
  | 'rejected'
  | 'error';

type RegistrationReason = { field: RegistrationField; reason: string };
type DocumentField = 'id_photo' | 'id_selfie' | 'ovrf_photo';

const FIELD_ALIASES: Record<string, RegistrationField> = {
  firstname: 'firstName',
  lastname: 'lastName',
  studentnum: 'studentNum',
  studentno: 'studentNum',
  institute: 'institute',
  program: 'program',
  year: 'year',
  idphoto: 'id_photo',
  studentidphoto: 'id_photo',
  idselfie: 'id_selfie',
  selfie: 'id_selfie',
  ovrfphoto: 'ovrf_photo',
  ovrf: 'ovrf_photo',
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function parseJsonValue(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return value;
  }
}

function getRegistrationStatusDetails(value: unknown): {
  label: string;
  reasons: RegistrationReason[];
  rejected: boolean;
} {
  const parsed = parseJsonValue(value);
  const record = asRecord(parsed);
  const statusValue =
    record?.status ??
    record?.registrationStatus ??
    record?.registration_status ??
    record?.state;
  const label =
    typeof statusValue === 'string' ? statusValue : typeof parsed === 'string' ? parsed : '';

  const nestedReasons =
    record?.resubmission ??
    record?.resubmissionStatus ??
    record?.resubmission_status ??
    record?.resubmissionFields ??
    record?.resubmission_fields ??
    record?.fieldReasons ??
    record?.field_reasons ??
    record?.reason ??
    record?.reasons ??
    record?.fields ??
    record?.data ??
    record?.details;
  let reasonRecord = asRecord(parseJsonValue(nestedReasons));
  if (reasonRecord) {
    const deeperReasons =
      reasonRecord.fields ?? reasonRecord.reasons ?? reasonRecord.fieldReasons;
    reasonRecord = asRecord(parseJsonValue(deeperReasons)) || reasonRecord;
  } else {
    reasonRecord = record;
  }

  const reasons: RegistrationReason[] = [];
  for (const [rawField, rawReason] of Object.entries(reasonRecord || {})) {
    const field = FIELD_ALIASES[rawField.replace(/[^a-zA-Z0-9]/g, '').toLowerCase()];
    if (!field) continue;

    const reasonRecordValue = asRecord(rawReason);
    const reasonValue =
      typeof rawReason === 'string'
        ? rawReason
        : reasonRecordValue?.reason ??
          reasonRecordValue?.message ??
          reasonRecordValue?.detail;
    if (typeof reasonValue === 'string' && reasonValue.trim()) {
      reasons.push({ field, reason: reasonValue.trim() });
    }
  }

  return {
    label,
    reasons,
    rejected: /reject|declin/i.test(label),
  };
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function getRegistrationFailure(error: unknown): {
  message: string;
  isFileTooLarge: boolean;
  isInvalidImage: boolean;
  isInvalidOtp: boolean;
} {
  const rawMessage = getErrorMessage(
    error,
    'Could not complete the registration. Please try again.'
  );
  const jsonStart = rawMessage.indexOf('{');
  let message = rawMessage;

  if (jsonStart >= 0) {
    try {
      const response = asRecord(JSON.parse(rawMessage.slice(jsonStart)));
      const responseError = asRecord(response?.error);
      const serverMessage =
        responseError?.message ??
        responseError?.detail ??
        response?.message ??
        response?.detail;
      message =
        typeof serverMessage === 'string' &&
        serverMessage.trim()
          ? serverMessage.trim()
          : 'The server returned an unexpected error. Please try again.';
    } catch {
      message =
        jsonStart === 0
          ? 'The server returned an unexpected error. Please try again.'
          : rawMessage.slice(0, jsonStart).trim();
    }
  } else {
    message = rawMessage
      .replace(/^Registration(?: resubmission)? failed \(\d+\):\s*/i, '')
      .trim();
  }

  return {
    message:
      message || 'Could not complete the registration. Please try again.',
    isFileTooLarge: [
      /\b413\b/i,
      /payload too large|request entity too large/i,
      /(?:file|upload|payload).{0,40}(?:too large|size.{0,15}(?:exceed|limit)|exceed.{0,20}size)/i,
      /maximum.{0,20}(?:file )?size/i,
    ].some((pattern) => pattern.test(rawMessage)),
    isInvalidImage: /invalid image|unsupported image|not a valid image|file must be an image/i.test(
      `${rawMessage} ${message}`
    ),
    isInvalidOtp: [
      /(?:invalid|incorrect|wrong|expired).{0,20}(?:otp|verification code)/i,
      /(?:otp|verification code).{0,20}(?:invalid|incorrect|wrong|expired|does not match)/i,
      /(?:code|otp).{0,20}(?:does not match|doesn't match)/i,
    ].some((pattern) => pattern.test(`${rawMessage} ${message}`)),
  };
}

function getRegistrationAccessToken(response: unknown): string {
  const record = asRecord(response);
  const registration = asRecord(record?.registrationId);
  const result = asRecord(record?.result);
  const token =
    registration?.token ??
    registration?.registrationToken ??
    registration?.registration_token ??
    result?.token ??
    result?.registrationToken ??
    result?.registration_token ??
    record?.registrationReturnToken ??
    record?.registration_return_token ??
    record?.registrationToken ??
    record?.registration_token ??
    record?.statusToken ??
    record?.status_token ??
    record?.token;
  return typeof token === 'string' && token.trim() ? token.trim() : '';
}

function isRegistrationNotFoundError(error: unknown): boolean {
  return (
    error instanceof Error &&
    /registration record is not found/i.test(error.message)
  );
}

export function useRegisterForm({ onBackToSignIn }: RegisterScreenProps) {
  const [step, setStep] = useState<RegistrationStep>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registrationMode, setRegistrationMode] =
    useState<RegistrationMode>('checking');
  const [registrationStatus, setRegistrationStatus] = useState('');
  const [registrationError, setRegistrationError] = useState('');
  const [registrationWarning, setRegistrationWarning] = useState('');
  const [emailWarning, setEmailWarning] = useState('');
  const [returnToken, setReturnToken] = useState('');
  const [resubmissionReasons, setResubmissionReasons] = useState<
    RegistrationReason[]
  >([]);
  const [resubmissionValues, setResubmissionValues] = useState<
    Partial<Record<RegistrationField, string>>
  >({});
  const [resubmissionFiles, setResubmissionFiles] = useState<
    Partial<Record<DocumentField, SelectedFile>>
  >({});

  const [lastName, setLastName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [email, setEmail] = useState('');
  const [studentNo, setStudentNo] = useState('');
  const [institute, setInstitute] = useState('');
  const [program, setProgram] = useState('');
  const [yearLevel, setYearLevel] = useState('');
  const [activeDropdown, setActiveDropdown] = useState<DropdownType>(null);
  const [studentIdFile, setStudentIdFile] = useState<SelectedFile | null>(null);
  const [selfieWithIdFile, setSelfieWithIdFile] = useState<SelectedFile | null>(
    null
  );
  const [ovrfFile, setOvrfFile] = useState<SelectedFile | null>(null);
  const [otp, setOtp] = useState('');
  const otpInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const applyRegistrationStatus = (response: unknown) => {
    const details = getRegistrationStatusDetails(response);
    setRegistrationStatus(details.label);
    setResubmissionReasons(details.reasons);
    setRegistrationError('');
    if (details.rejected) {
      setRegistrationMode('rejected');
    } else if (details.reasons.length > 0) {
      setRegistrationMode('resubmission');
    } else if (/resubmi|return|correction/i.test(details.label)) {
      setRegistrationMode('error');
      setRegistrationError(
        'The registration needs changes, but the server did not include field-specific instructions.'
      );
    } else {
      setRegistrationMode('pending');
    }
  };

  const refreshRegistrationStatus = async (token = returnToken) => {
    if (!token) return;
    try {
      const response = await getRegistrationStatus(token);
      applyRegistrationStatus(response);
    } catch (error: unknown) {
      setRegistrationError(
        isRegistrationNotFoundError(error)
          ? 'The saved token does not match a registration. An earlier app version may have saved the OTP token instead of the registration status token. Contact the registrar before starting over to avoid creating a duplicate registration.'
          : getErrorMessage(error, 'Could not check your registration status.')
      );
      setRegistrationMode('error');
      throw error;
    }
  };

  useEffect(() => {
    let isActive = true;
    const checkRegistration = async () => {
      try {
        const savedToken = await getStoredRegistrationReturnToken();
        if (!isActive) return;
        if (!savedToken) {
          setRegistrationMode('new');
          return;
        }
        setReturnToken(savedToken);
        const response = await getRegistrationStatus(savedToken);
        if (isActive) applyRegistrationStatus(response);
      } catch (error: unknown) {
        if (isActive) {
          setRegistrationError(
            isRegistrationNotFoundError(error)
              ? 'The saved token does not match a registration. An earlier app version may have saved the OTP token instead of the registration status token. Contact the registrar before starting over to avoid creating a duplicate registration.'
              : getErrorMessage(
                  error,
                  'Could not check your registration status.'
                )
          );
          setRegistrationMode('error');
        }
      }
    };

    void checkRegistration();
    return () => {
      isActive = false;
    };
  }, []);

  const handleOtpChange = (text: string) => {
    setRegistrationWarning('');
    setOtp(text.replace(/[^0-9]/g, '').slice(0, 6));
  };

  const focusOtpInput = () => otpInputRef.current?.focus();

  const handlePickStudentId = async () => {
    const file = await pickStudentIdImage();
    if (file) {
      setStudentIdFile(file);
      setRegistrationWarning('');
    }
  };

  const handleSnapSelfie = async () => {
    const file = await snapSelfieWithId();
    if (file) {
      setSelfieWithIdFile(file);
      setRegistrationWarning('');
    }
  };

  const handlePickOvrf = async () => {
    try {
      const file = await pickOvrfImage();
      if (file) {
        setOvrfFile(file);
        setRegistrationWarning('');
      }
    } catch (error: unknown) {
      setRegistrationWarning(
        getErrorMessage(error, 'Could not select the OVRF image.')
      );
    }
  };

  const handlePickResubmissionFile = async (field: DocumentField) => {
    try {
      const file =
        field === 'id_photo'
          ? await pickStudentIdImage()
          : field === 'id_selfie'
            ? await snapSelfieWithId()
            : await pickOvrfImage();
      if (file) {
        setResubmissionFiles((current) => ({ ...current, [field]: file }));
        setRegistrationWarning('');
      }
    } catch (error: unknown) {
      if (field === 'ovrf_photo') {
        setRegistrationWarning(
          getErrorMessage(error, 'Could not select the OVRF image.')
        );
      } else {
        Alert.alert(
          'Document Error',
          getErrorMessage(error, 'Could not select the document.')
        );
      }
    }
  };

  const triggerSendOtp = async () => {
    setIsSubmitting(true);
    setRegistrationWarning('');
    try {
      const response = await sendRegistrationOtp(email.trim());
      const tokenValue =
        typeof response === 'string'
          ? response
          : response?.otpReturnToken ||
            response?.returnToken ||
            response?.token ||
            response?.return_token ||
            '';
      if (typeof tokenValue !== 'string' || !tokenValue) {
        throw new Error('The verification service did not return a registration token.');
      }
      setReturnToken(tokenValue);
      return true;
    } catch (error: unknown) {
      const message = getErrorMessage(error, 'Could not send verification code.');
      if (/\b429\b|too many requests?|rate.?limit|too frequently/i.test(message)) {
        setRegistrationWarning(
          'Too many verification code requests. Please wait a few minutes before requesting another code.'
        );
      } else {
        Alert.alert('OTP Error', message);
      }
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    if (isSubmitting) return;
    if (step === 1) onBackToSignIn?.();
    else setStep((previous) => (previous - 1) as RegistrationStep);
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    setEmailWarning('');
  };

  const handleNext = async () => {
    if (isSubmitting) return;

    if (step === 1) {
      if (!lastName.trim() || !firstName.trim() || !email.trim()) {
        Alert.alert('Missing Info', 'Please fill in your name and email address.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setEmailWarning('Enter a valid email address, such as name@example.com.');
        return;
      }
      setEmailWarning('');
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!studentNo.trim() || !institute || !program || !yearLevel) {
        Alert.alert('Missing Info', 'Please complete all student details.');
        return;
      }
      setStep(3);
      return;
    }

    if (step === 3) {
      if (!studentIdFile || !selfieWithIdFile || !ovrfFile) {
        Alert.alert(
          'Missing Documents',
          'Please upload all three verification documents.'
        );
        return;
      }
      if (await triggerSendOtp()) setStep(4);
      return;
    }

    if (otp.trim().length < 6) {
      Alert.alert('Incomplete OTP', 'Please enter the full 6-digit verification code.');
      return;
    }

    setIsSubmitting(true);
    try {
      const registrationResponse = await submitStudentRegistration({
        otp: otp.trim(),
        returnToken,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        studentNum: studentNo.trim(),
        institute,
        program,
        year: YEAR_MAP[yearLevel] || '2028',
        id_photo: studentIdFile!,
        id_selfie: selfieWithIdFile!,
        ovrf_photo: ovrfFile!,
      });
      const registrationAccessToken = getRegistrationAccessToken(
        registrationResponse
      );
      if (!registrationAccessToken) {
        setRegistrationMode('pending');
        setRegistrationStatus('Registration submitted');
        setRegistrationError(
          'The server accepted your registration but did not return the status token needed to check or resubmit it. Please contact the registrar before submitting another registration.'
        );
        setStep(5);
        return;
      }

      setReturnToken(registrationAccessToken);
      try {
        await storeRegistrationReturnToken(registrationAccessToken);
      } catch (storageError: unknown) {
        Alert.alert(
          'Registration Submitted',
          `Your registration was sent, but this device could not save the return token. If the app is reset, you may need to register again. ${getErrorMessage(
            storageError,
            ''
          )}`.trim()
        );
      }
      setRegistrationMode('pending');
      setRegistrationStatus('Pending review');
      setStep(5);
    } catch (error: unknown) {
      const failure = getRegistrationFailure(error);

      if (failure.isFileTooLarge) {
        setRegistrationWarning(
          'One or more images are too large. Choose smaller images, then submit again.'
        );
        setStep(3);
      } else if (failure.isInvalidOtp) {
        setRegistrationWarning(
          'That verification code is incorrect or expired. Check the code in your email and try again.'
        );
      } else if (failure.isInvalidImage) {
        setRegistrationWarning(
          'The server could not read one of the uploaded images. Please choose a clear JPG or PNG image for the OVRF and try again.'
        );
        setStep(3);
      } else {
        setRegistrationWarning(failure.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResubmission = async () => {
    if (isSubmitting) return;

    const payload: RegistrationResubmissionPayload = {};
    for (const { field } of resubmissionReasons) {
      if (field === 'id_photo' || field === 'id_selfie' || field === 'ovrf_photo') {
        const file = resubmissionFiles[field];
        if (!file) {
          Alert.alert(
            'Document Required',
            'Please upload the document requested by the registrar.'
          );
          return;
        }
        payload[field] = file;
      } else {
        const value = resubmissionValues[field]?.trim();
        if (!value) {
          Alert.alert(
            'Missing Information',
            'Please complete each field requested by the registrar.'
          );
          return;
        }
        if (field === 'year' && !/^\d{4}$/.test(value)) {
          Alert.alert('Invalid Year', 'Enter the four-digit year requested.');
          return;
        }
        payload[field] = value;
      }
    }

    setIsSubmitting(true);
    setRegistrationError('');
    try {
      await resubmitStudentRegistration(returnToken, payload);
      try {
        await refreshRegistrationStatus(returnToken);
      } catch (statusError: unknown) {
        setRegistrationMode('pending');
        setRegistrationStatus('Resubmission received');
        setRegistrationError(
          `Your resubmission was sent, but its latest status could not be loaded: ${getErrorMessage(
            statusError,
            'Please try checking again.'
          )}`
        );
      }
    } catch (error: unknown) {
      const failure = getRegistrationFailure(error);
      setRegistrationWarning(
        failure.isInvalidImage
          ? 'The server could not read the uploaded image. Please choose a clear JPG or PNG image and try again.'
          : failure.message
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const startNewRegistration = async () => {
    try {
      await clearStoredRegistrationReturnToken();
      setReturnToken('');
      setRegistrationError('');
      setRegistrationWarning('');
      setRegistrationStatus('');
      setResubmissionReasons([]);
      setResubmissionValues({});
      setResubmissionFiles({});
      setLastName('');
      setFirstName('');
      setEmail('');
      setStudentNo('');
      setInstitute('');
      setProgram('');
      setYearLevel('');
      setStudentIdFile(null);
      setSelfieWithIdFile(null);
      setOvrfFile(null);
      setOtp('');
      setStep(1);
      setRegistrationMode('new');
    } catch (error: unknown) {
      Alert.alert(
        'Could Not Start Over',
        getErrorMessage(error, 'Could not clear the saved registration token.')
      );
    }
  };

  const getDropdownOptions = () => {
    if (activeDropdown === 'institute') return INSTITUTES;
    if (activeDropdown === 'program') return PROGRAMS;
    if (activeDropdown === 'year') return YEAR_LEVELS;
    return [];
  };

  const handleSelectOption = (value: string) => {
    if (activeDropdown === 'institute') setInstitute(value);
    if (activeDropdown === 'program') setProgram(value);
    if (activeDropdown === 'year') setYearLevel(value);
    setActiveDropdown(null);
  };

  return {
    step,
    isSubmitting,
    registrationMode,
    registrationStatus,
    registrationError,
    registrationWarning,
    emailWarning,
    refreshRegistrationStatus,
    startNewRegistration,
    resubmissionReasons,
    resubmissionValues,
    setResubmissionValue: (field: RegistrationField, value: string) =>
      setResubmissionValues((current) => ({ ...current, [field]: value })),
    resubmissionFiles,
    handlePickResubmissionFile,
    handleResubmission,
    lastName,
    setLastName,
    firstName,
    setFirstName,
    email,
    setEmail: handleEmailChange,
    studentNo,
    setStudentNo,
    institute,
    program,
    yearLevel,
    activeDropdown,
    setActiveDropdown,
    getDropdownOptions,
    handleSelectOption,
    studentIdFile,
    selfieWithIdFile,
    ovrfFile,
    handlePickStudentId,
    handleSnapSelfie,
    handlePickOvrf,
    otp,
    setOtp,
    handleOtpChange,
    otpInputRef,
    focusOtpInput,
    triggerSendOtp,
    handleBack,
    handleNext,
  };
}
