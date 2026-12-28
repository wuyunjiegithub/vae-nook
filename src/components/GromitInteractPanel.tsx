import React from 'react';
import { Footprints, Hand, Heart, Home, Music2, Sparkles, Utensils, Video, X } from 'lucide-react';
import { useNookStore } from '../store/useNookStore';
import { GromitActionType } from '../types/archive';

const ACTIONS: {
  id: Exclude<GromitActionType, 'idle'>;
  label: string;
  sub: string;
  icon: React.ReactNode;
  accent: string;
}[] = [
  {
    id: 'pet',
    label: '摸摸头',
    sub: '飘爱心摇尾',
    icon: <Hand className="w-3.5 h-3.5" />,
    accent: 'hover:border-pink-300/60 hover:bg-pink-400/20 text-pink-100',
  },
  {
    id: 'treat',
    label: '喂小饼干',
    sub: '跑去狗盆干饭',
    icon: <Utensils className="w-3.5 h-3.5" />,
    accent: 'hover:border-amber-300/60 hover:bg-amber-400/20 text-amber-100',
  },
  {
    id: 'play',
    label: '丢球玩耍',
    sub: '冲去地毯追球',
    icon: <Sparkles className="w-3.5 h-3.5" />,
    accent: 'hover:border-emerald-300/60 hover:bg-emerald-400/20 text-emerald-100',
  },
  {
    id: 'sing',
    label: '听《有何不可》',
    sub: '格洛米专属曲',
    icon: <Music2 className="w-3.5 h-3.5" />,
    accent: 'hover:border-sky-300/60 hover:bg-sky-400/20 text-sky-100',
  },
];

export const GromitInteractPanel: React.FC = () => {
  const gromitPanelOpen = useNookStore((s) => s.gromitPanelOpen);
  const gromitAction = useNookStore((s) => s.gromitAction);
  const gromitActionUntil = useNookStore((s) => s.gromitActionUntil);
  const gromitMood = useNookStore((s) => s.gromitMood);
  const gromitSpeech = useNookStore((s) => s.gromitSpeech);
  const gromitFreeRoam = useNookStore((s) => s.gromitFreeRoam);
  const gromitStatusText = useNookStore((s) => s.gromitStatusText);
  const viewSpace = useNookStore((s) => s.viewSpace);
  const playerExpanded = useNookStore((s) => s.playerExpanded);

  const interactGromit = useNookStore((s) => s.interactGromit);
  const setGromitPanelOpen = useNookStore((s) => s.setGromitPanelOpen);
  const toggleGromitFreeRoam = useNookStore((s) => s.toggleGromitFreeRoam);
  const callGromitHome = useNookStore((s) => s.callGromitHome);
  const setViewSpace = useNookStore((s) => s.setViewSpace);

  if (!gromitPanelOpen) return null;

  const isFollowingGromit = viewSpace === 'follow_gromit';
  const activeAction = Date.now() < gromitActionUntil ? gromitAction : 'idle';

  return (
    <div
      className={`fixed top-20 z-30 w-[320px] max-w-[calc(100vw-2rem)] transition-all ${
        playerExpanded ? 'right-[370px]' : 'right-4'
      }`}
    >
      <div className="glass-panel rounded-2xl p-3.5 border border-amber-300/40 shadow-[0_14px_40px_rgba(0,0,0,0.55)] space-y-2.5">
        {/* Header: Gromit Title + Affection Hearts + Follow Cam + Close */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-xl bg-amber-400/20 border border-amber-300/45 flex items-center justify-center text-sm">
              🐾
            </span>
            <div>
              <div className="text-xs font-semibold text-amber-50">格洛米 · 书店小柯基</div>
              <div className="flex items-center gap-0.5 mt-0.5">
                {Array.from({ length: 5 }, (_, idx) => (
                  <Heart
                    key={idx}
                    className={`w-3 h-3 transition-all ${
                      idx < gromitMood ? 'text-pink-400 fill-pink-400' : 'text-slate-600'
                    }`}
                  />
                ))}
                <span className="text-[10px] text-amber-200/70 ml-1">心情值</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setViewSpace(isFollowingGromit ? 'floor1' : 'follow_gromit', 'E')}
              className={`px-2 py-1 rounded-lg border text-[10px] inline-flex items-center gap-1 transition-colors ${
                isFollowingGromit
                  ? 'bg-amber-400 text-slate-950 border-amber-300 font-semibold'
                  : 'bg-amber-400/18 hover:bg-amber-400/32 border-amber-300/40 text-amber-100'
              }`}
            >
              <Video className="w-3 h-3" />
              {isFollowingGromit ? '跟随中' : '跟随格洛米'}
            </button>
            <button
              onClick={() => setGromitPanelOpen(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-amber-100 hover:bg-white/10 transition-colors"
              aria-label="关闭格洛米互动面板"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Live Roaming Status Pill */}
        <div className="flex items-center gap-1.5 text-[10px] text-emerald-200/90 px-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
          <span className="truncate">{gromitStatusText}</span>
        </div>

        {/* Gromit Live Reaction Speech Bubble */}
        <div className="rounded-xl bg-[#0b1324]/75 border border-amber-200/20 px-3 py-2 text-[11px] text-amber-100/95 leading-relaxed">
          {gromitSpeech}
        </div>

        {/* 4 Tactile Interactive Action Buttons */}
        <div className="grid grid-cols-2 gap-1.5">
          {ACTIONS.map((act) => {
            const isActive = activeAction === act.id;
            return (
              <button
                key={act.id}
                onClick={() => interactGromit(act.id)}
                className={`px-2.5 py-2 rounded-xl border text-left transition-all flex items-center gap-2 ${
                  isActive
                    ? 'bg-amber-400/25 border-amber-300/70 text-amber-50 shadow-[0_0_16px_rgba(251,191,36,0.22)]'
                    : `bg-slate-900/55 border-white/10 ${act.accent}`
                }`}
              >
                <span className="shrink-0 opacity-90">{act.icon}</span>
                <div className="min-w-0">
                  <div className="text-[11px] font-medium leading-tight truncate">{act.label}</div>
                  <div className="text-[9px] text-slate-400 leading-tight truncate">{act.sub}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Free-Roam Toggle & Call Back To Pet Bed */}
        <div className="grid grid-cols-2 gap-1.5 pt-0.5">
          <button
            onClick={toggleGromitFreeRoam}
            className={`py-1.5 px-2.5 rounded-xl border text-[11px] inline-flex items-center justify-center gap-1.5 transition-all ${
              gromitFreeRoam
                ? 'bg-emerald-400/20 border-emerald-300/55 text-emerald-100 font-medium'
                : 'bg-slate-900/55 border-white/10 text-slate-300 hover:border-white/25'
            }`}
          >
            <Footprints className="w-3.5 h-3.5" />
            {gromitFreeRoam ? '自由溜达中' : '开启自由溜达'}
          </button>
          <button
            onClick={callGromitHome}
            className="py-1.5 px-2.5 rounded-xl border bg-slate-900/55 border-white/10 hover:border-amber-300/50 hover:bg-amber-400/15 text-amber-100/90 text-[11px] inline-flex items-center justify-center gap-1.5 transition-all"
          >
            <Home className="w-3.5 h-3.5" />
            喊回狗窝
          </button>
        </div>
      </div>
    </div>
  );
};
