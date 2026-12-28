import React, { useEffect, useMemo, useRef } from 'react';
import {
  CloudRain,
  Disc3,
  ExternalLink,
  FileAudio,
  FileText,
  ImagePlus,
  Music2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { SONG_MAP } from '../data/songs';
import { getEffectiveLyrics, useNookStore } from '../store/useNookStore';
import { formatDuration, resolveSongCover, setCustomCoverFromFile } from '../utils/coverArt';
import { CoverImage } from './CoverImage';

export const NowPlayingPanel: React.FC = () => {
  const currentSongId = useNookStore((s) => s.currentSongId);
  const isPlaying = useNookStore((s) => s.isPlaying);
  const currentTime = useNookStore((s) => s.currentTime);
  const playbackMode = useNookStore((s) => s.playbackMode);
  const localAudioMap = useNookStore((s) => s.localAudioMap);
  const customLyricsMap = useNookStore((s) => s.customLyricsMap);
  const rainAudioEnabled = useNookStore((s) => s.rainAudioEnabled);
  const lofiAudioEnabled = useNookStore((s) => s.lofiAudioEnabled);

  const togglePlay = useNookStore((s) => s.togglePlay);
  const setPlaybackMode = useNookStore((s) => s.setPlaybackMode);
  const seekTo = useNookStore((s) => s.seekTo);
  const playNextSong = useNookStore((s) => s.playNextSong);
  const playPrevSong = useNookStore((s) => s.playPrevSong);
  const mountLocalAudio = useNookStore((s) => s.mountLocalAudio);
  const importCustomLyrics = useNookStore((s) => s.importCustomLyrics);
  const toggleRainAudio = useNookStore((s) => s.toggleRainAudio);
  const toggleLofiAudio = useNookStore((s) => s.toggleLofiAudio);

  const audioInputRef = useRef<HTMLInputElement>(null);
  const lrcInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const activeLyricRef = useRef<HTMLDivElement>(null);

  const song = SONG_MAP[currentSongId];
  const coverDesc = useMemo(() => resolveSongCover(song), [song]);
  const lyrics = useMemo(() => getEffectiveLyrics(song, customLyricsMap), [song, customLyricsMap]);
  const localEntry = localAudioMap[song.id];

  const activeDuration = song.durationSec;

  // Compute active lyric index based on current playback time
  const activeLyricIndex = useMemo(() => {
    let idx = 0;
    for (let i = 0; i < lyrics.length; i++) {
      if (currentTime >= lyrics[i].time) idx = i;
      else break;
    }
    return idx;
  }, [lyrics, currentTime]);

  useEffect(() => {
    if (activeLyricRef.current) {
      activeLyricRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeLyricIndex]);

  const progressPct = activeDuration > 0 ? Math.min(100, (currentTime / activeDuration) * 100) : 0;

  return (
    <aside className="glass-panel rounded-2xl flex flex-col h-full overflow-hidden">
      {/* Top CD Disc & Track Header */}
      <div className="p-5 border-b border-amber-200/10 bg-gradient-to-b from-amber-500/[0.06] to-transparent">
        <div className="flex items-start gap-4">
          {/* Spinning Vinyl / CD Artwork */}
          <div className="relative shrink-0 group">
            <div
              className={`w-24 h-24 rounded-full overflow-hidden border-2 border-amber-300/35 shadow-[0_0_28px_rgba(245,184,85,0.22)] relative ${
                isPlaying ? 'animate-spin-cd' : ''
              }`}
              style={{ animationPlayState: isPlaying ? 'running' : 'paused' }}
            >
              <CoverImage descriptor={coverDesc} alt={song.title} className="w-full h-full" />
              {/* Center CD spindle hole */}
              <div className="absolute inset-0 m-auto w-6 h-6 rounded-full bg-[#0a101d] border-2 border-amber-200/50 shadow-inner" />
            </div>
            <button
              onClick={() => coverInputRef.current?.click()}
              aria-label="替换封面图"
              className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#152036] hover:bg-amber-400 hover:text-slate-950 text-amber-200 border border-amber-300/30 flex items-center justify-center transition-colors shadow"
            >
              <ImagePlus className="w-3.5 h-3.5" />
            </button>
            <input
              ref={coverInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) setCustomCoverFromFile(coverDesc, file);
                e.target.value = '';
              }}
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap mb-1">
              {coverDesc.inheritedFromAlbumTitle ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-amber-400/15 text-amber-200 border border-amber-300/25">
                  <Disc3 className="w-3 h-3" />
                  继承专辑《{coverDesc.inheritedFromAlbumTitle}》封面
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-sky-400/15 text-sky-200 border border-sky-300/25">
                  <Sparkles className="w-3 h-3" />
                  独立单曲专属封面
                </span>
              )}
            </div>

            <h2 className="text-xl font-serif font-semibold text-amber-50 truncate">
              {song.title}
            </h2>
            <div className="text-xs text-amber-100/70 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>
                {song.artist}
                {song.featuring ? ` · feat. ${song.featuring}` : ''}
              </span>
              <span className="text-amber-200/35">·</span>
              <span>{song.releaseDate}</span>
              <span className="text-amber-200/35">·</span>
              <span className="font-mono text-amber-200/90">全长 {song.durationFormatted}</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1 line-clamp-1">
              来源：{song.source}
            </p>
          </div>
        </div>

        {/* Song Intro */}
        <p className="mt-3.5 text-xs leading-relaxed text-amber-50/75 bg-slate-950/35 rounded-xl p-3 border border-white/5">
          {song.intro}
        </p>

        {/* Playback Source Switcher (Full-Catalog Vinyl Audio + Optional Local Lossless) */}
        <div className="mt-3 grid grid-cols-2 gap-1.5 text-[11px]">
          <button
            onClick={() => setPlaybackMode('simulated')}
            className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-center gap-1.5 transition-all ${
              playbackMode !== 'local'
                ? 'bg-amber-400/20 border-amber-300/50 text-amber-100 font-medium'
                : 'bg-slate-900/50 border-white/10 text-slate-300 hover:border-amber-300/30'
            }`}
          >
            <Music2 className="w-3.5 h-3.5" />
            黑胶原声 · 全长歌词
          </button>

          <button
            onClick={() => {
              if (localEntry) setPlaybackMode('local');
              else audioInputRef.current?.click();
            }}
            className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-center gap-1.5 transition-all ${
              playbackMode === 'local'
                ? 'bg-emerald-400/20 border-emerald-300/50 text-emerald-100 font-medium'
                : 'bg-slate-900/50 border-white/10 text-slate-300 hover:border-emerald-300/40'
            }`}
          >
            <FileAudio className="w-3.5 h-3.5" />
            {localEntry ? '本地无损音源' : '导入本地无损'}
          </button>
        </div>

        {/* Transport Controls + Progress */}
        <div className="mt-3.5">
          <div className="flex items-center gap-2 text-[11px] text-amber-100/60 mb-1.5">
            <span className="font-mono">{formatDuration(currentTime)}</span>
            <div
              className="flex-1 h-2 bg-slate-800/80 rounded-full overflow-hidden cursor-pointer relative group"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = (e.clientX - rect.left) / rect.width;
                seekTo(ratio * activeDuration);
              }}
            >
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-amber-300 rounded-full transition-all duration-150"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="font-mono">{formatDuration(activeDuration)}</span>
          </div>

          <div className="flex items-center justify-between mt-2.5">
            <div className="flex items-center gap-1.5">
              <button
                onClick={toggleRainAudio}
                className={`px-2 py-1 rounded-lg text-[11px] border flex items-center gap-1 transition-colors ${
                  rainAudioEnabled
                    ? 'bg-sky-400/20 border-sky-300/40 text-sky-200'
                    : 'bg-slate-900/40 border-white/10 text-slate-400 hover:text-slate-200'
                }`}
              >
                <CloudRain className="w-3.5 h-3.5" />
                雨声
              </button>
              <button
                onClick={toggleLofiAudio}
                className={`px-2 py-1 rounded-lg text-[11px] border flex items-center gap-1 transition-colors ${
                  lofiAudioEnabled
                    ? 'bg-amber-400/20 border-amber-300/40 text-amber-200'
                    : 'bg-slate-900/40 border-white/10 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Volume2 className="w-3.5 h-3.5" />
                氛围音
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={playPrevSong}
                className="p-1.5 rounded-full text-amber-100/70 hover:text-amber-50 hover:bg-white/10 transition-colors"
                aria-label="上一首"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                onClick={togglePlay}
                className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 flex items-center justify-center shadow-[0_0_20px_rgba(245,184,85,0.4)] hover:scale-105 transition-transform"
                aria-label={isPlaying ? '暂停' : '播放'}
              >
                {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
              </button>
              <button
                onClick={playNextSong}
                className="p-1.5 rounded-full text-amber-100/70 hover:text-amber-50 hover:bg-white/10 transition-colors"
                aria-label="下一首"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => lrcInputRef.current?.click()}
                aria-label="导入歌词"
                className="p-1.5 rounded-lg bg-slate-900/40 border border-white/10 text-slate-300 hover:text-amber-200 hover:border-amber-300/30 transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
              </button>
              {song.sourceUrl && (
                <a
                  href={song.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="来源页面"
                  className="p-1.5 rounded-lg bg-slate-900/40 border border-white/10 text-slate-300 hover:text-amber-200 hover:border-amber-300/30 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>

        <input
          ref={audioInputRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) mountLocalAudio(song.id, file);
            e.target.value = '';
          }}
        />
        <input
          ref={lrcInputRef}
          type="file"
          accept=".lrc,.txt"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) importCustomLyrics(song.id, file);
            e.target.value = '';
          }}
        />
      </div>

      {/* Synced Lyrics Viewer */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2.5">
        <div className="flex items-center justify-between text-[11px] text-amber-200/60 pb-2 border-b border-white/5">
          <span>
            {customLyricsMap[song.id]
              ? '已加载自定义 LRC 歌词'
              : song.hasSyncedLyrics
                ? `毫秒同步歌词（共 ${lyrics.length} 句 · 点击任意句可跳转）`
                : song.lyricsSource === 'lrclib-plain'
                  ? `完整歌词（共 ${lyrics.length} 句）`
                  : '深夜书店黑胶唱片词卡'}
          </span>
          <span className="text-amber-300/80 font-mono">SQ · {song.durationFormatted}</span>
        </div>

        <div className="space-y-2 pt-1 pb-10">
          {lyrics.map((line, idx) => {
            const isActive = idx === activeLyricIndex;
            return (
              <div
                key={`${song.id}-lrc-${idx}`}
                ref={isActive ? activeLyricRef : null}
                onClick={() => seekTo(line.time)}
                className={`cursor-pointer rounded-lg px-2.5 py-1.5 transition-all flex items-baseline gap-2.5 ${
                  isActive
                    ? 'bg-amber-400/15 text-amber-200 font-medium text-sm shadow-[inset_0_0_0_1px_rgba(252,211,138,0.25)]'
                    : 'text-slate-300/75 hover:text-amber-50 hover:bg-white/5 text-xs'
                }`}
              >
                <span className="font-mono text-[10px] text-amber-200/40 shrink-0 w-9">
                  {formatDuration(line.time)}
                </span>
                <span className="leading-relaxed">{line.text}</span>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
};
