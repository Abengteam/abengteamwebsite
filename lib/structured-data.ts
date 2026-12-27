import { chambersProfileUrl, getDictionary, officeCoordinates, type SiteContact } from "./dictionaries";
import type { Recognition } from "./recognitions";
import { href, siteUrl, type Locale } from "./routes";
import type { Article, Member, PracticeArea } from "./data";

// Stable identifiers, shared by both languages, so search engines join the pieces into one firm.
const firmId = `${siteUrl}/#firm`;
const websiteId = `${siteUrl}/#website`;
const personId = (slug: string) => `${siteUrl}${href("en", "team", slug)}#person`;
const partnerSlug = "abeng-roland";
export const mirabelSlug = "mirabel-toko";
export const mirabelChambersUrl = "https://chambers.com/lawyer/mirabel-toko-global-2:26646170";
/** Verified public contributions only; no claim of employment, certification or individual ranking. */
export const mirabelResearchLinks = [
  {
    url: "https://chambers.com/content/item/6772",
    title: "Cameroon: A General Business Law Overview",
    en: "Chambers and Partners (2026) · Co-author",
    fr: "Chambers and Partners (2026) · Coautrice",
  },
  {
    url: "https://bpp.worldbank.org/en/contributors?code=CMR",
    title: "Benchmarking Infrastructure Development 2025",
    en: "World Bank Group · Cameroon contributor",
    fr: "Groupe de la Banque mondiale · Contributrice pour le Cameroun",
  },
  {
    url: "https://worldjusticeproject.org/rule-of-law-index/downloads/WJPIndex2025.pdf#page=48",
    title: "Rule of Law Index 2025",
    en: "World Justice Project · Cameroon contributor",
    fr: "World Justice Project · Contributrice pour le Cameroun",
  },
  {
    url: "https://documents1.worldbank.org/curated/en/121001523554026106/Benchmarking-Public-Procurement-2017-Assessing-Public-Procurement-Regulatory-Systems-in-180-Economies.pdf#page=241",
    title: "Benchmarking Public Procurement 2017",
    en: "World Bank Group · Cameroon contributor",
    fr: "Groupe de la Banque mondiale · Contributrice pour le Cameroun",
  },
] as const;

/** Rankings and awards held by the firm or a person, one line each. */
const awardLines = (holder: "firm" | "abeng-roland", recognitions: Recognition[]) =>
  recognitions
    .filter((r) => (r.kind === "ranking" || r.kind === "award") && r.recipientKey === holder)
    .map((r) => `${r.name}${r.year ? ` ${r.year}` : ""}${r.detail ? `: ${r.detail}` : ""}`);

export function websiteSchema() {
  return {
    "@type": "WebSite",
    "@id": websiteId,
    url: siteUrl,
    name: "The Abeng Law Firm",
    inLanguage: ["en", "fr"],
    publisher: { "@id": firmId },
  };
}

export function legalServiceSchema(locale: Locale, areas: PracticeArea[], contact: SiteContact, recognitions: Recognition[]) {
  const dict = getDictionary(locale);
  return {
    "@type": "LegalService",
    "@id": firmId,
    name: "The Abeng Law Firm",
    alternateName: "Abeng Law Firm",
    description: dict.meta.defaultDescription,
    url: `${siteUrl}${href(locale)}`,
    logo: `${siteUrl}/images/crest.png`,
    image: `${siteUrl}/images/team-photo-slate.jpg`,
    foundingDate: "1998",
    founder: { "@type": "Person", "@id": personId(partnerSlug), name: "Roland Abeng" },
    telephone: contact.phones[0],
    email: contact.emails[0],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      telephone: contact.phones[0],
      email: contact.emails[0],
      availableLanguage: ["English", "French"],
      areaServed: "CM",
    },
    areaServed: [
      { "@type": "Country", name: "Cameroon" },
      { "@type": "Place", name: "Central Africa" },
    ],
    knowsLanguage: ["en", "fr"],
    knowsAbout: ["OHADA", "CEMAC", ...areas.map((a) => a.title)],
    address: {
      "@type": "PostalAddress",
      streetAddress: "Immeuble 4 Étages, Apt. 300, Rue Koloko, Bonapriso",
      addressLocality: "Douala",
      addressRegion: "Littoral",
      postOfficeBoxNumber: "4155",
      addressCountry: "CM",
    },
    geo: { "@type": "GeoCoordinates", latitude: officeCoordinates.lat, longitude: officeCoordinates.lng },
    hasMap: `https://www.google.com/maps/search/?api=1&query=${officeCoordinates.lat},${officeCoordinates.lng}`,
    sameAs: [chambersProfileUrl],
    award: awardLines("firm", recognitions),
    memberOf: recognitions.filter((r) => r.kind === "membership").map((r) => ({ "@type": "Organization", name: r.name })),
  };
}

