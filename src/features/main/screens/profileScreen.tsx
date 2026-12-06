import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { auth } from '../../../lib/firebase';
import { TopNavigation } from '../components/topNavigation';
import { BottomNavigation, MainTab } from '../components/bottomNavigation';
import { getStudentProfile } from '../api';

const BASE_URL = 'https://localib-rest-api.onrender.com';

interface ProfileScreenProps {
  onSignOut?: () => void;
  onNavigateToSearch?: () => void;
  onNavigateTab?: (tab: MainTab) => void;
  onOpenSettings?: () => void;
}

interface DocumentItem {
  key: string;
  title: string;
  fileName: string;
  fileUrl: string | null;
  isVerified: boolean;
}

interface StudentProfileData {
  fullName: string;
  studentNum: string;
  yearLevel: string;
  email: string;
  program: string;
  institute: string;
  status: string;
  profilePictureUrl: string | null;
  documents: DocumentItem[];
}

function formatYearLabel(rawYear?: string): string {
  if (!rawYear) return 'Student';
  const yearOnly = rawYear.slice(0, 4);
  const map: Record<string, string> = {
    '2026': '1st Year',
    '2025': '2nd Year',
    '2024': '3rd Year',
    '2023': '4th Year',
  };
  return map[yearOnly] || yearOnly;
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

export function ProfileScreen({
  onSignOut,
  onNavigateToSearch,
  onNavigateTab,
  onOpenSettings,
}: ProfileScreenProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [authToken, setAuthToken] = useState<string | null>(null);

  // Modal state for previewing uploaded documents
  const [selectedDoc, setSelectedDoc] = useState<DocumentItem | null>(null);
  const [isImageLoading, setIsImageLoading] = useState(false);
  const [imageLoadError, setImageLoadError] = useState(false);

  const [profile, setProfile] = useState<StudentProfileData>({
    fullName: 'Student Reader',
    studentNum: '—',
    yearLevel: 'Student',
    email: auth.currentUser?.email || '—',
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
  });

  useEffect(() => {
    let isMounted = true;

    async function loadProfile() {
      try {
        setIsLoading(true);
        const [data, token] = await Promise.all([
          getStudentProfile(),
          auth.currentUser
            ? auth.currentUser.getIdToken()
            : Promise.resolve(null),
        ]);

        if (!isMounted) return;
        setAuthToken(token);

        if (!data) return;

        const first = data.personalInfo?.firstName || data.firstName || '';
        const last = data.personalInfo?.lastName || data.lastName || '';
        const fullName = `${first} ${last}`.trim() || 'Student Reader';

        const studentNum =
          data.academicInfo?.studentNum || data.studentNum || '—';
        const yearLevel = formatYearLabel(
          data.academicInfo?.year || data.year
        );
        const program =
          data.academicInfo?.program || data.program || 'Student';
        const institute =
          data.academicInfo?.institute ||
          data.institute ||
          'Institute of Computing Studies';
        const email =
          data.contactInfo?.email ||
          data.email ||
          auth.currentUser?.email ||
          '—';
        const rawStatus = data.status || 'active';
        const displayStatus =
          rawStatus.toLowerCase() === 'active' ? 'Verified' : rawStatus;

        const files = data.files || data.documents || {};
        const fullPicUrl = resolveFileUrl(
          files.profilePicture ||
            files.profile_picture ||
            data.profilePictureUrl
        );

        const extractFileName = (url: string | null, fallback: string) => {
          if (!url) return fallback;
          const cleanUrl = url.split('?')[0];
          const parts = cleanUrl.split('/');
          return parts[parts.length - 1] || fallback;
        };

        const idUrl = resolveFileUrl(
          files.idPhoto || files.id_photo || files.studentId || files.id
        );
        const selfieUrl = resolveFileUrl(
          files.idSelfie || files.id_selfie || files.selfie
        );
        const ovrfUrl = resolveFileUrl(
          files.ovrfPhoto || files.ovrf_photo || files.ovrf
        );

        setProfile({
          fullName,
          studentNum,
          yearLevel,
          email,
          program,
          institute,
          status: displayStatus,
          profilePictureUrl: fullPicUrl,
          documents: [
            {
              key: 'id_photo',
              title: 'Student ID Card',
              fileName: extractFileName(idUrl, `student_id_${studentNum}.jpg`),
              fileUrl: idUrl,
              isVerified: Boolean(idUrl || displayStatus === 'Verified'),
            },
            {
              key: 'id_selfie',
              title: 'Selfie with Student ID',
              fileName: extractFileName(
                selfieUrl,
                `selfie_verify_${studentNum}.jpg`
              ),
              fileUrl: selfieUrl,
              isVerified: Boolean(selfieUrl || displayStatus === 'Verified'),
            },
            {
              key: 'ovrf_photo',
              title: 'OVRF (Registration)',
              fileName: extractFileName(ovrfUrl, `ovrf_${studentNum}.jpg`),
              fileUrl: ovrfUrl,
              isVerified: Boolean(ovrfUrl || displayStatus === 'Verified'),
            },
          ],
        });
      } catch (err) {
        console.log('Failed to load profile screen data:', err);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  const firstLetter = profile.fullName.trim().charAt(0).toUpperCase() || 'S';

  const handleOpenDocument = (doc: DocumentItem) => {
    setImageLoadError(false);
    setIsImageLoading(Boolean(doc.fileUrl));
    setSelectedDoc(doc);
  };

  const handleConfirmSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of Localib?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => onSignOut?.(),
      },
    ]);
  };

  const imageHeaders =
    authToken && selectedDoc?.fileUrl?.startsWith(BASE_URL)
      ? { Authorization: `Bearer ${authToken}` }
      : undefined;

  return (
    <View className="flex-1 bg-[#FAF9F5]">
      <StatusBar style="dark" />

      {/* Top Navigation */}
      <TopNavigation
        onSignOut={onSignOut}
        onSearchBarPress={onNavigateToSearch}
        showSearchBar={false}
        showMenuButton={false}
        showFilterPills={false}
      />

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#7A6532" />
          <Text className="text-xs font-poppins-medium text-[#7A756D] mt-3">
            Loading student profile...
          </Text>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 110 }}
        >
          {/* 1. Student Identity Card */}
          <View className="mx-5 mt-5 bg-[#EFEAE0] border border-[#E2DAD0] rounded-3xl p-4 overflow-hidden relative">
            <View className="w-28 h-28 rounded-full bg-[#E5DEC9]/60 absolute -right-8 -top-8" />

            <View className="flex-row items-center">
              <View className="w-16 h-16 rounded-full bg-[#DDD6C7] border-2 border-[#FAF9F5] items-center justify-center relative mr-4 shadow-xs">
                {profile.profilePictureUrl ? (
                  <Image
                    source={{ uri: profile.profilePictureUrl }}
                    className="w-full h-full rounded-full"
                    resizeMode="cover"
                  />
                ) : (
                  <Text className="text-2xl font-poppins-bold text-[#4A3E20]">
                    {firstLetter}
                  </Text>
                )}
                <View className="w-4 h-4 rounded-full bg-[#D4AF37] border-2 border-[#EFEAE0] absolute bottom-0 right-0" />
              </View>

              <View className="flex-1">
                <Text
                  numberOfLines={1}
                  className="text-lg font-poppins-bold text-[#1E1C1A]"
                >
                  {profile.fullName}
                </Text>
                <Text
                  numberOfLines={1}
                  className="text-xs font-poppins-medium text-[#5C5346] mt-0.5"
                >
                  {profile.studentNum} • {profile.yearLevel}
                </Text>
                <Text
                  numberOfLines={1}
                  className="text-xs font-poppins-regular text-[#7A756D] mt-0.5"
                >
                  {profile.email}
                </Text>
              </View>
            </View>

            <View className="mt-4 bg-[#FAF9F5] border border-[#E6E0D4] rounded-2xl px-3.5 py-2.5 flex-row items-center justify-between">
              <Text
                numberOfLines={1}
                className="text-sm font-poppins-semibold text-[#3B3731] flex-1 pr-2"
              >
                {profile.program}
              </Text>

              <View className="flex-row items-center bg-[#EFE6C8] px-3 py-1 rounded-full">
                <Ionicons name="checkmark-circle" size={14} color="#7A6532" />
                <Text className="text-xs font-poppins-semibold text-[#7A6532] ml-1">
                  {profile.status}
                </Text>
              </View>
            </View>
          </View>

          {/* 2. Your Profile Is Up to Date */}
          <View className="px-5 mt-7">
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-base font-poppins-bold text-[#1E1C1A]">
                Your profile is up to date
              </Text>
              <Ionicons name="checkmark-circle" size={22} color="#8C6D1F" />
            </View>

            <View className="bg-[#FAF9F5] border border-[#E6E0D4] rounded-3xl overflow-hidden">
              {profile.documents.map((doc, idx) => (
                <TouchableOpacity
                  key={doc.key}
                  onPress={() => handleOpenDocument(doc)}
                  activeOpacity={0.75}
                  className={`px-4 py-4 flex-row items-center justify-between ${
                    idx !== profile.documents.length - 1
                      ? 'border-b border-[#ECE6DA]'
                      : ''
                  }`}
                >
                  <View className="flex-1 pr-3">
                    <Text className="text-base font-poppins-bold text-[#1E1C1A]">
                      {doc.title}
                    </Text>

                    <View className="self-start mt-2 px-3 py-1 rounded-lg bg-[#EFE6C8]">
                      <Text className="text-xs font-poppins-semibold text-[#7A6532]">
                        {doc.isVerified ? 'Verified' : 'Missing Information'}
                      </Text>
                    </View>
                  </View>

                  <Ionicons name="chevron-forward" size={16} color="#7A756D" />
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* 3. Sign Out & Go to Profile Settings */}
          <View className="px-5 mt-6 gap-3">

            <TouchableOpacity
              onPress={onOpenSettings}
              activeOpacity={0.85}
              className="w-full h-12 rounded-2xl bg-[#1E1C1A] flex-row items-center justify-center"
            >
              <Ionicons name="settings-outline" size={18} color="#D4AF37" />
              <Text className="text-xs font-poppins-semibold text-white ml-2">
                Go to profile Settings
              </Text>
            </TouchableOpacity>



            <TouchableOpacity
              onPress={handleConfirmSignOut}
              activeOpacity={0.85}
              className="w-full h-12 rounded-2xl bg-[#FAF9F5] border border-[#E6D5D2] flex-row items-center justify-center"
            >
              <Ionicons name="log-out-outline" size={16} color="#C83E37" />
              <Text className="text-xs font-poppins-semibold text-[#C83E37] ml-2">
                Sign Out
              </Text>
            </TouchableOpacity>



            <Text className="text-sm font-poppins-regular text-[#8C867E] text-center mt-3">
              Version: v1.2.0-release
            </Text>
          </View>
        </ScrollView>
      )}

      {/* Document Preview Modal */}
      <Modal
        visible={selectedDoc !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedDoc(null)}
      >
        <Pressable
          onPress={() => setSelectedDoc(null)}
          className="flex-1 bg-black/55 justify-center px-6"
        >
          <Pressable
            onPress={() => {}}
            className="bg-[#FAF9F5] rounded-3xl p-5 border border-[#E6E0D4]"
          >
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-base font-poppins-bold text-[#1E1C1A]">
                {selectedDoc?.title}
              </Text>
              <TouchableOpacity
                onPress={() => setSelectedDoc(null)}
                className="w-8 h-8 rounded-full bg-[#EFECE3] items-center justify-center"
              >
                <Ionicons name="close" size={18} color="#3B3731" />
              </TouchableOpacity>
            </View>

            {selectedDoc?.fileUrl && !imageLoadError ? (
              <View className="w-full h-72 rounded-2xl bg-[#EFEAE0] overflow-hidden border border-[#E2DAD0] items-center justify-center relative">
                <Image
                  source={{
                    uri: selectedDoc.fileUrl,
                    ...(imageHeaders ? { headers: imageHeaders } : {}),
                  }}
                  onLoadStart={() => setIsImageLoading(true)}
                  onLoadEnd={() => setIsImageLoading(false)}
                  onError={() => {
                    setIsImageLoading(false);
                    setImageLoadError(true);
                  }}
                  className="w-full h-full"
                  resizeMode="contain"
                />

                {isImageLoading && (
                  <View className="absolute inset-0 bg-[#EFEAE0]/80 items-center justify-center">
                    <ActivityIndicator size="small" color="#7A6532" />
                    <Text className="text-sm font-poppins-medium text-[#5C5346] mt-2">
                      Loading file...
                    </Text>
                  </View>
                )}
              </View>
            ) : (
              <View className="w-full py-10 px-4 rounded-2xl bg-[#F3EFE4] border border-[#E6E0D4] items-center">
                <View className="w-12 h-12 rounded-full bg-[#EFE6C8] items-center justify-center mb-2.5">
                  <Ionicons name="document-text" size={24} color="#7A6532" />
                </View>
                <Text className="text-sm font-poppins-bold text-[#1E1C1A] text-center">
                  {selectedDoc?.fileName}
                </Text>
                <Text className="text-sm font-poppins-regular text-[#7A756D] text-center mt-1">
                  Verified on file.
                </Text>
              </View>
            )}

            <View className="flex-row items-center justify-between mt-4 pt-3 border-t border-[#ECE6DA]">
              <Text className="text-sm font-poppins-medium text-[#7A756D]">
                Status
              </Text>
              <View className="bg-[#EFE6C8] px-3 py-1 rounded-full">
                <Text className="text-xs font-poppins-semibold text-[#7A6532]">
                  {selectedDoc?.isVerified ? 'Verified' : 'Pending'}
                </Text>
              </View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Bottom Navigation */}
      <BottomNavigation
        activeTab="Profile"
        onTabPress={(tab) => onNavigateTab?.(tab)}
        showFloatingButton={false}
      />
    </View>
  );
}