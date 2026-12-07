// Clean inline SVG icons — no emojis as icons anywhere in the UI.
import type { ReactNode } from "react";

type P = { size?: number; className?: string };
function base(size: number, className: string | undefined, children: ReactNode, filled = false) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"}
      stroke={filled ? "none" : "currentColor"} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
      className={className} aria-hidden="true">{children}</svg>
  );
}
/** NexMark — the original NexLume logo, inline SVG (no image file):
 *  two vertical pillars + diagonal beam, violet gradient, cyan centre dot. */
export const NexMark = ({ size = 28, className }: P) => (
  <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="nexmark-g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#a78bfa" />
        <stop offset="0.55" stopColor="#8b5cf6" />
        <stop offset="1" stopColor="#6d28d9" />
      </linearGradient>
    </defs>
    <rect x="9" y="9" width="7" height="30" rx="3.5" fill="url(#nexmark-g)" />
    <rect x="32" y="9" width="7" height="30" rx="3.5" fill="url(#nexmark-g)" />
    <line x1="12.5" y1="15.5" x2="35.5" y2="32.5" stroke="url(#nexmark-g)" strokeWidth="6.5" strokeLinecap="round" />
    <circle cx="24" cy="24" r="2.6" fill="#22d3ee" />
  </svg>
);

