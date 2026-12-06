import React from 'react';
import {
  ActivityIndicator,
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

export function RegisterScreen({
  onBackToSignIn,
  onContactDesk,
}: RegisterScreenProps) {
  const {
    step,
    isSubmitting,
    lastName,
    setLastName,
    firstName,
    setFirstName,
    email,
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
    setOtp,
    handleOtpChange, // <-- Add this
    otpInputRef,     // <-- Add this
    focusOtpInput,
    triggerSendOtp,
    handleBack,
    handleNext,
  } = useRegisterForm({ onBackToSignIn });

  return (
    <AuthHeaderLayout>
      <View className="flex-1">
        <View className="w-10 h-1 bg-[#D6D1C7] rounded-full self-center -mt-3 mb-4" />

        {/* ========================== STEP 1 =============================== */}
        {step === 1 && (
          <Animated.View key="step1" entering={FadeIn.duration(300)} className="flex-1">
            <View className="items-center mb-8">
              <Text className="text-[26px] font-poppins-bold text-[#1E1C1A]">
                Registration
              </Text>
              <Text className="text-[12px] font-poppins-medium text-[#7A756D]">
                Personal Information
              </Text>
            </View>

            <View className="mt-6 gap-5">
              <View className="bg-[#E9E4DC] rounded-[12px] px-4 py-3.5">
                <TextInput
                  value={lastName}
                  onChangeText={setLastName}
                  placeholder="Last Name"
                  placeholderTextColor="#8C867E"
                  textAlign="center"
                  className="text-sm text-[#1E1C1A]"
                />
              </View>

              <View className="bg-[#E9E4DC] rounded-[12px] px-4 py-3.5">
                <TextInput
                  value={firstName}
                  onChangeText={setFirstName}
                  placeholder="First Name"
                  placeholderTextColor="#8C867E"
                  textAlign="center"
                  className="text-sm text-[#1E1C1A]"
                />
              </View>

              <View className="bg-[#E9E4DC] rounded-[12px] px-4 py-3.5">
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Email Address"
                  placeholderTextColor="#8C867E"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  textAlign="center"
                  className="text-sm text-[#1E1C1A]"
                />
              </View>
            </View>
          </Animated.View>
        )}

        {/* ========================== STEP 2 =============================== */}
        {step === 2 && (
          <Animated.View key="step2" entering={FadeIn.duration(300)} className="flex-1">
            <View className="items-center mb-8">
              <Text className="text-[26px] font-poppins-bold text-[#1E1C1A]">
                Registration
              </Text>
              <Text className="text-[12px] font-poppins-medium text-[#7A756D]">
                Student Information
              </Text>
            </View>

            <View className="mt-6 gap-6">
              <View className="bg-[#E9E4DC] rounded-[12px] px-4 py-3.5">
                <TextInput
                  value={studentNo}
                  onChangeText={setStudentNo}
                  placeholder="Student No."
                  placeholderTextColor="#8C867E"
                  textAlign="center"
                  className="text-sm text-[#1E1C1A]"
                />
              </View>

              <TouchableOpacity
                onPress={() => setActiveDropdown('institute')}
                activeOpacity={0.8}
                className="bg-[#E9E4DC] rounded-[12px] px-4 py-5 flex-row items-center justify-center relative"
              >
                <Text className={`text-sm ${institute ? 'text-[#1E1C1A]' : 'text-[#8C867E]'}`}>
                  {institute || 'Institute'}
                </Text>
                <Ionicons
                  name="chevron-down"
                  size={18}
                  color="#7A756D"
                  style={{ position: 'absolute', right: 16 }}
                />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setActiveDropdown('program')}
                activeOpacity={0.8}
                className="bg-[#E9E4DC] rounded-[12px] px-4 py-5 flex-row items-center justify-center relative"
              >
                <Text className={`text-sm ${program ? 'text-[#1E1C1A]' : 'text-[#8C867E]'}`}>
                  {program || 'Program'}
                </Text>
                <Ionicons
                  name="chevron-down"
                  size={18}
                  color="#7A756D"
                  style={{ position: 'absolute', right: 16 }}
                />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setActiveDropdown('year')}
                activeOpacity={0.8}
                className="bg-[#E9E4DC] rounded-[12px] px-4 py-5 flex-row items-center justify-center relative"
              >
                <Text className={`text-sm ${yearLevel ? 'text-[#1E1C1A]' : 'text-[#8C867E]'}`}>
                  {yearLevel || 'Year Level'}
                </Text>
                <Ionicons
                  name="chevron-down"
                  size={18}
                  color="#7A756D"
                  style={{ position: 'absolute', right: 16 }}
                />
              </TouchableOpacity>
            </View>
          </Animated.View>
        )}

        {/* ========================== STEP 3 =============================== */}
        {step === 3 && (
          <Animated.View key="step3" entering={FadeIn.duration(300)} className="flex-1">
            <View className="items-center mb-8">
              <Text className="text-[26px] font-poppins-bold text-[#1E1C1A]">
                Registration
              </Text>
              <Text className="text-[12px] font-poppins-medium text-[#7A756D]">
                Document Verification
              </Text>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ gap: 16, paddingBottom: 8 }}
            >
              <View className="bg-[#E2DFD9] rounded-[16px] py-8 px-4 flex-row items-center justify-between">
                <View className="flex-row items-center flex-1 pr-2">
                  <View className="w-9 h-9 rounded-full bg-[#EFECE6] items-center justify-center mr-3">
                    <Ionicons name="id-card-outline" size={18} color="#1E1C1A" />
                  </View>
                  <View className="flex-1">
                    <Text className="text-[13px] font-poppins-bold text-[#1E1C1A]">
                      Upload Student ID
                    </Text>
                    <Text numberOfLines={1} className="text-[10px] text-[#7A756D]">
                      {studentIdFile ? studentIdFile.name : 'Latest ID Card (Max 5MB)'}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  onPress={handlePickStudentId}
                  activeOpacity={0.8}
                  className="bg-[#FAF9F5] px-3 py-1.5 rounded-full flex-row items-center"
                >
                  <Ionicons
                    name={studentIdFile ? 'checkmark-circle' : 'add'}
                    size={14}
                    color="#4A3E20"
                  />
                  <Text className="text-[11px] font-poppins-semibold text-[#1E1C1A] ml-1">
                    {studentIdFile ? 'Uploaded' : 'Browse'}
                  </Text>
                </TouchableOpacity>
              </View>

              <View className="bg-[#E2DFD9] rounded-[16px] py-8 px-4 flex-row items-center justify-between">
                <View className="flex-row items-center flex-1 pr-2">
                  <View className="w-9 h-9 rounded-full bg-[#EFECE6] items-center justify-center mr-3">
                    <Ionicons name="camera-outline" size={18} color="#1E1C1A" />
                  </View>
                  <View className="flex-1">
                    <Text className="text-[13px] font-poppins-bold text-[#1E1C1A]">
                      Selfie with Student ID
                    </Text>
                    <Text numberOfLines={1} className="text-[10px] text-[#7A756D]">
                      {selfieWithIdFile ? selfieWithIdFile.name : 'Clear photo holding your ID'}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  onPress={handleSnapSelfie}
                  activeOpacity={0.8}
                  className="bg-[#FAF9F5] px-3 py-1.5 rounded-full flex-row items-center"
                >
                  <Ionicons
                    name={selfieWithIdFile ? 'checkmark-circle' : 'add'}
                    size={14}
                    color="#4A3E20"
                  />
                  <Text className="text-[12px] font-poppins-semibold text-[#1E1C1A] ml-1">
                    {selfieWithIdFile ? 'Uploaded' : 'Snap'}
                  </Text>
                </TouchableOpacity>
              </View>

              <View className="bg-[#E2DFD9] rounded-[16px] py-8 px-4 flex-row items-center justify-between">
                <View className="flex-row items-center flex-1 pr-2">
                  <View className="w-9 h-9 rounded-full bg-[#EFECE6] items-center justify-center mr-3">
                    <Ionicons name="document-text-outline" size={18} color="#1E1C1A" />
                  </View>
                  <View className="flex-1">
                    <Text className="text-[13px] font-poppins-bold text-[#1E1C1A]">
                      Upload OVRF
                    </Text>
                    <Text numberOfLines={1} className="text-[10px] text-[#7A756D]">
                      {ovrfFile ? ovrfFile.name : 'Certificate of Registration'}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  onPress={handlePickOvrf}
                  activeOpacity={0.8}
                  className="bg-[#FAF9F5] px-3 py-1.5 rounded-full flex-row items-center"
                >
                  <Ionicons
                    name={ovrfFile ? 'checkmark-circle' : 'add'}
                    size={14}
                    color="#4A3E20"
                  />
                  <Text className="text-[12px] font-poppins-semibold text-[#1E1C1A] ml-1">
                    {ovrfFile ? 'Uploaded' : 'Attach'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </Animated.View>
        )}

        {/* ========================== STEP 4 =============================== */}
{/* ========================== STEP 4 (OTP) =============================== */}
        {step === 4 && (
          <Animated.View key="step4" entering={FadeIn.duration(300)} className="flex-1 items-center pt-2">
            {/* Concentric Badge matching the reference image in LocaLib colors */}
            <View className="w-20 h-20 rounded-full bg-[#4A3E20]/15 items-center justify-center mb-4">
              <View className="w-14 h-14 rounded-full bg-[#4A3E20]/25 items-center justify-center">
                <View className="w-9 h-9 rounded-full bg-[#4A3E20] items-center justify-center">
                  <Text className="text-[10px] font-poppins-bold text-[#FAF9F5] tracking-wider">
                    OTP
                  </Text>
                </View>
              </View>
            </View>

            {/* Title & Email Subtitle */}
            <Text className="text-[24px] font-poppins-bold text-[#1E1C1A] text-center">
              Verify OTP
            </Text>
            <Text className="text-[12px] text-center font-poppins-medium text-[#7A756D] mt-1 px-4">
              Enter the 6-digit code sent to{' '}
              <Text className="font-poppins-semibold text-[#1E1C1A]">{email}</Text>
            </Text>

            {/* 6-Digit Box Container */}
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

            {/* Hidden Input that captures typing, autofill, and paste */}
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

            {/* Inline Resend Link */}
            <View className="flex-row items-center justify-center mt-5">
              <Text className="text-[12px] font-poppins-medium text-[#7A756D]">
                Didn't receive code?{' '}
              </Text>
              <TouchableOpacity
                onPress={triggerSendOtp}
                disabled={isSubmitting}
                activeOpacity={0.7}
              >
                <Text className="text-[12px] font-poppins-bold text-[#4A3E20] underline">
                  {isSubmitting ? 'Sending...' : 'Resend OTP'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Full-Width Verify Button (like the reference image) */}
            <TouchableOpacity
              onPress={handleNext}
              disabled={isSubmitting || otp.length < 6}
              activeOpacity={0.85}
              className={`w-full rounded-full py-3.5 items-center mt-7 ${
                otp.length === 6 ? 'bg-[#4A3E20]' : 'bg-[#4A3E20]/50'
              }`}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text className="text-white text-[13px] font-poppins-semibold">
                  Verify OTP
                </Text>
              )}
            </TouchableOpacity>
          </Animated.View>
        )}

        {/* ========================== COMPLETE =============================== */}
        {step === 5 && (
          <Animated.View key="step5" entering={FadeIn.duration(350)} className="flex-1 items-center pt-4">
            <View className="w-16 h-16 rounded-full border-2 border-[#4A3E20] items-center justify-center mb-4">
              <Ionicons name="checkmark" size={34} color="#4A3E20" />
            </View>

            <Text className="text-[24px] font-poppins-bold text-[#1E1C1A] text-center leading-8">
              Registration{'\n'}Complete
            </Text>

            <Text className="text-xs text-[#7A756D] text-center mt-2.5 px-4 leading-5">
              Wait for the approval of your registration. We will contact you through your provided email.
            </Text>

            <View className="flex-row items-center bg-[#EFECE6] px-5 py-2.5 rounded-full mt-5">
              <View className="w-2 h-2 rounded-full bg-[#4A3E20] mr-2" />
              <Text className="text-[12px] font-poppins-medium text-[#3B3732]">
                Status: Under Admin Review
              </Text>
            </View>

            <TouchableOpacity
              onPress={onBackToSignIn}
              activeOpacity={0.85}
              className="w-full bg-[#4A3E20] rounded-full py-3.5 items-center mt-auto"
            >
              <Text className="text-white text-[13px] font-poppins-semibold">
                Return
              </Text>
            </TouchableOpacity>

            <View className="flex-row items-center mt-3">
              <Text className="text-[11px] text-[#7A756D]">Need help? </Text>
              <TouchableOpacity onPress={onContactDesk}>
                <Text className="text-[11px] font-poppins-semibold text-[#4A3E20] underline">
                  Contact Support
                </Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        )}

        {/* ========================== BOTTOM NAV =============================== */}
        {step < 5 && (
          <View className="flex-row items-center justify-between mt-auto pt-4">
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
            <Text className="text-sm font-poppins-bold text-[#1E1C1A] mb-2 text-center">
              Select an Option
            </Text>
            <ScrollView className="max-h-60">
              {getDropdownOptions().map((option) => (
                <TouchableOpacity
                  key={option}
                  onPress={() => handleSelectOption(option)}
                  className="py-3 border-b border-[#E9E4DC]"
                >
                  <Text className="text-sm text-[#1E1C1A] text-center">
                    {option}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </AuthHeaderLayout>
  );
}