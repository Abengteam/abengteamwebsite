/** Only recognise links to practice-area detail pages on our own site. */
export function practiceLinkSlug(link: string): string | null {
  try {
    const url = new URL(link, "https://www.theabenglawfirm.com");
    if (!["https:", "http:"].includes(url.protocol) ||
        !["theabenglawfirm.com", "www.theabenglawfirm.com"].includes(url.hostname) ||
        url.username || url.password || url.port) return null;
    return url.pathname.match(/^\/(?:en\/practice-areas|fr\/expertises)\/([a-z0-9-]+)\/?$/)?.[1] ?? null;
  } catch {
    return null;
  }
}

/** Article associations come from the existing editorial links in either language. */
export function articlePracticeSlugs(...bodies: (string | null | undefined)[]): string[] {
  const slugs = new Set<string>();
  for (const body of bodies) {
    for (const match of (body ?? "").matchAll(/<a\b[^>]*\shref\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>/gi)) {
      const slug = practiceLinkSlug(match[1] ?? match[2]);
      if (slug) slugs.add(slug);
    }
  }
  return [...slugs];
}

/** Apply styling only after article HTML has passed through the sanitizer. */
export function decoratePracticeLinks(safe: string): string {
  const styled = safe.replace(/<a\b([^>]*\shref="([^"]*)"[^>]*)>/gi, (opening, attrs: string, href: string) =>
    practiceLinkSlug(href) ? `<a class="article-practice-link"${attrs}>` : opening,
  );

  // A list of nothing but related practice links becomes a wrapping row of buttons.
  // Ordinary lists, legal references and mixed-content lists keep their normal style.
  return styled.replace(/<ul>([\s\S]*?)<\/ul>/gi, (list, contents: string) => {
    const items = [...contents.matchAll(/<li>\s*(?:<p>\s*)?<a class="article-practice-link"[^>]*>(?:(?!<\/a>|<\/li>)[\s\S])*?<\/a>\s*(?:<\/p>\s*)?<\/li>/gi)];
    return items.length && contents.replace(/<li>\s*(?:<p>\s*)?<a class="article-practice-link"[^>]*>(?:(?!<\/a>|<\/li>)[\s\S])*?<\/a>\s*(?:<\/p>\s*)?<\/li>/gi, "").trim() === ""
      ? `<ul class="article-practice-links">${contents}</ul>` : list;
  });
}

/** Match English and French publication links to the same practice area. */
export function articleMatchesPractice(
  article: { practiceSlugs: readonly string[] },
  area: { slugs: { en: string; fr: string } },
): boolean {
  return article.practiceSlugs.some((slug) => slug === area.slugs.en || slug === area.slugs.fr);
}