/** Site-wide graph: the website and the firm it belongs to. */
export function siteSchema(locale: Locale, areas: PracticeArea[], contact: SiteContact, recognitions: Recognition[]) {
  return { "@context": "https://schema.org", "@graph": [websiteSchema(), legalServiceSchema(locale, areas, contact, recognitions)] };
}

export function personSchema(member: Member, locale: Locale, recognitions: Recognition[]) {
  const knowsAbout = member.focusAreas;
  const isMirabel = member.slug === mirabelSlug;
  const sameAs = [...(member.linkedin ? [member.linkedin] : []), ...(isMirabel ? [mirabelChambersUrl] : [])];
  const person = {
    "@type": "Person",
    "@id": personId(member.slug),
    name: member.name,
    alternateName: isMirabel ? "Mungu épse Toko Mirabel Ntui" : undefined,
    jobTitle: member.title,
    description: member.bio[0] || undefined,
    url: `${siteUrl}${href(locale, "team", member.slug)}`,
    image: member.profilePhoto ?? member.photo ?? undefined,
    email: member.email ?? undefined,
    worksFor: { "@id": firmId },
    knowsLanguage: member.languages.length ? member.languages : undefined,
    knowsAbout: knowsAbout.length ? knowsAbout : undefined,
    hasCredential: member.qualifications.length
      ? member.qualifications.map((q) => ({ "@type": "EducationalOccupationalCredential", name: q }))
      : undefined,
    award: member.slug === partnerSlug ? awardLines("abeng-roland", recognitions) : undefined,
    sameAs: sameAs.length ? sameAs : undefined,
  };
  if (isMirabel) {
    const url = `${siteUrl}${href(locale, "team", member.slug)}`;
    return {
      "@context": "https://schema.org",
      "@type": "ProfilePage",
      "@id": `${url}#profile`,
      url,
      inLanguage: locale,
      mainEntity: person,
    };
  }
  return { "@context": "https://schema.org", ...person };
}

/** Team page: the people, in display order, each linked to their profile. */
export function teamListSchema(members: Member[], locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: members.map((m, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: { "@type": "Person", "@id": personId(m.slug), name: m.name, jobTitle: m.title, url: `${siteUrl}${href(locale, "team", m.slug)}` },
    })),
  };
}

/** A practice area as a service the firm provides. */
export function serviceSchema(area: PracticeArea, locale: Locale) {
  const url = `${siteUrl}${href(locale, "practice", area.slug)}`;
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${url}#service`,
    name: area.title,
    serviceType: area.title,
    description: area.summary,
    url,
    provider: { "@id": firmId },
    areaServed: { "@type": "Country", name: "Cameroon" },
    availableLanguage: ["English", "French"],
  };
}

export function articleSchema(article: Article, locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    description: article.excerpt || undefined,
    inLanguage: article.lang,
    datePublished: article.publishedAt,
    dateModified: article.updatedAt,
    image: article.cover ? [article.cover] : undefined,
    mainEntityOfPage: `${siteUrl}${href(locale, "insights", article.slug)}`,
    author: article.author
      ? { "@type": "Person", "@id": personId(article.author.slug), name: article.author.name, url: `${siteUrl}${href(locale, "team", article.author.slug)}` }
      : { "@id": firmId },
    publisher: { "@id": firmId },
  };
}

export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${siteUrl}${item.path}`,
    })),
  };
}
