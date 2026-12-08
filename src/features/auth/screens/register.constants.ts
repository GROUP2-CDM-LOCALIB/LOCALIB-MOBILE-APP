export interface RegisterScreenProps {
  onBackToSignIn?: () => void;
  onContactDesk?: () => void;
}

export type RegistrationStep = 1 | 2 | 3 | 4 | 5;
export type DropdownType = 'institute' | 'program' | 'year' | null;

export const INSTITUTES = ['Institute of Computing Studies', 'Institute of Business and Entrepreneurship', 'Institute of Teacher Education'];

export const PROGRAMS = [
  'BS Information Technology',
  'BS Computer Engineering',
  'BSBA Human Resource Management',
  'BTLED Information and Communications Technology',
  'Bachelor of Early Childhood Education',
  'Bachelor of Elementary Education - Generalist',
  'BS Secondary Education major in Science', 
  'BS Entrepreneurship',
];

export const YEAR_LEVELS = ['1st Year', '2nd Year', '3rd Year', '4th Year'];

// Maps UI year label to a 4-digit string matching backend pattern ^\d{4}$
export const YEAR_MAP: Record<string, string> = {
  '1st Year': '2026',
  '2nd Year': '2025',
  '3rd Year': '2024',
  '4th Year': '2023',
};