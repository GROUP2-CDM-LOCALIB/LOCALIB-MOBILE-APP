import "./global.css";
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Alert, BackHandler, Platform, ToastAndroid } from 'react-native';
import { LoadScreen } from './src/features/auth/screens/startScreen';
import { SignInScreen } from './src/features/auth/screens/signInScreen';
import { ForgotPasswordScreen } from './src/features/auth/screens/forgotPasswordScreen';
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
import { ReadingScreen } from './src/features/main/screens/readingScreen';
import type { ReadableBookItem } from './src/features/main/types/bookDetails';
import { ProfileScreen } from './src/features/main/screens/profileScreen';
import { ReadTabScreen } from './src/features/main/screens/currentReadScreen';
import { SidebarRoute } from './src/features/main/components/sideBar';
import { clearApiCache, getSavedBooksDataApi } from './src/features/main/api';
import { ProfileSettingScreen } from './src/features/main/screens/profileSetting';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { OfflineWarning } from './src/shared/components/OfflineWarning';

SplashScreen.preventAutoHideAsync();

type AppScreen =
  | 'start'
  | 'signIn'
  | 'forgotPassword'
  | 'register'
  | 'dashboard'
  | 'search'
  | 'category'
  | 'bookDetails'
  | 'reading'
  | 'ai'
  | 'profile'
  | 'profileSettings'
  | 'readTab';

export default function App() {
  return (
    <SafeAreaProvider>
      <AppContent />
      <OfflineWarning />
    </SafeAreaProvider>
  );
}

function AppContent() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [currentScreen, setCurrentScreenState] = useState<AppScreen>('start');
  const currentScreenRef = useRef<AppScreen>('start');
  const screenHistoryRef = useRef<AppScreen[]>([]);
  const lastDashboardBackRef = useRef(0);

  const setCurrentScreen = (screen: AppScreen) => {
    if (screen === currentScreenRef.current) return;
    screenHistoryRef.current.push(currentScreenRef.current);
    currentScreenRef.current = screen;
    setCurrentScreenState(screen);
  };

  const resetCurrentScreen = (screen: AppScreen) => {
    screenHistoryRef.current = [];
    currentScreenRef.current = screen;
    setCurrentScreenState(screen);
  };

  const goBack = useCallback((fallback?: AppScreen) => {
    const previousScreen = screenHistoryRef.current.pop() ?? fallback;
    if (previousScreen) {
      currentScreenRef.current = previousScreen;
      setCurrentScreenState(previousScreen);
    }
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        const screen = currentScreenRef.current;

        if (screen === 'dashboard') {
          const now = Date.now();
          if (now - lastDashboardBackRef.current < 2000) {
            lastDashboardBackRef.current = 0;
            return false;
          }

          lastDashboardBackRef.current = now;
          ToastAndroid.show('Double back to close app', ToastAndroid.SHORT);
          return true;
        }

        if (screenHistoryRef.current.length > 0) {
          goBack();
          return true;
        }

        return true;
      }
    );

    return () => subscription.remove();
  }, [goBack]);

  const [readingBook, setReadingBook] = useState<ReadableBookItem | null>(null);
  const [previousScreen, setPreviousScreen] = useState<'dashboard' | 'search' | 'category' | 'bookDetails'>('dashboard');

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
        resetCurrentScreen('dashboard');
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
      resetCurrentScreen('signIn');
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
        onForgotPassword={() => setCurrentScreen('forgotPassword')}
        onSignIn={() => resetCurrentScreen('dashboard')}
      />
    );
  }

  if (currentScreen === 'forgotPassword') {
    return (
      <ForgotPasswordScreen onBackToSignIn={() => goBack('signIn')} />
    );
  }

  if (currentScreen === 'register') {
    return (
      <RegisterScreen 
        onBackToSignIn={() => goBack('signIn')}
      />
    );
  }

  if (currentScreen === 'ai') {
    return (
      <AiAssistantScreen
        onBack={() => goBack(previousScreen)}
        onSelectBook={(book) => {
          setSelectedBook(book);
          setCurrentScreen('bookDetails');
        }}
        onSidebarNavigate={(route) => handleSidebarNavigation(route, previousScreen)}
      />
    );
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
        onBack={() => goBack('dashboard')}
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
        onBack={() => goBack('profile')}
        onSignOut={handleSignOut}
      />
    );
  }

if (currentScreen === 'bookDetails' && selectedBook) {
    return (
      <BookDetails
        book={selectedBook}
        onBack={() => goBack(previousScreen)}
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
      />
    );
  }

  if (currentScreen === 'reading' && readingBook) {
    return (
      <ReadingScreen
        book={readingBook}
        onBack={() => goBack('bookDetails')}
      />
    );
  }

  if (currentScreen === 'readTab') {
    return (
      <ReadTabScreen
        onSignOut={handleSignOut}
        onSidebarNavigate={(route) => handleSidebarNavigation(route)}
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
        onBrowseSaved={async () => {
          try {
            const { books } = await getSavedBooksDataApi();
            setSelectedCategory({ name: 'Saved Books', books });
            setCurrentScreen('category');
          } catch (error) {
            console.error('Failed to load saved books:', error);
            Alert.alert('Unable to Load Saved Books', 'Please try again.');
          }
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