import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Search,
  User,
} from 'lucide-react';
import type { BlogCategory } from './types/fitness';
import { BLOG_ARTICLES, getBlogArticleBySlug } from './data/seoContentData';

const BLOG_CATEGORIES: ReadonlyArray<'Tümü' | BlogCategory> = [
  'Tümü',
  'Antrenman',
  'Beslenme',
  'Toparlanma',
  'Başlangıç',
];

function formatTrDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default function BlogPage() {
  const { slug } = useParams<{ slug?: string }>();
  const navigate = useNavigate();

  const [selectedCategory, setSelectedCategory] = useState<'Tümü' | BlogCategory>(
    'Tümü'
  );
  const [searchQuery, setSearchQuery] = useState('');

  const activeArticle = useMemo(() => getBlogArticleBySlug(slug), [slug]);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr');
    return BLOG_ARTICLES.filter((article) => {
      if (selectedCategory !== 'Tümü' && article.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        article.title.toLocaleLowerCase('tr').includes(q) ||
        article.excerpt.toLocaleLowerCase('tr').includes(q) ||
        article.keywords.some((kw) => kw.toLocaleLowerCase('tr').includes(q))
      );
    });
  }, [selectedCategory, searchQuery]);

  if (slug && activeArticle) {
    const related = BLOG_ARTICLES.filter(
      (a) => a.slug !== activeArticle.slug
    ).slice(0, 3);

    return (
      <article className="py-14 lg:py-20 flex-1">
        <div className="max-w-[860px] mx-auto px-6 space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/blog"
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#94a3b8] hover:text-[#00ff66] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Tüm Rehberlere Dön</span>
            </Link>
            <span className="text-xs text-[#94a3b8]">
              {activeArticle.category} · {activeArticle.readTimeMin} dk okuma ·{' '}
              {formatTrDate(activeArticle.publishedAt)}
            </span>
          </div>

          <header className="space-y-4">
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#e2e8f0] tracking-wide leading-tight">
              {activeArticle.title}
            </h1>
            <p className="text-base text-[#cbd5e1] leading-relaxed">
              {activeArticle.excerpt}
            </p>
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#94a3b8] pt-1">
              <span className="inline-flex items-center gap-1.5 text-[#e2e8f0] font-medium">
                <User className="w-3.5 h-3.5 text-[#00ff66]" />
                {activeArticle.authorName}
              </span>
              <span>{activeArticle.authorTitle}</span>
            </div>
          </header>

          <div className="aspect-[16/9] w-full rounded-2xl overflow-hidden bg-[#1a1d20] border border-white/[0.08]">
            <img
              src={activeArticle.coverImage}
              alt={activeArticle.coverAlt}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>

          {/* Key Takeaways */}
          <div className="rounded-xl bg-[#1a1d20] border border-[#00ff66]/25 p-5 sm:p-6 space-y-3">
            <p className="text-xs font-semibold text-[#00ff66] uppercase tracking-wider">
              Öne Çıkan Çıkarımlar
            </p>
            <ul className="space-y-2.5">
              {activeArticle.keyTakeaways.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-sm text-[#e2e8f0] leading-relaxed"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#00ff66] shrink-0 mt-1" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Body Sections */}
          <div className="space-y-8">
            {activeArticle.sections.map((section, idx) => (
              <section key={idx} className="space-y-3.5">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#e2e8f0] tracking-wide">
                  {section.heading}
                </h2>
                {section.paragraphs.map((p, pIdx) => (
                  <p
                    key={pIdx}
                    className="text-sm sm:text-base text-[#cbd5e1] leading-relaxed"
                  >
                    {p}
                  </p>
                ))}
                {section.bulletPoints && section.bulletPoints.length > 0 && (
                  <ul className="space-y-2 pl-1 pt-1">
                    {section.bulletPoints.map((bp, bIdx) => (
                      <li
                        key={bIdx}
                        className="flex items-start gap-2.5 text-sm text-[#cbd5e1]"
                      >
                        <span
                          aria-hidden="true"
                          className="text-[#00ff66] font-bold mt-0.5"
                        >
                          —
                        </span>
                        <span>{bp}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {section.callout && (
                  <div className="rounded-xl bg-[#16191d] border border-white/[0.1] p-4 text-xs sm:text-sm text-[#e2e8f0] leading-relaxed">
                    {section.callout}
                  </div>
                )}
              </section>
            ))}
          </div>

          {/* CTA Banner */}
          <div className="rounded-2xl bg-[#1a1d20] border border-[#00ff66]/30 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-1.5 max-w-lg">
              <p className="text-xs font-semibold text-[#00ff66] uppercase tracking-wider">
                Teoriyi Pratiğe Dönüştürün
              </p>
              <h3 className="font-display text-2xl font-bold text-[#e2e8f0]">
                Hedefinize Özel Program & Ücretsiz Salon Turu
              </h3>
              <p className="text-xs sm:text-sm text-[#94a3b8]">
                Kadıköy şubemizde ücretsiz vücut analizi ve başlangıç görüşmesi için
                randevunuzu hemen oluşturun.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => navigate('/on-kayit')}
                className="px-4 py-2.5 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-bold hover:bg-[#10b981] transition-colors cursor-pointer whitespace-nowrap"
              >
                Ücretsiz Tur Randevusu
              </button>
              <button
                type="button"
                onClick={() => navigate('/sanal-tur')}
                className="px-4 py-2.5 rounded-lg bg-[#121416] border border-white/[0.12] text-[#e2e8f0] text-xs font-semibold hover:border-[#00ff66] hover:text-[#00ff66] transition-colors cursor-pointer whitespace-nowrap"
              >
                Salonu Sanal Gez
              </button>
            </div>
          </div>

          {/* Related Articles */}
          <div className="pt-4 border-t border-white/[0.08] space-y-5">
            <h2 className="font-display text-2xl font-bold text-[#e2e8f0]">
              Diğer Beslenme & Antrenman Rehberleri
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {related.map((post) => (
                <Link
                  key={post.slug}
                  to={`/blog/${post.slug}`}
                  className="group rounded-xl bg-[#1a1d20] border border-white/[0.08] hover:border-[#00ff66]/45 overflow-hidden flex flex-col transition-colors"
                >
                  <div className="aspect-[16/10] bg-[#121416] overflow-hidden">
                    <img
                      src={post.coverImage}
                      alt={post.coverAlt}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                    <div className="space-y-1.5">
                      <p className="text-[11px] text-[#00ff66] font-semibold">
                        {post.category} · {post.readTimeMin} dk
                      </p>
                      <h3 className="text-sm font-bold text-[#e2e8f0] group-hover:text-[#00ff66] transition-colors line-clamp-2">
                        {post.title}
                      </h3>
                    </div>
                    <span className="text-xs font-semibold text-[#94a3b8] group-hover:text-[#e2e8f0] inline-flex items-center gap-1 pt-1">
                      Rehberi Oku <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <section className="py-16 lg:py-20 flex-1">
      <div className="max-w-[1160px] mx-auto px-6 space-y-10">
        {/* Header */}
        <div className="border-b border-white/[0.08] pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#00ff66] uppercase tracking-wider mb-1.5 inline-flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Akın Fitness Bilgi Kütüphanesi</span>
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#e2e8f0] tracking-wide">
              Beslenme & Antrenman Rehberleri
            </h1>
            <p className="text-sm text-[#94a3b8] mt-2 leading-relaxed">
              Baş antrenörlerimiz ve spor beslenmesi uzmanlarımız tarafından
              hazırlanan bilimsel hipertrofi, yağ yakımı, toparlanma ve başlangıç
              rehberleri.
            </p>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-[#94a3b8] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rehber veya konu ara..."
              aria-label="Blog yazılarında ara"
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#1a1d20] border border-white/[0.1] text-xs sm:text-sm text-[#e2e8f0] placeholder-[#94a3b8]/60 focus:outline-none focus:border-[#00ff66]"
            />
          </div>
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {BLOG_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#00ff66] text-[#121416] border-[#00ff66]'
                    : 'bg-[#1a1d20] text-[#94a3b8] border-white/[0.08] hover:text-[#e2e8f0]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Articles Grid */}
        {filteredArticles.length === 0 ? (
          <div className="rounded-xl bg-[#1a1d20] border border-white/[0.08] p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-[#e2e8f0]">
              Aramanızla eşleşen rehber bulunamadı.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('Tümü');
                setSearchQuery('');
              }}
              className="text-xs font-semibold text-[#00ff66] hover:underline cursor-pointer"
            >
              Filtreleri temizle
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredArticles.map((article) => (
              <article
                key={article.slug}
                className="group rounded-2xl bg-[#1a1d20] border border-white/[0.08] hover:border-[#00ff66]/45 overflow-hidden flex flex-col transition-colors"
              >
                <Link
                  to={`/blog/${article.slug}`}
                  className="block aspect-[16/10] bg-[#121416] overflow-hidden"
                >
                  <img
                    src={article.coverImage}
                    alt={article.coverAlt}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </Link>
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#94a3b8] tabular-nums">
                      <span className="font-semibold text-[#00ff66]">
                        {article.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {article.readTimeMin} dk
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {formatTrDate(article.publishedAt)}
                      </span>
                    </div>

                    <Link to={`/blog/${article.slug}`} className="block">
                      <h2 className="font-display text-xl sm:text-2xl font-bold text-[#e2e8f0] group-hover:text-[#00ff66] transition-colors leading-snug">
                        {article.title}
                      </h2>
                    </Link>

                    <p className="text-xs sm:text-sm text-[#94a3b8] leading-relaxed line-clamp-3">
                      {article.excerpt}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-white/[0.07] flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#cbd5e1] font-medium">
                      {article.authorName}
                    </span>
                    <Link
                      to={`/blog/${article.slug}`}
                      className="text-xs font-semibold text-[#00ff66] inline-flex items-center gap-1 hover:underline whitespace-nowrap"
                    >
                      <span>Devamını Oku</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
