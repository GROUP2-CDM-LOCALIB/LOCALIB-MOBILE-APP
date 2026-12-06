import type { BookItem } from '../components/books';
import type { SidebarRoute } from '../components/sideBar';

export interface ReferencedBook {
  id: string;
  title: string;
  author: string;
  cover?: { uri: string };
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  referencedBooks?: ReferencedBook[];
}

export interface AiConversationSummary {
  conversationId: string;
  title: string;
  lastMessage?: string;
  updatedAt?: string;
}

export interface AiConversationSidebarProps {
  visible: boolean;
  onClose: () => void;
  conversations: AiConversationSummary[];
  activeConversationId: string | null;
  isLoading?: boolean;
  onSelectConversation: (conversationId: string) => void;
  onNewConversation: () => void;
  onDeleteConversation: (conversationId: string) => void;
}

export interface AiChatMessageProps {
  message: ChatMessage;
  onSelectBook?: (book: BookItem) => void;
}

export interface AssistantHeaderProps {
  onOpenHistory: () => void;
  onBack?: () => void;
}

export interface AssistantChatProps {
  messages: ChatMessage[];
  isLoading: boolean;
  isSending: boolean;
  onSelectBook?: (book: BookItem) => void;
}

export interface AssistantInputProps {
  value: string;
  isSending: boolean;
  onChange: (value: string) => void;
  onSend: () => void;
}

export interface AiAssistantScreenProps {
  onBack?: () => void;
  onSignOut?: () => void;
  onSelectBook?: (book: BookItem) => void;
  onSidebarNavigate?: (route: SidebarRoute) => void;
}