import React, { useRef, useState } from 'react';
import { Alert, TextInput } from 'react-native'; 
import {
  SelectedFile,
  sendRegistrationOtp,
  submitStudentRegistration,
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
  pickOvrfDocument,
  pickStudentIdImage,
  snapSelfieWithId,
} from './register.utils';

export function useRegisterForm({ onBackToSignIn }: RegisterScreenProps) {


  const [step, setStep] = useState<RegistrationStep>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Step 1 State
  const [lastName, setLastName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [email, setEmail] = useState('');

  // Step 2 State
  const [studentNo, setStudentNo] = useState('');
  const [institute, setInstitute] = useState('');
  const [program, setProgram] = useState('');
  const [yearLevel, setYearLevel] = useState('');
  const [activeDropdown, setActiveDropdown] = useState<DropdownType>(null);

  // Step 3 State
  const [studentIdFile, setStudentIdFile] = useState<SelectedFile | null>(null);
  const [selfieWithIdFile, setSelfieWithIdFile] = useState<SelectedFile | null>(null);
  const [ovrfFile, setOvrfFile] = useState<SelectedFile | null>(null);

  // Step 4 State
  const otpInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  // Keeps only numbers and limits to 6 digits
  const handleOtpChange = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '').slice(0, 6);
    setOtp(cleaned);
  };

  // Opens keyboard when tapping any of the 6 boxes
  const focusOtpInput = () => {
    otpInputRef.current?.focus();
  };

  

  const [otp, setOtp] = useState('');
  const [returnToken, setReturnToken] = useState('');

  // File Pickers
  const handlePickStudentId = async () => {
    const file = await pickStudentIdImage();
    if (file) setStudentIdFile(file);
  };

  const handleSnapSelfie = async () => {
    const file = await snapSelfieWithId();
    if (file) setSelfieWithIdFile(file);
  };

  const handlePickOvrf = async () => {
    const file = await pickOvrfDocument();
    if (file) setOvrfFile(file);
  };

  // API Calls
  const triggerSendOtp = async () => {
    setIsSubmitting(true);
    try {
      const res = await sendRegistrationOtp(email.trim());
      const tokenValue =
        typeof res === 'string'
          ? res
          : res?.returnToken || res?.token || res?.return_token || '';
      setReturnToken(tokenValue);
      return true;
    } catch (err: any) {
      Alert.alert('OTP Error', err?.message || 'Could not send verification code.');
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  // Navigation Handlers
  const handleBack = () => {
    if (isSubmitting) return;
    if (step === 1) onBackToSignIn?.();
    else setStep((prev) => (prev - 1) as RegistrationStep);
  };

  const handleNext = async () => {
    if (isSubmitting) return;

    if (step === 1) {
      if (!lastName.trim() || !firstName.trim() || !email.trim()) {
        Alert.alert('Missing Info', 'Please fill in your name and email address.');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (!studentNo.trim() || !institute || !program || !yearLevel) {
        Alert.alert('Missing Info', 'Please complete all student details.');
        return;
      }
      setStep(3);
    } else if (step === 3) {
      if (!studentIdFile || !selfieWithIdFile || !ovrfFile) {
        Alert.alert('Missing Documents', 'Please upload all three verification documents.');
        return;
      }
      const sent = await triggerSendOtp();
      if (sent) setStep(4);
    } else if (step === 4) {
      if (otp.trim().length < 6) {
        Alert.alert('Incomplete OTP', 'Please enter the full 6-digit verification code.');
        return;
      }
      // ... rest of your submitStudentRegistration logic stays the same ...

      setIsSubmitting(true);
      try {
        await submitStudentRegistration({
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
        setStep(5);
      } catch (err: any) {
        Alert.alert('Registration Failed', err?.message || 'Please check your OTP and try again.');
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  // Dropdown Helpers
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
    // Step 1
    lastName,
    setLastName,
    firstName,
    setFirstName,
    email,
    setEmail,
    // Step 2
    studentNo,
    setStudentNo,
    institute,
    program,
    yearLevel,
    activeDropdown,
    setActiveDropdown,
    getDropdownOptions,
    handleSelectOption,
    // Step 3
    studentIdFile,
    selfieWithIdFile,
    ovrfFile,
    handlePickStudentId,
    handleSnapSelfie,
    handlePickOvrf,
    // Step 4
    otp,
    handleOtpChange,
    otpInputRef,
    focusOtpInput,
    triggerSendOtp,
    handleBack,
    handleNext,
  };



    }

      

    