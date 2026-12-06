import type { MainTab } from '../components/bottomNavigation';

export interface ProfileScreenProps {
  onSignOut?: () => void;
  onNavigateToSearch?: () => void;
  onNavigateTab?: (tab: MainTab) => void;
  onOpenSettings?: () => void;
}

export interface ProfileDocument {
  key: string;
  title: string;
  fileName: string;
  fileUrl: string | null;
  isVerified: boolean;
  headers?: Record<string, string>;
}

export interface StudentProfileData {
  fullName: string;
  studentNum: string;
  yearLevel: string;
  email: string;
  program: string;
  institute: string;
  status: string;
  profilePictureUrl: string | null;
  documents: ProfileDocument[];
}

export interface ProfileIdentityProps {
  profile: StudentProfileData;
  firstLetter: string;
}

export interface ProfileDocumentsProps {
  documents: ProfileDocument[];
  onOpenDocument: (document: ProfileDocument) => void;
}

export interface ProfileDocumentModalProps {
  document: ProfileDocument | null;
  isImageLoading: boolean;
  imageLoadError: boolean;
  onClose: () => void;
  onImageLoadStart: () => void;
  onImageLoadEnd: () => void;
  onImageError: () => void;
}
