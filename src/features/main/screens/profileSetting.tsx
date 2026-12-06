import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Linking,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { auth } from '../../../lib/firebase';
import { TopNavigation } from '../components/topNavigation';
import {
  addStudentExtraEmailApi,
  addStudentPhoneApi,
  changeStudentEmailApi,
  deactivateStudentAccountApi,
  getStudentProfile,
  logoutOtherDevicesApi,
  resetPasswordApi,
  sendRegistrationOtp,
  uploadProfilePictureApi,
  wipeReadHistoryApi,
  wipeSearchHistoryApi,
} from '../api';

const BASE_URL = 'https://localib-rest-api.onrender.com';

interface ProfileSettingScreenProps {
  onBack?: () => void;
  onSignOut?: () => void;
}

function resolveFileUrl(fileEntry: any): string | null {
  const rawPath =
    typeof fileEntry === 'string'
      ? fileEntry
      : fileEntry?.url || fileEntry?.path || fileEntry?.fileUrl;

  if (!rawPath || rawPath === 'string') return null;
  return rawPath.startsWith('http')
    ? rawPath
    : `${BASE_URL}${rawPath.startsWith('/') ? '' : '/'}${rawPath}`;
}

export function ProfileSettingScreen({
  onBack,
  onSignOut,
}: ProfileSettingScreenProps) {
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);

  // Student identity & avatar
  const [fullName, setFullName] = useState('Student Reader');
  const [studentNum, setStudentNum] = useState('—');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  // Contact fields
  const [primaryEmail, setPrimaryEmail] = useState(
    auth.currentUser?.email || ''
  );
  const [extraEmail, setExtraEmail] = useState('');
  const [phone, setPhone] = useState('');

  // OTP Modal state for Primary / Backup Email verification
const [otpModalType, setOtpModalType] = useState<
  'primary' | 'extra' | 'password' | null
