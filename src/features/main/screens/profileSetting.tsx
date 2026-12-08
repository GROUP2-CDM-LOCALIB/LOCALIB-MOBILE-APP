import React from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { TopNavigation } from '../components/topNavigation';
import {
  ProfileSettingsAccount,
  ProfileSettingsContact,
  ProfileSettingsIdentity,
  ProfileSettingsOtpModal,
  ProfileSettingsSecurity,
} from '../components/profileSettings';
import { useProfileSettings } from '../hooks/useProfileSettings';
import type { ProfileSettingScreenProps } from '../types/profileSettings';

export function ProfileSettingScreen({
  onBack,
  onSignOut,
}: ProfileSettingScreenProps) {
  const settings = useProfileSettings({ onBack, onSignOut });

  return (
    <View className="flex-1 bg-[#FAF9F5]">
      <StatusBar style="dark" />
      <TopNavigation
        onSignOut={onSignOut}
        onSidebarNavigate={() => onBack?.()}
        showSearchBar={false}
        showMenuButton={false}
        showFilterPills={false}
      />

      {settings.isLoadingProfile ? (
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

            <ProfileSettingsIdentity
              avatarUrl={settings.avatarUrl}
              fullName={settings.fullName}
              firstLetter={settings.firstLetter}
              studentNum={settings.studentNum}
              isUploadingPhoto={settings.isUploadingPhoto}
              onPickPhoto={settings.onPickAndUploadPhoto}
            />

            <ProfileSettingsContact
              primaryEmail={settings.primaryEmail}
              extraEmail={settings.extraEmail}
              phone={settings.phone}
              savingEmail={settings.savingEmail}
              savingExtraEmail={settings.savingExtraEmail}
              savingPhone={settings.savingPhone}
              onChangePrimaryEmail={settings.onChangePrimaryEmail}
              onChangeExtraEmail={settings.onChangeExtraEmail}
              onChangePhone={settings.onChangePhone}
              onVerifyPrimaryEmail={settings.onStartPrimaryEmailOtp}
              onVerifyExtraEmail={settings.onStartExtraEmailOtp}
              onSavePhone={settings.onSavePhone}
            />

            <ProfileSettingsSecurity
              savingPassword={settings.savingPassword}
              loggingOutOthers={settings.loggingOutOthers}
              onResetPassword={settings.onResetPassword}
              onLogoutOtherDevices={settings.onLogoutOtherDevices}
            />

            <ProfileSettingsAccount
              wipingReadHistory={settings.wipingReadHistory}
              wipingSearchHistory={settings.wipingSearchHistory}
              deactivating={settings.deactivating}
              onWipeReadHistory={settings.onWipeReadHistory}
              onWipeSearchHistory={settings.onWipeSearchHistory}
              onDeactivateAccount={settings.onDeactivateAccount}
            />
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      <ProfileSettingsOtpModal
        visible={settings.otpModalVisible}
        pendingEmail={settings.pendingEmail}
        code={settings.otpCode}
        isVerifying={settings.isVerifyingOtp}
        onChangeCode={settings.onChangeOtpCode}
        onClose={settings.closeOtpModal}
        onConfirm={settings.confirmOtp}
      />
    </View>
  );
}
