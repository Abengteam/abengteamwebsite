import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, CalendarDays, UserRound } from "lucide-react";
import { getPracticeAreas, type Article } from "@/lib/data";
import type { Dictionary } from "@/lib/dictionaries";
import { formatDate } from "@/lib/format";
import { href, type Locale } from "@/lib/routes";
import { articleMatchesPractice, stripLegacyPracticeBlocks } from "@/lib/article-practice";
import { sanitizeArticleHtml } from "@/lib/sanitize";
import { Breadcrumb } from "./blocks";

/** Keep a terminal legal bibliography visually subordinate to the article. */
function formatArticleBody(body: string, slugs: string[]): string {
  const safe = stripLegacyPracticeBlocks(sanitizeArticleHtml(body), slugs);
  return safe.replace(
    /(<h([23])>\s*(?:Principal legal references|Legal references|Références juridiques principales|Références juridiques)\s*:?\s*<\/h\2>\s*)((?:<ul>|<ol>)[\s\S]*?(?:<\/ul>|<\/ol>))(?=\s*(?:<p>(?:\s|<br\s*\/?>)*<\/p>\s*)?$)/i,
    '<section class="article-references">$1$3</section>',
  );
}

/** Article body shared by the public page and the dashboard preview. */
export async function ArticleView({ article, locale, dict, crumbs = true }: { article: Article; locale: Locale; dict: Dictionary; crumbs?: boolean }) {
  const areas = await getPracticeAreas(locale);
  const related = areas.filter(area => articleMatchesPractice(article, area));
  const slugs = areas.flatMap(area => [area.slugs.en, area.slugs.fr]);
  return (
    <article lang={article.lang}>
      <header className="bg-charcoal text-white">
        <div className={`shell pt-12 md:pt-16 ${article.cover ? "pb-36 md:pb-48" : "pb-16 md:pb-20"}`}>
          {crumbs && (
            <div lang={locale}>
              <Breadcrumb items={[{ label: dict.nav.homeLabel, href: href(locale) }, { label: dict.common.backToInsights, href: href(locale, "insights") }, { label: article.title }]} />
            </div>
          )}
          <div className="mt-8 flex flex-wrap items-center gap-3 text-[0.875rem] text-white/75" lang={locale}>
            {article.category && (
              <Link href={`${href(locale, "insights")}?category=${article.category.slug}`} className="eyebrow">
                {article.category.name}
              </Link>
            )}
            <span className="inline-flex items-center gap-2">
              <CalendarDays aria-hidden className="h-4 w-4 text-gold" />
              <time dateTime={article.publishedAt}>{formatDate(article.publishedAt, locale)}</time>
            </span>
            {article.author ? (
              <Link href={href(locale, "team", article.author.slug)} className="inline-flex items-center gap-2 transition-colors hover:text-gold">
                <UserRound aria-hidden className="h-4 w-4 text-gold" />
                {article.author.name}
              </Link>
            ) : (
              <span className="inline-flex items-center gap-2">
                <UserRound aria-hidden className="h-4 w-4 text-gold" />
                {dict.meta.siteName}
              </span>
            )}
          </div>
          <h1 className="display mt-6 max-w-4xl text-[clamp(2.25rem,1.6rem+2.8vw,4rem)]">{article.title}</h1>
          {article.excerpt && <p className="mt-6 max-w-3xl text-[1.125rem] leading-relaxed text-white/80">{article.excerpt}</p>}
          {!article.translated && (
            <p className="mt-6 text-[0.875rem] text-white/60" lang={locale}>
              {dict.insightsPage.translationNote}
            </p>
          )}
        </div>
      </header>

      {article.cover && (
        <figure className="shell -mt-28 md:-mt-36">
          <div className="relative aspect-[16/9] overflow-hidden rounded-[2rem] bg-stone shadow-[0_40px_80px_-45px_rgb(0_0_0/0.6)]">
            <Image
              src={article.cover}
              alt={article.coverAlt}
              fill
              priority
              quality={80}
              sizes="(min-width: 1280px) 1200px, 100vw"
              className="object-cover"
              style={{ objectPosition: "50% 30%" }}
            />
          </div>
          {article.coverAlt && <figcaption className="mt-3 text-[0.8125rem] text-slate">{article.coverAlt}</figcaption>}
        </figure>
      )}

      <div className="shell grid py-16 md:grid-cols-12 md:py-20">
        <div className="md:col-span-8 md:col-start-3">
          <div className="prose-legal" dangerouslySetInnerHTML={{ __html: formatArticleBody(article.body, slugs) }} />
          {related.length > 0 && (
            <section className="mt-10 border-t border-rule pt-6" lang={locale} aria-labelledby="related-practice-heading">
              <h2 id="related-practice-heading" className="mb-3 font-display text-[0.9375rem] font-semibold text-ink">{dict.insightsPage.relatedPracticeLabel}</h2>
              <ul className="flex flex-wrap gap-2">
                {related.map(area => (
                  <li key={area.id} className="max-w-full">
                    <Link href={href(locale, "practice", area.slug)} className="inline-flex min-h-11 max-w-full items-center rounded-full border border-gold-dark bg-white px-5 py-2.5 font-display text-[0.875rem] font-medium text-ink transition-colors hover:bg-gold-light">
                      {area.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <p className="mt-12 border-t border-rule pt-6 text-[0.9375rem] text-slate italic leading-relaxed" lang={locale}>
            {dict.insightsPage.notice}
          </p>
          {crumbs && (
            <Link href={href(locale, "insights")} className="btn btn-quiet mt-8" lang={locale}>
              <ArrowLeft aria-hidden className="h-4 w-4" />
              {dict.insightsPage.backToAll}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
