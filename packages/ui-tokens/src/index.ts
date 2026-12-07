/**
 * @minerva/ui-tokens
 *
 * Single source of truth for visual tokens consumed by:
 * - apps/mobile (NativeWind)
 * - apps/extension (Tailwind)
 *
 * Minerva brand: deep navy surfaces (#06071a) and lavender ink (#e1e5fb) taken from the
 * Minerva mark; hairline-driven, no filled accent colours.
 *
 * Phase 4 supersedes the SWallet-derived palette of Phases 1–3:
 * - dropped `colors.badge.*`, `colors.settingsIcon.*`, `colors.hero.*`,
 *   `colors.warningSoft`, `colors.warningStrong`
 * - replaced with the mv-* palette + a minimal pair of alert hairlines
 *   (`warn`, `crit`) used as 2px accent bars on WarningCard only.
 *
 * Cross-reference: docs/visual-specs.md, network/apps/web/app/globals.css.
 */

export const colors = {
  // Bold and playful direction (2026-12-06): deep violet-black surfaces, one loud accent in the
  // gold of the MRV coin, soft violet / mint / coral as supporting tints. Design canvas:
  // https://claude.ai/artifact/Be3WrQLSd8ahmnz38M2s83 (row "B refined").

  // Surfaces.
  background: "#0f0d16", // app background
  ink: "#1b1824", // inputs, sheets, nested surfaces
  panel: "#1b1824", // cards
  raised: "#2a2536", // chips, icon tiles and controls on a card
  nav: "#26222f", // floating tab bar

  // Text.
  text: "#f6f3ff", // primary text
  textMuted: "#a8a1c4", // secondary text, inactive icons

  // Hairlines (used sparingly: the bold look separates by surface, not by line).
  line: "rgba(246,243,255,0.08)",
  lineStrong: "rgba(246,243,255,0.16)",
  spark: "#ffffff", // focus ring

  // Accent: the one loud colour. Primary buttons, the balance card, the active tab.
  accent: "#f2c14e",
  accentInk: "#1a1408", // text and icons on the accent
  accentPressed: "#d9a93a",

  // Supporting tints for icon tiles, avatars and states.
  violet: "#7c6cff",
  violetSoft: "#a99eff",
  mint: "#7ee2b8", // gains, success
  coral: "#ff9f7a", // losses, outgoing

  // Alerts.
  warn: "#f2a65a",
  crit: "#ff6b6b",

  // Legacy aliases retained for backward compatibility with screens that still
  // reference the Phase 1–3 names. Resolved against the new palette.
  surface: "#1b1824", // → panel
  surfaceStrong: "#2a2536", // → raised
  primary: "#f2c14e", // → accent (primary CTA fill)
  primaryPressed: "#d9a93a",
  divider: "rgba(246,243,255,0.08)", // → line

  // Legacy sub-objects retained so non-hero screens still compile. All
  // values resolve into the Phase 4 monochrome palette; the screens render
  // visually consistent with the new theme even though they reference old keys.
  badge: {
    positive: "#7ee2b8", // → mint
    review: "#f2c14e", // → accent
    warning: "#f2a65a", // → warn
    neutral: "rgba(246,243,255,0.16)", // → line-strong
  },
  hero: {
    green: "#1b1824", // → panel
    yellow: "#1b1824", // → panel
    dark: "#1b1824", // → panel
  },
  warningSoft: "#1b1824", // → panel
  warningStrong: "#f2a65a", // → warn
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,

  pageMarginX: 16,
  rowMinHeight: 48,
  rowComfortableHeight: 56,
  iconActionSize: 56,
  settingsIconSize: 44,
  buttonHeight: 48,
} as const;

export const radius = {
  sm: 8,
  md: 14,
  lg: 20,
  xl: 24,
  xxl: 28,
  pill: 999,
  qrFrame: 32,
  heroCard: 28,
} as const;

