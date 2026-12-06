import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LocalibLogo from '../../../../assets/3.svg';
import {
  getFeaturedBooksByCategory,
  getSavedBooksApi,
  getStudentProfile,
} from '../api';
import { BookItem } from './books';

const DRAWER_WIDTH = Math.min(Dimensions.get('window').width * 0.82, 320);
const BASE_URL = 'https://localib-rest-api.onrender.com';

export type FontScale = 'S' | 'M' | 'L';

export type SidebarRoute =
  | 'dashboard'
  | 'saved'
  | 'profile'
  | 'ai';

export interface SidebarCategoryItem {
  id: string;
  name: string;
  books: BookItem[];
}

function formatYearLabel(rawYear?: string): string {
  if (!rawYear) return 'Student';
  const yearOnly = String(rawYear).slice(0, 4);
  const map: Record<string, string> = {
    '2026': '1st Year',
    '2025': '2nd Year',
    '2024': '3rd Year',
    '2023': '4th Year',
  };
  return map[yearOnly] || yearOnly;
}

interface SideBarProps {
  visible: boolean;
  onClose: () => void;
  activeRoute?: SidebarRoute;
  activeCategoryName?: string;
  onNavigate?: (route: SidebarRoute) => void;
  onSelectCategory?: (categoryName: string, books: BookItem[]) => void;
  userName?: string;
  studentId?: string;
  year?: string;
  program?: string;
  roleLabel?: string;
  // Preferences props
  fontScale?: FontScale;
  onChangeFontScale?: (scale: FontScale) => void;
  isDarkMode?: boolean;
  onToggleDarkMode?: (enabled: boolean) => void;
}

