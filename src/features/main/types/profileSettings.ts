export interface ProfileSettingScreenProps {
  onBack?: () => void;
  onSignOut?: () => void;
}

export type ProfileSettingsOtpType = 'primary' | 'extra' | 'password' | null;

export interface ProfileSettingsData {
  fullName: string;
  studentNum: string;
  avatarUrl: string | null;
  primaryEmail: string;
  extraEmail: string;
  phone: string;
}

export interface ProfileSettingsIdentityProps {
  avatarUrl: string | null;
  fullName: string;
  firstLetter: string;
  studentNum: string;
  isUploadingPhoto: boolean;
  onPickPhoto: () => void;
}

export interface ProfileSettingsContactProps {
  primaryEmail: string;
  extraEmail: string;
  phone: string;
  savingEmail: boolean;
  savingExtraEmail: boolean;
  savingPhone: boolean;
  onChangePrimaryEmail: (value: string) => void;
  onChangeExtraEmail: (value: string) => void;
  onChangePhone: (value: string) => void;
  onVerifyPrimaryEmail: () => void;
  onVerifyExtraEmail: () => void;
  onSavePhone: () => void;
}

export interface ProfileSettingsSecurityProps {
  savingPassword: boolean;
  loggingOutOthers: boolean;
  onResetPassword: () => void;
  onLogoutOtherDevices: () => void;
}

export interface ProfileSettingsAccountProps {
  wipingReadHistory: boolean;
  wipingSearchHistory: boolean;
  deactivating: boolean;
  onWipeReadHistory: () => void;
  onWipeSearchHistory: () => void;
  onDeactivateAccount: () => void;
}

export interface ProfileSettingsOtpModalProps {
  visible: boolean;
  pendingEmail: string;
  code: string;
  isVerifying: boolean;
  onChangeCode: (code: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}
