import React, { useState } from 'react';
import {
  ActivityIndicator,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, SlideOutLeft } from 'react-native-reanimated';
import { AuthHeaderLayout } from '../components/authHeader';
import {
  forgotPasswordApi,
  sendRegistrationOtp,
} from '../../main/api';

interface ForgotPasswordScreenProps {
  onBackToSignIn?: () => void;
}

type OtpResponse = {
  otpReturnToken?: unknown;
  returnToken?: unknown;
  return_token?: unknown;
  token?: unknown;
};

function getOtpReturnToken(response: unknown): string {
  if (typeof response === 'string') return response;
  if (!response || typeof response !== 'object') return '';

  const data = response as OtpResponse;
  const token =
    data.otpReturnToken ??
    data.returnToken ??
    data.return_token ??
    data.token;
  return typeof token === 'string' ? token : '';
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export function ForgotPasswordScreen({
  onBackToSignIn,
}: ForgotPasswordScreenProps) {
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [otpReturnToken, setOtpReturnToken] = useState('');
  const [step, setStep] = useState<'email' | 'otp' | 'done'>('email');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const sendOtp = async () => {
    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Enter the email address linked to your Localib account.');
      return;
    }

    setError('');
    setIsLoading(true);
    try {
      const response = await sendRegistrationOtp(cleanEmail);
      const token = getOtpReturnToken(response);
      if (!token) {
        setError(
          'The verification service did not return a token. Please try again.'
        );
        return;
      }

      setOtp('');
      setOtpReturnToken(token);
      setStep('otp');
    } catch (requestError: unknown) {
      setError(
        getErrorMessage(requestError, 'Could not send the verification code.')
      );
    } finally {
      setIsLoading(false);
    }
  };

  const verifyOtp = async () => {
    const cleanOtp = otp.trim();
    if (!cleanOtp) {
      setError('Enter the verification code sent to your email.');
      return;
    }

    setError('');
    setIsLoading(true);
    try {
      const response = await forgotPasswordApi({
        otp: cleanOtp,
        otpReturnToken,
      });
      setSuccessMessage(
        response?.message ||
          'If the email belongs to a Localib account, a password reset email has been sent.'
      );
      setStep('done');
    } catch (requestError: unknown) {
      setError(
        getErrorMessage(
          requestError,
          'Could not verify the code. Check it and try again.'
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthHeaderLayout>
      <Animated.View
        entering={FadeIn.duration(400).delay(100)}
        exiting={SlideOutLeft.duration(300)}
        className="flex-1"
      >
        <View className="items-center">
          <Text className="text-[26px] font-poppins-bold text-[#1E1C1A]">
            {step === 'done' ? 'Check Your Email' : 'Forgot Password?'}
          </Text>
          <Text className="text-[12px] text-center font-poppins-medium text-[#7A756D] mt-1">
            {step === 'email'
              ? 'We’ll send a verification code to your registered email.'
              : step === 'otp'
                ? `Enter the code sent to ${email.trim()}.`
                : successMessage}
          </Text>
        </View>

        {error ? (
          <Text
            accessibilityRole="alert"
            className="text-sm text-red-700 mt-5 text-center"
          >
            {error}
          </Text>
        ) : null}

        {step === 'email' ? (
          <>
            <View className="bg-[#E9E4DC] rounded-[12px] px-4 py-3 mt-7">
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="Email address"
                placeholderTextColor="#8C867E"
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                editable={!isLoading}
                returnKeyType="send"
                onSubmitEditing={sendOtp}
                className="text-sm text-[#1E1C1A]"
              />
            </View>

          </>
        ) : null}

        {step === 'otp' ? (
          <>
            <View className="bg-[#E9E4DC] rounded-[12px] px-4 py-3 mt-7">
              <TextInput
                value={otp}
                onChangeText={(value) =>
                  setOtp(value.replace(/[^0-9]/g, '').slice(0, 6))
                }
                placeholder="6-digit verification code"
                placeholderTextColor="#8C867E"
                keyboardType="number-pad"
                autoComplete="one-time-code"
                editable={!isLoading}
                maxLength={6}
                returnKeyType="done"
                onSubmitEditing={verifyOtp}
                className="text-sm text-[#1E1C1A] tracking-[3px]"
              />
            </View>

            <TouchableOpacity
              onPress={sendOtp}
              disabled={isLoading}
              activeOpacity={0.7}
              className="self-center mt-5"
            >
              <Text className="text-sm font-poppins-medium text-[#5C5346]">
                Resend code
              </Text>
            </TouchableOpacity>
          </>
        ) : null}

        {step === 'done' ? (
          <TouchableOpacity
            onPress={onBackToSignIn}
            activeOpacity={0.85}
            className="rounded-[12px] py-4 items-center mt-7 bg-[#5A4A28]"
          >
            <Text className="text-white text-[14px] font-poppins-semibold">
              Back to Sign In
            </Text>
          </TouchableOpacity>
        ) : null}


        {step !== 'done' ? (
          <View className="flex-row items-center justify-between mt-auto pt-4">
            <TouchableOpacity
              onPress={() => {
                if (step === 'otp') {
                  setStep('email');
                  setError('');
                  return;
                }
                onBackToSignIn?.();
              }}
              disabled={isLoading}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={step === 'otp' ? 'Back to email' : 'Back to sign in'}
              className="w-12 h-12 rounded-full bg-[#D8C77A] items-center justify-center"
            >
              <Ionicons name="chevron-back" size={22} color="#1E1C1A" />
            </TouchableOpacity>

            <View className="flex-row items-center gap-1.5">
              {[1, 2].map((dotNumber) => (
                <View
                  key={dotNumber}
                  className={`h-1.5 rounded-full ${
                    (step === 'email' ? 1 : 2) === dotNumber
                      ? 'w-6 bg-[#4A3E20]'
                      : 'w-1.5 bg-[#D6D1C7]'
                  }`}
                />
              ))}
            </View>

            <TouchableOpacity
              onPress={step === 'email' ? sendOtp : verifyOtp}
              disabled={isLoading || (step === 'otp' && !otp.trim())}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={
                step === 'email'
                  ? 'Send verification code'
                  : 'Verify code and send reset email'
              }
              className="w-12 h-12 rounded-full bg-[#4A3E20] items-center justify-center"
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons
                  name={step === 'otp' ? 'checkmark' : 'chevron-forward'}
                  size={22}
                  color="#FFFFFF"
                />
              )}
            </TouchableOpacity>
          </View>
        ) : null}
      </Animated.View>
    </AuthHeaderLayout>
  );
}
