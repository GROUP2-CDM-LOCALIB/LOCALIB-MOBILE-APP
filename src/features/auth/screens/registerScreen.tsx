import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn } from 'react-native-reanimated';
import { AuthHeaderLayout } from '../components/authHeader';
import { RegisterScreenProps } from './register.constants';
import { useRegisterForm } from './useRegisterForm';

const FIELD_LABELS: Record<string, string> = {
  firstName: 'First Name',
  lastName: 'Last Name',
  studentNum: 'Student Number',
  institute: 'Institute',
  program: 'Program',
  year: 'Year Level',
  id_photo: 'Student ID Photo',
  id_selfie: 'Selfie with Student ID',
  ovrf_photo: 'OVRF Image',
};

function RegistrationWarningNotice({
  message,
  title,
}: {
  message: string;
  title: string;
}) {
  return (
    <View
      accessibilityRole="alert"
      className="flex-row items-start rounded-xl border border-[#E8C5C3] bg-[#FDF2F2] px-3 py-2.5 mb-4"
    >
      <Ionicons
        name="warning-outline"
        size={18}
        color="#C83E37"
        style={{ marginTop: 1 }}
      />
      <View className="flex-1 ml-2">
        <Text className="text-xs font-poppins-semibold text-[#8C2B26]">
          {title}
        </Text>
        <Text className="text-xs font-poppins-medium leading-5 text-[#8C2B26]">
          {message}
        </Text>
      </View>
    </View>
  );
}

