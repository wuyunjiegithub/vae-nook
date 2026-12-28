import React, { useEffect, useMemo } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Database,
  Disc3,
  Headphones,
  HelpCircle,
  Pause,
  Play,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { ArchiveExplorer } from './components/ArchiveExplorer';
import { ArticleReaderModal } from './components/ArticleReaderModal';
import { BookstoreGuideModal } from './components/BookstoreGuideModal';
import { CoverImage } from './components/CoverImage';
import { GromitInteractPanel } from './components/GromitInteractPanel';
import { HologramAlbumPanel } from './components/HologramAlbumPanel';
import { NowPlayingPanel } from './components/NowPlayingPanel';
import { formatClockHour, WorldControlBar } from './components/WorldControlBar';
import { ARTICLES } from './data/articles';
import { SONGS, SONG_MAP } from './data/songs';
import { BookstoreScene } from './scene/BookstoreScene';
import { useNookStore } from './store/useNookStore';
import { resolveSongCover } from './utils/coverArt';

const SEASON_LABELS = { spring: '春·樱', summer: '夏·萤', autumn: '秋·枫', winter: '冬·雪' };
const SEASON_AMBIENT_HINTS = {
  spring: '春风风铃',
  summer: '夏夜微风',
  autumn: '秋夜细雨',
  winter: '冬雪炉火',
};
const WEATHER_LABELS = { clear: '晴朗', rain: '下雨', snow: '下雪' };

