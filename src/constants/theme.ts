// ─── AgencyOS Mobile Theme ──────────────────────────────────────────────────
// Strictly aligned with client-project-manage-front-admin design system:
// Professional, Clean, Accessible, Blue Brand Identity (#2563EB).
// ─────────────────────────────────────────────────────────────────────────────

export const PALETTE = {
  // Brand Blues
  primary: '#2563EB',         // Primary Brand Blue
  primaryDark: '#1E40AF',     // Dark Indigo/Blue
  primaryLight: '#3B82F6',    // Light Blue
  primaryTint: '#EFF6FF',     // 50-level blue background for active states
  primaryBorder: '#BFDBFE',   // Subtle blue border

  // Communication & Accents
  indigo: '#4F46E5',
  indigoTint: '#EEF2FF',
  emerald: '#10B981',
  emeraldDark: '#059669',
  emeraldTint: '#ECFDF5',

  // Neutrals
  surface: '#FFFFFF',
  background: '#F8FAFC',
  cardBg: '#FFFFFF',
  cardBorder: '#E2E8F0',
  subtleBorder: '#E5E7EB',
  divider: '#F1F5F9',
  backdrop: 'rgba(15, 23, 42, 0.5)',

  // Typography Colors
  textDark: '#0F172A',        // Slate 900
  textPrimary: '#1E293B',     // Slate 800
  textSecondary: '#64748B',   // Slate 500
  textMuted: '#94A3B8',       // Slate 400
  textWhite: '#FFFFFF',

  // Status & Semantic
  success: '#10B981',
  successBg: '#ECFDF5',
  successText: '#065F46',
  successBorder: '#A7F3D0',

  warning: '#F59E0B',
  warningBg: '#FFFBEB',
  warningText: '#92400E',
  warningBorder: '#FDE68A',

  danger: '#EF4444',
  dangerBg: '#FEF2F2',
  dangerText: '#991B1B',
  dangerBorder: '#FECACA',
};

export const COLORS = {
  ...PALETTE,
  // Backward compatibility with previous colors
  secondary: '#1E40AF',
  gradientStart: '#1E40AF',
  gradientEnd: '#2563EB',
  white: '#FFFFFF',
  inputBg: '#F8FAFC',
  inputBorder: '#E2E8F0',
  inputBorderFocus: '#2563EB',
  error: '#EF4444',
  badgeBg: '#EFF6FF',
  badgeText: '#2563EB',
  disabledBtn: '#93C5FD',
};

export const TYPOGRAPHY = {
  fontFamily: undefined, // Native system font (Roboto on Android, San Francisco on iOS)
  sizes: {
    xs: 11,
    sm: 13,
    base: 14,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
    display: 28,
  },
  weights: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
    heavy: '800' as const,
  },
};

export const SHADOWS = {
  sm: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  md: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 4,
  },
  lg: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 15,
    elevation: 8,
  },
};

export const RADIUS = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
  full: 9999,
};
