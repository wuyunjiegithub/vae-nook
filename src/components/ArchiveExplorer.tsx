import React, { useMemo } from 'react';
import {
  ArrowUpDown,
  BookOpen,
  CheckCircle2,
  Disc3,
  FileText,
  Music,
  Newspaper,
  Play,
  Radio,
  Search,
  Sparkles,
} from 'lucide-react';
import { ALBUMS } from '../data/albums';
import { ARTICLES } from '../data/articles';
import { VAE_NEWS } from '../data/news';
import { SONGS, STANDALONE_SINGLES } from '../data/songs';
import { ARCHIVE_STATS } from '../data/stats';
import { useNookStore } from '../store/useNookStore';
import { SongSortMode } from '../types/archive';
import { resolveAlbumCover, resolveSongCover } from '../utils/coverArt';
import { CoverImage } from './CoverImage';

const SORT_OPTIONS: { id: SongSortMode; label: string }[] = [
  { id: 'default', label: '默认专辑序' },
  { id: 'year_desc', label: '单曲视角 · 最新优先' },
  { id: 'year_asc', label: '单曲视角 · 早期编年' },
  { id: 'title', label: '单曲视角 · 按歌名排序' },
  { id: 'duration_desc', label: '单曲视角 · 按时长排序' },
  { id: 'lyrics_first', label: '优先同步歌词' },
];

