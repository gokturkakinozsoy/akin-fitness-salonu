import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Compass, Home, SearchX } from 'lucide-react';

export default function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <main className="flex-1 min-h-[60vh] flex items-center justify-center bg-[#121416] px-6 py-20">
      <div className="max-w-lg w-full text-center space-y-6 rounded-2xl border border-white/[0.08] bg-[#1a1d20]/80 p-8 sm:p-10 shadow-2xl">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-[#00ff66]/10 border border-[#00ff66]/25 flex items-center justify-center text-[#00ff66]">
          <SearchX className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#00ff66]">
            {t('notFound.code')}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#e2e8f0]">
            {t('notFound.title')}
          </h1>
          <p className="text-sm text-[#94a3b8] leading-relaxed">
            {t('notFound.description')}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#00ff66] text-[#121416] font-semibold text-sm hover:bg-[#00e65c] transition-colors"
          >
            <Home className="w-4 h-4" />
            <span>{t('notFound.homeButton')}</span>
          </Link>
          <Link
            to="/kesfet"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white/[0.06] border border-white/[0.12] text-[#e2e8f0] font-medium text-sm hover:bg-white/[0.1] transition-colors"
          >
            <Compass className="w-4 h-4" />
            <span>{t('notFound.exploreButton')}</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
