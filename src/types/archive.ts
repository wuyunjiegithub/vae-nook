export type CoverMotif =
  | 'minimal-wave'
  | 'misty-moon'
  | 'marble-arch'
  | 'dream-orbit'
  | 'ink-tea'
  | 'vintage-press'
  | 'compass-gold'
  | 'snow-wild'
  | 'amber-crystal'
  | 'midnight-shop'
  | 'broken-bridge'
  | 'crimson-rose'
  | 'sakura-park';

export interface Album {
  id: string;
  itunesCollectionId: number | null;
  type: 'studio_album' | 'EP';
  albumOrder: number | null;
  title: string;
  englishTitle: string;
  releaseDate: string;
  year: number;
  trackCount: number;
  publisher: string;
  coverUrl: string;
  localCoverPath: string;
  sourceUrl: string;
  themeColor: string;
  accentColor: string;
  palette: [string, string, string];
  motif: CoverMotif;
  shelfRow: number;
  shelfCol: number;
  summary: string;
}

export interface LyricLine {
  time: number;
  text: string;
}

export interface Song {
  id: string;
  itunesTrackId: number | null;
  title: string;
  displayTitle: string;
  artist: string;
  featuring: string | null;
  /**
   * STRICT COVER RULE:
   * - Non-null albumId => inherits parent Album's cover.
   * - Null albumId => standalone single with its own single cover.
   */
  albumId: string | null;
  albumTitle: string | null;
  albumType: 'studio_album' | 'EP' | 'single';
  trackNumber: number | null;
  releaseDate: string;
  year: number;
  durationSec: number;
  durationFormatted: string;
  coverUrl: string;
  localCoverPath: string;
  coverInheritedFromAlbum: boolean;
  source: string;
  sourceUrl: string;
  previewUrl: string | null;
  styleTags: string[];
  intro: string;
  lyricsSource: 'lrclib-synced' | 'lrclib-plain' | 'pending' | 'custom-lrc';
  hasSyncedLyrics: boolean;
  lyrics: LyricLine[];
}

export interface Article {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  publishDate: string;
  source: string;
  summary: string;
  quote: string;
  paragraphs: string[];
  bookColor: string;
  spineLabel: string;
}

export interface ArchiveStats {
  generatedAt: string;
  dataSources: {
    metadataAndCovers: string;
    lyrics: string;
    articles: string;
  };
  totals: {
    studioAlbums: number;
    earlyEPs: number;
    totalSongs: number;
    albumAndEpTracks: number;
    standaloneSingles: number;
    songsWithOfficialCoverUrl: number;
    songsWithOfficial30sPreview: number;
    songsWithSyncedLyrics: number;
    songsWithPlainLyrics: number;
    songsMissingLyrics: number;
    articles: number;
  };
  qualityChecks: {
    albumCoverInheritanceViolations: number;
    allSongsHaveDuration: boolean;
    allSongsHaveIntro: boolean;
    allSongsHaveSource: boolean;
  };
}

export type PlaybackMode = 'preview' | 'simulated' | 'local';
export type SeasonType = 'spring' | 'summer' | 'autumn' | 'winter';
export type WeatherType = 'clear' | 'rain' | 'snow';
export type GromitActionType = 'idle' | 'pet' | 'treat' | 'play' | 'sing';

export type ViewSpace =
  | 'outdoor'
  | 'floor1'
  | 'floor2'
  | 'dollhouse'
  | 'follow_keeper'
  | 'follow_gromit';
export type CompassDir = 'N' | 'E' | 'S' | 'W';
export type SongSortMode = 'default' | 'year_desc' | 'year_asc' | 'title' | 'duration_desc' | 'lyrics_first';

export type CameraPreset =
  | 'street'
  | 'dollhouse'
  | 'cd_wall'
  | 'player'
  | 'reading'
  | 'keeper';

export type KeeperState =
  | 'idle_books'
  | 'idle_coffee'
  | 'idle_window'
  | 'idle_listen'
  | 'idle_gromit'
  | 'walking_to_cd'
  | 'picking_cd'
  | 'carrying_cd'
  | 'loading_cd'
  | 'brewing_coffee';
