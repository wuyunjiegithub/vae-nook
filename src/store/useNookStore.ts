import { create } from 'zustand';
import { SONGS, SONG_MAP } from '../data/songs';
import {
  CameraPreset,
  CompassDir,
  GromitActionType,
  KeeperState,
  LyricLine,
  PlaybackMode,
  SeasonType,
  Song,
  SongSortMode,
  ViewSpace,
  WeatherType,
} from '../types/archive';
import { soundEngine } from '../utils/soundEngine';

export const SEASON_SONGS: Record<
  SeasonType,
  { songId: string; title: string; shortLabel: string; greeting: string }
> = {
  spring: {
    songId: 'single-qihaogongyuan',
    title: '七号公园',
    shortLabel: '春 · 七号公园',
    greeting: '🌸 初春落樱 · 小店长为你取来《七号公园》',
  },
  summer: {
    songId: 'single-1373681407',
    title: '我乐意',
    shortLabel: '夏 · 我乐意',
    greeting: '🌿 盛夏晴风 · 小店长为你取来《我乐意》',
  },
  autumn: {
    songId: 'xunbaoyouxi-08-1410130714',
    title: '如约而至',
    shortLabel: '秋 · 如约而至',
    greeting: '🍁 深秋枫雨 · 小店长为你取来《如约而至》',
  },
  winter: {
    songId: 'sugelameiyoudi-10-964698861',
    title: '千百度',
    shortLabel: '冬 · 千百度',
    greeting: '❄️ 瑞雪寻灯 · 小店长为你取来《千百度》',
  },
};

export const GROMIT_SONG_ID = 'zidingyi-09-1071359781'; // 《有何不可》

const GROMIT_LINES: Record<Exclude<GromitActionType, 'idle'>, string[]> = {
  pet: [
    '“如果有时不那么开心，我愿意将格洛米借给你～”',
    '“汪呜～呼噜呼噜，最喜欢被挠耳朵后面啦！”',
    '“尾巴摇成小风扇！今晚也陪你在书店听歌呀～”',
  ],
  treat: [
    '“咔嚓咔嚓！焦糖骨头小饼干好好吃，谢谢投喂～汪！”',
    '“埋头炫饼干中！吃完更有力气陪小店长看店啦！”',
    '“汪！再奖励一块的话，我把最暖的沙发垫让给你～”',
  ],
  play: [
    '“原地转圈接球成功！再来一回合嘛～汪汪！”',
    '“蹦蹦跳跳！书店地毯软乎乎的，追小球最开心啦！”',
    '“看我的柯基闪电旋转！接住啦～”',
  ],
  sing: [
    '“汪♪ 这是许嵩写给我的《有何不可》，一起来听吧！”',
    '“跟着旋律点点头～如果有时不那么开心，有格洛米陪你！”',
  ],
};

export function parseCustomLrc(lrcContent: string): LyricLine[] {
  const lines: LyricLine[] = [];
  const regex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\](.*)/;
  for (const raw of lrcContent.split(/\r?\n/)) {
    const match = raw.match(regex);
    if (!match) continue;
    const min = Number(match[1]);
    const sec = Number(match[2]);
    const msStr = (match[3] || '0').padEnd(3, '0').slice(0, 3);
    const time = Math.round((min * 60 + sec + Number(msStr) / 1000) * 100) / 100;
    const text = match[4].trim();
    if (text) lines.push({ time, text });
  }
  if (lines.length > 0) return lines.sort((a, b) => a.time - b.time);

  // Fallback for plain text lyrics without timestamps
  const plainLines = lrcContent
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  return plainLines.map((text, idx) => ({ time: idx * 6, text }));
}

interface NookState {
  // Archive navigation
  activeTab: 'music' | 'articles' | 'news';
  selectedAlbumFilter: string; // 'all' | 'singles' | album.id
  songSortMode: SongSortMode;
  searchQuery: string;
  activeArticleId: string | null;

