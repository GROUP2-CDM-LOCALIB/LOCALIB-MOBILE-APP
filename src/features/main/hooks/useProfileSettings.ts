import { useCallback, useEffect, useState } from 'react';
import { Alert, Linking } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {
  addStudentExtraEmailApi,
  addStudentPhoneApi,
  changeStudentEmailApi,
  deactivateStudentAccountApi,
  getCurrentUserEmail,
  getProfileSettingsData,
  logoutOtherDevicesApi,
  resetPasswordApi,
  sendRegistrationOtp,
  uploadProfileSettingsPicture,
  wipeReadHistoryApi,
  wipeSearchHistoryApi,
} from '../api';
import type {
  ProfileSettingScreenProps,
  ProfileSettingsOtpType,
} from '../types/profileSettings';

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function getPhilippinesPhoneDigits(value: string) {
  let digits = value.replace(/\D/g, '');
  if (value.trim().startsWith('+63')) {
    digits = digits.slice(2);
  } else if (digits.length > 10 && digits.startsWith('63')) {
    digits = digits.slice(2);
  }
  if (digits.length > 10 && digits.startsWith('0')) digits = digits.slice(1);
  return digits.slice(0, 10);
}

export function useProfileSettings({ onSignOut }: ProfileSettingScreenProps) {
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [fullName, setFullName] = useState('Student Reader');
  const [studentNum, setStudentNum] = useState('—');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [primaryEmail, setPrimaryEmail] = useState(getCurrentUserEmail);
  const [extraEmail, setExtraEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [otpModalType, setOtpModalType] = useState<ProfileSettingsOtpType>(null);
  const [pendingEmail, setPendingEmail] = useState('');
  const [otpReturnToken, setOtpReturnToken] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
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
    getProfileSettingsData()
      .then((profile) => {
        if (!isMounted) return;
        setFullName(profile.fullName);
        setStudentNum(profile.studentNum);
        setAvatarUrl(profile.avatarUrl);
        setPrimaryEmail(profile.primaryEmail);
        setExtraEmail(profile.extraEmail);
        setPhone(getPhilippinesPhoneDigits(profile.phone));
      })
      .catch((error: unknown) => {
        console.error('Failed to load profile settings:', error);
      })
      .finally(() => {
        if (isMounted) setIsLoadingProfile(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const startOtpFlow = useCallback(
    async (email: string, type: Exclude<ProfileSettingsOtpType, null>) => {
      const cleanEmail = email.trim();
      if (!cleanEmail || !cleanEmail.includes('@')) {
        Alert.alert(
          type === 'password' ? 'Email Missing' : 'Invalid Email',
          type === 'extra'
            ? 'Enter a valid backup email.'
            : type === 'password'
              ? 'No registered email found on your account.'
              : 'Enter a valid email address.'
        );
        return;
      }

      const setSaving =
        type === 'primary'
          ? setSavingEmail
          : type === 'extra'
            ? setSavingExtraEmail
            : setSavingPassword;
      setSaving(true);
      try {
        const response = await sendRegistrationOtp(cleanEmail);
        const token =
          response?.returnToken ||
          response?.otpReturnToken ||
          response?.token ||
          '';
        setPendingEmail(cleanEmail);
        setOtpReturnToken(token);
        setOtpCode('');
        setOtpModalType(type);
      } catch (error: unknown) {
        Alert.alert(
          'OTP Failed',
          getErrorMessage(error, 'Could not send verification code.')
        );
      } finally {
        setSaving(false);
      }
    },
    []
  );

  const handlePickAndUploadPhoto = useCallback(async () => {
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
      if (result.canceled || !result.assets[0]) return;

      const asset = result.assets[0];
      setIsUploadingPhoto(true);
      const updatedUrl = await uploadProfileSettingsPicture({
        uri: asset.uri,
        name: asset.fileName || `profile_${Date.now()}.jpg`,
        type: asset.mimeType || 'image/jpeg',
      });
      setAvatarUrl(updatedUrl);
      Alert.alert('Updated', 'Profile picture saved.');
    } catch (error: unknown) {
      Alert.alert(
        'Upload Failed',
        getErrorMessage(error, 'Could not update photo.')
      );
    } finally {
      setIsUploadingPhoto(false);
    }
  }, []);

  const handleSavePhone = useCallback(async () => {
    const cleanPhone = phone.trim();
    if (!/^\d{10}$/.test(cleanPhone)) {
      Alert.alert(
        'Invalid Phone Number',
        'Enter 10 digits after +63 to save a valid Philippine phone number.'
      );
      return;
    }

    setSavingPhone(true);
    try {
      await addStudentPhoneApi(`+63${cleanPhone}`);
      Alert.alert('Saved', 'Phone number updated.');
    } catch (error: unknown) {
      Alert.alert('Failed', getErrorMessage(error, 'Could not save phone number.'));
    } finally {
      setSavingPhone(false);
    }
  }, [phone]);

  const handleChangePhone = useCallback((value: string) => {
    setPhone(getPhilippinesPhoneDigits(value));
  }, []);

  const handleConfirmOtp = useCallback(async () => {
    const cleanOtp = otpCode.trim();
    if (!cleanOtp) {
      Alert.alert('Missing Code', 'Enter the OTP sent to your email.');
      return;
    }

    setIsVerifyingOtp(true);
    try {
      if (otpModalType === 'primary') {
        await changeStudentEmailApi({
          email: pendingEmail,
          otp: cleanOtp,
          otpReturnToken,
        });
        setPrimaryEmail(pendingEmail);
        Alert.alert('Updated', 'Primary email changed.');
      } else if (otpModalType === 'extra') {
        await addStudentExtraEmailApi({
          email: pendingEmail,
          otp: cleanOtp,
          otpReturnToken,
        });
        setExtraEmail(pendingEmail);
        Alert.alert('Saved', 'Backup email updated.');
      } else if (otpModalType === 'password') {
        const response = await resetPasswordApi({
          otp: cleanOtp,
          otpReturnToken,
        });
        setOtpModalType(null);
        setOtpCode('');
        if (response?.resetLink) {
          Alert.alert(
            'Reset Link Ready',
            'Open the password reset page now?',
            [
              { text: 'Later', style: 'cancel' },
              {
                text: 'Open Link',
                onPress: () => {
                  Linking.openURL(response.resetLink).catch((error: unknown) => {
                    Alert.alert(
                      'Could Not Open Link',
                      getErrorMessage(error, 'Open the reset link manually.')
                    );
                  });
                },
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
    } catch (error: unknown) {
      Alert.alert(
        'Verification Failed',
        getErrorMessage(error, 'Invalid OTP code.')
      );
    } finally {
      setIsVerifyingOtp(false);
    }
  }, [otpCode, otpModalType, otpReturnToken, pendingEmail]);

  const handleLogoutOtherDevices = useCallback(() => {
    Alert.alert(
      'Log Out Other Devices',
      'Sign out of all other active sessions?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out Others',
          onPress: async () => {
            setLoggingOutOthers(true);
            try {
              await logoutOtherDevicesApi();
              Alert.alert('Done', 'Other devices logged out.');
            } catch (error: unknown) {
              Alert.alert('Failed', getErrorMessage(error, 'Action failed.'));
            } finally {
              setLoggingOutOthers(false);
            }
          },
        },
      ]
    );
  }, []);

  const handleWipeReadHistory = useCallback(() => {
    Alert.alert('Clear Read History', 'Remove all reading history?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: async () => {
          setWipingReadHistory(true);
          try {
            await wipeReadHistoryApi();
            Alert.alert('Cleared', 'Read history wiped.');
          } catch (error: unknown) {
            Alert.alert(
              'Failed',
              getErrorMessage(error, 'Could not clear history.')
            );
          } finally {
            setWipingReadHistory(false);
          }
        },
      },
    ]);
  }, []);

  const handleWipeSearchHistory = useCallback(() => {
    Alert.alert('Clear Search History', 'Remove all search history?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: async () => {
          setWipingSearchHistory(true);
          try {
            await wipeSearchHistoryApi();
            Alert.alert('Cleared', 'Search history wiped.');
          } catch (error: unknown) {
            Alert.alert(
              'Failed',
              getErrorMessage(error, 'Could not clear history.')
            );
          } finally {
            setWipingSearchHistory(false);
          }
        },
      },
    ]);
  }, []);

  const handleDeactivateAccount = useCallback(() => {
    Alert.alert(
      'Deactivate Account',
      'Disable your account and sign out now?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Deactivate',
          style: 'destructive',
          onPress: async () => {
            setDeactivating(true);
            try {
              await deactivateStudentAccountApi();
              onSignOut?.();
            } catch (error: unknown) {
              Alert.alert(
                'Failed',
                getErrorMessage(error, 'Could not deactivate.')
              );
            } finally {
              setDeactivating(false);
            }
          },
        },
      ]
    );
  }, [onSignOut]);

  const closeOtpModal = useCallback(() => {
    setOtpModalType(null);
  }, []);

  return {
    avatarUrl,
    closeOtpModal,
    confirmOtp: handleConfirmOtp,
    deactivating,
    extraEmail,
    firstLetter: fullName.trim().charAt(0).toUpperCase() || 'S',
    fullName,
    isLoadingProfile,
    isUploadingPhoto,
    isVerifyingOtp,
    loggingOutOthers,
    onChangeExtraEmail: setExtraEmail,
    onChangeOtpCode: setOtpCode,
    onChangePhone: handleChangePhone,
    onChangePrimaryEmail: setPrimaryEmail,
    onDeactivateAccount: handleDeactivateAccount,
    onLogoutOtherDevices: handleLogoutOtherDevices,
    onPickAndUploadPhoto: handlePickAndUploadPhoto,
    onResetPassword: () =>
      startOtpFlow(primaryEmail.trim() || getCurrentUserEmail(), 'password'),
    onSavePhone: handleSavePhone,
    onStartExtraEmailOtp: () => startOtpFlow(extraEmail, 'extra'),
    onStartPrimaryEmailOtp: () => startOtpFlow(primaryEmail, 'primary'),
    onWipeReadHistory: handleWipeReadHistory,
    onWipeSearchHistory: handleWipeSearchHistory,
    otpCode,
    pendingEmail,
    phone,
    primaryEmail,
    savingEmail,
    savingExtraEmail,
    savingPassword,
    savingPhone,
    studentNum,
    wipingReadHistory,
    wipingSearchHistory,
    otpModalVisible: otpModalType !== null,
  };
}
