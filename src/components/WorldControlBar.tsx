import React from 'react';
import {
  Building2,
  CloudRain,
  CloudSnow,
  Compass,
  DoorOpen,
  Eye,
  Flower2,
  Layers,
  Leaf,
  Moon,
  SlidersHorizontal,
  Snowflake,
  Sun,
  Sunrise,
  Sunset,
  UserRound,
  Wind,
} from 'lucide-react';
import { SEASON_SONGS, useNookStore } from '../store/useNookStore';
import { CompassDir, SeasonType, ViewSpace, WeatherType } from '../types/archive';

const SPACE_BUTTONS: { id: ViewSpace; label: string; icon: React.ReactNode }[] = [
  { id: 'outdoor', label: '室外全景', icon: <Building2 className="w-3.5 h-3.5" /> },
  { id: 'floor1', label: '进一楼', icon: <DoorOpen className="w-3.5 h-3.5" /> },
  { id: 'floor2', label: '上二楼', icon: <Layers className="w-3.5 h-3.5" /> },
  { id: 'follow_keeper', label: '跟随店长', icon: <UserRound className="w-3.5 h-3.5" /> },
  { id: 'dollhouse', label: '微缩剖切', icon: <Eye className="w-3.5 h-3.5" /> },
];

const FLOOR1_COMPASS: { dir: CompassDir; label: string }[] = [
  { dir: 'N', label: '北 · CD与单曲墙' },
  { dir: 'E', label: '东 · 播放台与格洛米' },
  { dir: 'S', label: '南 · 反光橱窗街景' },
  { dir: 'W', label: '西 · 专业咖啡吧台' },
];

const FLOOR2_COMPASS: { dir: CompassDir; label: string }[] = [
  { dir: 'S', label: '阁楼全景与窗景' },
  { dir: 'W', label: '西 · 吃茶去阅读角' },
  { dir: 'E', label: '东 · 时间简史与海报' },
  { dir: 'N', label: '北 · 退距览整面书墙' },
];

const SEASON_ATMOSPHERES: {
  id: SeasonType;
  label: string;
  weather: WeatherType;
  hour: number;
  wind: number;
  icon: React.ReactNode;
  activeClass: string;
}[] = [
  {
    id: 'spring',
    label: '春日落樱',
    weather: 'clear',
    hour: 15.2,
    wind: 0.42,
    icon: <Flower2 className="w-3.5 h-3.5" />,
    activeClass: 'bg-pink-400/25 border-pink-300/65 text-pink-100 font-medium',
  },
  {
    id: 'summer',
    label: '盛夏晴空',
    weather: 'clear',
    hour: 12.5,
    wind: 0.25,
    icon: <Sun className="w-3.5 h-3.5" />,
    activeClass: 'bg-emerald-400/25 border-emerald-300/65 text-emerald-100 font-medium',
  },
  {
    id: 'autumn',
    label: '深夜秋雨',
    weather: 'rain',
    hour: 22.8,
    wind: 0.35,
    icon: <Leaf className="w-3.5 h-3.5" />,
    activeClass: 'bg-amber-400/25 border-amber-300/65 text-amber-100 font-medium',
  },
  {
    id: 'winter',
    label: '初冬飘雪',
    weather: 'snow',
    hour: 17.5,
    wind: 0.3,
    icon: <Snowflake className="w-3.5 h-3.5" />,
    activeClass: 'bg-sky-300/25 border-sky-200/65 text-sky-100 font-medium',
  },
];

function getWeathersForSeason(season: SeasonType): { id: WeatherType; label: string; icon: React.ReactNode }[] {
  if (season === 'winter') {
    return [
      { id: 'clear', label: '冬日晴空', icon: <Sun className="w-3.5 h-3.5" /> },
      { id: 'snow', label: '漫天飞雪', icon: <CloudSnow className="w-3.5 h-3.5" /> },
    ];
  }
  const rainLabel = season === 'spring' ? '绵绵春雨' : season === 'summer' ? '盛夏阵雨' : '深夜秋雨';
  const clearLabel = season === 'spring' ? '晴朗落樱' : season === 'summer' ? '晴空万里' : '秋高气爽';
  return [
    { id: 'clear', label: clearLabel, icon: <Sun className="w-3.5 h-3.5" /> },
    { id: 'rain', label: rainLabel, icon: <CloudRain className="w-3.5 h-3.5" /> },
  ];
}

