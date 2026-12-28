import React from 'react';
import { BookOpen, Coffee, Disc3, Headphones, Keyboard, Sparkles, X } from 'lucide-react';
import { useNookStore } from '../store/useNookStore';

export const BookstoreGuideModal: React.FC = () => {
  const guideModalOpen = useNookStore((s) => s.guideModalOpen);
  const setGuideModalOpen = useNookStore((s) => s.setGuideModalOpen);

  if (!guideModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => setGuideModalOpen(false)}
    >
      <div
        className="glass-panel rounded-3xl w-full max-w-2xl max-h-[85vh] overflow-y-auto p-6 border border-amber-300/40 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-amber-200 text-xs tracking-widest uppercase">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>VAE NOOK · 漫游与彩蛋指南</span>
            </div>
            <h2 className="text-xl font-serif text-amber-50 mt-1">欢迎光临《深夜书店》</h2>
          </div>
          <button
            onClick={() => setGuideModalOpen(false)}
            className="p-1.5 rounded-xl bg-white/5 hover:bg-white/15 text-slate-300 hover:text-amber-100 transition-colors"
            aria-label="关闭指南"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-2xl bg-slate-900/55 border border-white/10 p-3.5 space-y-1.5">
            <div className="font-semibold text-amber-200 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-pink-300" />
              四季自动专属曲目
            </div>
            <p className="text-slate-300/90 leading-relaxed">
              打开左下角「昼夜·四季·天气」，切换四季会自动派小店长取来当季主题曲：
            </p>
            <div className="grid grid-cols-2 gap-1 text-[11px] text-amber-100/90 pt-0.5">
              <span>🌸 春 · 《七号公园》</span>
              <span>🌿 夏 · 《我乐意》</span>
              <span>🍁 秋 · 《如约而至》</span>
              <span>❄️ 冬 · 《千百度》</span>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-900/55 border border-white/10 p-3.5 space-y-1.5">
            <div className="font-semibold text-amber-200 flex items-center gap-1.5">
              <span>🐾</span>
              格洛米自由溜达与互动
            </div>
            <p className="text-slate-300/90 leading-relaxed">
              小柯基会在一楼自由溜达、去地毯打滚、跟在店长身后散步。点击格洛米或顶栏「逗格洛米」，可
              <strong className="text-amber-100 font-medium">
                摸摸头、喂小饼干（跑去狗盆干饭）、丢球（冲去地毯追球）、点《有何不可》
              </strong>
              ，还可一键「跟随格洛米」或「喊回狗窝」。
            </p>
          </div>

          <div className="rounded-2xl bg-slate-900/55 border border-white/10 p-3.5 space-y-1.5">
            <div className="font-semibold text-amber-200 flex items-center gap-1.5">
              <Disc3 className="w-3.5 h-3.5 text-sky-300" />
              一楼全息 CD 墙 & 咖啡吧台
            </div>
            <p className="text-slate-300/90 leading-relaxed">
              进入一楼点击北墙任意专辑，展开科技感
              <strong className="text-amber-100 font-medium">全息单曲投影</strong>
              ；点播任意歌曲后，小店长会绕开家具走向对应槽位取碟、端到东侧黑胶唱机自动播放。点击咖啡机或许嵩实拍海报也有惊喜互动！
            </p>
          </div>

          <div className="rounded-2xl bg-slate-900/55 border border-white/10 p-3.5 space-y-1.5">
            <div className="font-semibold text-amber-200 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-emerald-300" />
              嵩鼠专属 3D 隐藏彩蛋（均可点击！）
            </div>
            <p className="text-slate-300/90 leading-relaxed">
              西墙挂着<strong className="text-purple-200 font-medium">紫色应援围巾</strong>与
              <strong className="text-amber-100 font-medium">《青年晚报》黑色礼帽</strong>；中岛木桌摆着
              <strong className="text-sky-200 font-medium">《海上灵光》精装书</strong>与
              <strong className="text-amber-100 font-medium">复古相机《摄影艺术》</strong>；窗边桌上有
              <strong className="text-rose-200 font-medium">永生玫瑰玻璃罩</strong>与
              <strong className="text-amber-100 font-medium">《青年晚报》特刊</strong>；二楼藏有
              <strong className="text-emerald-200 font-medium">《庐州月》宣纸墨宝</strong>、悬浮土星
              <strong className="text-sky-200 font-medium">《时间简史》</strong>与
              <strong className="text-purple-200 font-medium">紫色应援棒</strong>！
            </p>
          </div>

          <div className="rounded-2xl bg-slate-900/55 border border-white/10 p-3.5 space-y-1.5">
            <div className="font-semibold text-amber-200 flex items-center gap-1.5">
              <Headphones className="w-3.5 h-3.5 text-amber-300" />
              四季氛围声 & 本地无损音频
            </div>
            <p className="text-slate-300/90 leading-relaxed">
              点击右下角「氛围声」可一键开启随四季变化的风铃/夏风/秋雨/冬雪与柔和钢琴伴奏；展开右侧播放面板还支持挂载本地{' '}
              <code className="px-1 py-0.5 rounded bg-white/10 text-amber-100 text-[10px]">.mp3 / .flac / .wav</code>{' '}
              原声文件与{' '}
              <code className="px-1 py-0.5 rounded bg-white/10 text-amber-100 text-[10px]">.lrc</code> 同步歌词。
            </p>
          </div>

          <div className="rounded-2xl bg-slate-900/55 border border-white/10 p-3.5 space-y-1.5">
            <div className="font-semibold text-amber-200 flex items-center gap-1.5">
              <Keyboard className="w-3.5 h-3.5 text-purple-300" />
              实用快捷操作
            </div>
            <ul className="text-slate-300/90 space-y-1">
              <li className="flex items-center justify-between">
                <span>播放 / 暂停</span>
                <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-amber-100 font-mono text-[10px]">Space</kbd>
              </li>
              <li className="flex items-center justify-between">
                <span>关闭当前浮窗 / 抽屉</span>
                <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-amber-100 font-mono text-[10px]">Esc</kbd>
              </li>
              <li className="flex items-center justify-between">
                <span>室外 / 剖切视角旋转缩放</span>
                <span className="text-amber-100/80 text-[10px]">鼠标拖拽 / 滚轮</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex items-center justify-between pt-1 text-[11px] text-amber-200/70">
          <span className="inline-flex items-center gap-1.5">
            <Coffee className="w-3.5 h-3.5 text-amber-300" />
            留一盏不打烊的灯 · 致敬许嵩的音乐与文字世界
          </span>
          <button
            onClick={() => setGuideModalOpen(false)}
            className="px-4 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-semibold hover:bg-amber-300 transition-colors"
          >
            开始漫游
          </button>
        </div>
      </div>
    </div>
  );
};