>(null);
  const [pendingEmail, setPendingEmail] = useState('');
  const [otpReturnToken, setOtpReturnToken] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);

  // Password fields
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Action loading states
  const [savingEmail, setSavingEmail] = useState(false);
  const [savingExtraEmail, setSavingExtraEmail] = useState(false);
  const [savingPhone, setSavingPhone] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [loggingOutOthers, setLoggingOutOthers] = useState(false);
  const [wipingReadHistory, setWipingReadHistory] = useState(false);
  const [wipingSearchHistory, setWipingSearchHistory] = useState(false);
  const [deactivating, setDeactivating] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadSettingsData() {
      try {
        setIsLoadingProfile(true);
        const data = await getStudentProfile(true);
        if (!isMounted || !data) return;

        const first = data.personalInfo?.firstName || '';
        const last = data.personalInfo?.lastName || '';
        const name = `${first} ${last}`.trim();
        if (name) setFullName(name);

        if (data.academicInfo?.studentNum) {
          setStudentNum(data.academicInfo.studentNum);
        }

        const pic = resolveFileUrl(data.files?.profilePicture);
        if (pic) setAvatarUrl(pic);

        const contact = data.contactInfo || {};
        if (contact.email && contact.email !== 'string') {
          setPrimaryEmail(contact.email);
        }
        if (contact.extraEmail && contact.extraEmail !== 'string') {
          setExtraEmail(contact.extraEmail);
        }
        if (contact.phone && contact.phone !== 'string') {
          setPhone(contact.phone);
        }
      } catch (err) {
        console.log('Failed to load profile settings:', err);
      } finally {
        if (isMounted) setIsLoadingProfile(false);
      }
    }

    loadSettingsData();

    return () => {
      isMounted = false;
    };
  }, []);

  // 1. PATCH /app/students/me/profile-picture
  const handlePickAndUploadPhoto = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Permission Needed',
          'Allow photo access to update your picture.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });

      if (result.canceled || !result.assets?.[0]) return;

      const asset = result.assets[0];
      setIsUploadingPhoto(true);
      const res = await uploadProfilePictureApi({
        uri: asset.uri,
        name: asset.fileName || `profile_${Date.now()}.jpg`,
        type: asset.mimeType || 'image/jpeg',
      });

      const updatedPic =
        resolveFileUrl(res?.files?.profilePicture) ||
        resolveFileUrl(res?.profilePicture) ||
        asset.uri;

      setAvatarUrl(updatedPic);
      Alert.alert('Updated', 'Profile picture saved.');
    } catch (err: any) {
      Alert.alert('Upload Failed', err?.message || 'Could not update photo.');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  // 2. POST /app/students/phone?phone_number=...
  const handleSavePhone = async () => {
    const cleanPhone = phone.trim();
    if (!cleanPhone) {
      Alert.alert('Missing Phone', 'Enter a phone number.');
      return;
    }

    try {
      setSavingPhone(true);
      await addStudentPhoneApi(cleanPhone);
      Alert.alert('Saved', 'Phone number updated.');
    } catch (err: any) {
      Alert.alert('Failed', err?.message || 'Could not save phone number.');
    } finally {
      setSavingPhone(false);
    }
  };

  // 3. Step A: Send OTP before changing Primary Email
  const handleStartPrimaryEmailOtp = async () => {
    const cleanEmail = primaryEmail.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      Alert.alert('Invalid Email', 'Enter a valid email address.');
      return;
    }

    try {
      setSavingEmail(true);
      const otpRes = await sendRegistrationOtp(cleanEmail);
      const token =
        otpRes?.returnToken || otpRes?.otpReturnToken || otpRes?.token || '';
      setPendingEmail(cleanEmail);
      setOtpReturnToken(token);
      setOtpCode('');
      setOtpModalType('primary');
    } catch (err: any) {
      Alert.alert(
        'OTP Failed',
        err?.message || 'Could not send verification code.'
      );
    } finally {
      setSavingEmail(false);
    }
  };

  // 4. Step A: Send OTP before adding Backup Email
  const handleStartExtraEmailOtp = async () => {
    const cleanExtra = extraEmail.trim();
    if (!cleanExtra || !cleanExtra.includes('@')) {
      Alert.alert('Invalid Email', 'Enter a valid backup email.');
      return;
    }

    try {
      setSavingExtraEmail(true);
      const otpRes = await sendRegistrationOtp(cleanExtra);
      const token =
        otpRes?.returnToken || otpRes?.otpReturnToken || otpRes?.token || '';
      setPendingEmail(cleanExtra);
      setOtpReturnToken(token);
      setOtpCode('');
      setOtpModalType('extra');
    } catch (err: any) {
      Alert.alert(
        'OTP Failed',
        err?.message || 'Could not send verification code.'
      );
    } finally {
      setSavingExtraEmail(false);
    }
  };


// Step A: Send OTP to primary email before password reset
const handleStartPasswordResetOtp = async () => {
  const targetEmail = primaryEmail.trim() || auth.currentUser?.email || '';
  if (!targetEmail || !targetEmail.includes('@')) {
    Alert.alert('Email Missing', 'No registered email found on your account.');
    return;
  }

  try {
    setSavingPassword(true);
    const otpRes = await sendRegistrationOtp(targetEmail);
    const token =
      otpRes?.returnToken || otpRes?.otpReturnToken || otpRes?.token || '';
    setPendingEmail(targetEmail);
    setOtpReturnToken(token);
    setOtpCode('');
    setOtpModalType('password');
  } catch (err: any) {
    Alert.alert(
      'OTP Failed',
      err?.message || 'Could not send verification code.'
    );
  } finally {
    setSavingPassword(false);
  }
};

