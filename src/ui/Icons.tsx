import type { ReactNode } from 'react';
import type { ScenarioIconId } from '../engine/schema';

interface IconProps {
  size?: number;
  className?: string;
}

function Svg({ size = 20, className = '', children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className ? `sc-icon ${className}` : 'sc-icon'}
    >
      {children}
    </svg>
  );
}

export function IconBrand({ size = 26, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
      <rect x="2" y="4" width="24" height="20" rx="5" fill="#FFFFFF" fillOpacity="0.14" stroke="#FFFFFF" strokeWidth="1.7" />
      <rect x="5" y="7" width="18" height="4" rx="2" fill="#F43F5E" />
      <path d="M6.5 15.5h10M6.5 19.5h6.5" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" />
      <circle cx="19.5" cy="18.5" r="2.2" fill="#2DD4BF" />
    </svg>
  );
}

export const IconAlert = (p: IconProps) => (
  <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16.5h.01" /></Svg>
);
export const IconFolder = (p: IconProps) => (
  <Svg {...p}><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" /></Svg>
);
export const IconMedical = (p: IconProps) => (
  <Svg {...p}><rect x="3" y="3" width="18" height="18" rx="4" /><path d="M12 8v8M8 12h8" /></Svg>
);
export const IconInjury = (p: IconProps) => (
  <Svg {...p}><path d="M4 12h4l2.5-6 3 12 2.5-6H20" /></Svg>
);
export const IconPolice = (p: IconProps) => (
  <Svg {...p}><path d="M12 3 4 6.5V12c0 4.6 3.4 7.9 8 9 4.6-1.1 8-4.4 8-9V6.5L12 3Z" /><path d="M12 8v4M12 15.5h.01" /></Svg>
);
export const IconHate = (p: IconProps) => (
  <Svg {...p}><path d="M12 3 4 6.5V12c0 4.6 3.4 7.9 8 9 4.6-1.1 8-4.4 8-9V6.5L12 3Z" /><path d="M9.5 11.2a2.1 2.1 0 0 1 2.5.4 2.1 2.1 0 0 1 2.5-.4c.9.7.9 2.1 0 3L12 16.5l-2.5-2.3c-.9-.9-.9-2.3 0-3Z" /></Svg>
);
export const IconShelter = (p: IconProps) => (
  <Svg {...p}><path d="M3 11.5 12 4l9 7.5" /><path d="M5.5 10v9.5h13V10" /><path d="M10 19.5V14h4v5.5" /></Svg>
);
export const IconBridge = (p: IconProps) => (
  <Svg {...p}><path d="M4 15c2.5-4 5.5-6 8-6s5.5 2 8 6" /><path d="M3 15h18M8 15v-4M16 15v-4" /></Svg>
);
export const IconPhone = (p: IconProps) => (
  <Svg {...p}><path d="M21 16.5v3a2 2 0 0 1-2.2 2A19.2 19.2 0 0 1 2.5 5.2 2 2 0 0 1 4.5 3h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.6a2 2 0 0 1-.4 2.1L8.6 10.6a15.3 15.3 0 0 0 4.8 4.8l1.2-1.2a2 2 0 0 1 2.1-.4c.8.3 1.7.6 2.6.7A2 2 0 0 1 21 16.5Z" /></Svg>
);
export const IconArrowLeft = (p: IconProps) => (
  <Svg {...p} className={`rtl-flip ${p.className ?? ''}`.trim()}><path d="M19 12H5M11 6l-6 6 6 6" /></Svg>
);
export const IconChevronRight = (p: IconProps) => (
  <Svg {...p} className={`rtl-flip ${p.className ?? ''}`.trim()}><path d="m9 6 6 6-6 6" /></Svg>
);
export const IconLock = (p: IconProps) => (
  <Svg {...p}><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></Svg>
);
export const IconVolume = (p: IconProps) => (
  <Svg {...p}><path d="M11 5 6 9H3v6h3l5 4V5Z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /></Svg>
);
export const IconStop = (p: IconProps) => (
  <Svg {...p}><rect x="6" y="6" width="12" height="12" rx="2" /></Svg>
);
export const IconSun = (p: IconProps) => (
  <Svg {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></Svg>
);
export const IconShieldAlert = (p: IconProps) => (
  <Svg {...p}><path d="M12 3 4 6.5V12c0 4.6 3.4 7.9 8 9 4.6-1.1 8-4.4 8-9V6.5L12 3Z" /><path d="M12 8.5v4M12 15.5h.01" /></Svg>
);
export const IconShieldCheck = (p: IconProps) => (
  <Svg {...p}><path d="M12 3 4 6.5V12c0 4.6 3.4 7.9 8 9 4.6-1.1 8-4.4 8-9V6.5L12 3Z" /><path d="m9 12.2 2 2 4-4.2" /></Svg>
);
export const IconCloudCheck = (p: IconProps) => (
  <Svg {...p}><path d="M6.5 18h11a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.7 8.4 3.8 3.8 0 0 0 6.5 18Z" /><path d="m9.5 13.3 1.8 1.8 3.4-3.6" /></Svg>
);
export const IconScreenOn = (p: IconProps) => (
  <Svg {...p}><rect x="6" y="2.5" width="12" height="19" rx="2.5" /><path d="M10.5 18h3M12 7v4M10 9h4" /></Svg>
);
export const IconInfo = (p: IconProps) => (
  <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="M12 16v-4M12 8h.01" /></Svg>
);
export const IconCheckCircle = (p: IconProps) => (
  <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="m8.5 12.5 2.3 2.3 4.7-5.1" /></Svg>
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
  <Svg {...p}><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></Svg>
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

export const IconSearch = (p: IconProps) => (
  <Svg {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></Svg>
);
export const IconMail = (p: IconProps) => (
  <Svg {...p}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></Svg>
);

export const IconPaperclip = (p: IconProps) => (
  <Svg {...p}><path d="m21.4 11.1-8.8 8.8a5 5 0 0 1-7.1-7.1l8.8-8.8a3.3 3.3 0 0 1 4.7 4.7l-8.8 8.8a1.7 1.7 0 0 1-2.4-2.4l8.1-8.1" /></Svg>
);
export const IconImage = (p: IconProps) => (
  <Svg {...p}><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8.5" cy="9.5" r="1.5" /><path d="m21 15-5-5L5 20" /></Svg>
);

export function ScenarioIcon({ id, size = 24 }: { id: ScenarioIconId; size?: number }) {
  if (id === 'medical') return <IconMedical size={size} />;
  if (id === 'injury') return <IconInjury size={size} />;
  if (id === 'police') return <IconPolice size={size} />;
  if (id === 'hate') return <IconHate size={size} />;
  if (id === 'shelter') return <IconShelter size={size} />;
  if (id === 'docs') return <IconFileText size={size} />;
  return <IconBridge size={size} />;
}
