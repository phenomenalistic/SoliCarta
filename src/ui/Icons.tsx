import type { ReactNode } from 'react';

interface IconProps {
  size?: number;
  strokeWidth?: number;
  className?: string;
}

function Svg({
  size = 20,
  strokeWidth = 1.5,
  className = '',
  children
}: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className ? `sc-icon ${className}` : 'sc-icon'}
    >
      {children}
    </svg>
  );
}

function SolidSvg({ size = 18, className = '', children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className ? `sc-icon ${className}` : 'sc-icon'}
    >
      {children}
    </svg>
  );
}

export function IconBrand({ size = 22, className }: IconProps) {
  const cls = className ? `sc-icon ${className}` : 'sc-icon';
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" fill="none" aria-hidden="true" className={cls}>
      <rect x="104" y="8" width="356" height="444" fill="#ECE8DF" />
      <rect x="24" y="56" width="368" height="448" fill="#171614" />
      <path d="M84 116H314V191H295C291 163 277 154 249 154H180V261H231C249 261 254 247 259 229H277V322H259C254 303 249 289 231 289H180V392C180 411 194 420 217 420V444H84V420C107 420 121 411 121 392V168C121 149 107 140 84 140Z" fill="#FFFFFF" />
      <rect x="372" y="200" width="116" height="160" fill="#1F5E48" />
    </svg>
  );
}

export const IconAlert = (p: IconProps) => (
  <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16.5h.01" /></Svg>
);
export const IconArrowLeft = (p: IconProps) => (
  <Svg {...p} className={`rtl-flip ${p.className ?? ''}`.trim()}><path d="M19 12H5M11 6l-6 6 6 6" /></Svg>
);
export const IconArrowRight = (p: IconProps) => (
  <Svg {...p} className={`rtl-flip ${p.className ?? ''}`.trim()}><path d="M5 12h14M13 6l6 6-6 6" /></Svg>
);
export const IconChevronRight = (p: IconProps) => (
  <Svg {...p} className={`rtl-flip ${p.className ?? ''}`.trim()}><path d="m9 6 6 6-6 6" /></Svg>
);
export const IconChevronDown = (p: IconProps) => (
  <Svg {...p}><path d="m6 9 6 6 6-6" /></Svg>
);
const LOCK_BODY_D = 'M6 10H18A2 2 0 0 1 20 12V19A2 2 0 0 1 18 21H6A2 2 0 0 1 4 19V12A2 2 0 0 1 6 10ZM11.1 16.02A1.6 1.6 0 1 1 12.9 16.02V18.2H11.1V16.02Z';

