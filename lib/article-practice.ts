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

export interface PracticeChoice {
  id: string;
  slugs: { en: string; fr: string };
  titles: { en: string; fr: string };
}

/** Backwards-compatible, non-visible metadata in the existing article content fields.
 * Only the authenticated server action writes this after sanitising the actual text.
 * Stable database IDs keep selections intact if a practice area is renamed.
 */
const selectionMarker = /<!--abeng-related-practice-ids:([a-f0-9,-]*)-->/gi;
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

export function stripPracticeSelection(body: string | null | undefined): string {
  return (body ?? "").replace(selectionMarker, "");
}

export function storedPracticeIds(...bodies: (string | null | undefined)[]): string[] | null {
  for (const body of bodies) {
    const matches = [...(body ?? "").matchAll(selectionMarker)];
    if (matches.length) return [...new Set(matches.at(-1)![1].split(",").filter(id => uuid.test(id)))];
  }
  return null;
}

export function savePracticeSelection(body: string | null, ids: readonly string[]): string {
  return stripPracticeSelection(body) + "<!--abeng-related-practice-ids:" + [...new Set(ids.filter(id => uuid.test(id)))].join(",") + "-->";
}

/** Old publications use hyperlinks. Derive their assignments without rewriting the database. */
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

export function articleMatchesPractice(
  article: { practiceIds: readonly string[] | null; practiceSlugs: readonly string[] },
  area: { id: string; slugs: { en: string; fr: string } },
): boolean {
  return article.practiceIds !== null ? article.practiceIds.includes(area.id) :
    article.practiceSlugs.some((slug) => slug === area.slugs.en || slug === area.slugs.fr);
}

/** Remove ONLY explicitly labelled legacy related-area blocks when every link
 * is a known practice area. Keep ordinary inline links, prose, and citations.
 * The canonical buttons are rendered separately, in the reader's language.
 */
export function stripLegacyPracticeBlocks(body: string, knownSlugs: readonly string[]): string {
  const known = new Set(knownSlugs);
  const label = "(?:Related practice areas?|Domaines? d[’']intervention(?: associés?)?)";
  const anchor = /<a\b[^>]*\shref\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>[\s\S]*?<\/a>/gi;
  const pureLinks = (html: string) => {
    const links = [...html.matchAll(anchor)];
    return links.length > 0 && links.every(m => known.has(practiceLinkSlug(m[1] ?? m[2]) ?? "")) &&
      html.replace(anchor, "").replace(/<\/?(?:p|li|ul|ol|strong|br|em)\s*\/?>/gi, "").replace(/&nbsp;|[\s,;·|]/g, "") === "";
  };
  return body
    .replace(new RegExp("<(p|h[234])>\\s*(?:<strong>)?"+label+"\\s*:\\s*(?:</strong>)?\\s*</\\1>\\s*(<ul>[\\s\\S]*?</ul>)", "gi"),
      (whole, _tag: string, list: string) => pureLinks(list) ? "" : whole)
    .replace(new RegExp("(?:<br\\s*\\/?>\\s*)+"+label+"\\s*:\\s*([\\s\\S]*?)</p>", "gi"),
      (whole, links: string) => pureLinks(links) ? "</p>" : whole)
    .replace(new RegExp("<p>\\s*(?:<strong>)?"+label+"\\s*:\\s*(?:</strong>)?\\s*([\\s\\S]*?)</p>", "gi"),
      (whole, links: string) => pureLinks(links) ? "" : whole);
}
