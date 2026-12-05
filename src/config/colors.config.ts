/**
 * CareAI palette, in the 1Setu customer app's system in CareAI green (surface + text pairs, one brand colour).
 * Green is the brand: CTAs, selected states, brand tints. Red is only for allergy and emergency,
 * amber only for "check with family", so each colour always means the same thing.
 * Never hardcode a colour in a screen: add it here with a note on where it is used.
 */
export const COLORS = {
  /** CareAI green, sampled from the app icon. */
  primary: '#007939',
  /** Pressed state and text on the brand tint. */
  primaryDark: '#005C2B',
  /** Brand tint: patient card header, folder icon tiles, selected chips. */
  primaryLight: '#E6F2EC',
  /** Hairline on brand-tinted surfaces (bills folder, selected option). */
  primaryBorder: '#BFDCCB',
  /** Faint brand wash behind a selected option card or the dashed bills folder. */
  primarySubtle: '#F7FBF9',

  secondary: '#111111',
  white: '#FFFFFF',
  black: '#000000',
  /** Screen background; white cards sit on it. */
  background: '#F5F5F5',
  surface: '#FFFFFF',
  /** Neutral fill: thumbnails, neutral chips, the summary file row. */
  surfaceMuted: '#F2F2F2',

  text: {
    primary: '#111111',
    secondary: '#666666',
    /** Hints, timestamps, chevrons. */
    muted: '#9A9A9A',
    disabled: '#A5A5A5',
    white: '#FFFFFF',
    /** Brand text (key kept as `green` so AppText variant="green" still works). */
    green: '#007939',
    error: '#D92D20',
  },

  /** Allergy banner and chip, Emergency summary card. */
  danger: {
    fill: '#B42318',
    surface: '#FDECEA',
    border: '#F5C2BD',
    text: '#B42318',
    strong: '#912018',
  },

  /** "Check with family" notes: something may be missing or out of date. */
  warning: {
    surface: '#FEF6E7',
    text: '#B54708',
    strong: '#93370D',
  },

  status: {
    success: '#12A150',
    warning: '#F5A623',
    error: '#D92D20',
    info: '#2F80ED',
  },

  /** Card and input hairline. */
  border: '#E6E6E6',
  /** Dashed or emphasised outlines (simulated options, unselected radios). */
  borderStrong: '#D0D0D0',
  borderFocused: '#007939',
  /** Divider between rows inside one card. */
  divider: '#EEEEEE',
  disabled: '#EDEDED',
  overlay: 'rgba(0, 0, 0, 0.45)',
  placeholder: '#9A9A9A',
  /** Inactive tab icon and label. */
  tabInactive: '#696969',
};
