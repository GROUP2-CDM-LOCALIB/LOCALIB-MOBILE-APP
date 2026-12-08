import { useNetworkState } from 'expo-network';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function OfflineWarning() {
  const { isConnected, isInternetReachable } = useNetworkState();
  const insets = useSafeAreaInsets();

  if (isConnected === false || isInternetReachable === false) {
    return (
      <View
        pointerEvents="box-none"
        style={[styles.container, { top: insets.top + 8 }]}
      >
        <View
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          className="flex-row items-start rounded-xl border border-[#E8C77A] bg-[#FFF5DC] px-4 py-3 shadow-md"
        >
          <Ionicons
            name="cloud-offline-outline"
            size={20}
            color="#8C5A11"
            style={styles.icon}
          />
          <View className="flex-1">
            <Text className="font-poppins-semibold text-sm text-[#4A3E20]">
              No internet connection
            </Text>
            <Text className="mt-0.5 font-poppins-regular text-xs text-[#7A756D]">
              Some features may not work until you reconnect.
            </Text>
          </View>
        </View>
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 1000,
    elevation: 10,
  },
  icon: {
    marginRight: 10,
    marginTop: 2,
  },
});
