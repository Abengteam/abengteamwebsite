import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, GraduationCap, Languages, SquareArrowOutUpRight, Mail, Scale, Target, type LucideIcon } from "lucide-react";
import { Breadcrumb, ContactBand } from "@/components/site/blocks";
import { JsonLd } from "@/components/site/JsonLd";
import { Portrait } from "@/components/site/Portrait";
import { getArticles, getMember, getRecognitions, getTeam } from "@/lib/data";
import { getDictionary } from "@/lib/dictionaries";
import { summarize } from "@/lib/format";
import { alternatesFor, href, isLocale } from "@/lib/routes";
import { breadcrumbSchema, personSchema, mirabelSlug, mirabelChambersUrl, mirabelResearchLinks } from "@/lib/structured-data";

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateStaticParams() {
  const team = await getTeam("en");
  return team.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const member = await getMember(slug, locale);
  if (!member) return {};
  const description = member.metaDescription || summarize(member.bio[0] ?? member.title);
  const mirabelTitle = locale === "fr"
    ? "Mirabel Toko | Droit des affaires et OHADA au Cameroun"
    : "Mirabel Toko | Corporate & OHADA Business Lawyer in Cameroon";
  return {
    title: member.slug === mirabelSlug
      ? { absolute: mirabelTitle }
      : member.slug === "terence-tamuno"
      ? `${member.name} | ${locale === "fr" ? "Finance et logistique" : "Finance and Logistics"}`
      : member.slug === "yakong-innocentia"
        ? `${member.name} | ${locale === "fr" ? "Assistante de direction" : "Executive Assistant"}`
        : `${member.name} | ${member.title}`,
    description,
    alternates: alternatesFor({ en: href("en", "team", slug), fr: href("fr", "team", slug) }, locale),
    openGraph: {
      type: "profile",
      siteName: "The Abeng Law Firm",
      locale: locale === "fr" ? "fr_CM" : "en_GB",
      url: href(locale, "team", slug),
      title: member.slug === mirabelSlug ? mirabelTitle : member.name,
      description,
      images: member.profilePhoto ? [{ url: member.profilePhoto, width: 1200, height: 1500, alt: member.name }] : undefined,
    },
  };
}