export function formatClockHour(hour: number): string {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour - Math.floor(hour)) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export const WorldControlBar: React.FC = () => {
  const viewSpace = useNookStore((s) => s.viewSpace);
  const compassDir = useNookStore((s) => s.compassDir);
  const keeperMessage = useNookStore((s) => s.keeperMessage);
  const timeOfDay = useNookStore((s) => s.timeOfDay);
  const autoTimeCycle = useNookStore((s) => s.autoTimeCycle);
  const season = useNookStore((s) => s.season);
  const weather = useNookStore((s) => s.weather);
  const windStrength = useNookStore((s) => s.windStrength);
  const worldPanelOpen = useNookStore((s) => s.worldPanelOpen);

  const setViewSpace = useNookStore((s) => s.setViewSpace);
  const setCompassDir = useNookStore((s) => s.setCompassDir);
  const setTimeOfDay = useNookStore((s) => s.setTimeOfDay);
  const toggleAutoTimeCycle = useNookStore((s) => s.toggleAutoTimeCycle);
  const setSeason = useNookStore((s) => s.setSeason);
  const setWeather = useNookStore((s) => s.setWeather);
  const setWindStrength = useNookStore((s) => s.setWindStrength);
  const setWorldPanelOpen = useNookStore((s) => s.setWorldPanelOpen);

  const isIndoor = viewSpace === 'floor1' || viewSpace === 'floor2';
  const compassOptions = viewSpace === 'floor2' ? FLOOR2_COMPASS : FLOOR1_COMPASS;

  return (
    <div className="fixed bottom-4 left-4 z-20 flex flex-col items-start gap-2 max-w-[calc(100vw-2rem)]">
      {/* Expandable Time / Season / Weather / Wind Control Popover */}
      {worldPanelOpen && (
        <div className="glass-panel rounded-2xl p-4 w-[352px] max-w-full space-y-3.5 text-xs">
          {/* Merged Four-Season Atmosphere Presets (switches season, curated daylight/weather & dedicated Xu Song track!) */}
          <div className="space-y-1.5">
            <span className="text-amber-200/85 font-medium block">四季氛围（切换自动点播专属曲目）</span>
            <div className="grid grid-cols-4 gap-1.5 text-[11px]">
              {SEASON_ATMOSPHERES.map((p) => {
                const active = season === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => {
                      setSeason(p.id);
                      setWeather(p.weather);
                      setTimeOfDay(p.hour);
                      setWindStrength(p.wind);
                    }}
                    className={`py-2 px-1 rounded-lg border flex flex-col items-center justify-center gap-1 transition-all ${
                      active
                        ? p.activeClass
                        : 'bg-slate-900/55 border-white/10 text-slate-300 hover:border-amber-200/35 hover:text-amber-50'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1 text-[10px] leading-tight">
                      {p.icon}
                      {p.label}
                    </span>
                    <span className="text-[9px] opacity-80 leading-tight truncate max-w-full">
                      《{SEASON_SONGS[p.id].title}》
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-amber-200/85 font-medium flex items-center gap-1.5">
                <Sun className="w-3.5 h-3.5 text-amber-300" />
                昼夜与日升日落
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-amber-100">{formatClockHour(timeOfDay)}</span>
                <button
                  onClick={toggleAutoTimeCycle}
                  className={`px-2 py-0.5 rounded-full text-[10px] border transition-colors ${
                    autoTimeCycle
                      ? 'bg-amber-400/25 border-amber-300/60 text-amber-100'
                      : 'bg-slate-900/60 border-white/10 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {autoTimeCycle ? '流动中' : '自动流逝'}
                </button>
              </div>
            </div>
            <input
              type="range"
              min={0}
              max={23.95}
              step={0.05}
              value={timeOfDay}
              onChange={(e) => setTimeOfDay(Number(e.target.value))}
              className="w-full accent-amber-400 cursor-pointer"
            />
            <div className="grid grid-cols-4 gap-1.5 text-[11px]">
              {[
                { label: '日出', hour: 6.2, icon: <Sunrise className="w-3 h-3" /> },
                { label: '白天', hour: 12.5, icon: <Sun className="w-3 h-3" /> },
                { label: '日落', hour: 17.7, icon: <Sunset className="w-3 h-3" /> },
                { label: '深夜', hour: 22.8, icon: <Moon className="w-3 h-3" /> },
              ].map((t) => (
                <button
                  key={t.label}
                  onClick={() => setTimeOfDay(t.hour)}
                  className="py-1 rounded-lg bg-slate-900/55 hover:bg-amber-400/20 border border-white/10 hover:border-amber-300/40 text-amber-100/85 flex items-center justify-center gap-1 transition-colors"
                >
                  {t.icon}
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-amber-200/85 font-medium block">
              当季天气与风力
              <span className="text-[10px] text-slate-400 font-normal ml-1.5">
                {season === 'winter' ? '（冬季支持晴空 / 飞雪）' : '（春夏秋支持晴朗 / 下雨）'}
              </span>
            </span>
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              {getWeathersForSeason(season).map((w) => (
                <button
                  key={w.id}
                  onClick={() => setWeather(w.id)}
                  className={`py-1.5 rounded-lg border flex items-center justify-center gap-1.5 transition-all ${
                    weather === w.id
                      ? 'bg-sky-400/25 border-sky-300/60 text-sky-100 font-medium'
                      : 'bg-slate-900/50 border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  {w.icon}
                  {w.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2.5 pt-0.5">
              <span className="text-[11px] text-slate-300 flex items-center gap-1 shrink-0">
                <Wind className="w-3.5 h-3.5 text-sky-300" />
                风力
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={windStrength}
                onChange={(e) => setWindStrength(Number(e.target.value))}
                className="flex-1 accent-sky-400 cursor-pointer"
              />
              <span className="font-mono text-[11px] text-sky-200 w-9 text-right">
                {Math.round(windStrength * 100)}%
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Live Storekeeper Activity Pill */}
      {viewSpace === 'follow_keeper' && (
        <div className="glass-panel rounded-2xl px-3.5 py-1.5 text-[11px] text-amber-100/90 flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>☕ 小店长动态：{keeperMessage}</span>
        </div>
      )}

      {/* Indoor Locked-Horizon Compass Bar (Only shown when standing inside Floor 1 or Floor 2!) */}
      {isIndoor && (
        <div className="glass-panel rounded-2xl p-1.5 flex flex-wrap items-center gap-1">
          <span className="text-[11px] text-amber-200/75 px-2 inline-flex items-center gap-1">
            <Compass className="w-3.5 h-3.5 text-amber-300" />
            {viewSpace === 'floor1' ? '一楼环游视角' : '二楼阅读视角'}
          </span>
          {compassOptions.map((c) => (
            <button
              key={c.dir}
              onClick={() => setCompassDir(c.dir)}
              className={`px-2.5 py-1 rounded-xl text-[11px] transition-all ${
                compassDir === c.dir
                  ? 'bg-amber-300 text-slate-950 font-semibold shadow'
                  : 'text-amber-100/75 hover:bg-white/10 hover:text-amber-50'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      )}

      {/* Primary Bottom Capsule: Atmosphere Toggle + Space Switcher (室外 / 一楼 / 二楼 / 剖切) */}
      <div className="glass-panel rounded-2xl p-1.5 flex flex-wrap items-center gap-1">
        <button
          onClick={() => setWorldPanelOpen(!worldPanelOpen)}
          className={`px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-all ${
            worldPanelOpen
              ? 'bg-sky-400 text-slate-950 shadow'
              : 'bg-sky-400/15 text-sky-200 hover:bg-sky-400/25 border border-sky-300/25'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          昼夜·四季·天气
        </button>

        <div className="w-px h-5 bg-white/10 mx-0.5 hidden sm:block" />

        {SPACE_BUTTONS.map((btn) => (
          <button
            key={btn.id}
            onClick={() => setViewSpace(btn.id)}
            className={`px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 transition-all ${
              viewSpace === btn.id
                ? 'bg-amber-400 text-slate-950 font-semibold shadow'
                : 'text-amber-100/80 hover:bg-white/10 hover:text-amber-50'
            }`}
          >
            {btn.icon}
            <span>{btn.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