export const typography = {
  fontFamily: {
    // Resolved to Expo Google Fonts names in apps/mobile/app/_layout.tsx
    // and to CSS @import names in apps/extension/style.css.
    display: "SpaceGrotesk-Medium", // mv-display
    body: "Inter", // mv-body
    bodyMedium: "Inter-Medium",
    mono: "JetBrainsMono", // mv-label / mv-mono

    // Legacy aliases (Phase 1–3 names).
    primary: "Inter",
  },
  size: {
    caption: 11, // mv-label is 0.6875rem = 11px on the website
    body: 14,
    bodyLarge: 16,
    title: 20,
    section: 24,
    pageTitle: 32,
  },
  weight: {
    regular: "400",
    medium: "500",
    semibold: "600",
    bold: "700",
  },
  lineHeight: {
    body: 22, // 1.6 × 14 ≈ 22
    title: 28,
    pageTitle: 36, // 0.95 × ~38 (display tight)
  },
  letterSpacing: {
    tight: -0.5, // display, -0.02em on ~32px
    label: 2.4, // mv-label 0.22em on 11px
  },
} as const;

export const elevation = {
  none: { shadowOpacity: 0, elevation: 0 },
  // Cards stay flat — the website uses hairlines, not shadows.
  hairline: {
    shadowColor: "transparent",
    shadowOpacity: 0,
    elevation: 0,
  },
} as const;

export const layout = {
  mobileFrame: { width: 412, height: 892 },
} as const;

// Tab bar — bone-pill active treatment on black.
export const tabBar = {
  // Floating rounded bar with a gold tile behind the active icon.
  height: 66,
  floatInset: 16,
  floatBottom: 18,
  radius: 22,
  pillWidth: 40,
  pillHeight: 30,
  pillRadius: 12,
  iconSize: 20,
  labelSize: 10,
  activeBackground: colors.accent,
  activeIconColor: colors.accentInk,
  activeLabelColor: colors.text,
  inactiveIconColor: colors.textMuted,
  inactiveLabelColor: colors.textMuted,
  background: colors.nav,
  borderTopColor: "transparent",
} as const;

export const card = {
  padding: 16,
  radius: radius.lg,
  background: colors.panel, // mv-panel
  borderColor: colors.line, // mv-line
  borderWidth: 1,
  hero: {
    radius: radius.heroCard,
    padding: 20,
    background: colors.panel,
    borderColor: colors.lineStrong,
    borderWidth: 1,
  },
} as const;

export const input = {
  height: 52,
  radius: radius.md,
  background: colors.ink, // mv-ink
  borderColor: colors.line, // mv-line
  borderWidth: 1,
  focusBorderColor: colors.lineStrong,
  paddingX: 16,
  textSize: typography.size.bodyLarge,
  placeholderColor: colors.textMuted,
} as const;

export const button = {
  height: 48,
  radius: radius.pill,
  paddingX: 32,
  // Primary = bone fill (the website's selection-bg treatment).
  primaryBackground: colors.accent,
  primaryColor: colors.accentInk,
  // Secondary = transparent + 1px line-strong outline.
  secondaryBackground: "transparent",
  secondaryColor: colors.text,
  secondaryBorderColor: colors.lineStrong,
  textSize: typography.size.bodyLarge,
  textWeight: typography.weight.medium,
} as const;

/**
 * Maps Minerva security/state names to badge palette keys.
 * The badge component now resolves all keys to a small monochrome set
 * (positive | review | warning | neutral). Color is implemented by the
 * primitive itself; this map only categorizes.
 */
export type BadgeColor = "positive" | "review" | "warning" | "neutral";

export const badgeColorByState: Record<string, BadgeColor> = {
  "Smart Account Ready": "positive",
  "Hybrid Protected": "positive",
  "PQ Ready": "positive",
  "PQ Native": "positive",
  "Compatibility Mode": "neutral",
  "Legacy Route": "warning",
  Legacy: "warning",
  "External Dependency": "neutral",
  "Recovery Active": "positive",
  "Rotation Recommended": "review",
  "Recovery Missing": "warning",
  Verified: "positive",
  Unverified: "warning",
  Limited: "review",
};

export const tokens = {
  colors,
  spacing,
  radius,
  typography,
  elevation,
  layout,
  tabBar,
  card,
  input,
  button,
  badgeColorByState,
} as const;

export type Tokens = typeof tokens;
