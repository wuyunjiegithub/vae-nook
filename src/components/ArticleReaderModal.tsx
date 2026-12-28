import React from 'react';
import { BookOpen, Calendar, Quote, X } from 'lucide-react';
import { ARTICLE_MAP } from '../data/articles';
import { useNookStore } from '../store/useNookStore';

export const ArticleReaderModal: React.FC = () => {
  const activeArticleId = useNookStore((s) => s.activeArticleId);
  const openArticle = useNookStore((s) => s.openArticle);

  if (!activeArticleId) return null;
  const article = ARTICLE_MAP[activeArticleId];
  if (!article) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 md:p-8"
      onClick={() => openArticle(null)}
    >
      <div
        className="w-full max-w-2xl max-h-[86vh] rounded-2xl overflow-hidden border border-amber-200/20 shadow-2xl flex flex-col bg-[#141926]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Warm Book Header */}
        <div
          className="px-6 py-5 border-b border-amber-200/15 flex items-start justify-between gap-4"
          style={{
            background: `linear-gradient(135deg, ${article.bookColor}55, rgba(16, 22, 36, 0.92))`,
          }}
        >
          <div>
            <div className="flex items-center gap-2 text-xs text-amber-200/80 mb-1.5">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-300/25">
                <BookOpen className="w-3 h-3" />
                {article.category}
              </span>
              <span className="inline-flex items-center gap-1 text-amber-100/60">
                <Calendar className="w-3 h-3" />
                {article.publishDate}
              </span>
            </div>
            <h2 className="text-2xl font-serif font-bold text-amber-50">{article.title}</h2>
            <p className="text-sm text-amber-100/75 mt-1">{article.subtitle}</p>
          </div>
          <button
            onClick={() => openArticle(null)}
            className="p-2 rounded-full bg-white/5 hover:bg-white/15 text-amber-100/80 transition-colors"
            aria-label="关闭阅读窗"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Reading Body */}
        <div className="flex-1 overflow-y-auto px-6 md:px-8 py-6 space-y-5">
          <blockquote className="relative pl-4 py-3 pr-4 rounded-xl bg-amber-400/[0.08] border-l-2 border-amber-400 text-amber-100/95 font-serif text-base leading-relaxed">
            <Quote className="w-4 h-4 text-amber-400/60 mb-1.5" />
            {article.quote}
          </blockquote>

          <div className="space-y-4 text-sm md:text-[15px] leading-8 text-amber-50/85 font-serif">
            {article.paragraphs.map((p, idx) => (
              <p key={idx} className="indent-7">
                {p}
              </p>
            ))}
          </div>

          <div className="pt-4 border-t border-white/10 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-2">
            <span>出处：{article.source}</span>
            <span>深夜书店 · 许嵩文字档案馆</span>
          </div>
        </div>
      </div>
    </div>
  );
};