export function SideBar({
  visible,
  onClose,
  activeRoute = 'dashboard',
  activeCategoryName,
  onNavigate,
  onSelectCategory,
  userName = 'Student',
  studentId = '—',
  year = '2026',
  program = 'Student',
  roleLabel = 'Student',
  fontScale = 'M',
  onChangeFontScale,
  isDarkMode = false,
  onToggleDarkMode,
}: SideBarProps) {
  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;

  const [showPreferencesModal, setShowPreferencesModal] = useState(false);
  const [localFontScale, setLocalFontScale] = useState<FontScale>(fontScale);
  const [localDarkMode, setLocalDarkMode] = useState<boolean>(isDarkMode);

  const activeScale = fontScale ?? localFontScale;
  const activeDark = isDarkMode ?? localDarkMode;

  const [profileName, setProfileName] = useState(userName);
  const [profileStudentId, setProfileStudentId] = useState(studentId);
  const [profileYearLevel, setProfileYearLevel] = useState(
    formatYearLabel(year)
  );
  const [profileProgram, setProfileProgram] = useState(program);
  const [profilePictureUrl, setProfilePictureUrl] = useState<string | null>(
    null
  );

  const [liveSavedCount, setLiveSavedCount] = useState<number>(0);
  const [savedBooksList, setSavedBooksList] = useState<BookItem[]>([]);
  const [categoriesList, setCategoriesList] = useState<SidebarCategoryItem[]>(
    []
  );

  useEffect(() => {
    setLocalFontScale(fontScale);
  }, [fontScale]);

  useEffect(() => {
    setLocalDarkMode(isDarkMode);
  }, [isDarkMode]);

  useEffect(() => {
    if (!visible) return;
    let isMounted = true;

    async function loadDrawerData() {
      try {
        const [profileData, savedIds, featuredRes] = await Promise.all([
          getStudentProfile().catch(() => null),
          getSavedBooksApi().catch(() => [] as string[]),
          getFeaturedBooksByCategory().catch(() => ({ categories: [] })),
        ]);

        if (!isMounted) return;

        if (profileData) {
          const first = profileData.personalInfo?.firstName || '';
          const last = profileData.personalInfo?.lastName || '';
          const fullName = `${first} ${last}`.trim();

          const studentNum = profileData.academicInfo?.studentNum;
          const rawYear = profileData.academicInfo?.year;
          const prog = profileData.academicInfo?.program;

          const rawPicPath = profileData.files?.profilePicture?.path;
          const fullPicUrl =
            rawPicPath && rawPicPath !== 'string'
              ? rawPicPath.startsWith('http')
                ? rawPicPath
                : `${BASE_URL}${rawPicPath.startsWith('/') ? '' : '/'}${rawPicPath}`
              : null;

          if (fullName) setProfileName(fullName);
          if (studentNum) setProfileStudentId(studentNum);
          if (rawYear) setProfileYearLevel(formatYearLabel(rawYear));
          if (prog) setProfileProgram(prog);
          setProfilePictureUrl(fullPicUrl);
        }

        const rawCats: any[] = featuredRes?.categories || [];
        const formattedCats: SidebarCategoryItem[] = rawCats
          .slice(0, 4)
          .map((cat: any, idx: number) => {
            const catName = cat.name || `Shelf ${idx + 1}`;
            const books: BookItem[] = (cat.books || []).map(
              (b: any, bIdx: number) => {
                const coverPath = b.files?.cover?.path;
                const fullCoverUrl = coverPath
                  ? coverPath.startsWith('http')
                    ? coverPath
                    : `${BASE_URL}${coverPath.startsWith('/') ? '' : '/'}${coverPath}`
                  : undefined;

                const authorName = Array.isArray(b.details?.authors)
                  ? b.details.authors.join(', ')
                  : b.details?.author || 'Unknown Author';

                return {
                  id: String(b.id ?? `${idx}-${bIdx}`),
                  title: b.details?.title || 'Untitled Book',
                  author: authorName,
                  category: catName,
                  cover: fullCoverUrl ? { uri: fullCoverUrl } : undefined,
                  isSaved: Boolean(b.is_saved ?? b.isSaved),
                };
              }
            );

            return {
              id: String(cat.id ?? idx),
              name: catName,
              books,
            };
          });

        setCategoriesList(formattedCats);
        setLiveSavedCount(savedIds.length);

        const allBooksMap = new Map<string, BookItem>();
        formattedCats.forEach((c) =>
          c.books.forEach((b) => allBooksMap.set(b.id, { ...b, isSaved: true }))
        );

        const matchedSaved: BookItem[] = savedIds
          .map((id) => allBooksMap.get(id))
          .filter(Boolean) as BookItem[];

        setSavedBooksList(matchedSaved);
      } catch (err) {
        console.log('Sidebar data load error:', err);
      }
    }

    loadDrawerData();

    return () => {
      isMounted = false;
    };
  }, [visible]);

  useEffect(() => {
    if (visible) {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 240,
        useNativeDriver: true,
      }).start();
    } else {
      slideAnim.setValue(-DRAWER_WIDTH);
    }
  }, [visible, slideAnim]);

  const handleClose = (callback?: () => void) => {
    Animated.timing(slideAnim, {
      toValue: -DRAWER_WIDTH,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      onClose();
      callback?.();
    });
  };

  const handleSelectFont = (scale: FontScale) => {
    setLocalFontScale(scale);
    onChangeFontScale?.(scale);
  };

  const handleToggleDark = (val: boolean) => {
    setLocalDarkMode(val);
    onToggleDarkMode?.(val);
  };

  const firstLetter = profileName.trim().charAt(0).toUpperCase() || 'S';

  const isSavedActive =
    activeRoute === 'saved' ||
    activeCategoryName?.toLowerCase() === 'saved books';
  const isDashboardActive =
    activeRoute === 'dashboard' && !activeCategoryName;

  const previewTextSize =
    activeScale === 'S'
      ? 'text-xs leading-5'
      : activeScale === 'L'
      ? 'text-base leading-6'
      : 'text-sm leading-5';

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => handleClose()}
      >
        <View className="flex-1 flex-row bg-black/35">
          <Animated.View
            style={{
              width: DRAWER_WIDTH,
              transform: [{ translateX: slideAnim }],
            }}
            className="h-full bg-[#FAF9F5] pt-14 pb-7 px-5 justify-between shadow-xl"
          >
            <ScrollView showsVerticalScrollIndicator={false}>
              {/* logo */}
              <View className="flex-row items-center justify-between mb-5">
                <View className="flex-row items-center">
                  <View className="w-7 h-7 rounded-lg bg-[#1A1817] items-center justify-center mr-2">
                    <LocalibLogo width={16} height={16} />
                  </View>
                  <Text className="text-base font-poppins-bold text-[#1E1C1A]">
                    Localib
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => handleClose()}
                  activeOpacity={0.75}
                  className="w-9 h-9 rounded-full bg-[#EFECE3] items-center justify-center"
                >
                  <Ionicons name="close" size={18} color="#3B3731" />
                </TouchableOpacity>
              </View>

              {/* profile card */}
              <TouchableOpacity
                onPress={() => handleClose(() => onNavigate?.('profile'))}
                activeOpacity={0.85}
                className="bg-[#F3EFE4] border border-[#E2DAD0] rounded-3xl p-4 mb-6 overflow-hidden relative"
              >
                <View className="w-24 h-24 rounded-full bg-[#E5DEC9]/70 absolute -right-6 -bottom-6" />

                <View className="flex-row items-center">
                  <View className="w-14 h-14 relative mr-3.5">
                    <View className="w-full h-full rounded-full bg-[#E5DEC9] border border-[#FAF9F5] items-center justify-center overflow-hidden">
                      {profilePictureUrl ? (
                        <Image
                          source={{ uri: profilePictureUrl }}
                          className="w-full h-full"
                          resizeMode="cover"
                        />
                      ) : (
                        <Text className="text-lg uppercase font-poppins-bold text-[#6E5C2E]">
                          {firstLetter}
                        </Text>
                      )}
                    </View>
                    <View className="w-3.5 h-3.5 rounded-full bg-[#D4AF37] border-2 border-[#F3EFE4] absolute -bottom-0.5 -right-0.5" />
                  </View>

                  <View className="flex-1 pr-1">
                    <Text
                      numberOfLines={1}
                      className="text-base font-poppins-bold text-[#1E1C1A]"
                    >
                      {profileName}
                    </Text>
                    <Text
                      numberOfLines={1}
                      className="text-xs font-poppins-medium text-[#7A756D] mt-0.5"
                    >
                      {profileStudentId} • {profileYearLevel}
                    </Text>
                  </View>

                  <Ionicons name="chevron-forward" size={18} color="#8C6D1F" />
                </View>

                <View className="flex-row flex-wrap items-center gap-1.5 mt-3.5">
                  <View className="bg-[#FAF9F5] px-3 py-1 rounded-full border border-[#E6E0D4]">
                    <Text
                      numberOfLines={1}
                      className="text-xs font-poppins-semibold text-[#3B3731]"
                    >
                      {profileYearLevel} • {profileProgram}
                    </Text>
                  </View>

                  <View className="flex-row items-center bg-[#EFE6C8] px-2.5 py-1 rounded-full">
                    <View className="w-1.5 h-1.5 rounded-full bg-[#8C6D1F] mr-1.5" />
                    <Text className="text-xs font-poppins-semibold text-[#7A6532]">
                      {roleLabel}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>

              {/* main */}
              <Text className="text-xs font-poppins-semibold tracking-wider text-[#8C867E] uppercase mb-2 px-1">
                Library
              </Text>

              <View className="gap-1.5 mb-5">
                {/* dasboard */}
                <TouchableOpacity
                  onPress={() => handleClose(() => onNavigate?.('dashboard'))}
                  activeOpacity={0.8}
                  className={`flex-row items-center justify-between px-3.5 py-3 rounded-2xl ${
                    isDashboardActive ? 'bg-[#1E1C1A]' : 'bg-transparent'
                  }`}
                >
                  <View className="flex-row items-center">
                    <Ionicons
                      name={isDashboardActive ? 'compass' : 'compass-outline'}
                      size={19}
                      color={isDashboardActive ? '#D4AF37' : '#5C5346'}
                    />
                    <Text
                      className={`text-sm ml-3 ${
                        isDashboardActive
                          ? 'font-poppins-semibold text-white'
                          : 'font-poppins-medium text-[#3B3731]'
                      }`}
                    >
                      Explore & Dashboard
                    </Text>
                  </View>

                  {isDashboardActive && (
                    <View className="w-2 h-2 rounded-full bg-[#D4AF37]" />
                  )}
                </TouchableOpacity>

                {/* saved */}
                <TouchableOpacity
                  onPress={() =>
                    handleClose(() => {
                      if (onSelectCategory) {
                        onSelectCategory('Saved Books', savedBooksList);
                      } else {
                        onNavigate?.('saved');
                      }
                    })
                  }
                  activeOpacity={0.8}
                  className={`flex-row items-center justify-between px-3.5 py-3 rounded-2xl ${
                    isSavedActive ? 'bg-[#1E1C1A]' : 'bg-transparent'
                  }`}
                >
                  <View className="flex-row items-center">
                    <Ionicons
                      name={isSavedActive ? 'bookmark' : 'bookmark-outline'}
                      size={19}
                      color={isSavedActive ? '#D4AF37' : '#5C5346'}
                    />
                    <Text
                      className={`text-sm ml-3 ${
                        isSavedActive
                          ? 'font-poppins-semibold text-white'
                          : 'font-poppins-medium text-[#3B3731]'
                      }`}
                    >
                      Saved
                    </Text>
                  </View>

                  <View
                    className={`px-2.5 py-0.5 rounded-full ${
                      isSavedActive ? 'bg-[#D4AF37]/20' : 'bg-[#EFECE3]'
                    }`}
                  >
                    <Text
                      className={`text-xs font-poppins-semibold ${
                        isSavedActive ? 'text-[#D4AF37]' : 'text-[#7A6532]'
                      }`}
                    >
                      {liveSavedCount}
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>

              {/* categories */}
              {categoriesList.length > 0 && (
                <View className="mb-5">
                  <Text className="text-xs font-poppins-semibold tracking-wider text-[#8C867E] uppercase mb-2 px-1">
                    Categories
                  </Text>

                  <View className="gap-1">
                    {categoriesList.map((cat) => {
                      const isCatActive =
                        activeCategoryName?.toLowerCase() ===
                        cat.name.toLowerCase();

                      return (
                        <TouchableOpacity
                          key={cat.id}
                          onPress={() =>
                            handleClose(() =>
                              onSelectCategory?.(cat.name, cat.books)
                            )
                          }
                          activeOpacity={0.75}
                          className={`flex-row items-center justify-between px-3.5 py-2.5 rounded-2xl ${
                            isCatActive ? 'bg-[#1E1C1A]' : 'bg-transparent'
                          }`}
                        >
                          <View className="flex-row items-center flex-1 pr-2">
                            <View
                              className={`w-2 h-2 rounded-full mr-3 ${
                                isCatActive ? 'bg-[#D4AF37]' : 'bg-[#D4AF37]/70'
                              }`}
                            />
                            <Text
                              numberOfLines={1}
                              className={`text-sm ${
                                isCatActive
                                  ? 'font-poppins-semibold text-white'
                                  : 'font-poppins-medium text-[#3B3731]'
                              }`}
                            >
                              {cat.name}
                            </Text>
                          </View>

                          <Text
                            className={`text-xs ${
                              isCatActive
                                ? 'font-poppins-semibold text-[#D4AF37]'
                                : 'font-poppins-regular text-[#8C867E]'
                            }`}
                          >
                            {cat.books.length}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              )}

              {/* more */}
              <Text className="text-xs font-poppins-semibold tracking-wider text-[#8C867E] uppercase mb-2 px-1">
                More
              </Text>

              <View className="gap-1.5 mb-4">
                <TouchableOpacity
                  onPress={() => handleClose(() => onNavigate?.('ai'))}
                  activeOpacity={0.8}
                  className={`flex-row items-center justify-between px-3.5 py-3 rounded-2xl ${
                    activeRoute === 'ai'
                      ? 'bg-[#1E1C1A]'
                      : 'bg-[#F3EFE4] border border-[#E2DAD0]'
                  }`}
                >
                  <View className="flex-row items-center">
                    <Ionicons
                      name="sparkles"
                      size={17}
                      color={activeRoute === 'ai' ? '#D4AF37' : '#7A6532'}
                    />
                    <Text
                      className={`text-sm font-poppins-semibold ml-3 ${
                        activeRoute === 'ai' ? 'text-white' : 'text-[#1E1C1A]'
                      }`}
                    >
                      Localib AI
                    </Text>
                  </View>

                  <View className="bg-[#EFE6C8] px-2 py-0.5 rounded-full">
                    <Text className="text-xs font-poppins-semibold text-[#7A6532]">
                      Assistant
                    </Text>
                  </View>
                </TouchableOpacity>

                {/*pref button */}
                <TouchableOpacity
                  onPress={() =>
                    handleClose(() => setShowPreferencesModal(true))
                  }
                  activeOpacity={0.75}
                  className="flex-row items-center justify-between px-3.5 py-3 rounded-2xl"
                >
                  <View className="flex-row items-center">
                    <Ionicons
                      name="options-outline"
                      size={19}
                      color="#5C5346"
                    />
                    <Text className="text-sm font-poppins-medium text-[#3B3731] ml-3">
                      Preferences
                    </Text>
                  </View>

                  <Text className="text-xs font-poppins-medium text-[#8C867E]">
                    {activeDark ? 'Dark' : 'Light'} • {activeScale}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>

            {/* footer */}
            <View className="items-center pt-3.5 border-t border-[#ECE7DC]">
              <View className="flex-row items-center">
                <LocalibLogo width={15} height={15} />
                <Text className="text-xs font-poppins-semibold text-[#5C5346] ml-1.5">
                  Localib
                </Text>
                <Text className="text-xs font-poppins-regular text-[#8C867E] ml-1.5">
                  • v1.2
                </Text>
              </View>
            </View>
          </Animated.View>

          <Pressable className="flex-1" onPress={() => handleClose()} />
        </View>
      </Modal>

      {/* pref modal */}
      <Modal
        visible={showPreferencesModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPreferencesModal(false)}
      >
        <Pressable
          onPress={() => setShowPreferencesModal(false)}
          className="flex-1 bg-black/50 justify-center px-6"
        >
          <Pressable
            onPress={() => {}}
            className={`rounded-3xl p-5 border ${
              activeDark
                ? 'bg-[#1E1C1A] border-[#332F2B]'
                : 'bg-[#FAF9F5] border-[#E6E0D4]'
            }`}
          >
            {/* header */}
            <View className="flex-row items-center justify-between mb-4">
              <Text
                className={`text-base font-poppins-bold ${
                  activeDark ? 'text-white' : 'text-[#1E1C1A]'
                }`}
              >
                Preferences
              </Text>
              <TouchableOpacity
                onPress={() => setShowPreferencesModal(false)}
                className={`w-8 h-8 rounded-full items-center justify-center ${
                  activeDark ? 'bg-[#2C2925]' : 'bg-[#EFECE3]'
                }`}
              >
                <Ionicons
                  name="close"
                  size={18}
                  color={activeDark ? '#FAF9F5' : '#3B3731'}
                />
              </TouchableOpacity>
            </View>

            {/* darkmode */}
            <View
              className={`flex-row items-center justify-between py-3.5 px-4 rounded-2xl border mb-3.5 ${
                activeDark
                  ? 'bg-[#262320] border-[#36322D]'
                  : 'bg-[#F3EFE4] border-[#E2DAD0]'
              }`}
            >
              <View className="flex-row items-center">
                <Ionicons
                  name={activeDark ? 'moon' : 'sunny-outline'}
                  size={19}
                  color="#D4AF37"
                />
                <Text
                  className={`text-sm font-poppins-semibold ml-3 ${
                    activeDark ? 'text-white' : 'text-[#1E1C1A]'
                  }`}
                >
                  Dark Mode
                </Text>
              </View>

              <Switch
                value={activeDark}
                onValueChange={handleToggleDark}
                trackColor={{ false: '#D6CFC2', true: '#8C6D1F' }}
                thumbColor={activeDark ? '#D4AF37' : '#FAF9F5'}
              />
            </View>

            {/* font */}
            <View
              className={`p-4 rounded-2xl border ${
                activeDark
                  ? 'bg-[#262320] border-[#36322D]'
                  : 'bg-[#F3EFE4] border-[#E2DAD0]'
              }`}
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center">
                  <Ionicons name="text-outline" size={19} color="#D4AF37" />
                  <Text
                    className={`text-sm font-poppins-semibold ml-3 ${
                      activeDark ? 'text-white' : 'text-[#1E1C1A]'
                    }`}
                  >
                    Font Size
                  </Text>
                </View>

                <View
                  className={`flex-row p-1 rounded-full gap-1 ${
                    activeDark ? 'bg-[#1A1816]' : 'bg-[#E5DEC9]'
                  }`}
                >
                  {(['S', 'M', 'L'] as FontScale[]).map((size) => {
                    const selected = activeScale === size;
                    return (
                      <Pressable
                        key={size}
                        onPress={() => handleSelectFont(size)}
                        className={`w-9 h-8 rounded-full items-center justify-center ${
                          selected
                            ? activeDark
                              ? 'bg-[#D4AF37]'
                              : 'bg-[#1E1C1A]'
                            : 'bg-transparent'
                        }`}
                      >
                        <Text
                          className={`text-sm font-poppins-bold ${
                            selected
                              ? activeDark
                                ? 'text-[#1E1C1A]'
                                : 'text-white'
                              : activeDark
                              ? 'text-[#B5AEA4]'
                              : 'text-[#5C5346]'
                          }`}
                        >
                          {size}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* font preview */}
              <View
                className={`mt-3.5 p-3 rounded-xl border ${
                  activeDark
                    ? 'bg-[#1A1816] border-[#332F2B]'
                    : 'bg-[#FAF9F5] border-[#E6E0D4]'
                }`}
              >
                <Text
                  className={`font-poppins-regular ${previewTextSize} ${
                    activeDark ? 'text-[#E6E0D4]' : 'text-[#3B3731]'
                  }`}
                >
                  “The quick brown fox jumps over the lazy dog."
                </Text>
              </View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}