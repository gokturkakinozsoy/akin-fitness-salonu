import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import KvkkPolicyModal from './legal/KvkkPolicyModal';
import PWAInstallButton from './pwa/PWAInstallButton';
import LanguageSwitcher from './common/LanguageSwitcher';
import { getPrefetchHandlers } from '../utils/routePrefetch';

export default function Footer() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { navigateToPreRegister } = useAuth();
  const [showKvkkModal, setShowKvkkModal] = useState(false);

  return (
    <footer className="bg-[#121416] border-t border-white/[0.07] py-12 text-sm text-[#94a3b8]">
      <div className="max-w-[1200px] mx-auto px-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10 pb-8 border-b border-white/[0.07]">
          {/* Brand Column */}
          <div className="sm:col-span-2 lg:col-span-1 space-y-4">
            <div className="font-display text-2xl font-bold text-[#e2e8f0] tracking-wide">
              {t('brand.name')}
            </div>
            <p className="text-sm text-[#94a3b8] max-w-sm leading-relaxed">
              {t('footer.description')}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <PWAInstallButton variant="footer" />
              <LanguageSwitcher compact />
            </div>
          </div>

          {/* Quick Menu */}
          <div className="space-y-2.5">
            <div className="text-[11px] uppercase tracking-wider font-semibold text-[#e2e8f0]/90 mb-3.5">
              {t('footer.quickMenu')}
            </div>
            <ul className="space-y-2.5 text-sm leading-snug">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/kesfet')}
                  {...getPrefetchHandlers('explore')}
                  className="block w-full text-left hover:text-[#00ff66] transition-colors cursor-pointer"
                >
                  {t('footer.exploreRoutines')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/ders-programi')}
                  {...getPrefetchHandlers('classes')}
                  className="block w-full text-left hover:text-[#00ff66] transition-colors cursor-pointer"
                >
                  {t('footer.classes')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/uyelik')}
                  {...getPrefetchHandlers('membership')}
                  className="block w-full text-left hover:text-[#00ff66] transition-colors cursor-pointer"
                >
                  {t('footer.membershipQr')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/beslenme')}
                  {...getPrefetchHandlers('nutrition')}
                  className="block w-full text-left hover:text-[#00ff66] transition-colors cursor-pointer"
                >
                  {t('nav.nutrition')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateToPreRegister()}
                  {...getPrefetchHandlers('pre-register')}
                  className="block w-full text-left hover:text-[#00ff66] transition-colors cursor-pointer"
                >
                  {t('footer.preRegister')}
                </button>
              </li>
            </ul>
          </div>

          {/* Content, Tour & Feedback */}
          <div className="space-y-2.5">
            <div className="text-[11px] uppercase tracking-wider font-semibold text-[#e2e8f0]/90 mb-3.5">
              {t('footer.contentAndTour')}
            </div>
            <ul className="space-y-2.5 text-sm leading-snug">
              <li>
                <Link
                  to="/blog"
                  {...getPrefetchHandlers('blog')}
                  className="hover:text-[#00ff66] transition-colors"
                >
                  {t('footer.blog')}
                </Link>
              </li>
              <li>
                <Link
                  to="/sanal-tur"
                  {...getPrefetchHandlers('virtual-tour')}
                  className="hover:text-[#00ff66] transition-colors"
                >
                  {t('footer.virtualTour')}
                </Link>
              </li>
              <li>
                <Link
                  to="/galeri"
                  {...getPrefetchHandlers('gallery')}
                  className="hover:text-[#00ff66] transition-colors"
                >
                  {t('footer.gallery')}
                </Link>
              </li>
              <li>
                <Link
                  to="/sss"
                  {...getPrefetchHandlers('faq')}
                  className="hover:text-[#00ff66] transition-colors"
                >
                  {t('footer.faqFull')}
                </Link>
              </li>
              <li>
                <Link
                  to="/geri-bildirim"
                  {...getPrefetchHandlers('feedback')}
                  className="hover:text-[#00ff66] transition-colors"
                >
                  {t('footer.feedback')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Istanbul Local SEO Pages */}
          <div className="space-y-2.5">
            <div className="text-[11px] uppercase tracking-wider font-semibold text-[#e2e8f0]/90 mb-3.5">
              {t('footer.istanbulGuides')}
            </div>
            <ul className="space-y-2.5 text-sm leading-snug">
              <li>
                <Link
                  to="/kadikoy-fitness-salonu"
                  {...getPrefetchHandlers('local-seo')}
                  className="hover:text-[#00ff66] transition-colors"
                >
                  {t('footer.guideKadikoy')}
                </Link>
              </li>
              <li>
                <Link
                  to="/bagdat-caddesi-spor-salonu"
                  {...getPrefetchHandlers('local-seo')}
                  className="hover:text-[#00ff66] transition-colors"
                >
                  {t('footer.guideBagdat')}
                </Link>
              </li>
              <li>
                <Link
                  to="/atasehir-fitness-salonu"
                  {...getPrefetchHandlers('local-seo')}
                  className="hover:text-[#00ff66] transition-colors"
                >
                  {t('footer.guideAtasehir')}
                </Link>
              </li>
              <li>
                <Link
                  to="/uskudar-fitness-salonu"
                  {...getPrefetchHandlers('local-seo')}
                  className="hover:text-[#00ff66] transition-colors"
                >
                  {t('footer.guideUskudar')}
                </Link>
              </li>
              <li>
                <Link
                  to="/besiktas-spor-salonu"
                  {...getPrefetchHandlers('local-seo')}
                  className="hover:text-[#00ff66] transition-colors"
                >
                  {t('footer.guideBesiktas')}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <p>{t('footer.copyright')}</p>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => navigate('/kvkk')}
              {...getPrefetchHandlers('kvkk')}
              className="text-[#00ff66] hover:underline underline-offset-4 cursor-pointer transition-colors font-medium"
            >
              {t('footer.kvkkPage')}
            </button>
            <button
              type="button"
              onClick={() => setShowKvkkModal(true)}
              className="text-[#94a3b8] hover:text-[#00ff66] underline underline-offset-4 cursor-pointer transition-colors"
            >
              {t('footer.kvkkSummary')}
            </button>
          </div>
        </div>
      </div>

      <KvkkPolicyModal
        isOpen={showKvkkModal}
        onClose={() => setShowKvkkModal(false)}
      />
    </footer>
  );
}
