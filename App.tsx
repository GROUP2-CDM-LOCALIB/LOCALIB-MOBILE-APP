import "./global.css";
import React, { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LoadScreen } from './src/features/auth/screens/startScreen';
import { SignInScreen } from './src/features/auth/screens/signInScreen';
import { RegisterScreen } from './src/features/auth/screens/registerScreen'; 
import { DashboardScreen } from './src/features/main/screens/dashboardScreen';
import { SearchScreen } from './src/features/main/screens/searchScreen';
import { MainTab } from './src/features/main/components/bottomNavigation';
import { CategoryScreen } from './src/features/main/screens/categoryScreen';
import { BookItem } from './src/features/main/components/books';
import { BookDetails } from './src/features/main/screens/bookDetails';
import { AiAssistantScreen } from './src/features/main/screens/assistantScreen';
import * as SplashScreen from 'expo-splash-screen';
import { 
  useFonts, 
  Poppins_400Regular,
  Poppins_700Bold,
  Poppins_600SemiBold,
  Poppins_300Light
} from '@expo-google-fonts/poppins';
import { 
  PlusJakartaSans_400Regular,
  PlusJakartaSans_600SemiBold
} from '@expo-google-fonts/plus-jakarta-sans';
import { onAuthStateChanged, signOut, User } from "firebase/auth";
import { auth } from "./src/lib/firebase";
import { ReadingScreen, ReadableBookItem } from './src/features/main/screens/readingScreen';
import { ProfileScreen } from './src/features/main/screens/profileScreen';
import { ReadTabScreen } from './src/features/main/screens/currentReadScreen';
import { SidebarRoute, FontScale } from './src/features/main/components/sideBar';
import { clearApiCache } from './src/features/main/api';
import { ProfileSettingScreen } from './src/features/main/screens/profileSetting';

SplashScreen.preventAutoHideAsync();

