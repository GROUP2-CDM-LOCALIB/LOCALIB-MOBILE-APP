import React from 'react';
import { KeyboardAvoidingView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { TopNavigation } from '../components/topNavigation';
import { AiConversationSidebar } from '../components/aiSidebar';
import {
  AssistantChat,
  AssistantHeader,
  AssistantInput,
} from '../components/assistant';
import { useAiAssistant } from '../hooks/useAiAssistant';
import type { AiAssistantScreenProps } from '../types/aiAssistant';

export function AiAssistantScreen({
  onBack,
  onSignOut,
  onSelectBook,
  onSidebarNavigate,
}: AiAssistantScreenProps) {
  const assistant = useAiAssistant();

  return (
    <KeyboardAvoidingView
      behavior="padding"
      className="flex-1 bg-[#FAF9F5]"
    >
      <StatusBar style="dark" />
      <TopNavigation
        onSignOut={onSignOut}
        onSidebarNavigate={onSidebarNavigate}
        showSearchBar={false}
        showMenuButton={false}
        showFilterPills={false}
      />

      <AssistantHeader
        onOpenHistory={assistant.handleOpenSidebar}
        onBack={onBack}
      />
      <AssistantChat
        messages={assistant.messages}
        isLoading={assistant.isLoadingMessages}
        isSending={assistant.isSending}
        onSelectBook={onSelectBook}
      />
      <AssistantInput
        value={assistant.inputText}
        isSending={assistant.isSending}
        onChange={assistant.setInputText}
        onSend={assistant.handleSend}
      />

      <AiConversationSidebar
        visible={assistant.isSidebarOpen}
        onClose={assistant.handleCloseSidebar}
        conversations={assistant.conversations}
        activeConversationId={assistant.activeConversationId}
        isLoading={assistant.isLoadingConversations}
        onSelectConversation={assistant.handleSelectConversation}
        onNewConversation={assistant.handleNewConversation}
        onDeleteConversation={assistant.handleDeleteConversation}
      />
    </KeyboardAvoidingView>
  );
}
