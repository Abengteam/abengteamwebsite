/**
 * Sorts website messages into likely spam and the rest. Spam is not emailed and is listed in its own
 * section of the dashboard; nothing is refused or deleted, so staff can always check it and move a
 * message back (privacy notice: enquiries are reviewed by people).
 *
 * The check weighs vocabulary rather than fixed sentences: each different word of selling adds points,
 * each word of someone describing a legal matter or asking about the firm removes some. A sales tone with
 * no sign of any matter therefore needs less evidence. When in doubt a message stays in the inbox: hiding a client's enquiry costs the firm more than letting an advert in.
 */
type SpamInput = {
  name: string;
  email: string;
  message: string;
  kind?: string;
  /** Set by staff in the dashboard: true = spam, false = not spam, null/undefined = decided here. */
  spam_override?: boolean | null;
};

export type SpamReason = "expediteur" | "semblable" | "publicite" | "sujet" | "liens" | "illisible" | "alphabet";

/** Labels are French, like the dashboard's source text (English in lib/admin-i18n/en.ts). */
export const spamReasonLabels: Record<SpamReason, string> = {
  expediteur: "expéditeur déjà classé comme spam",
  semblable: "texte semblable à un message déjà classé comme spam",
  publicite: "offre publicitaire ou commerciale",
  sujet: "sujet habituel des spams",
  liens: "liens suspects",
  illisible: "texte sans signification",
  alphabet: "texte ni en français ni en anglais, avec des liens",
};

/** Points needed when the writer also mentions a legal matter, and when nothing in the message does. */
const THRESHOLD = 3;
const THRESHOLD_NO_MATTER = 2;

/** Lower case, without accents, with straight apostrophes. */
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’‘]/g, "'").toLowerCase();
const word = (list: string) => new RegExp(`\\b(?:${list})\\b`);

