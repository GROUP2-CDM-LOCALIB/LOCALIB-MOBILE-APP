export type { BookReportPayload, ReportCategory, ReadableBookItem } from "../../features/main/types/bookDetails";
export type { PageBookmark, ReadingProgress } from "../../features/main/types/reading";
export type { CuratedBookItem, DashboardCategory, DashboardData } from "../../features/main/types/dashboard";
export type { ProfileSettingsData } from "../../features/main/types/profileSettings";
export type { AiConversationSummary, ChatMessage, ReferencedBook } from "../../features/main/types/aiAssistant";
export type { ProfileDocument, StudentProfileData } from "../../features/main/types/profile";
export type { SearchCategoryQuickItem, SearchDiscoveryData } from "../../features/main/types/search";
export type { ActiveReadingItem } from "../../features/main/types/currentRead";
export type { BookItem } from "../../features/main/components/books";

export interface SelectedFile {
  uri: string;
  name: string;
  type: string;
}

export interface RegistrationPayload {
  otp: string;
  returnToken: string;
  firstName: string;
  lastName: string;
  studentNum: string;
  institute: string;
  program: string;
  year: string;
  id_photo: SelectedFile;
  id_selfie: SelectedFile;
  ovrf_photo: SelectedFile;
}

export interface RegistrationResubmissionPayload {
  firstName?: string;
  lastName?: string;
  studentNum?: string;
  institute?: string;
  program?: string;
  year?: string;
  id_photo?: SelectedFile;
  id_selfie?: SelectedFile;
  ovrf_photo?: SelectedFile;
}
