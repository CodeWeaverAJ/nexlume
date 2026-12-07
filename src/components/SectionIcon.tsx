// One icon per section, used everywhere a section is listed — homepage
// categories grid, /categories, category pages, the phone menu and the
// Discover "Roll in a section" cards. Before this, most sections shared
// the same book icon, which looked unfinished. The two reading families
// share intentionally (books + novels = book; manga + manhwa + manhua =
// comic panels), everything else has its own fitting glyph.
import {
  BotIcon, FilmIcon, MusicIcon, PlayIcon, BookIcon, PanelsIcon,
  GameIcon, GridIcon, NewsIcon, GradIcon, BagIcon, TrophyIcon,
  ClocheIcon, GlobeIcon, BriefcaseIcon, ImageIcon, DownloadIcon,
  LockIcon, CodeIcon, CompassIcon, SparkleIcon, WrenchIcon,
} from "./Icons";

const SECTION_ICONS: Record<string, (size: number) => React.ReactNode> = {
  ai: (s) => <BotIcon size={s} />,
  movies: (s) => <FilmIcon size={s} />,
  music: (s) => <MusicIcon size={s} />,
  anime: (s) => <PlayIcon size={s} />,
  books: (s) => <BookIcon size={s} />,
  novels: (s) => <BookIcon size={s} />,
  manga: (s) => <PanelsIcon size={s} />,
  manhwa: (s) => <PanelsIcon size={s} />,
  manhua: (s) => <PanelsIcon size={s} />,
  games: (s) => <GameIcon size={s} />,
  software: (s) => <GridIcon size={s} />,
  news: (s) => <NewsIcon size={s} />,
  learn: (s) => <GradIcon size={s} />,
  shopping: (s) => <BagIcon size={s} />,
  sports: (s) => <TrophyIcon size={s} />,
  food: (s) => <ClocheIcon size={s} />,
  travel: (s) => <GlobeIcon size={s} />,
  jobs: (s) => <BriefcaseIcon size={s} />,
  images: (s) => <ImageIcon size={s} />,
  downloads: (s) => <DownloadIcon size={s} />,
  adult: (s) => <LockIcon size={s} />,
  coding: (s) => <CodeIcon size={s} />,
  repos: (s) => <CodeIcon size={s} />,
  design: (s) => <SparkleIcon size={s} />,
  productivity: (s) => <BriefcaseIcon size={s} />,
  tools: (s) => <WrenchIcon size={s} />,
  // Parent groups (group icons are the values of SectionGroup.icon).
  "learn-build": (s) => <GradIcon size={s} />,
  reading: (s) => <BookIcon size={s} />,
  comics: (s) => <PanelsIcon size={s} />,
  "watch-listen": (s) => <FilmIcon size={s} />,
  play: (s) => <GameIcon size={s} />,
  everyday: (s) => <CompassIcon size={s} />,
};

export function SectionIcon({ id, size = 20 }: { id: string; size?: number }) {
  const render = SECTION_ICONS[id] ?? ((s: number) => <CompassIcon size={s} />);
  return <>{render(size)}</>;
}