// Each entry counts once, however often its words appear. [points, words]
const selling: [number, RegExp][] = [
  // What is sold through contact forms
  [2, word("seo|backlinks?|guest posts?|sponsored (?:posts?|articles?|content)|link building|domain authority|referencement|liens entrants|articles? sponsorises?")],
  [2, word("lead generation|leads|(?:e-?mail|contact|b2b|mailing) (?:list|lists|database)|(?:base de donnees|fichiers?|listes?) (?:de |d')[^.]{0,60}(?:e-?mails?|contacts|prospects|entreprises)|prospects")],
  [2, word("digital marketing|marketing digital|social media (?:marketing|management)|(?:whatsapp|sms|e-?mail|influencer|video) (?:marketing|campaigns?)|contact form (?:marketing|submissions?)|followers|abonnes")],
  [1.5, word("web ?sites? (?:design|redesign|development)|web (?:design|development|agency|designer|developer)|wordpress|redesign|mobile friendly|agence (?:web|digitale)|(?:creation|refonte) de (?:votre )?sites?|sites? (?:internet|web) (?:modernes?|professionnels?|vitrines?)")],
  [1.5, word("chat ?bots?|virtual assistants?|explainer videos?|logos?|branding|web hosting|cloud hosting|hebergement web|app development|outsourc(?:e|ing)|offshore")],
  [1, word("marketing|marketers?|publicite|advertis(?:e|ing|ements?)|(?:facebook|google) ads|campagnes?|campaigns?|newsletter|directories|directory|bulk|sms")],
  [1, word("rank|ranking|ranks|outranking|first page|top of google|on google|sur google|resultats google|traffic|trafic|visitors|visibilite|online presence")],
  [1, word("software|logiciel|crm|automates?|automation|automatise|\\bai\\b|saas|plateforme|platform|app")],
  [1, word("manufacturers?|wholesale|suppliers? of|catalogues?|catalogs?|fournisseur de|grossiste|nous vendons|we sell|vends|vente de")],
  [1, word("freelanc(?:e|er)|experts?|consultant (?:seo|web|marketing)|agency|agence|our team|my team|notre equipe")],
  // Speaking about the reader's business
  [1.5, word("your (?:own )?(?:web ?site|site|web ?page|business|brand|domain|competitors|customers|sales|bookings|marketing|company|google|next project|online)|votre (?:site|marque|activite|visibilite|marketing|referencement|chiffre d'affaires)|vos (?:ventes|clients potentiels|concurrents)")],
  [1, word("(?:more|new|millions of|get|find|reach) (?:more |new )?(?:clients|customers|sales|business|reviews)|cherchez des clients|(?:increase|boost|grow|double|improve|skyrocket)|augmente[zr]?|boostez|ameliorer|developpez")],
  // Prices, promises and calls to act
  [1, /[$€£] ?\d|\d ?(?:[$€£]|usd|eur|euros?|dollars?)\b/],
  [1, word("cheap(?:est|er)?|affordable|low cost|best (?:price|rate)s?|discounts?|\\d+ ?% off|prix (?:bas|imbattables?|competitifs?)|a partir de|starting (?:at|from)|for only|for just|special offer|offre speciale|premier mois|offerts?|promotion|promo")],
  [1, word("free|gratuite?s?|trial|essai|demos?|samples?|devis|quote|audit gratuit|portfolio|pricing|hourly rate")],
  [1, word("we (?:offer|provide|help|build|design|create|deliver|guarantee|speciali[sz]e)|i (?:offer|provide|speciali[sz]e|can (?:help|fix|write|improve|increase|build|design))|(?:can|could|may|shall) i send|nous (?:proposons|offrons|generons|realisons|garantissons|creons)|je (?:propose|realise)|nos (?:services|offres|solutions|campagnes|tarifs)|our (?:services?|packages?|prices?|software|rates)")],
  [1, word("(?:order|join|apply|buy|sign up|subscribe|register|act|click|reply|contact us|book|renew|call us) (?:now|today|here|a demo|a call|for)|(?:visit|check) our (?:web ?)?site|are you interested|would you (?:be interested|like to receive|accept)|let me know if|quick (?:call|chat|question)|seriez-vous interesse|puis-je vous envoyer|demandez votre|contactez-nous|profitez|commandez")],
  [2, word("unsubscribe|opt[- ]?out|don't want to receive|se desabonner|desinscri(?:re|ption)|ne plus recevoir")],
];

// On their own enough for the Spam section, unless the writer describes a legal matter.
const junk = word(
  "casino|1xbet|sports? betting|slot games?|paris sportifs|forex|bitcoin|crypto(?:currency)? (?:investment|trading|platform|signals?)|investissement crypto|guaranteed (?:returns?|profits?)|viagra|cialis|porn|escorts?|sexy|dating|replica watches|marabout|retour (?:d'affection|de l'etre aime)" +
    "|(?:business|personal|unsecured|quick) (?:loans?|funding)|loan offer|offres? de prets?|no collateral|you have won|(?:won|gagne) [^.]{0,30}(?:usd|dollars?|euros?)|lottery|confidential business proposal|(?:make|earn) \\$ ?\\d+|(?:from|at) home,? no experience|domain [^ ]* ?is expiring",
);