export function RegisterScreen({
  onBackToSignIn,
  onContactDesk,
}: RegisterScreenProps) {
  const {
    step,
    isSubmitting,
    registrationMode,
    registrationStatus,
    registrationError,
    registrationWarning,
    refreshRegistrationStatus,
    startNewRegistration,
    resubmissionReasons,
    resubmissionValues,
    setResubmissionValue,
    resubmissionFiles,
    handlePickResubmissionFile,
    handleResubmission,
    lastName,
    setLastName,
    firstName,
    setFirstName,
    email,
    emailWarning,
    setEmail,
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
    handleOtpChange,
    otpInputRef,
    focusOtpInput,
    triggerSendOtp,
    handleBack,
    handleNext,
  } = useRegisterForm({ onBackToSignIn });
  const firstNameInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const emailInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    if (registrationMode !== 'new' || step >= 5) return;

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        handleBack();
        return true;
      }
    );

    return () => subscription.remove();
  }, [handleBack, registrationMode, step]);

  // 1. Loading / Checking State
  if (registrationMode === 'checking') {
    return (
      <AuthHeaderLayout scrollContent={false}>
        <View className="flex-1 items-center justify-center px-6">
          <View className="w-14 h-14 rounded-full bg-[#EFECE6] items-center justify-center mb-4">
            <ActivityIndicator size="small" color="#4A3E20" />
          </View>
          <Text className="text-base font-poppins-bold text-[#1E1C1A]">
            Checking Registration
          </Text>
          <Text className="text-sm font-poppins-regular text-[#7A756D] text-center mt-1">
            Verifying your application status...
          </Text>
        </View>
      </AuthHeaderLayout>
    );
  }

  // 2. Registration Status & Resubmission Views
  if (registrationMode !== 'new' && step !== 5) {
    return (
      <AuthHeaderLayout scrollContent={false}>
        <View className="flex-1">
          <View className="w-10 h-1 bg-[#D6D1C7] rounded-full self-center -mt-3 mb-4" />

          {/* ==================== RESUBMISSION MODE ==================== */}
          {registrationMode === 'resubmission' ? (
            <ScrollView
              className="flex-1"
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ flexGrow: 1, paddingBottom: 16 }}
            >
              <Animated.View entering={FadeIn.duration(300)} className="flex-1">
                {registrationWarning ? (
                  <RegistrationWarningNotice
                    title="Upload issue"
                    message={registrationWarning}
                  />
                ) : null}

                {/* Header */}
                <View className="items-center mb-5">
                  <View className="w-14 h-14 rounded-full bg-[#FDF2F2] border border-[#E8C5C3] items-center justify-center mb-3">
                    <Ionicons name="alert-circle-outline" size={28} color="#C83E37" />
                  </View>
                  <Text className="text-[24px] font-poppins-bold text-[#1E1C1A] text-center">
                    Action Required
                  </Text>
                  <Text className="text-sm font-poppins-regular text-[#7A756D] text-center mt-1 px-2">
                    Update the flagged fields below and resubmit for review.
                  </Text>
                </View>

                {/* Flagged Fields List */}
                <View className="gap-4">
                  {resubmissionReasons.map(({ field, reason }) => {
                    const isDocument =
                      field === 'id_photo' ||
                      field === 'id_selfie' ||
                      field === 'ovrf_photo';

                    const selectedFile =
                      field === 'id_photo'
                        ? resubmissionFiles.id_photo
                        : field === 'id_selfie'
                          ? resubmissionFiles.id_selfie
                          : field === 'ovrf_photo'
                            ? resubmissionFiles.ovrf_photo
                            : undefined;

                    const pickReplacementDocument = () => {
                      if (field === 'id_photo') {
                        return handlePickResubmissionFile('id_photo');
                      }
                      if (field === 'id_selfie') {
                        return handlePickResubmissionFile('id_selfie');
                      }
                      if (field === 'ovrf_photo') {
                        return handlePickResubmissionFile('ovrf_photo');
                      }
                    };

                    return (
                      <View
                        key={field}
                        className="bg-[#EFECE6] border border-[#E2DDD3] rounded-[16px] p-4"
                      >
                        <Text className="text-sm font-poppins-bold text-[#1E1C1A]">
                          {FIELD_LABELS[field] || field}
                        </Text>

                        {/* Admin Rejection Note */}
                        <View className="flex-row items-start bg-[#FDF2F2] border border-[#E8C5C3] rounded-xl px-3 py-2 mt-2">
                          <Ionicons
                            name="information-circle"
                            size={15}
                            color="#C83E37"
                            style={{ marginTop: 1 }}
                          />
                          <Text className="text-xs font-poppins-medium text-[#8C2B26] ml-2 flex-1 leading-4">
                            {reason}
                          </Text>
                        </View>

                        {/* Input or Document Picker */}
                        {isDocument ? (
                          <TouchableOpacity
                            onPress={() => void pickReplacementDocument()}
                            disabled={isSubmitting}
                            activeOpacity={0.8}
                            className="bg-[#FAF9F5] border border-[#D6D1C7] rounded-[12px] px-4 py-3.5 mt-3 flex-row items-center justify-between"
                          >
                            <View className="flex-row items-center flex-1 pr-2">
                              <Ionicons
                                name={
                                  selectedFile
                                    ? 'checkmark-circle'
                                    : 'cloud-upload-outline'
                                }
                                size={18}
                                color={selectedFile ? '#4A3E20' : '#7A756D'}
                              />
                              <Text
                                numberOfLines={1}
                                className="text-xs font-poppins-semibold text-[#1E1C1A] ml-2 flex-1"
                              >
                                {selectedFile?.name ||
                                  (field === 'ovrf_photo'
                                    ? 'Choose replacement image'
                                    : 'Choose replacement document')}
                              </Text>
                            </View>
                            <Text className="text-xs font-poppins-bold text-[#4A3E20]">
                              {selectedFile ? 'Change' : 'Browse'}
                            </Text>
                          </TouchableOpacity>
                        ) : (
                          <TextInput
                            value={resubmissionValues[field] || ''}
                            onChangeText={(value) =>
                              setResubmissionValue(field, value)
                            }
                            placeholder={`Enter ${FIELD_LABELS[field] || field}`}
                            placeholderTextColor="#8C867E"
                            keyboardType={
                              field === 'year' ? 'number-pad' : 'default'
                            }
                            maxLength={field === 'year' ? 4 : 300}
                            className="bg-[#FAF9F5] border border-[#D6D1C7] rounded-[12px] px-4 py-3.5 mt-3 text-sm text-[#1E1C1A]"
                          />
                        )}
                      </View>
                    );
                  })}
                </View>

                {/* Primary & Secondary Actions */}
                <View className="mt-6 pt-2">
                  <TouchableOpacity
                    onPress={handleResubmission}
                    disabled={isSubmitting}
                    activeOpacity={0.85}
                    className={`rounded-[12px] py-4 items-center shadow-sm ${
                      isSubmitting ? 'bg-[#8C867E]' : 'bg-[#4A3E20]'
                    }`}
                  >
                    {isSubmitting ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text className="text-white text-sm font-poppins-semibold">
                        Resubmit Registration
                      </Text>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={onBackToSignIn}
                    activeOpacity={0.75}
                    className="py-3.5 items-center mt-1"
                  >
                    <Text className="text-xs font-poppins-semibold text-[#7A756D]">
                      Return to Sign In
                    </Text>
                  </TouchableOpacity>
                </View>
              </Animated.View>
            </ScrollView>
          ) : registrationMode === 'rejected' ? (
            /* ==================== FULLY REJECTED MODE ==================== */
            <Animated.View
              entering={FadeIn.duration(300)}
              className="flex-1 items-center pt-4"
            >
              <View className="w-16 h-16 rounded-full bg-[#FDF2F2] border border-[#E8C5C3] items-center justify-center mb-4">
                <Ionicons name="close" size={32} color="#C83E37" />
              </View>

              <Text className="text-[24px] font-poppins-bold text-[#1E1C1A] text-center leading-8">
                Registration{'\n'}Rejected
              </Text>

              <Text className="text-sm font-poppins-regular text-[#7A756D] text-center mt-2.5 px-4 leading-5">
                Your application was declined by the registrar. Please start a new registration with valid details.
              </Text>

              <View className="flex-row items-center bg-[#FDF2F2] border border-[#E8C5C3] px-4 py-2 rounded-full mt-5">
                <View className="w-2 h-2 rounded-full bg-[#C83E37] mr-2" />
                <Text className="text-xs font-poppins-semibold text-[#8C2B26]">
                  Status: Declined
                </Text>
              </View>

              <View className="w-full mt-auto pt-6">
                <TouchableOpacity
                  onPress={startNewRegistration}
                  activeOpacity={0.85}
                  className="w-full bg-[#4A3E20] rounded-[12px] py-4 items-center"
                >
                  <Text className="text-white text-sm font-poppins-semibold">
                    Start New Registration
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={onBackToSignIn}
                  activeOpacity={0.75}
                  className="py-3.5 items-center mt-1"
                >
                  <Text className="text-xs font-poppins-semibold text-[#7A756D]">
                    Return to Sign In
                  </Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
          ) : registrationMode === 'error' ? (
            /* ==================== STATUS ERROR MODE ==================== */
            <Animated.View
              entering={FadeIn.duration(300)}
              className="flex-1 items-center pt-4"
            >
              <View className="w-16 h-16 rounded-full bg-[#EFECE6] items-center justify-center mb-4">
                <Ionicons name="cloud-offline-outline" size={30} color="#7A756D" />
              </View>

              <Text className="text-[24px] font-poppins-bold text-[#1E1C1A] text-center leading-8">
                Status{'\n'}Unavailable
              </Text>

              <Text className="text-sm font-poppins-regular text-[#7A756D] text-center mt-2.5 px-4 leading-5">
                {registrationError ||
                  'We could not retrieve your registration details right now.'}
              </Text>

              <View className="w-full mt-auto pt-6 gap-2.5">
                <TouchableOpacity
                  onPress={() =>
                    void refreshRegistrationStatus().catch(() => undefined)
                  }
                  disabled={isSubmitting}
                  activeOpacity={0.85}
                  className="w-full bg-[#4A3E20] rounded-[12px] py-4 items-center"
                >
                  {isSubmitting ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text className="text-white text-sm font-poppins-semibold">
                      Try Again
                    </Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={onBackToSignIn}
                  activeOpacity={0.8}
                  className="w-full bg-[#EFECE6] rounded-[12px] py-3.5 items-center"
                >
                  <Text className="text-sm font-poppins-semibold text-[#1E1C1A]">
                    Return to Sign In
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={startNewRegistration}
                  className="py-2 items-center"
                >
                  <Text className="text-xs font-poppins-semibold text-[#4A3E20] underline">
                    Start a New Registration
                  </Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
          ) : (
            /* ==================== PENDING REVIEW MODE ==================== */
            <Animated.View
              entering={FadeIn.duration(300)}
              className="flex-1 items-center pt-4"
            >
              <View className="w-16 h-16 rounded-full bg-[#EFE6C8] border border-[#D8C77A] items-center justify-center mb-4">
                <Ionicons name="time-outline" size={32} color="#4A3E20" />
              </View>

              <Text className="text-[24px] font-poppins-bold text-[#1E1C1A] text-center leading-8">
                Registration{'\n'}Status
              </Text>

              <Text className="text-sm font-poppins-regular text-[#7A756D] text-center mt-2.5 px-4 leading-5">
                Your application is currently being reviewed by the library staff. We will notify you once approved.
              </Text>

              <View className="flex-row items-center bg-[#EFECE6] px-5 py-2.5 rounded-full mt-5">
                <View className="w-2 h-2 rounded-full bg-[#4A3E20] mr-2" />
                <Text className="text-xs font-poppins-semibold text-[#3B3732] capitalize">
                  {registrationStatus || 'Under Admin Review'}
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => void refreshRegistrationStatus()}
                disabled={isSubmitting}
                activeOpacity={0.8}
                className="flex-row items-center justify-center bg-[#EFE6C8] px-5 py-2.5 rounded-full mt-3"
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#4A3E20" />
                ) : (
                  <>
                    <Ionicons name="refresh" size={15} color="#4A3E20" />
                    <Text className="text-xs font-poppins-semibold text-[#4A3E20] ml-1.5">
                      Refresh Status
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              {registrationError ? (
                <Text className="text-xs text-[#C83E37] text-center mt-3 px-4">
                  {registrationError}
                </Text>
              ) : null}

              <View className="w-full mt-auto pt-6">
                <TouchableOpacity
                  onPress={onBackToSignIn}
                  activeOpacity={0.85}
                  className="w-full bg-[#4A3E20] rounded-[12px] py-4 items-center"
                >
                  <Text className="text-white text-sm font-poppins-semibold">
                    Return to Sign In
                  </Text>
                </TouchableOpacity>

                <View className="flex-row items-center justify-center mt-3">
                  <Text className="text-xs text-[#7A756D]">Need help? </Text>
                  <TouchableOpacity onPress={onContactDesk}>
                    <Text className="text-xs font-poppins-semibold text-[#4A3E20] underline">
                      Contact Support
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Animated.View>
          )}
        </View>
      </AuthHeaderLayout>
    );
  }

  // 3. Standard Multi-Step Registration Wizard
  return (
    <AuthHeaderLayout scrollContent={false}>
      <View className="flex-1">
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'space-between' }}
        >
          <View className="flex-1">
            <View className="w-10 h-1 bg-[#D6D1C7] rounded-full self-center -mt-3 mb-4" />

            {/* ========================== STEP 1 =============================== */}
            {step === 1 && (
              <Animated.View key="step1" entering={FadeIn.duration(300)}>
                <View className="items-center mb-6">
                  <Text className="text-[26px] font-poppins-bold text-[#1E1C1A]">
                    Registration
                  </Text>
                  <Text className="text-sm font-poppins-regular text-[#7A756D]">
                    Personal Information
                  </Text>
                </View>

                {emailWarning ? (
                  <RegistrationWarningNotice
                    title="Email issue"
                    message={emailWarning}
                  />
                ) : null}

                <View className="gap-4">
                  <View className="bg-[#E9E4DC] rounded-[12px] px-4">
                    <TextInput
                      value={lastName}
                      onChangeText={setLastName}
                      returnKeyType="next"
                      onSubmitEditing={() => firstNameInputRef.current?.focus()}
                      placeholder="Last Name"
                      placeholderTextColor="#8C867E"
                      className="text-sm text-[#1E1C1A] py-3.5"
                    />
                  </View>

                  <View className="bg-[#E9E4DC] rounded-[12px] px-4">
                    <TextInput
                      ref={firstNameInputRef}
                      value={firstName}
                      onChangeText={setFirstName}
                      returnKeyType="next"
                      onSubmitEditing={() => emailInputRef.current?.focus()}
                      placeholder="First Name"
                      placeholderTextColor="#8C867E"
                      className="text-sm text-[#1E1C1A] py-3.5"
                    />
                  </View>

                  <View className="bg-[#E9E4DC] rounded-[12px] px-4">
                    <TextInput
                      ref={emailInputRef}
                      value={email}
                      onChangeText={setEmail}
                      returnKeyType="go"
                      onSubmitEditing={() => void handleNext()}
                      placeholder="Email Address"
                      placeholderTextColor="#8C867E"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      className="text-sm text-[#1E1C1A] py-3.5"
                    />
                  </View>
                </View>
              </Animated.View>
            )}

            {/* ========================== STEP 2 =============================== */}
            {step === 2 && (
              <Animated.View key="step2" entering={FadeIn.duration(300)}>
                <View className="items-center mb-6">
                  <Text className="text-[26px] font-poppins-bold text-[#1E1C1A]">
                    Registration
                  </Text>
                  <Text className="text-sm font-poppins-regular text-[#7A756D]">
                    Student Information
                  </Text>
                </View>

                <View className="gap-4">
                  <View className="bg-[#E9E4DC] rounded-[12px] px-4">
                    <TextInput
                      value={studentNo}
                      onChangeText={(value) => setStudentNo(value.replace(/[^0-9]/g, ''))}
                      keyboardType="number-pad"
                      returnKeyType="go"
                      onSubmitEditing={() => void handleNext()}
                      placeholder="Student No."
                      placeholderTextColor="#8C867E"
                      className="text-sm text-[#1E1C1A] py-3.5"
                    />
                  </View>

                  <TouchableOpacity
                    onPress={() => setActiveDropdown('institute')}
                    activeOpacity={0.8}
                    className="bg-[#E9E4DC] rounded-[12px] px-4 py-4 flex-row items-center justify-between"
                  >
                    <Text
                      className={`text-sm ${
                        institute ? 'text-[#1E1C1A]' : 'text-[#8C867E]'
                      }`}
                    >
                      {institute || 'Institute'}
                    </Text>
                    <Ionicons name="chevron-down" size={18} color="#7A756D" />
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setActiveDropdown('program')}
                    activeOpacity={0.8}
                    className="bg-[#E9E4DC] rounded-[12px] px-4 py-4 flex-row items-center justify-between"
                  >
                    <Text
                      className={`text-sm ${
                        program ? 'text-[#1E1C1A]' : 'text-[#8C867E]'
                      }`}
                    >
                      {program || 'Program'}
                    </Text>
                    <Ionicons name="chevron-down" size={18} color="#7A756D" />
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setActiveDropdown('year')}
                    activeOpacity={0.8}
                    className="bg-[#E9E4DC] rounded-[12px] px-4 py-4 flex-row items-center justify-between"
                  >
                    <Text
                      className={`text-sm ${
                        yearLevel ? 'text-[#1E1C1A]' : 'text-[#8C867E]'
                      }`}
                    >
                      {yearLevel || 'Year Level'}
                    </Text>
                    <Ionicons name="chevron-down" size={18} color="#7A756D" />
                  </TouchableOpacity>
                </View>
              </Animated.View>
            )}

            {/* ========================== STEP 3 =============================== */}
            {step === 3 && (
              <Animated.View key="step3" entering={FadeIn.duration(300)}>
                <View className="items-center mb-6">
                  <Text className="text-[26px] font-poppins-bold text-[#1E1C1A]">
                    Registration
                  </Text>
                  <Text className="text-sm font-poppins-regular text-[#7A756D]">
                    Document Verification
                  </Text>
                </View>

                {registrationWarning ? (
                  <RegistrationWarningNotice
                    title="Upload issue"
                    message={registrationWarning}
                  />
                ) : null}

                <View className="gap-4">
                  <View className="bg-[#E2DFD9] rounded-[16px] py-5 px-4 flex-row items-center justify-between">
                    <View className="flex-row items-center flex-1 pr-2">
                      <View className="w-10 h-10 rounded-full bg-[#EFECE6] items-center justify-center mr-3">
                        <Ionicons name="id-card-outline" size={19} color="#1E1C1A" />
                      </View>
                      <View className="flex-1">
                        <Text className="text-sm font-poppins-semibold text-[#1E1C1A]">
                          Student ID
                        </Text>
                        {studentIdFile && (
                          <Text numberOfLines={1} className="text-xs text-[#7A756D]">
                            {studentIdFile.name}
                          </Text>
                        )}
                      </View>
                    </View>

                    <TouchableOpacity
                      onPress={handlePickStudentId}
                      activeOpacity={0.8}
                      className="bg-[#FAF9F5] px-3.5 py-2 rounded-full flex-row items-center"
                    >
                      <Ionicons
                        name={studentIdFile ? 'checkmark-circle' : 'add'}
                        size={15}
                        color="#4A3E20"
                      />
                      <Text className="text-xs font-poppins-semibold text-[#1E1C1A] ml-1">
                        {studentIdFile ? 'Uploaded' : 'Browse'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View className="bg-[#E2DFD9] rounded-[16px] py-5 px-4 flex-row items-center justify-between">
                    <View className="flex-row items-center flex-1 pr-2">
                      <View className="w-10 h-10 rounded-full bg-[#EFECE6] items-center justify-center mr-3">
                        <Ionicons name="camera-outline" size={19} color="#1E1C1A" />
                      </View>
                      <View className="flex-1">
                        <Text className="text-sm font-poppins-semibold text-[#1E1C1A]">
                          Selfie with ID
                        </Text>
                        {selfieWithIdFile && (
                          <Text numberOfLines={1} className="text-xs text-[#7A756D]">
                            {selfieWithIdFile.name}
                          </Text>
                        )}
                      </View>
                    </View>

                    <TouchableOpacity
                      onPress={handleSnapSelfie}
                      activeOpacity={0.8}
                      className="bg-[#FAF9F5] px-3.5 py-2 rounded-full flex-row items-center"
                    >
                      <Ionicons
                        name={selfieWithIdFile ? 'checkmark-circle' : 'add'}
                        size={15}
                        color="#4A3E20"
                      />
                      <Text className="text-xs font-poppins-semibold text-[#1E1C1A] ml-1">
                        {selfieWithIdFile ? 'Uploaded' : 'Snap'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View className="bg-[#E2DFD9] rounded-[16px] py-5 px-4 flex-row items-center justify-between">
                    <View className="flex-row items-center flex-1 pr-2">
                      <View className="w-10 h-10 rounded-full bg-[#EFECE6] items-center justify-center mr-3">
                        <Ionicons name="image-outline" size={19} color="#1E1C1A" />
                      </View>
                      <View className="flex-1">
                        <Text className="text-sm font-poppins-semibold text-[#1E1C1A]">
                          OVRF Image
                        </Text>
                        {ovrfFile && (
                          <Text numberOfLines={1} className="text-xs text-[#7A756D]">
                            {ovrfFile.name}
                          </Text>
                        )}
                        {!ovrfFile && (
                          <Text className="text-xs text-[#7A756D]">
                            Image only; PDFs are not accepted
                          </Text>
                        )}
                      </View>
                    </View>

                    <TouchableOpacity
                      onPress={handlePickOvrf}
                      activeOpacity={0.8}
                      className="bg-[#FAF9F5] px-3.5 py-2 rounded-full flex-row items-center"
                    >
                      <Ionicons
                        name={ovrfFile ? 'checkmark-circle' : 'add'}
                        size={15}
                        color="#4A3E20"
                      />
                      <Text className="text-xs font-poppins-semibold text-[#1E1C1A] ml-1">
                        {ovrfFile ? 'Uploaded' : 'Attach Image'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </Animated.View>
            )}

            {/* ========================== STEP 4 (OTP) =============================== */}
            {step === 4 && (
              <Animated.View
                key="step4"
                entering={FadeIn.duration(300)}
                className="items-center pt-2"
              >
                <View className="w-20 h-20 rounded-full bg-[#4A3E20]/15 items-center justify-center mb-4">
                  <View className="w-14 h-14 rounded-full bg-[#4A3E20]/25 items-center justify-center">
                    <View className="w-9 h-9 rounded-full bg-[#4A3E20] items-center justify-center">
                      <Text className="text-[10px] font-poppins-bold text-[#FAF9F5] tracking-wider">
                        OTP
                      </Text>
                    </View>
                  </View>
                </View>

                <Text className="text-[24px] font-poppins-bold text-[#1E1C1A] text-center">
                  Verify OTP
                </Text>
                <Text className="text-sm text-center font-poppins-regular text-[#7A756D] mt-1 px-4">
                  Enter the 6-digit code sent to{' '}
                  <Text className="font-poppins-semibold text-[#1E1C1A]">
                    {email}
                  </Text>
                </Text>

                {registrationWarning ? (
                  <View className="w-full mt-4">
                    <RegistrationWarningNotice
                      title="Registration issue"
                      message={registrationWarning}
                    />
                  </View>
                ) : null}

                <Pressable
                  onPress={focusOtpInput}
                  className="flex-row justify-between w-full mt-7 px-1 gap-2"
                >
                  {[0, 1, 2, 3, 4, 5].map((index) => {
                    const digit = otp[index] || '';
                    const isCurrentBox = otp.length === index;

                    return (
                      <View
                        key={index}
                        className={`flex-1 h-14 rounded-[12px] items-center justify-center border-[1.5px] ${
                          digit
                            ? 'bg-[#EFECE6] border-[#4A3E20]'
                            : isCurrentBox
                              ? 'bg-[#FAF9F5] border-[#4A3E20]'
                              : 'bg-[#E9E4DC] border-[#D6D1C7]'
                        }`}
                      >
                        <Text className="text-[18px] font-poppins-bold text-[#1E1C1A]">
                          {digit}
                        </Text>
                      </View>
                    );
                  })}
                </Pressable>

                <TextInput
                  ref={otpInputRef}
                  value={otp}
                  onChangeText={handleOtpChange}
                  keyboardType="number-pad"
                  textContentType="oneTimeCode"
                  maxLength={6}
                  autoFocus
                  className="opacity-0 absolute w-1 h-1"
                />

                <View className="flex-row items-center justify-center mt-5">
                  <Text className="text-xs font-poppins-regular text-[#7A756D]">
                    Didn&apos;t receive code?{' '}
                  </Text>
                  <TouchableOpacity
                    onPress={triggerSendOtp}
                    disabled={isSubmitting}
                    activeOpacity={0.7}
                  >
                    <Text className="text-xs font-poppins-bold text-[#4A3E20] underline">
                      {isSubmitting ? 'Sending...' : 'Resend OTP'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  onPress={handleNext}
                  disabled={isSubmitting || otp.length < 6}
                  activeOpacity={0.85}
                  className={`w-full rounded-[12px] py-4 items-center mt-7 ${
                    otp.length === 6 ? 'bg-[#4A3E20]' : 'bg-[#4A3E20]/50'
                  }`}
                >
                  {isSubmitting ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text className="text-white text-sm font-poppins-semibold">
                      Verify OTP
                    </Text>
                  )}
                </TouchableOpacity>
              </Animated.View>
            )}

            {/* ========================== COMPLETE =============================== */}
            {step === 5 && (
              <Animated.View
                key="step5"
                entering={FadeIn.duration(350)}
                className="flex-1 items-center pt-4"
              >
                <View className="w-16 h-16 rounded-full border-2 border-[#4A3E20] items-center justify-center mb-4">
                  <Ionicons name="checkmark" size={34} color="#4A3E20" />
                </View>

                <Text className="text-[24px] font-poppins-bold text-[#1E1C1A] text-center leading-8">
                  Registration{'\n'}Complete
                </Text>

                <Text className="text-sm text-[#7A756D] text-center mt-2.5 px-4 leading-5">
                  Wait for the approval of your registration. We will contact you through your provided email.
                </Text>

                <View className="flex-row items-center bg-[#EFECE6] px-5 py-2.5 rounded-full mt-5">
                  <View className="w-2 h-2 rounded-full bg-[#4A3E20] mr-2" />
                  <Text className="text-xs font-poppins-medium text-[#3B3732]">
                    Status: Under Admin Review
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={onBackToSignIn}
                  activeOpacity={0.85}
                  className="w-full bg-[#4A3E20] rounded-[12px] py-4 items-center mt-auto"
                >
                  <Text className="text-white text-sm font-poppins-semibold">
                    Return to Sign In
                  </Text>
                </TouchableOpacity>

                <View className="flex-row items-center mt-3">
                  <Text className="text-xs text-[#7A756D]">Need help? </Text>
                  <TouchableOpacity onPress={onContactDesk}>
                    <Text className="text-xs font-poppins-semibold text-[#4A3E20] underline">
                      Contact Support
                    </Text>
                  </TouchableOpacity>
                </View>
              </Animated.View>
            )}
          </View>

          {/* ========================== BOTTOM NAV =============================== */}
          {step < 5 && (
            <View className="flex-row items-center justify-between pt-6 pb-2 mb-2">
              <TouchableOpacity
                onPress={handleBack}
                disabled={isSubmitting}
                activeOpacity={0.8}
                className="w-12 h-12 rounded-full bg-[#D8C77A] items-center justify-center"
              >
                <Ionicons name="chevron-back" size={22} color="#1E1C1A" />
              </TouchableOpacity>

              <View className="flex-row items-center gap-1.5">
                {[1, 2, 3, 4].map((dotNumber) => (
                  <View
                    key={dotNumber}
                    className={`h-1.5 rounded-full ${
                      step === dotNumber
                        ? 'w-6 bg-[#4A3E20]'
                        : 'w-1.5 bg-[#D6D1C7]'
                    }`}
                  />
                ))}
              </View>

              <TouchableOpacity
                onPress={handleNext}
                disabled={isSubmitting}
                activeOpacity={0.85}
                className="w-12 h-12 rounded-full bg-[#4A3E20] items-center justify-center"
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Ionicons
                    name={step === 4 ? 'checkmark' : 'chevron-forward'}
                    size={22}
                    color="#FFFFFF"
                  />
                )}
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </View>
      {/* ========================= DROPDOWN ================================= */}
      <Modal
        visible={activeDropdown !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setActiveDropdown(null)}
      >
        <Pressable
          onPress={() => setActiveDropdown(null)}
          className="flex-1 bg-black/40 justify-center px-8"
        >
          <View className="bg-[#FAF9F5] rounded-2xl p-4 shadow-lg">
            <Text className="text-sm font-poppins-bold text-[#1E1C1A] mb-2">
              Select an Option
            </Text>
            <ScrollView className="max-h-60">
              {getDropdownOptions().map((option) => (
                <TouchableOpacity
                  key={option}
                  onPress={() => handleSelectOption(option)}
                  className="py-3.5 border-b border-[#E9E4DC]"
                >
                  <Text className="text-sm text-[#1E1C1A]">{option}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </AuthHeaderLayout>
  );
}