// Step B: Verify OTP for Primary Email, Backup Email, or Password Reset
const handleConfirmEmailOtp = async () => {
  const cleanOtp = otpCode.trim();
  if (!cleanOtp) {
    Alert.alert('Missing Code', 'Enter the OTP sent to your email.');
    return;
  }

  try {
    setIsVerifyingOtp(true);
    if (otpModalType === 'primary') {
      await changeStudentEmailApi({
        email: pendingEmail,
        otp: cleanOtp,
        otpReturnToken,
      });
      Alert.alert('Updated', 'Primary email changed.');
    } else if (otpModalType === 'extra') {
      await addStudentExtraEmailApi({
        email: pendingEmail,
        otp: cleanOtp,
        otpReturnToken,
      });
      Alert.alert('Saved', 'Backup email updated.');
    } else if (otpModalType === 'password') {
      const res = await resetPasswordApi({
        otp: cleanOtp,
        otpReturnToken,
      });
      setOtpModalType(null);
      setOtpCode('');

      if (res?.resetLink) {
        Alert.alert(
          'Reset Link Ready',
          'Open the password reset page now?',
          [
            { text: 'Later', style: 'cancel' },
            {
              text: 'Open Link',
              onPress: () => Linking.openURL(res.resetLink),
            },
          ]
        );
      } else {
        Alert.alert('Verified', 'Password reset link generated.');
      }
      return;
    }

    setOtpModalType(null);
    setOtpCode('');
  } catch (err: any) {
    Alert.alert('Verification Failed', err?.message || 'Invalid OTP code.');
  } finally {
    setIsVerifyingOtp(false);
  }
};




  // 5. PATCH /app/students/password/reset
  const handleUpdatePassword = async () => {
    if (newPassword.length < 6) {
      Alert.alert('Weak Password', 'Minimum of 6 characters required.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Mismatch', 'Passwords do not match.');
      return;
    }

    try {
      setSavingPassword(true);
      await resetPasswordApi(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      Alert.alert('Updated', 'Password changed.');
    } catch (err: any) {
      Alert.alert('Failed', err?.message || 'Could not update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  // 6. PATCH /app/students/logout-others
  const handleLogoutOtherDevices = () => {
    Alert.alert(
      'Log Out Other Devices',
      'Sign out of all other active sessions?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out Others',
          onPress: async () => {
            try {
              setLoggingOutOthers(true);
              await logoutOtherDevicesApi();
              Alert.alert('Done', 'Other devices logged out.');
            } catch (err: any) {
              Alert.alert('Failed', err?.message || 'Action failed.');
            } finally {
              setLoggingOutOthers(false);
            }
          },
        },
      ]
    );
  };

  // 7. DELETE /app/students/read-history/wipe
  const handleWipeReadHistory = () => {
    Alert.alert('Clear Read History', 'Remove all reading history?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: async () => {
          try {
            setWipingReadHistory(true);
            await wipeReadHistoryApi();
            Alert.alert('Cleared', 'Read history wiped.');
          } catch (err: any) {
            Alert.alert('Failed', err?.message || 'Could not clear history.');
          } finally {
            setWipingReadHistory(false);
          }
        },
      },
    ]);
  };

  // 8. DELETE /app/students/search-history/wipe
  const handleWipeSearchHistory = () => {
    Alert.alert('Clear Search History', 'Remove all search history?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: async () => {
          try {
            setWipingSearchHistory(true);
            await wipeSearchHistoryApi();
            Alert.alert('Cleared', 'Search history wiped.');
          } catch (err: any) {
            Alert.alert('Failed', err?.message || 'Could not clear history.');
          } finally {
            setWipingSearchHistory(false);
          }
        },
      },
    ]);
  };

  // 9. POST /app/students/deactivate
  const handleDeactivateAccount = () => {
    Alert.alert(
      'Deactivate Account',
      'Disable your account and sign out now?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Deactivate',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeactivating(true);
              await deactivateStudentAccountApi();
              onSignOut?.();
            } catch (err: any) {
              Alert.alert('Failed', err?.message || 'Could not deactivate.');
            } finally {
              setDeactivating(false);
            }
          },
        },
      ]
    );
  };

  const firstLetter = fullName.trim().charAt(0).toUpperCase() || 'S';

  return (
    <View className="flex-1 bg-[#FAF9F5]">
      <StatusBar style="dark" />

      <TopNavigation
        onSignOut={onSignOut}
        showSearchBar={false}
        showMenuButton={false}
        showFilterPills={false}
      />

      {isLoadingProfile ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#7A6532" />
          <Text className="text-sm font-poppins-medium text-[#7A756D] mt-3">
            Loading settings...
          </Text>
        </View>
      ) : (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          className="flex-1"
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 50 }}
          >
            {/* Sub-Header Back Row */}
            <View className="flex-row items-center justify-between px-5 pt-4 pb-1">
              <TouchableOpacity
                onPress={onBack}
                activeOpacity={0.75}
                className="w-10 h-10 rounded-full bg-[#EFECE3] items-center justify-center"
              >
                <Ionicons name="arrow-back" size={18} color="#3B3731" />
              </TouchableOpacity>

              <Text className="text-base font-poppins-bold text-[#1E1C1A]">
                Profile Settings
              </Text>

              <View className="w-10 h-10" />
            </View>

            {/* 1. Profile Photo Card */}
            <View className="mx-5 mt-4 bg-[#EFEAE0] border border-[#E2DAD0] rounded-3xl p-4 flex-row items-center justify-between">
              <View className="flex-row items-center flex-1 pr-3">
                <View className="w-14 h-14 rounded-full bg-[#DDD6C7] border-2 border-[#FAF9F5] items-center justify-center overflow-hidden mr-3.5">
                  {avatarUrl ? (
                    <Image
                      source={{ uri: avatarUrl }}
                      className="w-full h-full"
                      resizeMode="cover"
                    />
                  ) : (
                    <Text className="text-xl font-poppins-bold text-[#4A3E20]">
                      {firstLetter}
                    </Text>
                  )}
                </View>

                <View className="flex-1">
                  <Text
                    numberOfLines={1}
                    className="text-base font-poppins-bold text-[#1E1C1A]"
                  >
                    {fullName}
                  </Text>
                  <Text className="text-sm font-poppins-medium text-[#7A756D]">
                    {studentNum}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={handlePickAndUploadPhoto}
                disabled={isUploadingPhoto}
                activeOpacity={0.85}
                className="bg-[#1E1C1A] px-4 py-2.5 rounded-2xl flex-row items-center"
              >
                {isUploadingPhoto ? (
                  <ActivityIndicator size="small" color="#D4AF37" />
                ) : (
                  <>
                    <Ionicons name="camera-outline" size={16} color="#D4AF37" />
                    <Text className="text-sm font-poppins-semibold text-white ml-1.5">
                      Photo
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            {/* 2. Contact */}
            <View className="px-5 mt-6">
              <Text className="text-base font-poppins-bold text-[#1E1C1A] mb-3">
                Contact
              </Text>

              <View className="bg-[#FAF9F5] border border-[#E6E0D4] rounded-3xl p-4 gap-4">
                {/* Primary Email */}
                <View>
                  <Text className="text-sm font-poppins-medium text-[#5C5346] mb-1.5">
                    Primary Email
                  </Text>
                  <View className="flex-row items-center gap-2">
                    <TextInput
                      value={primaryEmail}
                      onChangeText={setPrimaryEmail}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      placeholder="Email"
                      placeholderTextColor="#9A948B"
                      className="flex-1 h-12 bg-[#F3EFE4] border border-[#E2DAD0] rounded-2xl px-3.5 text-sm text-[#1E1C1A]"
                    />
                    <TouchableOpacity
                      onPress={handleStartPrimaryEmailOtp}
                      disabled={savingEmail}
                      activeOpacity={0.85}
                      className="h-12 px-4 rounded-2xl bg-[#1E1C1A] items-center justify-center"
                    >
                      {savingEmail ? (
                        <ActivityIndicator size="small" color="#D4AF37" />
                      ) : (
                        <Text className="text-sm font-poppins-semibold text-[#D4AF37]">
                          Verify
                        </Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Backup Email */}
                <View>
                  <Text className="text-sm font-poppins-medium text-[#5C5346] mb-1.5">
                    Backup Email
                  </Text>
                  <View className="flex-row items-center gap-2">
                    <TextInput
                      value={extraEmail}
                      onChangeText={setExtraEmail}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      placeholder="Backup email"
                      placeholderTextColor="#9A948B"
                      className="flex-1 h-12 bg-[#F3EFE4] border border-[#E2DAD0] rounded-2xl px-3.5 text-sm text-[#1E1C1A]"
                    />
                    <TouchableOpacity
                      onPress={handleStartExtraEmailOtp}
                      disabled={savingExtraEmail}
                      activeOpacity={0.85}
                      className="h-12 px-4 rounded-2xl bg-[#1E1C1A] items-center justify-center"
                    >
                      {savingExtraEmail ? (
                        <ActivityIndicator size="small" color="#D4AF37" />
                      ) : (
                        <Text className="text-sm font-poppins-semibold text-[#D4AF37]">
                          Verify
                        </Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Phone Number */}
                <View>
                  <Text className="text-sm font-poppins-medium text-[#5C5346] mb-1.5">
                    Phone Number
                  </Text>
                  <View className="flex-row items-center gap-2">
                    <TextInput
                      value={phone}
                      onChangeText={setPhone}
                      keyboardType="phone-pad"
                      placeholder="Phone number"
                      placeholderTextColor="#9A948B"
                      className="flex-1 h-12 bg-[#F3EFE4] border border-[#E2DAD0] rounded-2xl px-3.5 text-sm text-[#1E1C1A]"
                    />
                    <TouchableOpacity
                      onPress={handleSavePhone}
                      disabled={savingPhone}
                      activeOpacity={0.85}
                      className="h-12 px-4 rounded-2xl bg-[#1E1C1A] items-center justify-center"
                    >
                      {savingPhone ? (
                        <ActivityIndicator size="small" color="#D4AF37" />
                      ) : (
                        <Text className="text-sm font-poppins-semibold text-[#D4AF37]">
                          Save
                        </Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </View>

            {/* 3. Security */}
            {/* 3. Security */}
<View className="px-5 mt-6">
  <Text className="text-base font-poppins-bold text-[#1E1C1A] mb-3">
    Security
  </Text>

  <View className="bg-[#FAF9F5] border border-[#E6E0D4] rounded-3xl overflow-hidden">
    {/* Reset Password via OTP */}
    <TouchableOpacity
      onPress={handleStartPasswordResetOtp}
      disabled={savingPassword}
      activeOpacity={0.75}
      className="px-4 py-4 flex-row items-center justify-between border-b border-[#ECE6DA]"
    >
      <Text className="text-sm font-poppins-semibold text-[#1E1C1A]">
        Reset password
      </Text>

      {savingPassword ? (
        <ActivityIndicator size="small" color="#7A6532" />
      ) : (
        <Ionicons name="chevron-forward" size={18} color="#7A756D" />
      )}
    </TouchableOpacity>

    {/* Log Out Other Devices */}
    <TouchableOpacity
      onPress={handleLogoutOtherDevices}
      disabled={loggingOutOthers}
      activeOpacity={0.75}
      className="px-4 py-4 flex-row items-center justify-between"
    >
      <Text className="text-sm font-poppins-semibold text-[#1E1C1A]">
        Log out other devices
      </Text>

      {loggingOutOthers ? (
        <ActivityIndicator size="small" color="#7A6532" />
      ) : (
        <Ionicons name="chevron-forward" size={18} color="#7A756D" />
      )}
    </TouchableOpacity>
  </View>
</View>

            {/* 4. History & Account */}
            <View className="px-5 mt-6">
              <Text className="text-base font-poppins-bold text-[#1E1C1A] mb-3">
                History & Account
              </Text>

              <View className="bg-[#FAF9F5] border border-[#E6E0D4] rounded-3xl overflow-hidden">
                <TouchableOpacity
                  onPress={handleWipeReadHistory}
                  disabled={wipingReadHistory}
                  activeOpacity={0.75}
                  className="px-4 py-4 flex-row items-center justify-between border-b border-[#ECE6DA]"
                >
                  <Text className="text-sm font-poppins-semibold text-[#1E1C1A]">
                    Clear read history
                  </Text>

                  {wipingReadHistory ? (
                    <ActivityIndicator size="small" color="#7A6532" />
                  ) : (
                    <Ionicons
                      name="trash-outline"
                      size={18}
                      color="#8C6D1F"
                    />
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleWipeSearchHistory}
                  disabled={wipingSearchHistory}
                  activeOpacity={0.75}
                  className="px-4 py-4 flex-row items-center justify-between border-b border-[#ECE6DA]"
                >
                  <Text className="text-sm font-poppins-semibold text-[#1E1C1A]">
                    Clear search history
                  </Text>

                  {wipingSearchHistory ? (
                    <ActivityIndicator size="small" color="#7A6532" />
                  ) : (
                    <Ionicons
                      name="trash-outline"
                      size={18}
                      color="#8C6D1F"
                    />
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleDeactivateAccount}
                  disabled={deactivating}
                  activeOpacity={0.75}
                  className="px-4 py-4 flex-row items-center justify-between"
                >
                  <Text className="text-sm font-poppins-semibold text-[#C83E37]">
                    Deactivate account
                  </Text>

                  {deactivating ? (
                    <ActivityIndicator size="small" color="#C83E37" />
                  ) : (
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color="#C83E37"
                    />
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      {/* OTP Verification Modal for Email Updates */}
      <Modal
        visible={otpModalType !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setOtpModalType(null)}
      >
        <Pressable
          onPress={() => setOtpModalType(null)}
          className="flex-1 bg-black/50 justify-center px-7"
        >
          <Pressable
            onPress={() => {}}
            className="bg-[#FAF9F5] rounded-3xl p-5 border border-[#E6E0D4]"
          >
            <Text className="text-base font-poppins-bold text-[#1E1C1A] text-center">
              Verify Email
            </Text>
            <Text className="text-sm font-poppins-regular text-[#7A756D] text-center mt-1">
              Enter the OTP sent to {pendingEmail}
            </Text>

            <View className="bg-[#EFECE3] rounded-2xl px-4 py-3 mt-4">
              <TextInput
                value={otpCode}
                onChangeText={setOtpCode}
                onSubmitEditing={handleConfirmEmailOtp}
                keyboardType="number-pad"
                placeholder="Enter 6-digit OTP"
                placeholderTextColor="#8C867E"
                textAlign="center"
                autoFocus
                className="text-base font-poppins-bold text-[#1E1C1A] tracking-widest"
              />
            </View>

            <View className="flex-row gap-2.5 mt-4">
              <TouchableOpacity
                onPress={() => setOtpModalType(null)}
                className="flex-1 h-12 rounded-2xl bg-[#EFECE3] items-center justify-center"
              >
                <Text className="text-sm font-poppins-semibold text-[#5C5346]">
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleConfirmEmailOtp}
                disabled={isVerifyingOtp}
                className="flex-1 h-12 rounded-2xl bg-[#1E1C1A] items-center justify-center"
              >
                {isVerifyingOtp ? (
                  <ActivityIndicator size="small" color="#D4AF37" />
                ) : (
                  <Text className="text-sm font-poppins-semibold text-white">
                    Confirm
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}