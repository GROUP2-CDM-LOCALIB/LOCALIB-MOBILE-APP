import { BookItem } from '../components/books';
import { SidebarRoute } from '../components/sideBar';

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

export interface AiAssistantScreenProps {
  onBack?: () => void;
  onSignOut?: () => void;
  onSelectBook?: (book: BookItem) => void;
  onSidebarNavigate?: (route: SidebarRoute) => void;
}