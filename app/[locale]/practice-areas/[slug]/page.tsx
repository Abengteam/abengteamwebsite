import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { ContactBand, PageIntro, SectionHeading } from "@/components/site/blocks";
import { JsonLd } from "@/components/site/JsonLd";
import Link from "next/link";
import { getArticle, getPracticeArea, getPracticeAreas } from "@/lib/data";
import { getDictionary } from "@/lib/dictionaries";
import { alternatesFor, href, isLocale, type Locale } from "@/lib/routes";
import { breadcrumbSchema, serviceSchema } from "@/lib/structured-data";

type Props = { params: Promise<{ locale: string; slug: string }> };

// Search-only copy, separate from the editable on-page summaries. The English slug
// identifies the same service in both languages; unknown future services use their own summary.
const practiceSearch: Record<string, Record<Locale, { title: string; description: string }>> = {
  "corporate-commercial-ohada": {
    en: { title: "Corporate and OHADA Law in Cameroon", description: "Legal advice on forming companies, corporate governance, commercial contracts and OHADA business law in Cameroon, including legal due diligence." },
    fr: { title: "Droit des sociétés et droit OHADA au Cameroun", description: "Conseil en droit OHADA au Cameroun : constitution de sociétés, gouvernance, contrats commerciaux, opérations sur titres et audits juridiques." },
  },
  "mergers-acquisitions": {
    en: { title: "Mergers and Acquisitions in Cameroon", description: "Legal support for acquisitions and business combinations in Cameroon, from transaction structuring and negotiation to completion and post-closing formalities." },
    fr: { title: "Fusions et acquisitions au Cameroun", description: "Accompagnement juridique des fusions et acquisitions au Cameroun : structuration, négociation des actes, réalisation et formalités postérieures." },
  },
  "banking-finance": {
    en: { title: "Banking and Project Finance in Cameroon", description: "Legal advice for banks, lenders and borrowers in Cameroon on financing documents, security packages, bank guarantees, capital markets and project finance." },
    fr: { title: "Droit bancaire et financement au Cameroun", description: "Conseil aux banques, prêteurs et emprunteurs au Cameroun : documentation de financement, sûretés, garanties bancaires, marchés financiers et projets." },
  },
  "energy-infrastructure": {
    en: { title: "Energy and Infrastructure Law in Cameroon", description: "Legal advice for investors and operators in Cameroon's energy, infrastructure and natural resources sectors, including power projects, PPPs and regulation." },
    fr: { title: "Droit de l’énergie et des infrastructures au Cameroun", description: "Conseil juridique aux investisseurs et opérateurs de l’énergie et des infrastructures au Cameroun : projets électriques, PPP et ressources naturelles." },
  },
  "real-estate-construction": {
    en: { title: "Property and Construction Law in Cameroon", description: "Legal assistance with land tenure, property transactions, leases, construction and real estate disputes in Cameroon, including review of property documentation." },
    fr: { title: "Droit immobilier et foncier au Cameroun", description: "Conseil et assistance en droit foncier, immobilier et de la construction au Cameroun : transactions, titres, baux et règlement des litiges immobiliers." },
  },
  "tax-customs-exchange": {
    en: { title: "Tax, Customs and Exchange Law in Cameroon", description: "Legal advice on taxation, customs duties, expatriate taxation, exchange controls and cross-border payments for businesses operating in Cameroon." },
    fr: { title: "Fiscalité, douane et changes au Cameroun", description: "Conseil juridique aux entreprises au Cameroun en matière fiscale et douanière, fiscalité des expatriés, contrôle des changes et paiements transfrontaliers." },
  },
  "regulatory-public-law": {
    en: { title: "Regulatory and Public Law in Cameroon", description: "Legal advice on regulation, competition law, public procurement and administrative matters in Cameroon, including sector-specific regulatory compliance." },
    fr: { title: "Droit public et réglementation au Cameroun", description: "Conseil juridique au Cameroun en matière de réglementation, concurrence, marchés publics et droit administratif, notamment pour les secteurs réglementés." },
  },
  "compliance-investigations": {
    en: { title: "Compliance and Investigations in Cameroon", description: "Legal support for compliance programmes, internal investigations and anti-bribery frameworks in Cameroon, informed by international compliance standards." },
    fr: { title: "Conformité et enquêtes internes au Cameroun", description: "Accompagnement juridique des entreprises au Cameroun : dispositifs de conformité, enquêtes internes et prévention de la corruption selon les standards internationaux." },
  },
  "data-technology": {
    en: { title: "Data Protection and Technology Law in Cameroon", description: "Advice on personal data protection, privacy, technology contracts, digital business, fintech regulation and digital assets in Cameroon and the CEMAC region." },
    fr: { title: "Données et droit du numérique au Cameroun", description: "Conseil en protection des données personnelles, contrats technologiques, activités numériques, fintech et actifs numériques au Cameroun et dans la CEMAC." },
  },
  "employment-immigration": {
    en: { title: "Employment and Immigration Law in Cameroon", description: "Legal assistance for employers in Cameroon on employment contracts, staff benefits, labour disputes and immigration formalities for expatriate employees." },
    fr: { title: "Droit du travail et immigration au Cameroun", description: "Conseil aux employeurs au Cameroun en matière de contrats de travail, avantages sociaux, litiges du travail et formalités d’immigration des expatriés." },
  },
  "intellectual-property": {
    en: { title: "Intellectual Property Law in Cameroon", description: "Legal advice on the protection and enforcement of intellectual property rights in Cameroon, including trademarks, patents and related disputes." },
    fr: { title: "Propriété intellectuelle au Cameroun", description: "Conseil et assistance pour la protection et la défense des droits de propriété intellectuelle au Cameroun, notamment les marques, brevets et litiges associés." },
  },
  "environment-esg": {
    en: { title: "Environmental and ESG Law in Cameroon", description: "Legal advice on environmental compliance, occupational health and safety obligations, and environmental, social and governance matters for businesses in Cameroon." },
    fr: { title: "Droit de l’environnement et ESG au Cameroun", description: "Conseil juridique aux entreprises au Cameroun en matière d’environnement, de santé et sécurité au travail et d’enjeux environnementaux, sociaux et de gouvernance." },
  },
  "litigation-arbitration": {
    en: { title: "Litigation and Arbitration in Cameroon", description: "Legal representation in Cameroon for commercial, employment, administrative and property disputes, arbitration, interim relief and amicable settlements." },
    fr: { title: "Contentieux et arbitrage au Cameroun", description: "Représentation et conseil au Cameroun en contentieux commercial, social, administratif et foncier, arbitrage, mesures provisoires et règlement amiable." },
  },
  "debt-recovery-insolvency": {
    en: { title: "Debt Recovery and Insolvency in Cameroon", description: "Legal assistance for recovering debts in Cameroon under OHADA law, enforcement proceedings, challenges to attachments, restructuring and insolvency matters." },
    fr: { title: "Recouvrement de créances OHADA au Cameroun", description: "Assistance en recouvrement de créances au Cameroun selon le droit OHADA : voies d’exécution, contestation des saisies, restructuration et procédures collectives." },
  },
  "maritime-transport": {
    en: { title: "Maritime and Transport Law in Cameroon", description: "Legal and regulatory advice for businesses and operators in Cameroon across maritime and port activities, aviation, transport and the logistics sector." },
    fr: { title: "Droit maritime et des transports au Cameroun", description: "Conseil juridique et réglementaire aux entreprises et opérateurs au Cameroun dans les secteurs maritime et portuaire, aérien, des transports et de la logistique." },
  },
  "private-client": {
    en: { title: "Civil, Family and Succession Law in Cameroon", description: "Legal advice for private clients in Cameroon on civil law, family and personal-status matters, inheritance, succession planning and settlement of estates." },
    fr: { title: "Droit civil, famille et successions au Cameroun", description: "Conseil aux particuliers au Cameroun en droit civil et familial, état des personnes, préparation des successions et règlement des questions successorales." },
  },
  "criminal-law-proceedings": {
    en: { title: "Criminal Law and Defence in Cameroon", description: "Legal advice and representation in criminal matters in Cameroon, including complaints, investigations, defence, victim compensation and court appeals." },
    fr: { title: "Droit pénal et défense au Cameroun", description: "Assistance et représentation en matière pénale au Cameroun : plaintes, enquêtes, interrogatoires, défense pénale, indemnisation des victimes et recours." },
  },
  "insurance-law-disputes": {
    en: { title: "Insurance Law and Claims in Cameroon", description: "Legal advice on insurance policies and regulatory obligations in Cameroon, including coverage, claims, payment disputes, liability and compensation." },
    fr: { title: "Droit des assurances et litiges au Cameroun", description: "Conseil en droit des assurances au Cameroun : contrats, obligations réglementaires, garanties, sinistres, litiges de paiement et indemnisation." },
  },
  "cybercrime-digital-disputes": {
    en: { title: "Cybercrime and Digital Disputes in Cameroon", description: "Legal assistance with cybercrime and digital disputes in Cameroon, including online fraud, identity theft, unauthorised access and electronic evidence." },
    fr: { title: "Cybercriminalité et contentieux numérique au Cameroun", description: "Assistance juridique au Cameroun en cas de cybercriminalité, fraude en ligne, usurpation d’identité, accès non autorisé et conservation des preuves numériques." },
  },
  "legal-due-diligence-audits": {
    en: { title: "Legal Due Diligence and Audits in Cameroon", description: "Legal audits and due diligence in Cameroon for businesses, transactions, counterparties and property, identifying regulatory and contractual legal risks." },
    fr: { title: "Audits juridiques au Cameroun", description: "Audits et vérifications juridiques au Cameroun sur les entreprises, transactions, partenaires et biens immobiliers, avec analyse des risques juridiques." },
  },
};