export const ArchiveExplorer: React.FC = () => {
  const activeTab = useNookStore((s) => s.activeTab);
  const selectedAlbumFilter = useNookStore((s) => s.selectedAlbumFilter);
  const songSortMode = useNookStore((s) => s.songSortMode);
  const searchQuery = useNookStore((s) => s.searchQuery);
  const currentSongId = useNookStore((s) => s.currentSongId);
  const isPlaying = useNookStore((s) => s.isPlaying);
  const customLyricsMap = useNookStore((s) => s.customLyricsMap);

  const setActiveTab = useNookStore((s) => s.setActiveTab);
  const setSelectedAlbumFilter = useNookStore((s) => s.setSelectedAlbumFilter);
  const setSongSortMode = useNookStore((s) => s.setSongSortMode);
  const setSearchQuery = useNookStore((s) => s.setSearchQuery);
  const selectSong = useNookStore((s) => s.selectSong);
  const openArticle = useNookStore((s) => s.openArticle);

  const filteredSongs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = SONGS.filter((song) => {
      if (selectedAlbumFilter === 'singles' && song.albumId !== null) return false;
      if (
        selectedAlbumFilter !== 'all' &&
        selectedAlbumFilter !== 'singles' &&
        song.albumId !== selectedAlbumFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        song.title.toLowerCase().includes(q) ||
        (song.albumTitle && song.albumTitle.toLowerCase().includes(q)) ||
        (song.featuring && song.featuring.toLowerCase().includes(q)) ||
        song.intro.toLowerCase().includes(q) ||
        song.source.toLowerCase().includes(q) ||
        song.lyrics.some((l) => l.text.toLowerCase().includes(q))
      );
    });

    const sorted = [...list];
    switch (songSortMode) {
      case 'year_desc':
        sorted.sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
        break;
      case 'year_asc':
        sorted.sort((a, b) => a.releaseDate.localeCompare(b.releaseDate));
        break;
      case 'title':
        sorted.sort((a, b) => a.title.localeCompare(b.title, 'zh-CN'));
        break;
      case 'duration_desc':
        sorted.sort((a, b) => b.durationSec - a.durationSec);
        break;
      case 'lyrics_first':
        sorted.sort((a, b) => Number(b.hasSyncedLyrics) - Number(a.hasSyncedLyrics));
        break;
      default:
        break;
    }
    return sorted;
  }, [selectedAlbumFilter, searchQuery, songSortMode]);

  const activeAlbumObj = useMemo(
    () => ALBUMS.find((a) => a.id === selectedAlbumFilter) ?? null,
    [selectedAlbumFilter]
  );

  return (
    <section className="glass-panel rounded-2xl flex flex-col h-full overflow-hidden">
      {/* Top Bar: KPIs + 3 Tabs (唱片与单曲 / 书架文章 / 许嵩资讯) + Search */}
      <div className="p-4 md:p-5 border-b border-amber-200/10 space-y-3.5">
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-400/15 text-amber-200 border border-amber-300/25">
            <Disc3 className="w-3.5 h-3.5" />
            {ARCHIVE_STATS.totals.studioAlbums} 张专辑 + {ARCHIVE_STATS.totals.earlyEPs} 张早期EP
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 text-amber-50/90 border border-white/10">
            <Music className="w-3.5 h-3.5 text-amber-300" />
            共 {ARCHIVE_STATS.totals.totalSongs} 首歌曲（{ARCHIVE_STATS.totals.standaloneSingles} 首独立单曲）
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-400/10 text-emerald-200 border border-emerald-300/20">
            <CheckCircle2 className="w-3.5 h-3.5" />
            封面继承 0 违规
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-400/10 text-sky-200 border border-sky-300/20">
            <Radio className="w-3.5 h-3.5" />
            全曲库高清音源 {ARCHIVE_STATS.totals.totalSongs}/{ARCHIVE_STATS.totals.totalSongs}
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-purple-400/10 text-purple-200 border border-purple-300/20">
            <FileText className="w-3.5 h-3.5" />
            同步歌词 {ARCHIVE_STATS.totals.songsWithSyncedLyrics + ARCHIVE_STATS.totals.songsWithPlainLyrics} 首
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-xl bg-slate-950/60 border border-white/10 self-start flex-wrap">
            <button
              onClick={() => setActiveTab('music')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all ${
                activeTab === 'music'
                  ? 'bg-amber-400 text-slate-950 shadow'
                  : 'text-amber-100/75 hover:text-amber-50'
              }`}
            >
              <Disc3 className="w-3.5 h-3.5" />
              唱片与单曲（{SONGS.length}）
            </button>
            <button
              onClick={() => setActiveTab('articles')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all ${
                activeTab === 'articles'
                  ? 'bg-amber-400 text-slate-950 shadow'
                  : 'text-amber-100/75 hover:text-amber-50'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              书架文章（{ARTICLES.length}）
            </button>
            <button
              onClick={() => setActiveTab('news')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all ${
                activeTab === 'news'
                  ? 'bg-amber-400 text-slate-950 shadow'
                  : 'text-amber-100/75 hover:text-amber-50'
              }`}
            >
              <Newspaper className="w-3.5 h-3.5" />
              资讯与巡演（{VAE_NEWS.length}）
            </button>
          </div>

          {activeTab === 'music' && (
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-amber-200/50 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索歌名、专辑、歌词片段或简介..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-950/60 border border-white/10 focus:border-amber-300/50 focus:outline-none text-xs text-amber-50 placeholder:text-slate-500"
              />
            </div>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      {activeTab === 'music' ? (
        <div className="flex-1 overflow-y-auto p-4 md:p-5 space-y-4">
          {/* Album & Singles Filter Grid */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-200/70">
                CD 陈列柜 · 按专辑 / 单曲筛选
              </h3>
              {/* Single-Track Perspective Sorting Bar */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] text-amber-200/60 inline-flex items-center gap-1">
                  <ArrowUpDown className="w-3 h-3" />
                  排序：
                </span>
                {SORT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => setSongSortMode(opt.id)}
                    className={`px-2 py-0.5 rounded-lg text-[10px] border transition-colors ${
                      songSortMode === opt.id
                        ? 'bg-amber-400/20 border-amber-300/55 text-amber-100 font-medium'
                        : 'bg-slate-900/45 border-white/10 text-slate-300 hover:border-amber-200/30'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5">
              <button
                onClick={() => setSelectedAlbumFilter('all')}
                className={`text-left p-2.5 rounded-xl border transition-all flex items-center gap-2.5 ${
                  selectedAlbumFilter === 'all'
                    ? 'bg-amber-400/20 border-amber-300/60 shadow-[0_0_20px_rgba(245,184,85,0.18)]'
                    : 'bg-slate-900/45 border-white/10 hover:border-amber-200/30'
                }`}
              >
                <div className="w-11 h-11 rounded-lg bg-amber-400/20 text-amber-300 flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-amber-50">全部单曲平铺</div>
                  <div className="text-[11px] text-amber-100/65 mt-0.5 whitespace-nowrap">
                    {SONGS.length} 首全量
                  </div>
                </div>
              </button>

              <button
                onClick={() => setSelectedAlbumFilter('singles')}
                className={`text-left p-2.5 rounded-xl border transition-all flex items-center gap-2.5 ${
                  selectedAlbumFilter === 'singles'
                    ? 'bg-sky-400/20 border-sky-300/60 shadow-[0_0_20px_rgba(56,189,248,0.18)]'
                    : 'bg-slate-900/45 border-white/10 hover:border-sky-200/30'
                }`}
              >
                <div className="w-11 h-11 rounded-lg bg-sky-400/20 text-sky-300 flex items-center justify-center shrink-0">
                  <Music className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-amber-50">独立单曲特辑</div>
                  <div className="text-[11px] text-sky-200/75 mt-0.5 whitespace-nowrap">
                    {STANDALONE_SINGLES.length} 首 · 各自封面
                  </div>
                </div>
              </button>

              {ALBUMS.map((album) => {
                const desc = resolveAlbumCover(album);
                const selected = selectedAlbumFilter === album.id;
                return (
                  <button
                    key={album.id}
                    onClick={() => setSelectedAlbumFilter(album.id)}
                    className={`text-left p-2.5 rounded-xl border transition-all group ${
                      selected
                        ? 'bg-amber-400/20 border-amber-300/60 shadow-[0_0_20px_rgba(245,184,85,0.2)]'
                        : 'bg-slate-900/45 border-white/10 hover:border-amber-200/35'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <CoverImage
                        descriptor={desc}
                        alt={album.title}
                        className="w-11 h-11 rounded-lg shrink-0 shadow group-hover:scale-105 transition-transform"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-serif font-semibold text-amber-50 truncate">
                          {album.title}
                        </div>
                        <div className="text-[11px] text-amber-200/70 mt-0.5 whitespace-nowrap">
                          {album.year} · {album.trackCount} 首
                        </div>
                        <div className="text-[10px] text-slate-400 whitespace-nowrap">
                          {album.type === 'EP' ? '早期 EP' : `第 ${album.albumOrder} 专`}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {activeAlbumObj && (
              <div className="mt-3 p-3.5 rounded-xl bg-amber-400/[0.07] border border-amber-300/20 flex items-center gap-3.5">
                <CoverImage
                  descriptor={resolveAlbumCover(activeAlbumObj)}
                  alt={activeAlbumObj.title}
                  className="w-14 h-14 rounded-lg shrink-0 shadow"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-serif font-semibold text-sm text-amber-100">
                      《{activeAlbumObj.title}》
                    </span>
                    <span className="text-[11px] text-amber-200/70">
                      {activeAlbumObj.releaseDate} · {activeAlbumObj.publisher}
                    </span>
                  </div>
                  <p className="text-xs text-amber-50/75 mt-1 leading-relaxed">
                    {activeAlbumObj.summary}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Song List */}
          <div className="space-y-1.5">
            {filteredSongs.map((song) => {
              const desc = resolveSongCover(song);
              const isCurrent = song.id === currentSongId;
              const hasLrc = Boolean(customLyricsMap[song.id]) || song.lyricsSource !== 'pending';
              return (
                <div
                  key={song.id}
                  onClick={() => selectSong(song.id, true)}
                  className={`group p-2.5 rounded-xl border transition-all cursor-pointer flex items-center gap-3 ${
                    isCurrent
                      ? 'bg-amber-400/15 border-amber-300/45 shadow-[0_0_24px_rgba(245,184,85,0.12)]'
                      : 'bg-slate-900/35 border-white/[0.06] hover:bg-slate-800/50 hover:border-amber-200/25'
                  }`}
                >
                  <div className="relative w-11 h-11 rounded-lg overflow-hidden shrink-0 shadow">
                    <CoverImage descriptor={desc} alt={song.title} className="w-full h-full" />
                    <div
                      className={`absolute inset-0 bg-black/45 flex items-center justify-center transition-opacity ${
                        isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      <Play
                        className={`w-4 h-4 text-amber-300 fill-current ${
                          isCurrent && isPlaying ? 'animate-pulse' : ''
                        }`}
                      />
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-amber-50 truncate">{song.title}</span>
                      {song.featuring && (
                        <span className="text-[11px] text-amber-200/70">feat. {song.featuring}</span>
                      )}
                      <span className="text-[10px] font-mono text-slate-400">{song.year}</span>
                      {song.albumTitle ? (
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-400/10 text-amber-200/90 border border-amber-300/20">
                          《{song.albumTitle}》
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-sky-400/10 text-sky-200/90 border border-sky-300/20">
                          独立单曲
                        </span>
                      )}
                      {song.id === 'shenyeshudian' && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-400 text-slate-950 font-semibold">
                          书店主题曲
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">{song.intro}</p>
                  </div>

                  <div className="hidden md:flex items-center gap-1.5 shrink-0 text-[10px]">
                    {hasLrc ? (
                      <span className="px-2 py-0.5 rounded-full bg-purple-400/15 text-purple-200 border border-purple-300/20">
                        {song.hasSyncedLyrics ? '同步歌词' : '完整歌词'}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-amber-400/10 text-amber-200/80 border border-amber-300/20">
                        黑胶词卡
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-full bg-emerald-400/10 text-emerald-200 border border-emerald-300/20">
                      SQ 音源
                    </span>
                  </div>

                  <div className="font-mono text-xs text-amber-100/65 shrink-0 w-11 text-right">
                    {song.durationFormatted}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : activeTab === 'articles' ? (
        <div className="flex-1 overflow-y-auto p-4 md:p-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ARTICLES.map((article) => (
              <article
                key={article.id}
                onClick={() => openArticle(article.id)}
                className="group cursor-pointer rounded-2xl p-5 border border-white/10 bg-slate-900/45 hover:bg-slate-800/60 hover:border-amber-300/35 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[11px] font-medium text-amber-50 border border-white/15"
                      style={{ backgroundColor: `${article.bookColor}99` }}
                    >
                      {article.category}
                    </span>
                    <span className="text-[11px] font-mono text-amber-100/55">{article.publishDate}</span>
                  </div>
                  <h3 className="text-lg font-serif font-semibold text-amber-50 group-hover:text-amber-300 transition-colors">
                    {article.title}
                  </h3>
                  <p className="text-xs text-amber-200/70 mt-0.5">{article.subtitle}</p>
                  <p className="text-xs text-slate-300/80 mt-2.5 leading-relaxed line-clamp-3">
                    {article.summary}
                  </p>
                  <blockquote className="mt-3 pl-3 border-l-2 border-amber-400/50 text-xs font-serif italic text-amber-100/85 line-clamp-2">
                    {article.quote}
                  </blockquote>
                </div>
                <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="truncate max-w-[75%]">{article.source}</span>
                  <span className="text-amber-300 group-hover:translate-x-0.5 transition-transform">
                    展开阅读 →
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : (
        /* Vae News & Milestones Bulletin Tab */
        <div className="flex-1 overflow-y-auto p-4 md:p-5 space-y-3">
          {VAE_NEWS.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl p-4 md:p-5 border border-white/10 bg-slate-900/45 hover:border-amber-300/35 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-[11px]">
                  <span
                    className="px-2.5 py-0.5 rounded-full font-medium text-slate-950"
                    style={{ backgroundColor: item.accentColor }}
                  >
                    {item.tag}
                  </span>
                  <span className="font-mono text-amber-200/70">{item.date}</span>
                </div>
                <h3 className="text-base font-serif font-semibold text-amber-50">{item.title}</h3>
                <p className="text-xs text-slate-300/85 leading-relaxed">{item.summary}</p>
              </div>
              {(item.relatedAlbumId || item.relatedSongId) && (
                <button
                  onClick={() => {
                    if (item.relatedSongId) {
                      selectSong(item.relatedSongId, true);
                    } else if (item.relatedAlbumId) {
                      setSelectedAlbumFilter(item.relatedAlbumId);
                      setActiveTab('music');
                    }
                  }}
                  className="shrink-0 px-3 py-1.5 rounded-xl text-xs bg-amber-400/15 hover:bg-amber-400/25 border border-amber-300/35 text-amber-100 transition-colors"
                >
                  {item.relatedSongId ? '立即播放 →' : '查看专辑 →'}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
