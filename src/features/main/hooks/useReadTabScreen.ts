import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import {
  clearReadHistoryDataApi,
  getReadTabDataApi,
  removeReadHistoryItemDataApi,
} from '../api';
import type { MainTab } from '../components/bottomNavigation';
import type {
  ActiveReadingItem,
  ReadTabScreenProps,
} from '../types/currentRead';
import type { ReadableBookItem } from '../types/bookDetails';

export function useReadTabScreen({
  onNavigateTab,
}: Pick<ReadTabScreenProps, 'onNavigateTab'>) {
  const [readingList, setReadingList] = useState<ActiveReadingItem[]>([]);
  const [upNextQueue, setUpNextQueue] = useState<ReadableBookItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadReadingShelf() {
      try {
        const data = await getReadTabDataApi();
        if (!isMounted) return;
        setReadingList(data.readingList);
        setUpNextQueue(data.upNextQueue);
      } catch (error) {
        console.error('Failed to load Read tab:', error);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void loadReadingShelf();
    return () => {
      isMounted = false;
    };
  }, []);

  function handleDeleteHistoryItem(item: ActiveReadingItem) {
    Alert.alert(
      'Remove from History',
      `Remove "${item.title}" from your reading history?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            const previous = readingList;
            setReadingList((books) =>
              books.filter((book) => book.id !== item.id)
            );
            try {
              await removeReadHistoryItemDataApi(item.id);
            } catch (error) {
              console.error('Failed to remove book from history:', error);
              setReadingList(previous);
              Alert.alert('Error', 'Could not remove book from history.');
            }
          },
        },
      ]
    );
  }

  function handleWipeAllHistory() {
    Alert.alert(
      'Clear Reading History',
      'Remove all books from your reading history?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            const previous = readingList;
            setReadingList([]);
            try {
              await clearReadHistoryDataApi(
                previous.map((book) => book.id)
              );
            } catch (error) {
              console.error('Failed to clear reading history:', error);
              setReadingList(previous);
              Alert.alert('Error', 'Could not clear reading history.');
            }
          },
        },
      ]
    );
  }

  function handleTabPress(tab: MainTab) {
    onNavigateTab?.(tab);
  }

  function handleExploreLibrary() {
    handleTabPress('Explore');
  }

  return {
    earlierBooks: readingList.slice(1),
    handleDeleteHistoryItem,
    handleExploreLibrary,
    handleTabPress,
    handleWipeAllHistory,
    isLoading,
    latestBook: readingList[0],
    readingList,
    upNextQueue,
  };
}
