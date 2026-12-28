import rawSongs from '../../data/songs.json';
import { Song } from '../types/archive';

export const SONGS: Song[] = rawSongs as Song[];

export const SONG_MAP: Record<string, Song> = Object.fromEntries(
  SONGS.map((song) => [song.id, song])
);

export const STANDALONE_SINGLES: Song[] = SONGS.filter((s) => s.albumId === null);
