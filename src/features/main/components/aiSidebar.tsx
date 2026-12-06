import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LocalibLogo from '../../../../assets/3.svg';

const DRAWER_WIDTH = Math.min(Dimensions.get('window').width * 0.82, 320);

export interface AiConversationSummary {
  conversationId: string;
  title: string;
  lastMessage?: string;
  updatedAt?: string;
}

interface AiConversationSidebarProps {
  visible: boolean;
  onClose: () => void;
  conversations: AiConversationSummary[];
  activeConversationId: string | null;
  isLoading?: boolean;
  onSelectConversation: (conversationId: string) => void;
  onNewConversation: () => void;
  onDeleteConversation: (conversationId: string) => void;
}

function formatShortDate(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function AiConversationSidebar({
  visible,
  onClose,
  conversations,
  activeConversationId,
  isLoading = false,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
}: AiConversationSidebarProps) {
  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 230,
        useNativeDriver: true,
      }).start();
    } else {
      slideAnim.setValue(-DRAWER_WIDTH);
    }
  }, [visible, slideAnim]);

  const handleClose = (callback?: () => void) => {
    Animated.timing(slideAnim, {
      toValue: -DRAWER_WIDTH,
      duration: 190,
      useNativeDriver: true,
    }).start(() => {
      onClose();
      callback?.();
    });
  };

  return (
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
          <View className="flex-1">

            <View className="flex-row items-center justify-between mb-5">
              <View className="flex-row items-center">
                <View className="w-7 h-7 rounded-lg bg-[#1A1817] items-center justify-center mr-2">
                  <LocalibLogo width={16} height={16} />
                </View>
                <Text className="text-base font-poppins-bold text-[#1E1C1A]">
                  Localib AI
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


            <TouchableOpacity
              onPress={() => handleClose(() => onNewConversation())}
              activeOpacity={0.85}
              className="flex-row items-center justify-center bg-[#1E1C1A] h-12 px-4 rounded-2xl mb-6 shadow-xs"
            >
              <Ionicons name="add" size={20} color="#D4AF37" />
              <Text className="text-sm font-poppins-semibold text-white ml-2">
                New Conversation
              </Text>
            </TouchableOpacity>

            <Text className="text-xs font-poppins-semibold tracking-wider text-[#8C867E] uppercase mb-2.5 px-1">
              Conversations ({conversations.length})
            </Text>


            {isLoading ? (
              <View className="py-10 items-center">
                <ActivityIndicator size="small" color="#7A6532" />
                <Text className="text-sm font-poppins-regular text-[#8C867E] mt-2">
                  Loading sessions...
                </Text>
              </View>
            ) : conversations.length > 0 ? (
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, paddingBottom: 20 }}
              >
                {conversations.map((item) => {
                  const isActive = item.conversationId === activeConversationId;
                  return (
                    <TouchableOpacity
                      key={item.conversationId}
                      onPress={() =>
                        handleClose(() =>
                          onSelectConversation(item.conversationId)
                        )
                      }
                      activeOpacity={0.8}
                      className={`p-3.5 rounded-2xl flex-row items-center justify-between ${
                        isActive
                          ? 'bg-[#1E1C1A]'
                          : 'bg-[#F3EFE4] border border-[#E2DAD0]'
                      }`}
                    >
                      <View className="flex-1 pr-2">
                        <Text
                          numberOfLines={1}
                          className={`text-sm font-poppins-semibold ${
                            isActive ? 'text-white' : 'text-[#1E1C1A]'
                          }`}
                        >
                          {item.title || 'Untitled Session'}
                        </Text>

                        <View className="flex-row items-center mt-1">
                          {item.updatedAt ? (
                            <Text
                              className={`text-xs font-poppins-medium ${
                                isActive ? 'text-[#D4AF37]' : 'text-[#8C867E]'
                              }`}
                            >
                              {formatShortDate(item.updatedAt)}
                            </Text>
                          ) : null}

                          {item.lastMessage ? (
                            <Text
                              numberOfLines={1}
                              className={`text-xs font-poppins-regular flex-1 ${
                                item.updatedAt ? 'ml-2' : ''
                              } ${
                                isActive ? 'text-[#D6CFC2]' : 'text-[#6E685F]'
                              }`}
                            >
                              {item.lastMessage}
                            </Text>
                          ) : null}
                        </View>
                      </View>

                      <TouchableOpacity
                        onPress={() =>
                          onDeleteConversation(item.conversationId)
                        }
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        className={`w-8 h-8 rounded-full items-center justify-center ml-1 ${
                          isActive ? 'bg-[#2C2925]' : 'bg-[#FAF9F5]'
                        }`}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={15}
                          color={isActive ? '#F28B82' : '#B5443C'}
                        />
                      </TouchableOpacity>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            ) : (
              <View className="rounded-2xl border border-dashed border-[#D6CFC2] bg-[#F4F1EA] py-8 px-4 items-center">
                <Ionicons
                  name="chatbubbles-outline"
                  size={24}
                  color="#9A948B"
                />
                <Text className="text-sm font-poppins-medium text-[#7A756D] text-center mt-2">
                  No conversations yet
                </Text>
              </View>
            )}
          </View>


          <View className="items-center pt-3.5 border-t border-[#ECE7DC]">
            <View className="flex-row items-center">
              <LocalibLogo width={15} height={15} />
              <Text className="text-xs font-poppins-semibold text-[#5C5346] ml-1.5">
                Localib
              </Text>
              <Text className="text-xs font-poppins-regular text-[#8C867E] ml-1.5">
                • v1.1
              </Text>
            </View>
          </View>
        </Animated.View>

        <Pressable className="flex-1" onPress={() => handleClose()} />
      </View>
    </Modal>
  );
}