// Someone with a matter of their own, or a question about the firm. [points removed, words]
const enquiring: [number, RegExp][] = [
  [3, word("(?:need|needs|seek|seeks|seeking|looking for|requires?|want|hire|engage|retain|find) (?:an? |the |some |your |local )?(?:[a-z-]+ ){0,3}(?:lawyers?|attorneys?|counsel|barristers?|solicitors?|law firm|legal [a-z]+)|(?:besoin|cherche|cherchons|recherche|recherchons) (?:d'|de |un |une )?(?:[a-z'-]+ ){0,3}(?:avocats?|cabinet|conseil juridique|assistance juridique)")],
  [2, word("legal (?:advice|assistance|help|support|representation|opinion)|(?:conseil|avis|assistance|consultation|representation) juridiques?|represent (?:me|us)|local counsel|engagement terms|retainer|power of attorney|due diligence|procuration")],
  [2, word("courts?|tribunal|lawsuit|litigation|arbitra(?:tion|l)|sued?|suing|summon(?:s|ed)|judgment|hearing|audience|proces|litiges?|contentieux|assignation|convocation|huissier|saisie|arrested|detained|police|garde a vue|plainte|complaint|fraud|scam(?:med)?|arnaque|escroquerie|victime?s?|blackmail(?:ing)?|counterfeit(?:ing)?|hacked|offence|infraction")],
  [2, word("unpaid|owed|owes|(?:not|never|hasn't|has not|refuses? to|won't) (?:paid|pay)(?: me| us)?|refuse de payer|ne paie|impayee?s?|creances?|me doit|nous doit|debt|dette|recouvrement|get my money back|rembours(?:er|ement)")],
  [2, word("landlord|tenant|bailleur|locataire|loyer|evict(?:ed|ion)?|expulse[rz]?|expulsion|land title|titre foncier|terrain|mortgage|deed|bail|notari[sz]e|notaire")],
  [2, word("divorces?|inherit(?:ance)?|heritage|succession|heritiers?|late father|next of kin|adopt(?:ion)?|custody|garde des enfants|mari|epouse|licencie(?:ment)?|dismiss(?:ed|al)|employeur|my employer|unfair")],
  [2, word("ohada|cobac|cemac|oapi|cameroon(?:ian)? law|droit (?:camerounais|du travail|des affaires|ohada)|licen[cs]e in cameroon|regulat(?:ory|ion)s?|obligations|compliance|incorporat(?:e|ion|ing)|subsidiary|filiale|(?:creer|creation d'|ouvrir) (?:une |ma |notre )?(?:entreprise|societe)|register (?:a|my|our) (?:company|trademark|business)|trademark|marque deposee|tax treatment|investment? (?:company|in cameroon)")],
  [2, word("never (?:received|delivered|arrived)|(?:stole|stolen|vole[er]?s?|vide le compte)|n'ai (?:rien|jamais) recu|sans (?:mon |notre )?autorisation|without (?:my|our) (?:permission|consent)|defamat(?:ory|ion)|diffamat(?:oire|ion)|(?:public )?tender|appel d'offres|marche public|work permit|visa|permis de (?:travail|sejour)|statut(?:e)?s|customs|douanes?|conteneur|vessel")],
  [1.5, word("contracts?|contrats?|agreements?|clauses?|accord|legal|juridique|law|lawyers?|attorneys?|avocats?|maitre|barrister|dispute|liability|responsabilite|rights|droits?")],
  [1.5, word("your (?:fees|hourly rates?|office hours|availability|firm)|(?:vos|quels sont vos) (?:honoraires|horaires|disponibilites)|fee proposal|appointment|rendez-vous|prendre rdv|internship|stage|interview|journaliste|advise (?:us|me|on)|please advise|my (?:case|situation|brother|sister|cousin|husband|wife|father|mother|options)|mon (?:dossier|affaire|frere|pere)|ma (?:situation|soeur|mere)")],
];

