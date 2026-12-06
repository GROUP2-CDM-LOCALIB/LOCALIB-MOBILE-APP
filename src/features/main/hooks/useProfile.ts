import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { getProfileScreenData } from '../api';
import type {
  ProfileDocument,
  ProfileScreenProps,
  StudentProfileData,
} from '../types/profile';
import type { MainTab } from '../components/bottomNavigation';

const INITIAL_PROFILE: StudentProfileData = {
  fullName: 'Student Reader',
  studentNum: '—',
  yearLevel: 'Student',
  email: '—',
  program: 'Localib Academic Archive',
  institute: 'Institute of Computing Studies',
  status: 'Verified',
  profilePictureUrl: null,
  documents: [
    {
      key: 'id_photo',
      title: 'Student ID Card',
      fileName: 'student_id.jpg',
      fileUrl: null,
      isVerified: true,
    },
    {
      key: 'id_selfie',
      title: 'Selfie with Student ID',
      fileName: 'selfie_verify.jpg',
      fileUrl: null,
      isVerified: true,
    },
    {
      key: 'ovrf_photo',
      title: 'OVRF (Registration)',
      fileName: 'ovrf_document.jpg',
      fileUrl: null,
      isVerified: true,
    },
  ],
};

export function useProfile({
  onSignOut,
  onNavigateTab,
}: ProfileScreenProps) {
  const [profile, setProfile] = useState(INITIAL_PROFILE);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDocument, setSelectedDocument] =
    useState<ProfileDocument | null>(null);
  const [isImageLoading, setIsImageLoading] = useState(false);
  const [imageLoadError, setImageLoadError] = useState(false);

  useEffect(() => {
    let isMounted = true;
    getProfileScreenData()
      .then((data) => {
        if (isMounted) setProfile(data);
      })
      .catch((error: unknown) => {
        console.error('Failed to load profile screen data:', error);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const openDocument = useCallback((document: ProfileDocument) => {
    setImageLoadError(false);
    setIsImageLoading(Boolean(document.fileUrl));
    setSelectedDocument(document);
  }, []);

  const closeDocument = useCallback(() => {
    setSelectedDocument(null);
  }, []);

  const confirmSignOut = useCallback(() => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of Localib?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => onSignOut?.(),
      },
    ]);
  }, [onSignOut]);

  const handleImageLoadStart = useCallback(() => {
    setIsImageLoading(true);
  }, []);
  const handleImageLoadEnd = useCallback(() => {
    setIsImageLoading(false);
  }, []);
  const handleImageError = useCallback(() => {
    setIsImageLoading(false);
    setImageLoadError(true);
  }, []);
  const handleTabPress = useCallback(
    (tab: MainTab) => {
      onNavigateTab?.(tab);
    },
    [onNavigateTab]
  );
  const firstLetter = profile.fullName.trim().charAt(0).toUpperCase() || 'S';

  return {
    closeDocument,
    confirmSignOut,
    firstLetter,
    handleImageError,
    handleImageLoadEnd,
    handleImageLoadStart,
    handleTabPress,
    imageLoadError,
    isImageLoading,
    isLoading,
    openDocument,
    profile,
    selectedDocument,
  };
}