  // Music playback
  currentSongId: string;
  isPlaying: boolean;
  currentTime: number;
  playbackMode: PlaybackMode;
  previewDuration: number;
  localAudioMap: Record<string, { url: string; fileName: string }>;
  customLyricsMap: Record<string, LyricLine[]>;

  // Ambient soundscape
  rainAudioEnabled: boolean;
  lofiAudioEnabled: boolean;
  seasonAmbientEnabled: boolean;

  // World & 3D settings
  timeOfDay: number; // 0..24
  autoTimeCycle: boolean;
  season: SeasonType;
  weather: WeatherType;
  windStrength: number; // 0..1
  viewSpace: ViewSpace;
  compassDir: CompassDir;
  cameraPreset: CameraPreset;
  cutawayMode: 'auto' | 'open' | 'closed';
  tableLampsOn: boolean;
  coffeeBrewingUntil: number;
  gromitHappyUntil: number;
  gromitPanelOpen: boolean;
  gromitAction: GromitActionType;
  gromitActionSeq: number;
  gromitActionUntil: number;
  gromitMood: number; // 1..5 affection hearts
  gromitSpeech: string;
  gromitInteractCount: number;
  gromitFreeRoam: boolean;
  gromitCallHomeSeq: number;
  gromitStatusText: string;

  // Autonomous Storekeeper state
  keeperState: KeeperState;
  keeperMessage: string;
  keeperOrderSeq: number;
  keeperOrderSongId: string | null;
  keeperCoffeeSeq: number;
  keeperWaveUntil: number;

  // UI overlays for 3D Stage
  selectedHologramAlbumId: string | null;
  archiveDrawerOpen: boolean;
  playerExpanded: boolean;
  worldPanelOpen: boolean;
  guideModalOpen: boolean;
  interactionToast: string | null;
  interactionToastSeq: number;

  // Actions
  setActiveTab: (tab: 'music' | 'articles' | 'news') => void;
  setSelectedAlbumFilter: (filter: string) => void;
  setSongSortMode: (mode: SongSortMode) => void;
  setSearchQuery: (q: string) => void;
  openArticle: (articleId: string | null) => void;

  selectSong: (songId: string, autoPlay?: boolean, preferredMode?: PlaybackMode) => void;
  togglePlay: () => void;
  setPlaybackMode: (mode: PlaybackMode) => void;
  seekTo: (seconds: number) => void;
  tickPlayback: (deltaSec: number) => void;
  playNextSong: () => void;
  playPrevSong: () => void;
  mountLocalAudio: (songId: string, file: File) => void;
  importCustomLyrics: (songId: string, file: File) => Promise<void>;

  toggleRainAudio: () => void;
  toggleLofiAudio: () => void;
  toggleSeasonAmbient: () => void;

  // World setters
  setTimeOfDay: (hour: number) => void;
  toggleAutoTimeCycle: () => void;
  setSeason: (season: SeasonType) => void;
  setWeather: (weather: WeatherType) => void;
  setWindStrength: (wind: number) => void;
  setViewSpace: (space: ViewSpace, dir?: CompassDir) => void;
  setCompassDir: (dir: CompassDir) => void;
  setCameraPreset: (preset: CameraPreset) => void;
  setCutawayMode: (mode: 'auto' | 'open' | 'closed') => void;
  toggleTableLamps: () => void;
  triggerCoffeeBrew: () => void;
  petGromit: () => void;
  interactGromit: (action: Exclude<GromitActionType, 'idle'>) => void;
  setGromitPanelOpen: (open: boolean) => void;
  toggleGromitFreeRoam: () => void;
  callGromitHome: () => void;
  setGromitStatusText: (text: string) => void;
  waveAtKeeper: () => void;
  setKeeperVisualStatus: (state: KeeperState, message: string) => void;
  finishKeeperLoadDisc: (songId: string) => void;
  setSelectedHologramAlbumId: (albumId: string | null) => void;
  setArchiveDrawerOpen: (open: boolean) => void;
  setPlayerExpanded: (open: boolean) => void;
  setWorldPanelOpen: (open: boolean) => void;
  setGuideModalOpen: (open: boolean) => void;
  showInteractionToast: (message: string | null) => void;
}

