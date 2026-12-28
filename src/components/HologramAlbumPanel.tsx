import React, { useMemo } from 'react';
import { Disc3, Play, Sparkles, X } from 'lucide-react';
import { ALBUM_MAP } from '../data/albums';
import { SONGS } from '../data/songs';
import { useNookStore } from '../store/useNookStore';
import { formatDuration, resolveAlbumCover } from '../utils/coverArt';
import { CoverImage } from './CoverImage';

/**
 * Top-Level Sci-Fi Holographic Single Tracklist Overlay ("HOLO-DISC · 专辑单曲全息投影")
 * Mounted outside the WebGL <Canvas> (z-30) so clicks on song titles, track numbers,
 * or durations NEVER fall through to 3D objects behind the panel, and wheel scrolling
 * smoothly scrolls tracks without zooming the camera.
 */
export const HologramAlbumPanel: React.FC = () => {
  const selectedHologramAlbumId = useNookStore((s) => s.selectedHologramAlbumId);
  const setSelectedHologramAlbumId = useNookStore((s) => s.setSelectedHologramAlbumId);
  const currentSongId = useNookStore((s) => s.currentSongId);
  const isPlaying = useNookStore((s) => s.isPlaying);
  const selectSong = useNookStore((s) => s.selectSong);
  const archiveDrawerOpen = useNookStore((s) => s.archiveDrawerOpen);

  const holoAlbum = selectedHologramAlbumId ? ALBUM_MAP[selectedHologramAlbumId] ?? null : null;
  const holoTracks = useMemo(
    () => (holoAlbum ? SONGS.filter((s) => s.albumId === holoAlbum.id) : []),
    [holoAlbum]
  );

  if (!holoAlbum || archiveDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-30 pointer-events-none flex items-center justify-center p-4">
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="pointer-events-auto relative w-[360px] max-w-[92vw] rounded-2xl border border-cyan-300/70 shadow-[0_0_48px_rgba(56,189,248,0.34)] backdrop-blur-xl text-amber-50 overflow-hidden"
        style={{
          backgroundColor: 'rgba(6, 15, 30, 0.93)',
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(56,189,248,0.055) 0px, rgba(56,189,248,0.055) 1px, transparent 1px, transparent 4px)',
        }}
      >
        {/* Sci-Fi Corner Reticle Brackets */}
        <span className="pointer-events-none absolute top-1.5 left-1.5 w-3.5 h-3.5 border-t-2 border-l-2 border-cyan-300 rounded-tl-sm" />
        <span className="pointer-events-none absolute top-1.5 right-1.5 w-3.5 h-3.5 border-t-2 border-r-2 border-cyan-300 rounded-tr-sm" />
        <span className="pointer-events-none absolute bottom-1.5 left-1.5 w-3.5 h-3.5 border-b-2 border-l-2 border-cyan-300 rounded-bl-sm" />
        <span className="pointer-events-none absolute bottom-1.5 right-1.5 w-3.5 h-3.5 border-b-2 border-r-2 border-cyan-300 rounded-br-sm" />

        {/* Hologram Header */}
        <div className="px-4 pt-3 pb-2.5 border-b border-cyan-300/25 flex items-center justify-between bg-gradient-to-r from-cyan-500/20 via-transparent to-amber-400/10">
          <div className="flex items-center gap-2 text-[11px] tracking-[0.14em] text-cyan-200 uppercase font-mono">
            <span className="inline-block w-2 h-2 rounded-full bg-cyan-300 animate-pulse shadow-[0_0_10px_#67e8f9]" />
            <span>HOLO-DISC · 专辑单曲全息投影</span>
          </div>
          <button
            type="button"
            onClick={() => setSelectedHologramAlbumId(null)}
            className="px-2 py-0.5 rounded-md text-[11px] text-cyan-100 hover:text-white hover:bg-cyan-400/25 border border-cyan-300/30 flex items-center gap-1 transition-colors cursor-pointer"
          >
            <span>收起</span>
            <X className="w-3 h-3" />
          </button>
        </div>

        {/* Album Cover & Summary */}
        <div className="px-4 py-3 flex items-center gap-3.5 border-b border-white/10">
          <CoverImage
            descriptor={resolveAlbumCover(holoAlbum)}
            alt={holoAlbum.title}
            className="w-16 h-16 rounded-xl border border-cyan-300/50 shadow-[0_0_20px_rgba(56,189,248,0.25)] shrink-0"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <Disc3 className="w-4 h-4 text-cyan-300 shrink-0" />
              <div className="font-serif font-semibold text-base text-amber-50 truncate">
                《{holoAlbum.title}》
              </div>
            </div>
            <div className="text-[11px] text-cyan-200/85 mt-0.5 font-mono">
              {holoAlbum.releaseDate} · 共 {holoTracks.length} 首曲目
            </div>
            <div className="text-[11px] text-amber-100/70 mt-1 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
              <span className="truncate">点击任意整行单曲，小店长立刻取碟播放</span>
            </div>
          </div>
        </div>

        {/* Full-Row Clickable Holographic Single Tracklist */}
        <div className="max-h-[280px] overflow-y-auto p-2.5 space-y-1.5">
          {holoTracks.map((track, idx) => {
            const isCurrentTrack = track.id === currentSongId;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => {
                  selectSong(track.id, true);
                  setSelectedHologramAlbumId(null);
                }}
                className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center gap-2.5 transition-all cursor-pointer group ${
                  isCurrentTrack
                    ? 'bg-cyan-400/22 border border-cyan-300/65 text-cyan-50 shadow-[0_0_16px_rgba(56,189,248,0.25)]'
                    : 'bg-white/[0.04] hover:bg-cyan-400/18 border border-white/[0.06] hover:border-cyan-300/45 text-amber-50'
                }`}
              >
                <span className="pointer-events-none font-mono text-[11px] text-cyan-300/85 w-5 shrink-0">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <Play className="pointer-events-none w-3.5 h-3.5 text-cyan-300/70 group-hover:text-cyan-200 fill-current shrink-0" />
                <div className="pointer-events-none min-w-0 flex-1">
                  <div className="text-[13px] font-medium truncate group-hover:text-cyan-100">
                    {track.title}
                    {track.featuring && (
                      <span className="text-[11px] text-cyan-200/70 ml-1.5">
                        feat. {track.featuring}
                      </span>
                    )}
                  </div>
                </div>
                {isCurrentTrack && isPlaying ? (
                  <span className="pointer-events-none text-[10px] text-cyan-300 font-mono animate-pulse shrink-0">
                    PLAYING ♪
                  </span>
                ) : (
                  <span className="pointer-events-none font-mono text-[11px] text-amber-100/65 group-hover:text-cyan-200 shrink-0">
                    {formatDuration(track.durationSec)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