export const IconLock = (p: IconProps) => (
  <SolidSvg {...p}>
    <path d="M7 10V7a5 5 0 0 1 10 0v3h-2.2V7a2.8 2.8 0 0 0-5.6 0v3H7Z" />
    <path fillRule="evenodd" clipRule="evenodd" d={LOCK_BODY_D} />
  </SolidSvg>
);
export const IconUnlock = (p: IconProps) => (
  <SolidSvg {...p}>
    <path d="M8 10V7a4 4 0 0 1 7.46-2" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    <path fillRule="evenodd" clipRule="evenodd" d={LOCK_BODY_D} />
  </SolidSvg>
);
export const IconShieldCheck = (p: IconProps) => (
  <SolidSvg {...p}>
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M12 2L4 5.5V11.5C4 16.55 7.41 21.14 12 22.5C16.59 21.14 20 16.55 20 11.5V5.5L12 2ZM15.5 8.7L10.8 13.4L8.9 11.5L7.5 12.9L10.8 16.2L16.9 10.1L15.5 8.7Z"
    />
  </SolidSvg>
);
export const IconShieldAlert = (p: IconProps) => (
  <SolidSvg {...p}>
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M12 2L4 5.5V11.5C4 16.55 7.41 21.14 12 22.5C16.59 21.14 20 16.55 20 11.5V5.5L12 2ZM11 7H13V13.5H11V7ZM11 15.2H13V17.2H11V15.2Z"
    />
  </SolidSvg>
);
export const IconCloudCheck = (p: IconProps) => (
  <Svg {...p}><path d="M6.5 18h11a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.7 8.4 3.8 3.8 0 0 0 6.5 18Z" /><path d="m9.5 13.3 1.8 1.8 3.4-3.6" /></Svg>
);
export const IconInfo = (p: IconProps) => (
  <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="M12 16v-4M12 8h.01" /></Svg>
);
export const IconWifiOff = (p: IconProps) => (
  <Svg {...p}><path d="M2 2 22 22" /><path d="M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 5.2-2.6M16.5 11.4A10 10 0 0 1 19 13M12 20h.01" /></Svg>
);
export const IconRefresh = (p: IconProps) => (
  <Svg {...p}><path d="M21 12a9 9 0 0 1-15.5 6.3L3 16M3 12a9 9 0 0 1 15.5-6.3L21 8M21 3v5h-5M3 21v-5h5" /></Svg>
);
export const IconExternalLink = (p: IconProps) => (
  <Svg {...p}><path d="M14 4h6v6M10 14 20 4" /><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /></Svg>
);
export const IconCopy = (p: IconProps) => (
  <Svg {...p}><rect x="9" y="9" width="11" height="11" rx="1.5" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></Svg>
);
export const IconCheck = (p: IconProps) => (
  <Svg {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></Svg>
);
export const IconClose = (p: IconProps) => (
  <Svg {...p}><path d="M18 6 6 18M6 6l12 12" /></Svg>
);
export const IconFileText = (p: IconProps) => (
  <Svg {...p}><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" /><path d="M14 3v5h5M9 13h6M9 17h4" /></Svg>
);
export const IconEye = (p: IconProps) => (
  <Svg {...p}><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="2.5" /></Svg>
);
export const IconEyeOff = (p: IconProps) => (
  <Svg {...p}><path d="M3 3l18 18" /><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" /><path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c6 0 9.5 7 9.5 7a16.4 16.4 0 0 1-3.1 4.1" /><path d="M6.6 6.6C4.1 8.3 2.5 12 2.5 12S6 19 12 19c1.5 0 2.9-.3 4.1-.9" /></Svg>
);
export const IconKey = (p: IconProps) => (
  <Svg {...p}><circle cx="8" cy="15" r="4" /><path d="m11 12 9-9M16 7l3 3M19 4l2 2" /></Svg>
);
export const IconDownload = (p: IconProps) => (
  <Svg {...p}><path d="M12 3v12M7 10l5 5 5-5M4 19h16" /></Svg>
);
export const IconUpload = (p: IconProps) => (
  <Svg {...p}><path d="M12 15V3M7 8l5-5 5 5M4 19h16" /></Svg>
);
export const IconTrash = (p: IconProps) => (
  <Svg {...p}><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" /></Svg>
);
export const IconEdit = (p: IconProps) => (
  <Svg {...p}><path d="M4 20h4l10.5-10.5a2 2 0 0 0-2.8-2.8L5.2 17.2 4 20Z" /><path d="m13.5 6.5 4 4" /></Svg>
);
export const IconPlus = (p: IconProps) => (
  <Svg {...p}><path d="M12 5v14M5 12h14" /></Svg>
);
export const IconAlertTriangle = (p: IconProps) => (
  <Svg {...p}><path d="M10.3 4.3 2.8 17.5A2 2 0 0 0 4.5 20.5h15a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0Z" /><path d="M12 9.5v4.5M12 17h.01" /></Svg>
);
export const IconPrinter = (p: IconProps) => (
  <Svg {...p}><path d="M6 9V4h12v5M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><rect x="6" y="14" width="12" height="6" rx="1" /></Svg>
);
export const IconSort = (p: IconProps) => (
  <Svg {...p}><path d="M4 7h11M4 12h8M4 17h5M17 6v12m0 0-3-3m3 3 3-3" /></Svg>
);
export const IconBarChart = (p: IconProps) => (
  <Svg {...p}><path d="M4 20h16M7 20v-7M12 20V9M17 20v-4" /></Svg>
);
export const IconGlobe = (p: IconProps) => (
  <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></Svg>
);
export const IconMail = (p: IconProps) => (
  <Svg {...p}><rect x="3" y="5" width="18" height="14" rx="1.5" /><path d="m4 7 8 6 8-6" /></Svg>
);
export const IconPaperclip = (p: IconProps) => (
  <Svg {...p}><path d="m21.4 11.1-8.8 8.8a5 5 0 0 1-7.1-7.1l8.8-8.8a3.3 3.3 0 0 1 4.7 4.7l-8.8 8.8a1.7 1.7 0 0 1-2.4-2.4l8.1-8.1" /></Svg>
);
export const IconImage = (p: IconProps) => (
  <Svg {...p}><rect x="3" y="4" width="18" height="16" rx="1.5" /><circle cx="8.5" cy="9.5" r="1.5" /><path d="m21 15-5-5L5 20" /></Svg>
);
