import React from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type {
  ProfileSettingsAccountProps,
  ProfileSettingsContactProps,
  ProfileSettingsIdentityProps,
  ProfileSettingsOtpModalProps,
  ProfileSettingsSecurityProps,
} from '../types/profileSettings';

export function ProfileSettingsIdentity({
  avatarUrl,
  fullName,
  firstLetter,
  studentNum,
  isUploadingPhoto,
  onPickPhoto,
}: ProfileSettingsIdentityProps) {
  return (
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
        onPress={onPickPhoto}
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
  );
}

export function ProfileSettingsContact({
  primaryEmail,
  extraEmail,
  phone,
  savingEmail,
  savingExtraEmail,
  savingPhone,
  onChangePrimaryEmail,
  onChangeExtraEmail,
  onChangePhone,
  onVerifyPrimaryEmail,
  onVerifyExtraEmail,
  onSavePhone,
}: ProfileSettingsContactProps) {
  return (
    <View className="px-5 mt-6">
      <Text className="text-base font-poppins-bold text-[#1E1C1A] mb-3">
        Contact
      </Text>
      <View className="bg-[#FAF9F5] border border-[#E6E0D4] rounded-3xl p-4 gap-4">
        <View>
          <Text className="text-sm font-poppins-medium text-[#5C5346] mb-1.5">
            Primary Email
          </Text>
          <View className="flex-row items-center gap-2">
            <TextInput
              value={primaryEmail}
              onChangeText={onChangePrimaryEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="Email"
              placeholderTextColor="#9A948B"
              className="flex-1 h-12 bg-[#F3EFE4] border border-[#E2DAD0] rounded-2xl px-3.5 text-sm text-[#1E1C1A]"
            />
            <TouchableOpacity
              onPress={onVerifyPrimaryEmail}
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

        <View>
          <Text className="text-sm font-poppins-medium text-[#5C5346] mb-1.5">
            Backup Email
          </Text>
          <View className="flex-row items-center gap-2">
            <TextInput
              value={extraEmail}
              onChangeText={onChangeExtraEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="Backup email"
              placeholderTextColor="#9A948B"
              className="flex-1 h-12 bg-[#F3EFE4] border border-[#E2DAD0] rounded-2xl px-3.5 text-sm text-[#1E1C1A]"
            />
            <TouchableOpacity
              onPress={onVerifyExtraEmail}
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

        <View>
          <Text className="text-sm font-poppins-medium text-[#5C5346] mb-1.5">
            Phone Number
          </Text>
          <View className="flex-row items-center gap-2">
            <View className="flex-1 h-12 flex-row items-center bg-[#F3EFE4] border border-[#E2DAD0] rounded-2xl px-3.5">
              <Text className="text-sm font-poppins-medium text-[#5C5346] mr-2">
                +63
              </Text>
              <TextInput
                value={phone}
                onChangeText={onChangePhone}
                keyboardType="number-pad"
                maxLength={10}
                placeholder="9XXXXXXXXX"
                placeholderTextColor="#9A948B"
                className="flex-1 h-full text-sm text-[#1E1C1A]"
              />
            </View>
            <TouchableOpacity
              onPress={onSavePhone}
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
          <Text className="text-[11px] font-poppins-regular text-[#7A756D] mt-1.5">
            Enter 10 digits after +63.
          </Text>
        </View>
      </View>
    </View>
  );
}

export function ProfileSettingsSecurity({
  savingPassword,
  loggingOutOthers,
  onResetPassword,
  onLogoutOtherDevices,
}: ProfileSettingsSecurityProps) {
  return (
    <View className="px-5 mt-6">
      <Text className="text-base font-poppins-bold text-[#1E1C1A] mb-3">
        Security
      </Text>
      <View className="bg-[#FAF9F5] border border-[#E6E0D4] rounded-3xl overflow-hidden">
        <TouchableOpacity
          onPress={onResetPassword}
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

        <TouchableOpacity
          onPress={onLogoutOtherDevices}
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
  );
}

export function ProfileSettingsAccount({
  wipingReadHistory,
  wipingSearchHistory,
  deactivating,
  onWipeReadHistory,
  onWipeSearchHistory,
  onDeactivateAccount,
}: ProfileSettingsAccountProps) {
  return (
    <View className="px-5 mt-6">
      <Text className="text-base font-poppins-bold text-[#1E1C1A] mb-3">
        History &amp; Account
      </Text>
      <View className="bg-[#FAF9F5] border border-[#E6E0D4] rounded-3xl overflow-hidden">
        <TouchableOpacity
          onPress={onWipeReadHistory}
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
            <Ionicons name="trash-outline" size={18} color="#8C6D1F" />
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onWipeSearchHistory}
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
            <Ionicons name="trash-outline" size={18} color="#8C6D1F" />
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onDeactivateAccount}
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
            <Ionicons name="chevron-forward" size={18} color="#C83E37" />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

export function ProfileSettingsOtpModal({
  visible,
  pendingEmail,
  code,
  isVerifying,
  onChangeCode,
  onClose,
  onConfirm,
}: ProfileSettingsOtpModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        onPress={onClose}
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
              value={code}
              onChangeText={onChangeCode}
              onSubmitEditing={onConfirm}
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
              onPress={onClose}
              className="flex-1 h-12 rounded-2xl bg-[#EFECE3] items-center justify-center"
            >
              <Text className="text-sm font-poppins-semibold text-[#5C5346]">
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onConfirm}
              disabled={isVerifying}
              className="flex-1 h-12 rounded-2xl bg-[#1E1C1A] items-center justify-center"
            >
              {isVerifying ? (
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
  );
}