export function App() {
  const tickPlayback = useNookStore((s) => s.tickPlayback);
  const currentSongId = useNookStore((s) => s.currentSongId);
  const isPlaying = useNookStore((s) => s.isPlaying);
  const togglePlay = useNookStore((s) => s.togglePlay);
  const timeOfDay = useNookStore((s) => s.timeOfDay);
  const season = useNookStore((s) => s.season);
  const weather = useNookStore((s) => s.weather);
  const viewSpace = useNookStore((s) => s.viewSpace);
  const setViewSpace = useNookStore((s) => s.setViewSpace);
  const keeperState = useNookStore((s) => s.keeperState);
  const keeperMessage = useNookStore((s) => s.keeperMessage);

  const archiveDrawerOpen = useNookStore((s) => s.archiveDrawerOpen);
  const setArchiveDrawerOpen = useNookStore((s) => s.setArchiveDrawerOpen);
  const playerExpanded = useNookStore((s) => s.playerExpanded);
  const setPlayerExpanded = useNookStore((s) => s.setPlayerExpanded);
  const gromitPanelOpen = useNookStore((s) => s.gromitPanelOpen);
  const setGromitPanelOpen = useNookStore((s) => s.setGromitPanelOpen);
  const seasonAmbientEnabled = useNookStore((s) => s.seasonAmbientEnabled);
  const toggleSeasonAmbient = useNookStore((s) => s.toggleSeasonAmbient);
  const guideModalOpen = useNookStore((s) => s.guideModalOpen);
  const setGuideModalOpen = useNookStore((s) => s.setGuideModalOpen);
  const interactionToast = useNookStore((s) => s.interactionToast);
  const interactionToastSeq = useNookStore((s) => s.interactionToastSeq);
  const showInteractionToast = useNookStore((s) => s.showInteractionToast);

  useEffect(() => {
    if (!interactionToast) return;
    const timer = window.setTimeout(() => showInteractionToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [interactionToast, interactionToastSeq, showInteractionToast]);

  const isKeeperBusy =
    keeperState === 'walking_to_cd' ||
    keeperState === 'picking_cd' ||
    keeperState === 'carrying_cd' ||
    keeperState === 'loading_cd' ||
    keeperState === 'brewing_coffee';

  const currentSong = SONG_MAP[currentSongId] ?? SONGS[0];
  const coverDesc = useMemo(() => resolveSongCover(currentSong), [currentSong]);

  useEffect(() => {
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const delta = (now - last) / 1000;
      last = now;
      tickPlayback(delta);
    }, 150);
    return () => window.clearInterval(timer);
  }, [tickPlayback]);

  // Global keyboard shortcuts: Esc closes active overlay cleanly; Space toggles play/pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLInputElement | null;
      const isTextInput =
        (target?.tagName === 'INPUT' && target.type !== 'range') ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;

      if (e.key === 'Escape') {
        const st = useNookStore.getState();
        if (st.guideModalOpen) st.setGuideModalOpen(false);
        else if (st.activeArticleId) st.openArticle(null);
        else if (st.archiveDrawerOpen) st.setArchiveDrawerOpen(false);
        else if (st.selectedHologramAlbumId) st.setSelectedHologramAlbumId(null);
        else if (st.gromitPanelOpen) st.setGromitPanelOpen(false);
        else if (st.worldPanelOpen) st.setWorldPanelOpen(false);
        return;
      }

      if (isTextInput) return;
      if (e.code === 'Space' && target?.tagName !== 'BUTTON') {
        e.preventDefault();
        useNookStore.getState().togglePlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const subtitleText =
    viewSpace === 'floor1'
      ? '一楼漫步 · 左键环视 / 右键平移 / 滚轮缩放 · 点击吧台、歌词屏与彩蛋互动'
      : viewSpace === 'floor2'
        ? '二楼藏书阁 · 左键环视 / 右键平移 / 滚轮凑近书架 · 点击随笔阅读全文'
        : viewSpace === 'follow_keeper'
          ? '跟随书店小店长 · 点选任意歌曲观看全自动取碟、端碟与唱机放盘演出'
          : viewSpace === 'follow_gromit'
            ? '跟随格洛米小柯基 · 看它在深夜书店自由溜达、追弹球、找店长散步'
            : viewSpace === 'dollhouse'
            ? '微缩剖切全景 · 360° 俯瞰独栋深夜书店双层空间与店长日常'
            : '音乐、随笔与午夜栖息地 · 拖动 360° 环视独栋书店与四季街景';

  return (
    <div className="h-screen w-screen overflow-hidden bg-[#070b14] text-amber-50 relative">
      {/* Full-Viewport 3D 《深夜书店 · Vae Nook》 World */}
      <div className="absolute inset-0 z-0">
        <BookstoreScene />
      </div>

      {/* Top Floating Navigation & Status HUD */}
      <header className="fixed top-4 left-4 right-4 z-20 pointer-events-none flex items-start justify-between gap-3">
        {/* Brand + Live Atmosphere Pill (Quiet, Poetic Literary Identity) */}
        <div className="pointer-events-auto glass-panel rounded-2xl px-4 py-2.5 flex items-center gap-3.5 min-w-0">
          {/* Bespoke Minimalist Crescent-Moon & Open-Book SVG Emblem */}
          <div className="w-10 h-10 rounded-xl bg-[#1b1922]/90 border border-amber-200/30 flex items-center justify-center shadow-[0_0_24px_rgba(240,205,140,0.16)] shrink-0">
            <svg viewBox="0 0 40 40" className="w-7 h-7" fill="none">
              <circle cx="20" cy="20" r="17.5" stroke="#edd2a1" strokeOpacity="0.35" strokeWidth="1" />
              <path
                d="M22.5 9.5a6 6 0 1 0 5.5 8.5A4.8 4.8 0 0 1 22.5 9.5Z"
                stroke="#f5ddb0"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="25.5" cy="11.5" r="0.9" fill="#f5ddb0" />
              <path
                d="M20 27.2C17.4 25.1 13.8 24.8 10.6 26.2M20 27.2C22.6 25.1 26.2 24.8 29.4 26.2"
                stroke="#f5ddb0"
                strokeWidth="1.45"
                strokeLinecap="round"
              />
              <path
                d="M20 29.8C17.6 28.2 14.3 28 11.6 29.2M20 29.8C22.4 28.2 25.7 28 28.4 29.2"
                stroke="#edd2a1"
                strokeOpacity="0.55"
                strokeWidth="1.1"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-base md:text-lg font-serif font-medium tracking-[0.22em] text-amber-50">
                深夜书店
              </h1>
              <span className="text-[10px] tracking-[0.18em] text-amber-200/65 uppercase hidden sm:inline">
                VAE NOOK
              </span>
              <span className="hidden md:inline-flex px-2 py-0.5 rounded-full text-[10px] font-normal bg-amber-200/10 text-amber-100/80 border border-amber-200/20">
                {formatClockHour(timeOfDay)} · {SEASON_LABELS[season]} · {WEATHER_LABELS[weather]}
              </span>
            </div>
            <p className="text-[11px] text-amber-100/55 font-serif tracking-wide">
              {subtitleText}
            </p>
          </div>
        </div>

        {/* Right Quick Action Pills */}
        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          <button
            onClick={() => {
              if (!gromitPanelOpen) {
                setViewSpace('follow_gromit');
                setGromitPanelOpen(true);
              } else {
                setGromitPanelOpen(false);
              }
            }}
            className={`glass-panel px-3 py-2.5 rounded-2xl text-xs font-medium whitespace-nowrap flex items-center gap-1.5 transition-all ${
              gromitPanelOpen
                ? 'border-pink-300/70 text-pink-100 shadow-[0_0_24px_rgba(244,114,182,0.22)]'
                : 'text-amber-50 hover:border-amber-300/45'
            }`}
          >
            <span>🐾</span>
            <span className="hidden sm:inline">逗格洛米</span>
          </button>

          <button
            onClick={() => setArchiveDrawerOpen(!archiveDrawerOpen)}
            className={`glass-panel px-3.5 py-2.5 rounded-2xl text-xs font-medium whitespace-nowrap flex items-center gap-2 transition-all ${
              archiveDrawerOpen
                ? 'border-amber-300/70 text-amber-200 shadow-[0_0_24px_rgba(245,184,85,0.25)]'
                : 'text-amber-50 hover:border-amber-300/45'
            }`}
          >
            <Database className="w-4 h-4 text-amber-300 shrink-0" />
            <span>
              档案数据库（{SONGS.length}歌 / {ARTICLES.length}文）
            </span>
          </button>

          <button
            onClick={() => setPlayerExpanded(!playerExpanded)}
            className="glass-panel px-3 py-2.5 rounded-2xl text-xs font-medium whitespace-nowrap flex items-center gap-2 text-amber-50 hover:border-amber-300/45 transition-all"
          >
            <Disc3 className={`w-4 h-4 text-amber-300 ${isPlaying ? 'animate-spin-cd' : ''}`} />
            <span className="hidden md:inline max-w-[110px] truncate">{currentSong.title}</span>
            {playerExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={() => setGuideModalOpen(!guideModalOpen)}
            className={`glass-panel p-2.5 rounded-2xl text-xs transition-all ${
              guideModalOpen
                ? 'border-amber-300/70 text-amber-200'
                : 'text-amber-100/80 hover:text-amber-50 hover:border-amber-300/45'
            }`}
            aria-label="深夜书店彩蛋指南"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Click-Only Interaction Feedback Toast (never appears on hover; auto-fades after 2.6s!) */}
      {interactionToast && (
        <div
          key={interactionToastSeq}
          className="fixed top-20 left-1/2 -translate-x-1/2 z-40 pointer-events-none glass-panel rounded-full px-4 py-1.5 border border-amber-300/45 shadow-xl text-xs text-amber-50 whitespace-nowrap"
        >
          {interactionToast}
        </div>
      )}

      {/* Live Autonomous Storekeeper Action Banner (Shown when browsing Archive or viewing outside Follow-Cam) */}
      {isKeeperBusy && !interactionToast && (archiveDrawerOpen || viewSpace !== 'follow_keeper') && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-40 glass-panel rounded-full px-4 py-2 border border-amber-300/45 shadow-xl flex items-center gap-3 text-xs text-amber-50">
          <span className="inline-block w-2 h-2 rounded-full bg-amber-300 animate-ping shrink-0" />
          <span className="whitespace-nowrap">☕ 小店长：{keeperMessage}</span>
          <button
            onClick={() => {
              setArchiveDrawerOpen(false);
              setViewSpace('follow_keeper');
            }}
            className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-semibold hover:bg-amber-300 transition-colors shrink-0"
          >
            跟随观看
          </button>
        </div>
      )}

      {/* Right Floating Now Playing & Synced Lyrics Panel (Collapsible!) */}
      {playerExpanded ? (
        <div className="fixed top-20 right-4 bottom-4 w-[350px] max-w-[calc(100vw-2rem)] z-20">
          <NowPlayingPanel />
        </div>
      ) : (
        <div className="fixed bottom-4 right-4 z-20 flex items-center gap-2">
          <button
            onClick={toggleSeasonAmbient}
            className={`glass-panel rounded-2xl px-3 py-2.5 text-xs font-medium whitespace-nowrap flex items-center gap-1.5 transition-all ${
              seasonAmbientEnabled
                ? 'border-emerald-300/65 text-emerald-100 shadow-[0_0_20px_rgba(52,211,153,0.22)]'
                : 'text-amber-100/80 hover:text-amber-50 hover:border-amber-300/45'
            }`}
          >
            {seasonAmbientEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-emerald-300 animate-pulse" />
            ) : (
              <Headphones className="w-3.5 h-3.5 text-amber-300" />
            )}
            <span className="hidden sm:inline">
              {seasonAmbientEnabled ? SEASON_AMBIENT_HINTS[season] : '氛围声'}
            </span>
          </button>

          <div className="glass-panel rounded-2xl p-2 pr-3 flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full overflow-hidden border border-amber-300/40 shrink-0">
              <CoverImage descriptor={coverDesc} alt={currentSong.title} className="w-full h-full" />
            </div>
            <div className="min-w-0 max-w-[135px]">
              <div className="text-xs font-medium text-amber-50 truncate">{currentSong.title}</div>
              <div className="text-[10px] text-amber-200/65 truncate">
                {currentSong.albumTitle ? `《${currentSong.albumTitle}》` : '独立单曲'}
              </div>
            </div>
            <button
              onClick={togglePlay}
              className="w-8 h-8 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shrink-0"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current ml-0.5" />}
            </button>
          </div>
        </div>
      )}

      {/* Bottom-Left Camera Presets & Time/Season/Weather Controls */}
      <WorldControlBar />

      {/* Top-Level Interactive Gromit Companion Dock */}
      <GromitInteractPanel />

      {/* Bookstore Easter-Egg & Shortcuts Guide Modal */}
      <BookstoreGuideModal />

      {/* Slide-Over Full Archive Drawer (All 10 Albums/EP, 130 Songs, 8 Essays) */}
      {archiveDrawerOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 md:p-8"
          onClick={() => setArchiveDrawerOpen(false)}
        >
          <div
            className="w-full max-w-5xl h-[86vh] relative flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-2 px-1">
              <div className="flex items-center gap-2 text-xs text-amber-200/90">
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>点击任意歌曲，书店小店长会自动走向 CD 专柜取下对应封面唱片并放上唱机播放</span>
              </div>
              <button
                onClick={() => setArchiveDrawerOpen(false)}
                className="glass-panel px-3 py-1.5 rounded-xl text-xs text-amber-100 hover:border-amber-300/50 flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" />
                返回 3D 场景
              </button>
            </div>
            <div className="flex-1 min-h-0">
              <ArchiveExplorer />
            </div>
          </div>
        </div>
      )}

      {/* Sci-Fi Holographic Single Tracklist Overlay (Triggered by clicking 3D CD Wall albums) */}
      <HologramAlbumPanel />

      {/* Article Reader Modal (Triggered from 3D Loft Bookshelf OR Archive Drawer!) */}
      <ArticleReaderModal />
    </div>
  );
}

export default App;