export const ClockIcon = ({ size = 18, className }: P) => base(size, className, <><circle cx="12" cy="12" r="9" /><polyline points="12 7 12 12 15.5 14" /></>);
export const TrophyIcon = ({ size = 18, className }: P) => base(size, className, <><path d="M8 21h8" /><path d="M12 17v4" /><path d="M7 4h10v6a5 5 0 0 1-10 0z" /><path d="M7 6H4a2 2 0 0 0 2 4h1" /><path d="M17 6h3a2 2 0 0 1-2 4h-1" /></>);
export const BotIcon = ({ size = 18, className }: P) => base(size, className, <><rect x="5" y="8" width="14" height="11" rx="2" /><path d="M12 8V4" /><circle cx="12" cy="4" r="1.2" fill="currentColor" stroke="none" /><circle cx="9" cy="13" r="1.1" fill="currentColor" stroke="none" /><circle cx="15" cy="13" r="1.1" fill="currentColor" stroke="none" /><line x1="9" y1="16" x2="15" y2="16" /></>);
export const SearchIcon = ({ size = 18, className }: P) => base(size, className, <><circle cx="11" cy="11" r="7" /><line x1="21" y1="21" x2="16.5" y2="16.5" /></>);
export const MenuIcon = ({ size = 18, className }: P) => base(size, className, <><line x1="4" y1="6" x2="20" y2="6" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="18" x2="20" y2="18" /></>);
export const ChevronRightIcon = ({ size = 18, className }: P) => base(size, className, <><polyline points="9 5 16 12 9 19" /></>);
export const StarIcon = ({ size = 18, className }: P) => base(size, className, <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z" />);
export const FlameIcon = ({ size = 18, className }: P) => base(size, className, <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />);
export const StarFilled = ({ size = 18, className }: P) => base(size, className, <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z" />, true);
export const DiceIcon = ({ size = 18, className }: P) => base(size, className, <><rect x="3" y="3" width="18" height="18" rx="4" /><circle cx="8.5" cy="8.5" r="1.4" fill="currentColor" stroke="none" /><circle cx="15.5" cy="15.5" r="1.4" fill="currentColor" stroke="none" /><circle cx="15.5" cy="8.5" r="1.4" fill="currentColor" stroke="none" /><circle cx="8.5" cy="15.5" r="1.4" fill="currentColor" stroke="none" /></>);
export const CompassIcon = ({ size = 18, className }: P) => base(size, className, <><circle cx="12" cy="12" r="9" /><polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5" /></>);
export const GridIcon = ({ size = 18, className }: P) => base(size, className, <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>);
export const TrendIcon = ({ size = 18, className }: P) => base(size, className, <><polyline points="3 17 9 11 13 15 21 7" /><polyline points="15 7 21 7 21 13" /></>);
export const BookmarkIcon = ({ size = 18, className }: P) => base(size, className, <path d="M6 3h12v18l-6-4.5L6 21z" />);
export const UserIcon = ({ size = 18, className }: P) => base(size, className, <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5" /></>);
export const ChatIcon = ({ size = 18, className }: P) => base(size, className, <><path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5z" /></>);
export const LockIcon = ({ size = 18, className }: P) => base(size, className, <><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>);
export const HomeIcon = ({ size = 18, className }: P) => base(size, className, <><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10" /></>);
export const SparkleIcon = ({ size = 18, className }: P) => base(size, className, <path d="M12 2l2.2 6.2L21 10l-6.8 1.8L12 18l-2.2-6.2L3 10l6.8-1.8z" />);
export const SunIcon = ({ size = 18, className }: P) => base(size, className, <><circle cx="12" cy="12" r="4" /><line x1="12" y1="2" x2="12" y2="4" /><line x1="12" y1="20" x2="12" y2="22" /><line x1="2" y1="12" x2="4" y2="12" /><line x1="20" y1="12" x2="22" y2="12" /><line x1="4.9" y1="4.9" x2="6.3" y2="6.3" /><line x1="17.7" y1="17.7" x2="19.1" y2="19.1" /><line x1="4.9" y1="19.1" x2="6.3" y2="17.7" /><line x1="17.7" y1="6.3" x2="19.1" y2="4.9" /></>);
export const MoonIcon = ({ size = 18, className }: P) => base(size, className, <path d="M20 13.5A8.5 8.5 0 0 1 10.5 4 8.5 8.5 0 1 0 20 13.5z" />);
export const ExternalIcon = ({ size = 16, className }: P) => base(size, className, <><path d="M14 4h6v6" /><path d="M20 4L10 14" /><path d="M19 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h6" /></>);
export const XIcon = ({ size = 18, className }: P) => base(size, className, <><line x1="5" y1="5" x2="19" y2="19" /><line x1="19" y1="5" x2="5" y2="19" /></>);
export const SendIcon = ({ size = 18, className }: P) => base(size, className, <><path d="M22 2L11 13" /><path d="M22 2l-7 20-4-9-9-4z" /></>);
export const ArrowUpIcon = ({ size = 18, className }: P) => base(size, className, <><line x1="12" y1="19" x2="12" y2="5" /><polyline points="5 12 12 5 19 12" /></>);
export const PlayIcon = ({ size = 18, className }: P) => base(size, className, <polygon points="6 3 20 12 6 21" />, true);
export const BookIcon = ({ size = 18, className }: P) => base(size, className, <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5z" /><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5" /></>);
export const FilmIcon = ({ size = 18, className }: P) => base(size, className, <><rect x="2" y="4" width="20" height="16" rx="2" /><line x1="7" y1="4" x2="7" y2="20" /><line x1="17" y1="4" x2="17" y2="20" /><line x1="2" y1="9" x2="7" y2="9" /><line x1="2" y1="15" x2="7" y2="15" /><line x1="17" y1="9" x2="22" y2="9" /><line x1="17" y1="15" x2="22" y2="15" /></>);
export const MusicIcon = ({ size = 18, className }: P) => base(size, className, <><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></>);
export const GameIcon = ({ size = 18, className }: P) => base(size, className, <><rect x="2" y="7" width="20" height="11" rx="5" /><line x1="7" y1="11" x2="7" y2="15" /><line x1="5" y1="13" x2="9" y2="13" /><circle cx="16" cy="11.5" r="1" fill="currentColor" stroke="none" /><circle cx="18.5" cy="14" r="1" fill="currentColor" stroke="none" /></>);
export const NewsIcon = ({ size = 18, className }: P) => base(size, className, <><path d="M4 4h13v16H6a2 2 0 0 1-2-2z" /><path d="M17 8h3v9a2 2 0 0 1-2 2" /><line x1="8" y1="8" x2="13" y2="8" /><line x1="8" y1="12" x2="13" y2="12" /></>);
export const CodeIcon = ({ size = 18, className }: P) => base(size, className, <><polyline points="8 6 3 12 8 18" /><polyline points="16 6 21 12 16 18" /></>);
export const GradIcon = ({ size = 18, className }: P) => base(size, className, <><path d="M2 9l10-5 10 5-10 5z" /><path d="M6 11.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-4.5" /><line x1="22" y1="9" x2="22" y2="15" /></>);
export const GlobeIcon = ({ size = 18, className }: P) => base(size, className, <><circle cx="12" cy="12" r="9" /><line x1="3" y1="12" x2="21" y2="12" /><path d="M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" /></>);
export const TrashIcon = ({ size = 16, className }: P) => base(size, className, <><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /></>);
export const GiftIcon = ({ size = 18, className }: P) => base(size, className, <><rect x="3" y="8" width="18" height="4" rx="1" /><path d="M12 8v13" /><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" /><path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5" /></>);
export const FlagIcon = ({ size = 18, className }: P) => base(size, className, <><path d="M5 21V4" /><path d="M5 4h13l-2.5 4L18 12H5" /></>);
export const TagIcon = ({ size = 18, className }: P) => base(size, className, <><path d="M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z" /><circle cx="7.5" cy="7.5" r="1.2" fill="currentColor" stroke="none" /></>);
export const PanelsIcon = ({ size = 18, className }: P) => base(size, className, <><rect x="3" y="4" width="5" height="16" rx="1" /><rect x="10" y="4" width="5" height="16" rx="1" /><rect x="17" y="4" width="4" height="16" rx="1" /></>);
export const BagIcon = ({ size = 18, className }: P) => base(size, className, <><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" /><line x1="3" y1="6" x2="21" y2="6" /><path d="M16 10a4 4 0 0 1-8 0" /></>);
export const ClocheIcon = ({ size = 18, className }: P) => base(size, className, <><path d="M3 18h18" /><path d="M5 18a7 7 0 0 1 14 0" /><path d="M12 11V9" /><circle cx="12" cy="8" r="1" fill="currentColor" stroke="none" /></>);
export const BriefcaseIcon = ({ size = 18, className }: P) => base(size, className, <><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" /></>);
export const ImageIcon = ({ size = 18, className }: P) => base(size, className, <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="M21 15l-3.1-3.1a2 2 0 0 0-2.8 0L6 21" /></>);
export const DownloadIcon = ({ size = 18, className }: P) => base(size, className, <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></>);
export const WrenchIcon = ({ size = 18, className }: P) => base(size, className, <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />);
