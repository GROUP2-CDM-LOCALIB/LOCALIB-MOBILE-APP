import React, { useEffect, useState } from 'react';
import {
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableWithoutFeedback,
  View,
  useWindowDimensions,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeInDown, SlideInDown } from 'react-native-reanimated';
import StartBackground from '../../../../assets/another.png';
import LocalibLogo from '../../../../assets/3.svg';

interface AuthHeaderLayoutProps {
  children: React.ReactNode;
  scrollContent?: boolean;
}

export function AuthHeaderLayout({
  children,
  scrollContent = true,
}: AuthHeaderLayoutProps) {
  const { height } = useWindowDimensions();
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const compact = keyboardVisible || height < 760;

  useEffect(() => {
    const showSubscription = Keyboard.addListener('keyboardDidShow', () => {
      setKeyboardVisible(true);
    });
    const hideSubscription = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardVisible(false);
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  return (
    <View className="flex-1 bg-black">
      <StatusBar style="light" />

      <Image
        source={StartBackground}
        style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
        resizeMode="cover"
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
          <View className="flex-1">
            
            <Animated.View
              entering={FadeInDown.duration(600)}
              className="items-center px-6"
              style={{
                paddingTop: compact ? 4 : 32,
                paddingBottom: compact ? 8 : 16,
                marginBottom: compact ? 0 : 8,
              }}
            >
              <View className={compact ? 'p-1 mt-1' : 'p-4 mt-2'}>
                <LocalibLogo
                  width={compact ? 64 : 96}
                  height={compact ? 64 : 96}
                />
              </View>

              <Text
                className={`mb-0 font-poppins-bold text-white ${
                  compact ? 'text-[26px] mt-0' : 'text-[32px] mt-2'
                }`}
              >
                LOCALIB
              </Text>

              {!compact && (
                <Text className="text-[12px] text-white">
                  Bringing Knowledge to your Pocket.
                </Text>
              )}
            </Animated.View>

            <Animated.View
              entering={SlideInDown.duration(500).damping(18)}
              className={`flex-1 bg-[#FAF9F5] rounded-t-[40px] shadow-2xl overflow-hidden ${
                compact ? 'px-5 mt-1' : 'px-[28px] mt-4'
              }`}
              style={{ paddingTop: compact ? 20 : 32 }}
            >
              {scrollContent ? (
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={{
                    flexGrow: 1,
                    paddingBottom: 32,
                  }}
                >
                  {children}
                </ScrollView>
              ) : (
                children
              )}
            </Animated.View>

          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </View>
  );
}