import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ArticleCard, ContactBand, PageIntro } from "@/components/site/blocks";
import { articleMatchesPractice } from "@/lib/article-practice";
import { getArticles, getCategories, getPracticeAreas } from "@/lib/data";
import { getDictionary } from "@/lib/dictionaries";
import { alternatesFor, href, isLocale } from "@/lib/routes";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string; practice?: string; page?: string }>;
};

const PAGE_SIZE = 12;

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const { category, practice, page } = await searchParams;
  const dict = getDictionary(locale);
  return {
    title: dict.insightsPage.metaTitle,
    description: dict.insightsPage.metaDescription,
    alternates: alternatesFor({ en: href("en", "insights"), fr: href("fr", "insights") }, locale),
    // Filtered and paginated views are for people, not for the index.
    robots: category || practice || page ? { index: false, follow: true } : undefined,
  };
}

export default async function InsightsPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { category, practice, page } = await searchParams;
  const dict = getDictionary(locale);
  const t = dict.insightsPage;

  const [categories, all, areas] = await Promise.all([
    getCategories(locale), getArticles(locale), getPracticeAreas(locale),
  ]);
  // Show only published practice areas represented by at least one published article.
  // Match both language slugs, with a stable English filter value in either locale.
  const represented = areas.filter((area) => all.some((article) => articleMatchesPractice(article, area)));
  const activePractice = represented.find((area) => area.slugs.en === practice || area.slugs.fr === practice);
  const active = activePractice ? undefined : categories.find((c) => c.slug === category);
  const filtered = activePractice
    ? all.filter((article) => articleMatchesPractice(article, activePractice))
    : active ? all.filter((article) => article.category?.slug === active.slug) : all;
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(pageCount, Math.max(1, Math.floor(Number(page)) || 1));
  const items = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const linkFor = (opts: { category?: string; practice?: string; page?: number }) => {
    const q = new URLSearchParams();
    if (opts.category) q.set("category", opts.category);
    if (opts.practice) q.set("practice", opts.practice);
    if (opts.page && opts.page > 1) q.set("page", String(opts.page));
    const s = q.toString();
    return `${href(locale, "insights")}${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <PageIntro title={t.title} lede={t.lede} crumbs={[{ label: dict.nav.homeLabel, href: href(locale) }, { label: t.title }]} />

      <section className="bg-stone py-16 md:py-20">
        <div className="shell">
          <nav aria-label={t.filterLabel} className="flex flex-wrap gap-2">
            {[{ slug: undefined as string | undefined, name: t.all }, ...categories].map((c) => {
              const isActive = !activePractice && (c.slug ?? null) === (active?.slug ?? null);
              return (
                <Link
                  key={c.slug ?? "all"}
                  href={linkFor({ category: c.slug })}
                  aria-current={isActive ? "page" : undefined}
                  className="inline-flex min-h-11 max-w-full items-center rounded-full border border-rule bg-white px-5 py-2.5 font-display text-[0.875rem] font-medium text-ink-soft transition-colors hover:border-gold-dark aria-[current=page]:border-gold aria-[current=page]:bg-gold aria-[current=page]:text-ink"
                >
                  {c.name}
                </Link>
              );
            })}
          </nav>

          {represented.length > 0 && (
            <div className="mt-6 border-t border-rule pt-6">
              <h2 id="practice-filter-heading" className="mb-3 font-display text-[0.9375rem] font-semibold text-ink">
                {t.practiceFilterLabel}
              </h2>
              <nav aria-labelledby="practice-filter-heading" className="flex flex-wrap gap-2">
                {represented.map((area) => (
                  <Link
                    key={area.id}
                    href={activePractice?.id === area.id ? linkFor({}) : linkFor({ practice: area.slugs.en })}
                    aria-current={activePractice?.id === area.id ? "page" : undefined}
                    className="inline-flex min-h-11 max-w-full items-center rounded-full border border-gold-dark bg-white px-5 py-2.5 font-display text-[0.875rem] font-medium text-ink transition-colors hover:bg-gold-light aria-[current=page]:border-gold aria-[current=page]:bg-gold"
                  >
                    {area.title}
                  </Link>
                ))}
              </nav>
            </div>
          )}

          {items.length === 0 ? (
            <p className="card mt-10 p-10 text-center text-slate">{t.empty}</p>
          ) : (
            <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((a) => (
                <li key={a.id}>
                  <ArticleCard article={a} locale={locale} dict={dict} />
                </li>
              ))}
            </ul>
          )}

          {pageCount > 1 && (
            <nav className="mt-12 flex items-center justify-center gap-3" aria-label="Pagination">
              {current > 1 && (
                <Link className="btn btn-quiet" href={linkFor({ category: active?.slug, practice: activePractice?.slugs.en, page: current - 1 })}>
                  <ChevronLeft aria-hidden className="h-4 w-4" />
                  {t.previous}
                </Link>
              )}
              <span className="px-3 font-display text-[0.9375rem] text-slate">
                {current} / {pageCount}
              </span>
              {current < pageCount && (
                <Link className="btn btn-quiet" href={linkFor({ category: active?.slug, practice: activePractice?.slugs.en, page: current + 1 })}>
                  {t.next}
                  <ChevronRight aria-hidden className="h-4 w-4" />
                </Link>
              )}
            </nav>
          )}
        </div>
      </section>

      <ContactBand locale={locale} dict={dict} />
    </>
  );
}