const PREFS_STORAGE_KEY = '@localib_user_preferences';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [currentScreen, setCurrentScreen] = useState<
    'start' | 'signIn' | 'register' | 'dashboard' | 'search' | 'category' | 'bookDetails' | 'reading' | 'ai' | 'profile' | 'profileSettings' | 'readTab'
  >('start');

  // Persisted Preferences State
  const [fontScale, setFontScale] = useState<FontScale>('M');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(false);

  const [readingBook, setReadingBook] = useState<ReadableBookItem | null>(null);
  const [previousScreen, setPreviousScreen] = useState<'dashboard' | 'search' | 'category' | 'bookDetails'>('dashboard');

  // Load saved preferences on startup
  useEffect(() => {
    AsyncStorage.getItem(PREFS_STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed?.fontScale === 'S' || parsed?.fontScale === 'M' || parsed?.fontScale === 'L') {
          setFontScale(parsed.fontScale);
        }
        if (typeof parsed?.isDarkMode === 'boolean') {
          setIsDarkMode(parsed.isDarkMode);
        }
      })
      .catch(() => {});
  }, []);

  const handleChangeFontScale = (nextScale: FontScale) => {
    setFontScale(nextScale);
    AsyncStorage.setItem(
      PREFS_STORAGE_KEY,
      JSON.stringify({ fontScale: nextScale, isDarkMode })
    ).catch(() => {});
  };

  const handleToggleDarkMode = (nextDark: boolean) => {
    setIsDarkMode(nextDark);
    AsyncStorage.setItem(
      PREFS_STORAGE_KEY,
      JSON.stringify({ fontScale, isDarkMode: nextDark })
    ).catch(() => {});
  };

  const handleOpenAi = (from: 'dashboard' | 'search' | 'category' | 'bookDetails') => {
    setPreviousScreen(from);
    setCurrentScreen('ai');
  };

  const handleOpenBook = (book: BookItem, from: 'dashboard' | 'search' | 'category') => {
    setSelectedBook(book);
    setPreviousScreen(from);
    setCurrentScreen('bookDetails');
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);

      if (currentUser) {
        setCurrentScreen('dashboard');
      }
    });

    return unsubscribe;
  }, []);

  const handleTabNavigation = (tab: MainTab) => {
    if (tab === 'Explore') setCurrentScreen('dashboard');
    if (tab === 'Search') setCurrentScreen('search');
    if (tab === 'Profile') setCurrentScreen('profile');
    if (tab === 'Read') setCurrentScreen('readTab');
  };

  const handleSidebarNavigation = (
    route: SidebarRoute,
    fromScreen: 'dashboard' | 'search' | 'category' | 'bookDetails' = 'dashboard'
  ) => {
    if (route === 'dashboard') setCurrentScreen('dashboard');
    if (route === 'profile') setCurrentScreen('profile');
    if (route === 'ai') handleOpenAi(fromScreen);
  };

  const [selectedBook, setSelectedBook] = useState<BookItem | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<{
    name: string;
    books: BookItem[];
  }>({ name: '', books: [] });

  const [fontsLoaded] = useFonts({
    Poppins_400Regular,
    Poppins_700Bold,
    Poppins_600SemiBold,
    Poppins_300Light,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_600SemiBold,
  });

  const handleSignOut = async () => {
    try {
      clearApiCache();
      await signOut(auth);
      setCurrentScreen('signIn');
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  if (currentScreen === 'signIn') {
    return (
      <SignInScreen 
        onNavigateToRegister={() => setCurrentScreen('register')} 
        onSignIn={() => setCurrentScreen('dashboard')}
      />
    );
  }

  if (currentScreen === 'register') {
    return (
      <RegisterScreen 
        onBackToSignIn={() => setCurrentScreen('signIn')}
      />
    );
  }

  if (currentScreen === 'ai') {
    return <AiAssistantScreen onBack={() => setCurrentScreen(previousScreen)} />;
  }

  if (currentScreen === 'dashboard') {
    return (
      <DashboardScreen 
        onSignOut={handleSignOut}
        onNavigateToSearch={() => setCurrentScreen('search')}
        onSelectBook={(book) => handleOpenBook(book, 'dashboard')}
        onNavigateTab={handleTabNavigation}
        onOpenAi={() => handleOpenAi('dashboard')}
        onSelectCategory={(name, books) => {
          setSelectedCategory({ name, books });
          setCurrentScreen('category');
        }}
        onSidebarNavigate={(route) => handleSidebarNavigation(route, 'dashboard')}
      />
    );
  }

if (currentScreen === 'category') {
    return (
      <CategoryScreen
        categoryName={selectedCategory.name}
        books={selectedCategory.books}
        onBack={() => setCurrentScreen('dashboard')}
        onSignOut={handleSignOut}
        onNavigateToSearch={() => setCurrentScreen('search')}
        onNavigateTab={handleTabNavigation}
        onSelectBook={(book) => handleOpenBook(book, 'category')}
        onOpenAi={() => handleOpenAi('category')}
        onSidebarNavigate={(route) => handleSidebarNavigation(route, 'category')}
        onSelectCategory={(name, books) => {
          setSelectedCategory({ name, books });
          setCurrentScreen('category');
        }}
        fontScale={fontScale === 'S' ? 'small' : fontScale === 'L' ? 'large' : 'medium'}
        onChangeFontScale={(scale) =>
          handleChangeFontScale(scale === 'small' ? 'S' : scale === 'large' ? 'L' : 'M')
        }
        isDarkMode={isDarkMode}
        onToggleDarkMode={handleToggleDarkMode}
      />
    );
  }

  if (currentScreen === 'search') {
    return (
      <SearchScreen
        onSignOut={handleSignOut}
        onNavigateTab={handleTabNavigation}
        onSelectBook={(book) => handleOpenBook(book, 'search')}
        onSelectCategory={(name, books) => {
          setSelectedCategory({ name, books });
          setCurrentScreen('category');
        }}
        onOpenAi={() => handleOpenAi('search')}
        onSidebarNavigate={(route: SidebarRoute) => {
          if (route === 'dashboard') setCurrentScreen('dashboard');
          if (route === 'profile') setCurrentScreen('profile');
          if (route === 'ai') handleOpenAi('search');
        }}
      />
    );
  }

  if (currentScreen === 'profile') {
    return (
      <ProfileScreen
        onSignOut={handleSignOut}
        onNavigateToSearch={() => setCurrentScreen('search')}
        onNavigateTab={handleTabNavigation}
        onOpenSettings={() => setCurrentScreen('profileSettings')}
      />
    );
  }

  if (currentScreen === 'profileSettings') {
    return (
      <ProfileSettingScreen
        onBack={() => setCurrentScreen('profile')}
        onSignOut={handleSignOut}
      />
    );
  }

if (currentScreen === 'bookDetails' && selectedBook) {
    return (
      <BookDetails
        book={selectedBook}
        onBack={() => setCurrentScreen(previousScreen)}
        onSignOut={handleSignOut}
        onNavigateToSearch={() => setCurrentScreen('search')}
        onNavigateTab={handleTabNavigation}
        onSelectBook={(nextBook) => setSelectedBook(nextBook)}
        onOpenAi={() => handleOpenAi('bookDetails')}
        onExploreShelf={(name, books) => {
          setSelectedCategory({ name, books });
          setCurrentScreen('category');
        }}
        onSelectCategory={(name, books) => {
          setSelectedCategory({ name, books });
          setCurrentScreen('category');
        }}
        onSidebarNavigate={(route) => handleSidebarNavigation(route, 'bookDetails')}
        onReadOnline={(bookToRead) => {
          setReadingBook(bookToRead);
          setCurrentScreen('reading');
        }}
        fontScale={fontScale}
        onChangeFontScale={handleChangeFontScale}
        isDarkMode={isDarkMode}
        onToggleDarkMode={handleToggleDarkMode}
      />
    );
  }

  if (currentScreen === 'reading' && readingBook) {
    return (
      <ReadingScreen
        book={readingBook}
        onBack={() => setCurrentScreen('bookDetails')}
      />
    );
  }

  if (currentScreen === 'readTab') {
    return (
      <ReadTabScreen
        onSignOut={handleSignOut}
        onNavigateToSearch={() => setCurrentScreen('search')}
        onNavigateTab={handleTabNavigation}
        onContinueReading={(bookToRead) => {
          setReadingBook(bookToRead);
          setCurrentScreen('reading');
        }}
        onSelectBookDetails={(book) => {
          setSelectedBook(book);
          setPreviousScreen('dashboard');
          setCurrentScreen('bookDetails');
        }}
        onBrowseSaved={(savedList) => {
          setSelectedCategory({ name: 'Saved Books', books: savedList });
          setCurrentScreen('category');
        }}
        onOpenAi={() => handleOpenAi('dashboard')}
      />
    );
  }

  return (
    <LoadScreen 
      onStart={() => setCurrentScreen(user ? 'dashboard' : 'signIn')} 
    />
  );
}