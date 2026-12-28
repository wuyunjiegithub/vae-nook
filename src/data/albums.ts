import rawAlbums from '../../data/albums.json';
import { Album } from '../types/archive';

export const ALBUMS: Album[] = rawAlbums as Album[];

export const STUDIO_ALBUMS: Album[] = ALBUMS.filter((a) => a.type === 'studio_album').sort(
  (a, b) => (a.albumOrder ?? 99) - (b.albumOrder ?? 99)
);

export const ALBUM_MAP: Record<string, Album> = Object.fromEntries(
  ALBUMS.map((album) => [album.id, album])
);