const debtArticleSlug = "unpaid-invoices-in-cameroon-can-a-whatsapp-message-help-prove-the-debt";


export async function generateStaticParams({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) return [];
  const areas = await getPracticeAreas(params.locale);
  return areas.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const area = await getPracticeArea(slug, locale);
  if (!area) return {};
  const search = practiceSearch[area.slugs.en]?.[locale];
  return {
    title: search?.title ?? area.title,
    description: search?.description ?? area.summary,
    alternates: alternatesFor({ en: href("en", "practice", area.slugs.en), fr: href("fr", "practice", area.slugs.fr) }, locale),
  };
}

export default async function PracticeAreaPage({ params }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const area = await getPracticeArea(slug, locale);
  if (!area) notFound();
  // Arrived with the other language's slug (e.g. from the language switch).
  if (area.slug !== slug) permanentRedirect(href(locale, "practice", area.slug));

  const dict = getDictionary(locale);
  const t = dict.practicePage;
  const relatedArticle = ["litigation-arbitration", "debt-recovery-insolvency"].includes(area.slugs.en)
    ? await getArticle(debtArticleSlug, locale)
    : null;

  return (
    <>
      <PageIntro
        title={area.title}
        lede={area.summary}
        eyebrow={dict.home.practiceEyebrow}
        crumbs={[{ label: dict.nav.homeLabel, href: href(locale) }, { label: dict.common.backToPractice, href: href(locale, "practice") }, { label: area.title }]}
      />

      {(area.body.length > 0 || area.scope.length > 0) && (
        <section className="py-20 md:py-24">
          <div className="shell max-w-4xl">
            {area.body.length > 0 && (
              <div className="prose-legal">
                {area.body.map((p, i) => (
                  <p key={i} className={i === 0 ? "text-[1.1875rem] text-ink" : undefined}>
                    {p}
                  </p>
                ))}
              </div>
            )}
            {area.scope.length > 0 && (
              <div className={area.body.length > 0 ? "mt-14" : undefined}>
                <SectionHeading title={t.scopeTitle} />
                <ul className="mt-8 grid gap-3 md:grid-cols-2">
                  {area.scope.map((s) => (
                    <li key={s} className="card flex items-start gap-4 p-5">
                      <CheckCircle2 aria-hidden className="mt-0.5 h-6 w-6 flex-none text-gold" />
                      <span className="text-[1rem] text-ink">{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      {relatedArticle && relatedArticle.availableIn.includes(locale) && (
        <section className="bg-stone py-12 md:py-16">
          <div className="shell max-w-4xl">
            <h2 className="heading text-2xl">{locale === "fr" ? "À lire également" : "Related legal insight"}</h2>
            <Link href={href(locale, "insights", relatedArticle.slug)} className="mt-4 inline-block font-semibold text-ink underline underline-offset-4 hover:text-gold-dark">
              {relatedArticle.title}
            </Link>
            {relatedArticle.excerpt && <p className="mt-3 text-ink-soft">{relatedArticle.excerpt}</p>}
          </div>
        </section>
      )}

      {/* The page's single invitation to get in touch. */}
      <ContactBand locale={locale} dict={dict} />
      <JsonLd data={serviceSchema(area, locale)} />
      <JsonLd
        data={breadcrumbSchema([
          { name: dict.nav.practice, path: href(locale, "practice") },
          { name: area.title, path: href(locale, "practice", area.slug) },
        ])}
      />
    </>
  );
}