export default async function MemberPage({ params }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const member = await getMember(slug, locale);
  if (!member) notFound();
  const dict = getDictionary(locale);
  const t = dict.teamPage;
  const isMirabel = member.slug === mirabelSlug;
  // A growing, locale-specific list: only published articles authored by this profile.
  const authored = isMirabel
    ? (await getArticles(locale)).filter((a) => a.author?.slug === member.slug)
    : [];

  const list = (items: string[]) => (
    <ul className="space-y-2">
      {items.map((x) => (
        <li key={x} className="flex gap-2.5">
          <span aria-hidden className="mt-2.5 h-1.5 w-1.5 flex-none rounded-full bg-gold" />
          {x}
        </li>
      ))}
    </ul>
  );

  const details: { label: string; icon: LucideIcon; content: React.ReactNode }[] = [];
  if (member.focusAreas.length) details.push({ label: member.group === "administration" ? t.responsibilities : t.focus, icon: Target, content: list(member.focusAreas) });
  if (member.qualifications.length) details.push({ label: t.qualifications, icon: GraduationCap, content: list(member.qualifications) });
  if (member.barAdmission) details.push({ label: t.bar, icon: Scale, content: <p>{member.barAdmission}</p> });
  if (member.languages.length) details.push({ label: t.languages, icon: Languages, content: <p>{member.languages.join(", ")}</p> });

  return (
    <>
      <section className="bg-charcoal text-white">
        <div className="shell grid gap-8 pb-16 pt-12 md:grid-cols-12 md:pb-36 md:pt-16">
          <div className="md:col-span-7 md:col-start-6">
            <Breadcrumb items={[{ label: dict.nav.homeLabel, href: href(locale) }, { label: dict.common.backToTeam, href: href(locale, "team") }, { label: member.name }]} />
            <p className="eyebrow mt-8">{dict.home.teamEyebrow}</p>
            <h1 className="display mt-5 text-[clamp(2.5rem,1.8rem+3vw,4.25rem)]">{member.name}</h1>
            <p className="mt-3 text-[1.125rem] font-medium text-gold">{member.title}</p>
          </div>
        </div>
      </section>

      <article className="shell grid gap-12 pb-24 md:grid-cols-12 md:gap-8 md:pb-32">
        <aside className="-mt-10 md:col-span-4 md:-mt-28">
          <div className="space-y-5 md:sticky md:top-32">
            <div className="card overflow-hidden p-3 shadow-[0_30px_60px_-35px_rgb(0_0_0/0.5)]">
              <Portrait
                name={member.name}
                src={member.profilePhoto}
                position={member.photoPosition}
                pendingLabel={dict.common.photoPending}
                sizes="(min-width: 768px) 30vw, 100vw"
                priority
              />
            </div>
            <div className="card space-y-3 p-5 text-[0.9375rem]">
              {member.email && (
                <a href={`mailto:${member.email}`} className="flex items-center gap-3 break-all text-ink transition-colors hover:text-gold-dark">
                  <Mail aria-hidden className="h-5 w-5 flex-none text-gold" />
                  {member.email}
                </a>
              )}
              {member.linkedin && (
                <a href={member.linkedin} rel="noopener noreferrer" target="_blank" className="flex items-center gap-3 text-ink transition-colors hover:text-gold-dark">
                  <SquareArrowOutUpRight aria-hidden className="h-5 w-5 flex-none text-gold" />
                  {t.linkedin}
                </a>
              )}
              {isMirabel && (
                <a href={mirabelChambersUrl} rel="noopener noreferrer" target="_blank" className="flex items-center gap-3 text-ink transition-colors hover:text-gold-dark">
                  <SquareArrowOutUpRight aria-hidden className="h-5 w-5 flex-none text-gold" />
                  {locale === "fr" ? "Profil Chambers and Partners" : "Chambers and Partners profile"}
                </a>
              )}
              <Link href={href(locale, "contact")} className="btn btn-gold w-full">
                {dict.common.consult}
                <ArrowRight aria-hidden className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </aside>

        <div className="pt-4 md:col-span-7 md:col-start-6 md:pt-14">
          <div className="prose-legal">
            {member.bio.map((p, i) => (
              <p key={i} className={i === 0 ? "text-[1.1875rem] text-ink" : undefined}>
                {p}
              </p>
            ))}
          </div>

          {isMirabel && (
            <section className="mt-12 border-t border-rule pt-8" aria-labelledby="member-publications">
              <h2 id="member-publications" className="heading text-[1.5rem]">
                {locale === "fr" ? "Publications et contributions" : "Publications and contributions"}
              </h2>
              {authored.length > 0 && (
                <>
                  <h3 className="mt-5 font-semibold text-ink">{locale === "fr" ? "Articles du cabinet" : "Firm publications"}</h3>
                  <ul className="mt-3 space-y-3">
                    {authored.map((article) => (
                      <li key={article.id}>
                        <Link className="link" href={href(locale, "insights", article.slug)}>{article.title}</Link>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <h3 className="mt-6 font-semibold text-ink">{locale === "fr" ? "Contributions externes sélectionnées" : "Selected external contributions"}</h3>
              <ul className="mt-3 space-y-3">
                {mirabelResearchLinks.map((item) => (
                  <li key={item.url} className="text-[0.9375rem]">
                    <a className="link inline-flex items-baseline gap-1.5" href={item.url} target="_blank" rel="noopener noreferrer">
                      <span>{item.title}</span>
                      <SquareArrowOutUpRight aria-hidden className="h-3.5 w-3.5 flex-none" />
                    </a>
                    <span className="block text-slate">{item[locale]}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {details.length > 0 && (
            <dl className="mt-14 grid gap-5 sm:grid-cols-2">
              {details.map((d) => (
                <div key={d.label} className="card p-6 text-[0.9375rem] text-ink-soft">
                  <dt className="mb-4 flex items-center gap-3 font-display text-[1.0625rem] font-semibold text-ink">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold text-ink">
                      <d.icon aria-hidden className="h-5 w-5" strokeWidth={1.75} />
                    </span>
                    {d.label}
                  </dt>
                  <dd>{d.content}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </article>

      <ContactBand locale={locale} dict={dict} />
      <JsonLd data={personSchema(member, locale, await getRecognitions(locale))} />
      <JsonLd
        data={breadcrumbSchema([
          { name: dict.nav.team, path: href(locale, "team") },
          { name: member.name, path: href(locale, "team", member.slug) },
        ])}
      />
    </>
  );
}
