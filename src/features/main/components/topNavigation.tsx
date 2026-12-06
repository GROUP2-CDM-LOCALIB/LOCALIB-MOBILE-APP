import React, { useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LocalibLogo from '../../../../assets/3.svg';
import { SideBar, SidebarRoute } from './sideBar';
import { auth } from '../../../lib/firebase';
import { getStudentProfile } from '../api';

const DEFAULT_FILTER_TABS = ['All Shelves', 'Currently Reading', 'Recently Added'];

interface TopNavigationProps {
  title?: string;
  onSignOut?: () => void;
  onMenuPress?: () => void;

  onSearchBarPress?: () => void;

  isSearchInput?: boolean;
  searchValue?: string;
  onChangeSearch?: (text: string) => void;
  onSubmitSearch?: () => void;
  onClearSearch?: () => void;

  showFilterPills?: boolean;
  filterTabs?: string[];

  showSearchBar?: boolean;
  showMenuButton?: boolean;

  activeTab?: string;
  onSelectTab?: (tab: string) => void;

  activeRoute?: SidebarRoute;
  activeCategoryName?: string;
  onSidebarNavigate?: (route: SidebarRoute) => void;
  onSelectCategory?: (categoryName: string, books: any[]) => void;

  fontScale?: 'S' | 'M' | 'L';
  onChangeFontScale?: (scale: 'S' | 'M' | 'L') => void;
  isDarkMode?: boolean;
  onToggleDarkMode?: (enabled: boolean) => void;
}

export function TopNavigation({
  title = 'Localib',
  onSignOut,
  onMenuPress,
  onSearchBarPress,
  isSearchInput = false,
  searchValue = '',
  onChangeSearch,
  onSubmitSearch,
  onClearSearch,
  showFilterPills = true,
  filterTabs = DEFAULT_FILTER_TABS,
  showSearchBar = true,
  showMenuButton = true,
  activeTab = 'All Shelves',
  onSelectTab,
  activeRoute = 'dashboard',
  activeCategoryName,
  onSidebarNavigate,
  onSelectCategory,
  fontScale,
  onChangeFontScale,
  isDarkMode,
  onToggleDarkMode,
}: TopNavigationProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [userName, setUserName] = useState<string>(() => {
    const current = auth.currentUser;
    if (current?.displayName) return current.displayName;
    if (current?.email) return current.email.split('@')[0];
    return 'Student';
  });
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    auth.currentUser?.photoURL || null
  );

  const showBottomBar = showMenuButton || showSearchBar;

  useEffect(() => {
    let isMounted = true;

    async function loadUserGreeting() {
      try {
        const profile = await getStudentProfile();
        if (!isMounted || !profile) return;

        const first = profile.firstName || profile.first_name || '';
        const last = profile.lastName || profile.last_name || '';
        const fullName =
          [first, last].filter(Boolean).join(' ').trim() ||
          profile.fullName ||
          profile.name;

        if (fullName) {
          setUserName(fullName);
        }

        const pic =
          profile.profilePictureUrl ||
          profile.profilePicture ||
          profile.photoUrl ||
          profile.avatar;
        if (pic && typeof pic === 'string') {
          setAvatarUrl(pic);
        }
      } catch {
      }
    }

    loadUserGreeting();

    return () => {
      isMounted = false;
    };
  }, []);

  const userInitial = userName.trim().charAt(0).toUpperCase() || 'S';

  return (
    <View>
      {/* top bar */}
      <View
        className={`flex-row items-center justify-between px-5 pt-14 z-10 bg-[#CFA65E] ${
          showBottomBar ? 'pb-3.5' : 'pb-5 rounded-b-[28px]'
        }`}
      >
        {/* logo */}
        <View className="flex-row items-center">
          <View className="w-8 h-8 rounded-lg bg-[#1A1817] items-center justify-center mr-2.5">
            <LocalibLogo width={20} height={20} />
          </View>
          <Text className="text-xl font-poppins-semibold text-[#1E1C1A]">
            {title}
          </Text>
        </View>

        {/* display name */}
        <TouchableOpacity
          onPress={() => {
            if (onSidebarNavigate) {
              onSidebarNavigate('profile');
            } else {
              onSignOut?.();
            }
          }}
          activeOpacity={0.8}
          className="flex-row items-center bg-[#FAF9F5]/90 border border-[#B88F48]/40 pl-3 pr-1.5 py-1 rounded-full max-w-[185px] shadow-xs"
        >
          <View className="mr-2 items-end flex-shrink">
            <Text
              numberOfLines={1}
              className="text-xs font-poppins-semibold capitalize text-[#1E1C1A] leading-4"
            >
              {userName}
            </Text>
          </View>

          <View className="w-8 h-8 rounded-full bg-[#1A1817] items-center justify-center overflow-hidden">
            {avatarUrl ? (
              <Image
                source={{ uri: avatarUrl }}
                className="w-full h-full"
                resizeMode="cover"
              />
            ) : (
              <Text className="text-xs font-poppins-bold text-[#CFA65E]">
                {userInitial}
              </Text>
            )}
          </View>
        </TouchableOpacity>
      </View>

      {/* search */}
      {showBottomBar && (
        <View className="bg-[#CFA65E] px-5 pt-4 pb-5 rounded-b-[28px] z-10">
          <View className="flex-row items-center gap-3">
            {showMenuButton && (
              <TouchableOpacity
                onPress={() => {
                  setIsSidebarOpen(true);
                  onMenuPress?.();
                }}
                activeOpacity={0.8}
                className="w-12 h-12 rounded-2xl bg-[#FAF9F5] items-center justify-center shadow-sm"
              >
                <Ionicons name="menu-outline" size={24} color="#2E2B27" />
              </TouchableOpacity>
            )}

            {showSearchBar &&
              (isSearchInput ? (
                <View className="flex-1 flex-row items-center bg-[#FAF9F5] rounded-full px-4 h-12 shadow-sm">
                  <TextInput
                    value={searchValue}
                    onChangeText={onChangeSearch}
                    onSubmitEditing={onSubmitSearch}
                    returnKeyType="search"
                    placeholder="Search in Localib..."
                    placeholderTextColor="#8C867E"
                    className="flex-1 text-sm text-[#1E1C1A]"
                  />

                  {searchValue.length > 0 && (
                    <TouchableOpacity
                      onPress={onClearSearch}
                      activeOpacity={0.7}
                      className="p-1 mr-1"
                    >
                      <Ionicons name="close-circle" size={18} color="#9A948B" />
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    onPress={onSubmitSearch}
                    activeOpacity={0.8}
                    className="w-8 h-8 rounded-full bg-[#5A4A28] items-center justify-center"
                  >
                    <Ionicons name="search" size={16} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              ) : (
                <Pressable
                  onPress={onSearchBarPress}
                  className="flex-1 flex-row items-center bg-[#FAF9F5] rounded-full px-4 h-12 shadow-sm"
                >
                  <Ionicons name="search-outline" size={20} color="#8C867E" />
                  <Text className="flex-1 text-sm text-[#8C867E] ml-2.5">
                    Search in Localib...
                  </Text>
                </Pressable>
              ))}
          </View>
        </View>
      )}

      {showMenuButton && (
        <SideBar
          visible={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          activeRoute={activeRoute}
          activeCategoryName={activeCategoryName}
          onNavigate={(route) => onSidebarNavigate?.(route)}
          onSelectCategory={(name, books) => onSelectCategory?.(name, books)}
          fontScale={fontScale}
          onChangeFontScale={onChangeFontScale}
          isDarkMode={isDarkMode}
          onToggleDarkMode={onToggleDarkMode}
        />
      )}
    </View>
  );
}