// Simple line icons for the top bar. They use the text colour, so they match the theme.
const base = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: false }

export const ChartIcon = () => (
  <svg {...base}>
    <path d="M4 20h16" />
    <rect x="5" y="11" width="3" height="7" rx="1" />
    <rect x="10.5" y="6" width="3" height="12" rx="1" />
    <rect x="16" y="9" width="3" height="9" rx="1" />
  </svg>
)

export const GearIcon = () => (
  <svg {...base}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </svg>
)

export const GlobeIcon = () => (
  <svg {...base} width={20} height={20}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
  </svg>
)

export const SoundOnIcon = () => (
  <svg {...base}>
    <path d="M11 5 6 9H3v6h3l5 4z" />
    <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
  </svg>
)

export const SoundOffIcon = () => (
  <svg {...base}>
    <path d="M11 5 6 9H3v6h3l5 4z" />
    <path d="m22 9-6 6M16 9l6 6" />
  </svg>
)

// Small icons that sit beside text in buttons, headings and notes. They scale with the text size.
const small = { ...base, width: '1.2em', height: '1.2em', className: 'icon' }
const icon = (children) => () => <svg {...small}>{children}</svg>

export const BellIcon = icon(<path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9M10 20.5a2.3 2.3 0 0 0 4 0" />)
export const FocusIcon = icon(<><circle cx="12" cy="12" r="9" /><path d="M10 9v6M14 9v6" /></>)
export const CalendarIcon = icon(<><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>)
export const TrophyIcon = icon(<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H4c0 3 1 5 3.3 5M17 6h3c0 3-1 5-3.3 5M12 15v5M8.5 20h7" />)
export const PlayIcon = icon(<path d="M7 5v14l11-7z" />)
export const CheckIcon = icon(<path d="m5 12.5 4.5 4.5L19 7" />)
export const ClockIcon = icon(<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.2 2" /></>)
export const MusicIcon = icon(<><path d="M9 18V6l11-2v12" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="17.5" cy="16" r="2.5" /></>)
export const BackIcon = icon(<path d="M19 12H5M11 6l-6 6 6 6" />)
export const LockIcon = icon(<><rect x="5" y="11" width="14" height="9.5" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>)
export const PauseIcon = icon(<path d="M9 6v12M15 6v12" />)
export const NoteIcon = icon(<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16zM13.5 6.5l4 4" />)
export const TrendIcon = icon(<path d="m4 16 5.5-5.5 4 4L20 8M15 8h5v5" />)
export const AppleIcon = icon(<path d="M12 8C10 6 5 6.5 5 12c0 4.5 3 8.5 5 8.5 1 0 1.2-.5 2-.5s1 .5 2 .5c2 0 5-4 5-8.5C19 6.5 14 6 12 8zM12 8c0-2.5 1-4.5 3.5-5" />)

// One icon for each habit, so habits look the same on every computer (emoji don't).
const HABIT_ICONS = {
  water: icon(<path d="M12 3.5s6.5 6.7 6.5 11a6.5 6.5 0 0 1-13 0c0-4.3 6.5-11 6.5-11zM9 15a3 3 0 0 0 3 3" />),
  stretch: icon(<><circle cx="12" cy="5" r="2" /><path d="M4.5 4.5 12 10l7.5-5.5M12 10v5M7.5 21l4.5-6 4.5 6" /></>),
  walk: icon(<><circle cx="13" cy="4.5" r="2" /><path d="M12.5 9 11 14.5l3.5 2.5 1 4.5M11 14.5 9.5 18 7 21.5M12.5 9 9 10.5 7.5 14M12.5 9l2.5 3 3 1" /></>),
  rest_eyes: icon(<><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></>),
  seated_stretch: icon(<path d="M7 3.5V13h10v7.5M7 13v7.5M17 13V9.5M7 17h10" />),
  breathe: icon(<path d="M3 9h11a2.8 2.8 0 1 0-2.8-2.8M3 13h15.5a2.8 2.8 0 1 1-2.8 2.8M3 17h7.5a2.2 2.2 0 1 1-2.2 2.2" />),
}
export function HabitIcon({ kind }) {
  const Icon = HABIT_ICONS[kind] || AppleIcon
  return <Icon />
}

// Pip's face as a small logo beside the app's name.
export const BrandMark = () => (
  <svg className="brand__mark" viewBox="0 0 32 32" width="30" height="30" aria-hidden="true" focusable="false">
    <path d="M16 9C12.5 6 4 6.5 4 16c0 7.5 5 13 8.5 13 1.7 0 2.2-.8 3.5-.8s1.8.8 3.5.8C23 29 28 23.5 28 16 28 6.5 19.5 6 16 9z" fill="#6fc044" />
    <path d="M16 9c0-2.5.4-4 1.5-5.5" stroke="#6b4423" strokeWidth="2" strokeLinecap="round" fill="none" />
    <path d="M17.5 5.5C19 2 23 1.5 25.5 2.5 24.5 5.5 21 7 17.5 5.5z" fill="#1f6b45" />
    <circle cx="11.5" cy="17" r="1.8" fill="#16261d" />
    <circle cx="20.5" cy="17" r="1.8" fill="#16261d" />
    <path d="M13 21c1.5 1.8 4.5 1.8 6 0" stroke="#16261d" strokeWidth="1.8" strokeLinecap="round" fill="none" />
  </svg>
)