const DEFAULT_SONG_ID = SONG_MAP['shenyeshudian'] ? 'shenyeshudian' : SONGS[0].id;

export const useNookStore = create<NookState>((set, get) => ({
  activeTab: 'music',
  selectedAlbumFilter: 'all',
  songSortMode: 'default',
  searchQuery: '',
  activeArticleId: null,

  currentSongId: DEFAULT_SONG_ID,
  isPlaying: false,
  currentTime: 0,
  playbackMode: 'simulated',
  previewDuration: 30,
  localAudioMap: {},
  customLyricsMap: {},

  rainAudioEnabled: false,
  lofiAudioEnabled: false,
  seasonAmbientEnabled: false,

  timeOfDay: 22.8,
  autoTimeCycle: false,
  season: 'autumn',
  weather: 'rain',
  windStrength: 0.32,
  viewSpace: 'outdoor',
  compassDir: 'N',
  cameraPreset: 'street',
  cutawayMode: 'auto',
  tableLampsOn: true,
  coffeeBrewingUntil: 0,
  gromitHappyUntil: 0,
  gromitPanelOpen: false,
  gromitAction: 'idle',
  gromitActionSeq: 0,
  gromitActionUntil: 0,
  gromitMood: 3,
  gromitSpeech: '“如果有时不那么开心，我愿意将格洛米借给你～”',
  gromitInteractCount: 0,
  gromitFreeRoam: true,
  gromitCallHomeSeq: 0,
  gromitStatusText: '在宠物窝里伸懒腰，马上出去溜达 🐾',

  keeperState: 'idle_listen',
  keeperMessage: '在书店安静值守，点选唱片我会帮你放上唱机',
  keeperOrderSeq: 0,
  keeperOrderSongId: null,
  keeperCoffeeSeq: 0,
  keeperWaveUntil: 0,

  selectedHologramAlbumId: null,
  archiveDrawerOpen: false,
  playerExpanded: false,
  worldPanelOpen: false,
  guideModalOpen: false,
  interactionToast: null,
  interactionToastSeq: 0,

  setActiveTab: (activeTab) => set({ activeTab }),
  setSelectedAlbumFilter: (selectedAlbumFilter) => set({ selectedAlbumFilter }),
  setSongSortMode: (songSortMode) => set({ songSortMode }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  openArticle: (activeArticleId) => set({ activeArticleId }),

  selectSong: (songId, autoPlay = true, preferredMode) => {
    const song = SONG_MAP[songId];
    if (!song) return;
    const state = get();
    const localEntry = state.localAudioMap[songId];

    let mode: PlaybackMode = preferredMode ?? state.playbackMode;
    if (localEntry) {
      mode = 'local';
    } else {
      mode = 'simulated';
    }

    soundEngine.setOnEnded(() => {
      const s = get();
      if (s.playbackMode === 'local') {
        s.playNextSong();
      }
    });

    // If switching to a new track with autoPlay, dispatch the Storekeeper to fetch the CD!
    // Meanwhile if already the exact loaded song, start immediately.
    const isNewTrackFetch = autoPlay && songId !== state.currentSongId;

    if (isNewTrackFetch) {
      soundEngine.setPlaying(false);
      set((s) => ({
        currentSongId: songId,
        playbackMode: mode,
        currentTime: 0,
        isPlaying: false,
        keeperOrderSeq: s.keeperOrderSeq + 1,
        keeperOrderSongId: songId,
        keeperState: 'walking_to_cd',
        keeperMessage: `去专柜取《${song.title}》的唱片…`,
      }));
      return;
    }

    const url = mode === 'local' ? localEntry?.url ?? null : song.previewUrl;
    soundEngine.playCdClickSfx();
    soundEngine.loadSource(mode, url, 0, autoPlay);

    set({
      currentSongId: songId,
      playbackMode: mode,
      currentTime: 0,
      isPlaying: autoPlay,
    });
  },

  finishKeeperLoadDisc: (songId) => {
    const state = get();
    // Ignore stale callback if user already picked a newer song
    if (state.currentSongId !== songId) return;
    const song = SONG_MAP[songId];
    if (!song) return;
    const localEntry = state.localAudioMap[songId];
    const url = state.playbackMode === 'local' ? localEntry?.url ?? null : song.previewUrl;

    soundEngine.playCdClickSfx();
    soundEngine.loadSource(state.playbackMode, url, 0, true);
    set({
      isPlaying: true,
      currentTime: 0,
      keeperState: 'idle_listen',
      keeperMessage: `正在播放《${song.title}》，请慢慢享用午夜时光 ♪`,
    });
  },

  togglePlay: () => {
    const state = get();
    const song = SONG_MAP[state.currentSongId];
    if (!song) return;
    const nextPlaying = !state.isPlaying;

    if (nextPlaying) {
      const localEntry = state.localAudioMap[song.id];
      const url = state.playbackMode === 'local' ? localEntry?.url ?? null : song.previewUrl;
      soundEngine.loadSource(state.playbackMode, url, state.currentTime, true);
    } else {
      soundEngine.setPlaying(false);
    }
    set({ isPlaying: nextPlaying });
  },

  setPlaybackMode: (mode) => {
    const state = get();
    const song = SONG_MAP[state.currentSongId];
    if (!song) return;
    if (mode === 'local' && !state.localAudioMap[song.id]) return;

    const normalized: PlaybackMode = mode === 'local' ? 'local' : 'simulated';
    const url = normalized === 'local' ? state.localAudioMap[song.id]?.url ?? null : song.previewUrl;

    soundEngine.loadSource(normalized, url, 0, state.isPlaying);
    set({ playbackMode: normalized, currentTime: 0 });
  },

  seekTo: (seconds) => {
    const state = get();
    const song = SONG_MAP[state.currentSongId];
    if (!song) return;
    const clamped = Math.max(0, Math.min(seconds, song.durationSec));
    soundEngine.seek(clamped);
    set({ currentTime: clamped });
  },

  tickPlayback: (deltaSec) => {
    const state = get();
    if (!state.isPlaying) return;
    const song = SONG_MAP[state.currentSongId];
    if (!song) return;

    if (state.playbackMode === 'local') {
      const info = soundEngine.getAudioTime();
      if (info) {
        set({ currentTime: info.currentTime });
        return;
      }
    }

    const next = state.currentTime + deltaSec;
    if (next >= song.durationSec) {
      get().playNextSong();
    } else {
      set({ currentTime: next });
    }
  },

  playNextSong: () => {
    const state = get();
    const idx = SONGS.findIndex((s) => s.id === state.currentSongId);
    const nextSong = SONGS[(idx + 1) % SONGS.length];
    get().selectSong(nextSong.id, true);
  },

  playPrevSong: () => {
    const state = get();
    const idx = SONGS.findIndex((s) => s.id === state.currentSongId);
    const prevSong = SONGS[(idx - 1 + SONGS.length) % SONGS.length];
    get().selectSong(prevSong.id, true);
  },

  mountLocalAudio: (songId, file) => {
    const state = get();
    const prev = state.localAudioMap[songId];
    if (prev) URL.revokeObjectURL(prev.url);

    const url = URL.createObjectURL(file);
    set({
      localAudioMap: {
        ...state.localAudioMap,
        [songId]: { url, fileName: file.name },
      },
    });
    get().selectSong(songId, true, 'local');
  },

  importCustomLyrics: async (songId, file) => {
    const text = await file.text();
    const parsed = parseCustomLrc(text);
    if (parsed.length === 0) return;
    set((state) => ({
      customLyricsMap: {
        ...state.customLyricsMap,
        [songId]: parsed,
      },
    }));
  },

  toggleRainAudio: () => {
    const next = !get().rainAudioEnabled;
    soundEngine.setRainEnabled(next);
    set({ rainAudioEnabled: next });
  },

  toggleLofiAudio: () => {
    const next = !get().lofiAudioEnabled;
    soundEngine.setLofiEnabled(next);
    set({ lofiAudioEnabled: next });
  },

  toggleSeasonAmbient: () => {
    const st = get();
    const next = !st.seasonAmbientEnabled;
    soundEngine.setSeasonAmbient(next, st.season);
    set({
      seasonAmbientEnabled: next,
      rainAudioEnabled: next && st.season === 'autumn',
      lofiAudioEnabled: next,
    });
  },

  setTimeOfDay: (timeOfDay) => set({ timeOfDay: ((timeOfDay % 24) + 24) % 24 }),
  toggleAutoTimeCycle: () => set((s) => ({ autoTimeCycle: !s.autoTimeCycle })),
  setSeason: (season) => {
    set((s) => {
      // Automatically keep weather physically natural for each season (no Summer/Spring/Autumn snow!)
      let nextWeather = s.weather;
      if (season === 'winter' && nextWeather === 'rain') {
        nextWeather = 'snow';
      } else if (season !== 'winter' && nextWeather === 'snow') {
        nextWeather = 'clear';
      }
      return { season, weather: nextWeather };
    });

    // Keep seasonal soundscape synced automatically when ambient sound is active!
    if (get().seasonAmbientEnabled) {
      soundEngine.setSeasonAmbient(true, season);
    }

    // Pair each season with its dedicated Xu Song signature song!
    const theme = SEASON_SONGS[season];
    if (theme && SONG_MAP[theme.songId]) {
      const st = get();
      if (st.currentSongId !== theme.songId) {
        st.selectSong(theme.songId, true);
      } else if (!st.isPlaying) {
        st.selectSong(theme.songId, true);
      }
      set({ keeperMessage: theme.greeting });
    }
  },
  setWeather: (weather) =>
    set((s) => {
      // Prevent invalid cross-season weather state
      if (weather === 'snow' && s.season !== 'winter') {
        return { season: 'winter', weather: 'snow' };
      }
      if (weather === 'rain' && s.season === 'winter') {
        return { weather: 'snow' };
      }
      return { weather };
    }),
  setWindStrength: (windStrength) => set({ windStrength: Math.max(0, Math.min(1, windStrength)) }),
  setViewSpace: (viewSpace, dir) =>
    set((s) => ({
      viewSpace,
      compassDir:
        dir ??
        (viewSpace === 'floor2'
          ? 'S'
          : viewSpace === 'floor1' && s.viewSpace !== 'floor1'
            ? 'W'
            : s.compassDir),
      selectedHologramAlbumId:
        viewSpace === 'outdoor' || viewSpace === 'floor2' ? null : s.selectedHologramAlbumId,
      cameraPreset:
        viewSpace === 'outdoor'
          ? 'street'
          : viewSpace === 'dollhouse'
            ? 'dollhouse'
            : viewSpace === 'floor2'
              ? 'reading'
              : 'keeper',
    })),
  setCompassDir: (compassDir) => set({ compassDir }),
  setCameraPreset: (cameraPreset) =>
    set({
      cameraPreset,
      viewSpace:
        cameraPreset === 'street'
          ? 'outdoor'
          : cameraPreset === 'dollhouse'
            ? 'dollhouse'
            : cameraPreset === 'reading'
              ? 'floor2'
              : 'floor1',
      compassDir:
        cameraPreset === 'cd_wall'
          ? 'N'
          : cameraPreset === 'player'
            ? 'E'
            : cameraPreset === 'keeper'
              ? 'W'
              : 'N',
    }),
  setCutawayMode: (cutawayMode) => set({ cutawayMode }),
  toggleTableLamps: () => set((s) => ({ tableLampsOn: !s.tableLampsOn })),
  triggerCoffeeBrew: () => {
    soundEngine.playCoffeeSteamSfx();
    set((s) => ({
      coffeeBrewingUntil: Date.now() + 6000,
      keeperCoffeeSeq: s.keeperCoffeeSeq + 1,
    }));
  },
  petGromit: () => {
    set({ gromitPanelOpen: true });
    get().interactGromit('pet');
  },
  interactGromit: (action) => {
    soundEngine.playGromitSfx(action);
    const st = get();
    const lines = GROMIT_LINES[action];
    const line = lines[st.gromitInteractCount % lines.length];
    const now = Date.now();
    const duration = action === 'play' ? 5400 : 5000;
    set({
      gromitPanelOpen: true,
      gromitAction: action,
      gromitActionSeq: st.gromitActionSeq + 1,
      gromitActionUntil: now + duration,
      gromitHappyUntil: now + duration,
      gromitMood: Math.min(5, st.gromitMood + (st.gromitInteractCount % 2 === 0 ? 1 : 0)),
      gromitSpeech: line,
      gromitInteractCount: st.gromitInteractCount + 1,
    });
    if (action === 'sing' && SONG_MAP[GROMIT_SONG_ID]) {
      get().selectSong(GROMIT_SONG_ID, true);
    }
  },
  setGromitPanelOpen: (gromitPanelOpen) => set({ gromitPanelOpen }),
  toggleGromitFreeRoam: () =>
    set((s) => ({
      gromitFreeRoam: !s.gromitFreeRoam,
      gromitStatusText: !s.gromitFreeRoam
        ? '汪！出门巡逻啦～去地毯和吧台转转 🐾'
        : '已暂停自由溜达，待在原地陪你～',
    })),
  callGromitHome: () => {
    soundEngine.playGromitSfx('pet');
    set((s) => ({
      gromitFreeRoam: false,
      gromitCallHomeSeq: s.gromitCallHomeSeq + 1,
      gromitSpeech: '“汪！这就蹦蹦跳跳跑回暖乎乎的小狗窝里啦～”',
      gromitStatusText: '正跑回宠物窝里准备小憩 🛏️',
    }));
  },
  setGromitStatusText: (gromitStatusText) => set({ gromitStatusText }),
  waveAtKeeper: () => {
    soundEngine.playCdClickSfx();
    set({
      keeperWaveUntil: Date.now() + 3600,
      keeperMessage: '欢迎来到深夜书店，今晚想听许嵩的哪首歌？',
    });
  },
  setKeeperVisualStatus: (keeperState, keeperMessage) => set({ keeperState, keeperMessage }),
  setSelectedHologramAlbumId: (selectedHologramAlbumId) => set({ selectedHologramAlbumId }),
  setArchiveDrawerOpen: (archiveDrawerOpen) => set({ archiveDrawerOpen }),
  setPlayerExpanded: (playerExpanded) => set({ playerExpanded }),
  setWorldPanelOpen: (worldPanelOpen) => set({ worldPanelOpen }),
  setGuideModalOpen: (guideModalOpen) => set({ guideModalOpen }),
  showInteractionToast: (interactionToast) =>
    set((s) => ({
      interactionToast,
      interactionToastSeq: interactionToast ? s.interactionToastSeq + 1 : s.interactionToastSeq,
    })),
}));

export function getEffectiveLyrics(song: Song, customMap: Record<string, LyricLine[]>): LyricLine[] {
  if (customMap[song.id]) return customMap[song.id];
  if (song.lyricsSource !== 'pending') return song.lyrics;
  // Clean midnight bookstore liner-note verse display for older catalog tracks
  const introChunks = song.intro
    .split(/[。！？]/)
    .map((s) => s.trim())
    .filter(Boolean);
  return [
    { time: 0, text: `${song.title} · 许嵩` },
    {
      time: 8,
      text: song.albumTitle
        ? `收录于《${song.albumTitle}》（${song.releaseDate}）`
        : `独立单曲 · 发行于 ${song.releaseDate}`,
    },
    ...introChunks.map((chunk, idx) => ({ time: 18 + idx * 14, text: chunk })),
    { time: 18 + introChunks.length * 14, text: '深夜书店黑胶唱机持续放送中 ♪' },
  ];
}
