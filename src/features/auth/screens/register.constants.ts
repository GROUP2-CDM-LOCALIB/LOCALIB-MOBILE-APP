export interface RegisterScreenProps {
  onBackToSignIn?: () => void;
  onContactDesk?: () => void;
}

export type RegistrationStep = 1 | 2 | 3 | 4 | 5;
export type DropdownType = 'institute' | 'program' | 'year' | null;

export const INSTITUTES = ['Institute of Computing Studies'];

export const PROGRAMS = [
  'BS Secondary Education',
  'BS Business Administration',
  'BS Information Technology',
  'BS Computer Engineering',
];

export const YEAR_LEVELS = ['1st Year', '2nd Year', '3rd Year', '4th Year'];

// Maps UI year label to a 4-digit string matching backend pattern ^\d{4}$
export const YEAR_MAP: Record<string, string> = {
  '1st Year': '2026',
  '2nd Year': '2025',
  '3rd Year': '2024',
  '4th Year': '2023',
};