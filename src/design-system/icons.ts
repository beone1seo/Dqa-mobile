// Subpath import: bundles only the 400 weight instead of all 14 Material Symbols variants.
import { MaterialSymbols_400Regular } from '@expo-google-fonts/material-symbols/400Regular';

/**
 * Material Symbols Outlined (weight 400) is the only icon set used by DQA,
 * on mobile and on the website.
 *
 * Icons render as font glyphs, so each name maps to its codepoint.
 * Names are the official Material Symbols names (https://fonts.google.com/icons),
 * which the website uses as ligatures, so both platforms share one vocabulary.
 * To add an icon, look up its codepoint on fonts.google.com/icons and add it here.
 */
export const ICON_FONT_FAMILY = 'MaterialSymbolsOutlined_400';
export const ICON_FONT = { [ICON_FONT_FAMILY]: MaterialSymbols_400Regular };

export const ICON_GLYPHS = {
  arrow_back: 0xe5c4,
  arrow_forward: 0xe5c8,
  chevron_left: 0xe5cb,
  chevron_right: 0xe5cc,
  close: 0xe5cd,
  check: 0xe5ca,
  check_circle: 0xe86c,
  info: 0xe88e,
  error: 0xe000,
  warning: 0xe002,
  search: 0xe8b6,
  home: 0xe88a,
  person: 0xe7fd,
  settings: 0xe8b8,
  notifications: 0xe7f4,
  menu: 0xe5d2,
  more_vert: 0xe5d4,
  visibility: 0xe8f4,
  visibility_off: 0xe8f5,
  description: 0xe873,
  upload_file: 0xe9fc,
  download: 0xf090,
  call: 0xe0b0,
  mail: 0xe158,
  logout: 0xe9ba,
  lock: 0xe897,
  key: 0xe73c,
  schedule: 0xe8b5,
  explore: 0xe87a,
  badge: 0xea67,
  verified_user: 0xe8e8,
  radio_button_unchecked: 0xe836,
  mark_email_read: 0xf18c,
  // Home screen (codepoints read from the bundled MaterialSymbols_400Regular.ttf)
  corporate_fare: 0xf1d0,
  fact_check: 0xf0c5,
  account_balance: 0xe84f,
  receipt_long: 0xef6e,
  workspace_premium: 0xe7af,
  hub: 0xe9f4,
  track_changes: 0xe8e1,
  verified: 0xe031,
  timer: 0xe425,
  folder_open: 0xe2c8,
  assignment: 0xe85d,
  gavel: 0xe90e,
  shield: 0xe75b,
  login: 0xea77,
  // Notifications inbox, side menu, contact form
  notifications_off: 0xe7f6,
  notifications_active: 0xe7f7,
  done: 0xe876,
  done_all: 0xe877,
  delete: 0xe872,
  delete_sweep: 0xe16c,
  celebration: 0xea65,
  lock_reset: 0xeade,
  headset_mic: 0xe311,
  account_balance_wallet: 0xe850,
  person_remove: 0xef66,
  // Managed content pages ("من نحن"): codepoints read from the bundled MaterialSymbols_400Regular.ttf
  devices: 0xe1b1,
  person_check: 0xf565,
  send: 0xe163,
  open_in_new: 0xe895,
  // Services catalogue (codepoints resolved from the bundled MaterialSymbols_400Regular.ttf ligatures)
  add: 0xe145,
  remove: 0xe15b,
  rocket_launch: 0xeb9b,
  edit_document: 0xf88c,
  local_shipping: 0xe558,
  factory: 0xebbc,
  trending_up: 0xe8e5,
  engineering: 0xea3d,
  handshake: 0xebcb,
  draw: 0xe746,
  request_quote: 0xf1b6,
  payments: 0xef63,
  approval: 0xe982,
  price_check: 0xf04b,
  savings: 0xe2eb,
  construction: 0xea3c,
  groups: 0xf233,
  calculate: 0xea5f,
  inventory_2: 0xe1a1,
  business_center: 0xeb3f,
  point_of_sale: 0xf17e,
  person_add: 0xe7fe,
  manage_accounts: 0xf02e,
  report: 0xe160,
  health_and_safety: 0xe1d5,
  // Quick health check
  support_agent: 0xf0e2,
  notification_important: 0xe004,
  // Contact ("تواصل معانا")
  chat: 0xe0b7,
  edit_note: 0xe745,
  location_on: 0xe0c8,
  // My documents (مستنداتي)
  folder_managed: 0xf775,
  note_add: 0xe89c,
  add_circle: 0xe147,
  cloud_upload: 0xe2c3,
  save: 0xe161,
  edit: 0xe3c9,
  calendar_today: 0xe935,
  expand_more: 0xe5cf,
  picture_as_pdf: 0xe415,
  image: 0xe3f4,
  refresh: 0xe5d5,
} as const;

export type IconName = keyof typeof ICON_GLYPHS;

/** Standard icon sizes. */
export const iconSize = { sm: 16, md: 20, lg: 24, xl: 32 } as const;

/** Directional icons that must be mirrored in right-to-left layouts. */
export const DIRECTIONAL_ICONS: ReadonlySet<IconName> = new Set([
  'arrow_back',
  'arrow_forward',
  'chevron_left',
  'chevron_right',
  'logout',
]);