const links = /(?:https?:\/\/|www\.)[^\s<>"')\]]+/gi;
const codedLink = /\[url[=\]]|\[link[=\]]|<a\s[^>]*href/i;

/** Random characters typed by a bot: "HyGtRkLpQwZx", "xdfgkjhdfg kjhsdfkj". */
function isGibberish(message: string): boolean {
  const words = message.trim().split(/\s+/).filter((w) => !/^(?:https?:|www\.)|@/i.test(w));
  const letters = words.map((w) => w.replace(/[^A-Za-zÀ-ÿ]/g, "")).filter((w) => w.length >= 8);
  if (!letters.length || words.length > 6) return false;
  const odd = letters.filter((w) => {
    const vowels = (plain(w).match(/[aeiouy]/g) ?? []).length / w.length;
    const caseFlips = (w.match(/[a-z][A-Z]/g) ?? []).length;
    return caseFlips >= 3 || vowels < 0.16 || /[bcdfghjklmnpqrstvwxz]{7,}/.test(plain(w));
  });
  return odd.length > 0 && odd.length >= words.length / 2;
}

/** What staff's decisions teach the check: senders, and the words of the messages they sorted. */
export type Learned = { spamSenders: Set<string>; trustedSenders: Set<string>; spamTexts: Set<string>[] };

const wordsOf = (message: string) => new Set(plain(message.replace(links, " ")).match(/[a-z0-9']{3,}/g) ?? []);
const address = (email: string) => email.trim().toLowerCase();

/** Reads the messages staff moved by hand (spam_override set). */
export function learn(sorted: SpamInput[]): Learned {
  const by = (spam: boolean) => sorted.filter((m) => m.spam_override === spam);
  return {
    spamSenders: new Set(by(true).map((m) => address(m.email))),
    trustedSenders: new Set(by(false).map((m) => address(m.email))),
    spamTexts: by(true)
      .map((m) => wordsOf(m.message))
      .filter((w) => w.size >= 8),
  };
}

/** The same advert with a few words changed: most of the vocabulary of both messages is shared. */
function resembles(a: Set<string>, b: Set<string>): boolean {
  let shared = 0;
  for (const w of a) if (b.has(w)) shared++;
  return shared / (a.size + b.size - shared) >= 0.6;
}

/** What the automatic check finds, whatever staff decided afterwards. */
export function checkSpam(m: SpamInput, learned?: Learned): { spam: boolean; reasons: SpamReason[] } {
  // An application carries a checked CV: it always reaches the firm.
  if (m.kind === "application") return { spam: false, reasons: [] };
  if (learned?.trustedSenders.has(address(m.email))) return { spam: false, reasons: [] };
  if (learned?.spamSenders.has(address(m.email))) return { spam: true, reasons: ["expediteur"] };
  if (learned?.spamTexts.length) {
    const words = wordsOf(m.message);
    if (words.size >= 8 && learned.spamTexts.some((t) => resembles(words, t))) return { spam: true, reasons: ["semblable"] };
  }
  if (isGibberish(m.message)) return { spam: true, reasons: ["illisible"] };

  const found = m.message.match(links) ?? [];
  const text = plain(m.message.replace(links, " "));
  const reasons: SpamReason[] = [];
  const sum = (list: [number, RegExp][]) => list.reduce((n, [points, words]) => n + (words.test(text) ? points : 0), 0);

  const sells = sum(selling);
  let score = sells;
  if (sells >= 1.5) reasons.push("publicite");
  if (junk.test(text)) {
    score += 3;
    reasons.push("sujet");
  }

  // A coded link, a name that is an address, or a message that is little more than a link.
  let suspicious = 0;
  if (codedLink.test(m.message)) suspicious = 5;
  else if (found.length && text.trim().length < 25) suspicious = 3;
  else if (found.length >= 4) suspicious = 3;
  else if (found.length) suspicious = 1;
  if (/https?:|www\.|\.(?:com|ru|xyz|top|net)\b/i.test(m.name)) suspicious += 3;
  if (suspicious) {
    score += suspicious;
    reasons.push("liens");
  }

  const all = (m.message.match(/\p{L}/gu) ?? []).length;
  const other = (m.message.match(/[\p{Script=Cyrillic}\p{Script=Han}\p{Script=Thai}\p{Script=Hiragana}\p{Script=Katakana}]/gu) ?? []).length;
  if (all && other / all > 0.4 && found.length) {
    score += 3;
    reasons.push("alphabet");
  }

  const matter = sum(enquiring);
  return { spam: matter ? score - matter >= THRESHOLD : score >= THRESHOLD_NO_MATTER, reasons };
}

/** Whether a message belongs in the Spam section: staff's decision first, otherwise the automatic check. */
export function isSpam(m: SpamInput, learned?: Learned): boolean {
  return m.spam_override ?? checkSpam(m, learned).spam;
}
