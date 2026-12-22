import "server-only";
import { getDictionary } from "@/lib/dictionaries";
import { privacyNoticeVersion } from "@/lib/privacy-content";
import { siteUrl } from "@/lib/routes";

/** Internal firm recipients. CONTACT_NOTIFY_EMAIL remains a test override. */
const firmInboxes = ["contact@theabenglawfirm.com", "mirabel.mungu@theabenglawfirm.com"];
/** Subjects used by the careers form ("Careers" / "Recrutement"). */
const applicationSubjects = new Set((["en", "fr"] as const).map((l) => getDictionary(l).contactPage.subjects[2]));

/** Conservative triage aid, not an automated rejection. Never classifies applications as promotions. */
export function classifyWebsiteMessage(m: { subject?: string | null; message: string; kind?: "enquiry" | "application" }, hasAttachment = false): "application" | "promotion" | "enquiry" {
  if (hasAttachment || m.kind === "application" || applicationSubjects.has(m.subject ?? "")) return "application";
  const text = m.message.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  // Require an actual sales pitch AND a typical unsolicited marketing service. Genuine legal
  // enquiries that mention marketing in passing must not be treated as promotional.
  const offer = /\b(?:we (?:can|could|offer|provide|speciali[sz]e in|help|would like to)|i (?:can|could|offer|provide|help)|our (?:services|agency|team|packages)|would you be interested|free (?:audit|consultation|trial)|nous (?:proposons|offrons|pouvons|aidons|sommes specialises)|nos (?:services|offres|solutions)|je (?:propose|peux)|seriez-vous interesse|audit gratuit)\b/i;
  const marketing = /\b(?:seo|backlinks?|guest posts?|link building|search engine (?:optimization|optimisation|ranking)|website (?:design|redesign|development)|web design|digital marketing|lead generation|google rankings?|referencement(?: naturel)?|creation de sites? web|refonte de sites? web|marketing digital|prospection commerciale|generation de leads|liens entrants)\b/i;
  const legalRequest = /\b(?:legal advice|legal assistance|legal representation|legal opinion|need (?:a |an )?(?:lawyer|attorney|counsel)|seeking (?:a |an )?(?:lawyer|attorney|counsel)|conseil juridique|assistance juridique|avis juridique|consultation juridique|besoin d'un avocat|cherche un avocat|litige|contentieux|assignation|summons|lawsuit)\b/i;
  return offer.test(text) && marketing.test(text) && !legalRequest.test(text) ? "promotion" : "enquiry";
}


/**
 * Emails each message to the firm through Resend once RESEND_API_KEY is set.
 * Messages are stored in the dashboard either way, so a failed email loses nothing.
 */
export async function notifyByEmail(
  m: { name: string; email: string; phone?: string; subject?: string; message: string; locale: string; consentAt: string },
  attachment?: { filename: string; content: Buffer },
) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;
  const category = classifyWebsiteMessage(m, Boolean(attachment));
  const isApplication = category === "application";
  const isPromotion = category === "promotion";
  const lines = [
    isApplication ? "Nouvelle candidature reçue depuis la page Recrutement du site." : "Nouveau message reçu depuis le formulaire de contact du site.",
    isPromotion ? "Promotion possible : à vérifier manuellement ; le message est conservé dans le tableau de bord." : null,
    "",
    `Nom : ${m.name}`,
    `Email : ${m.email}`,
    m.phone ? `Téléphone : ${m.phone}` : null,
    `Objet : ${m.subject || "Demande générale"}`,
    `Langue : ${m.locale === "fr" ? "français" : "anglais"}`,
    `Consentement donné le ${new Date(m.consentAt).toLocaleString("fr-FR", { timeZone: "Africa/Douala" })} (avis de confidentialité du ${privacyNoticeVersion})`,
    attachment ? `CV joint : ${attachment.filename}` : null,
    "",
    m.message,
    "",
    "—",
    `Répondez directement à cet email pour écrire à ${m.name}.`,
    `Tous les messages : ${siteUrl}/admin/messages`,
  ].filter((l) => l !== null);
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM_EMAIL ?? "Site Abeng Law <onboarding@resend.dev>",
        to: process.env.CONTACT_NOTIFY_EMAIL ? [process.env.CONTACT_NOTIFY_EMAIL] : firmInboxes,
        reply_to: m.email,
        subject: isApplication ? `Nouvelle candidature : ${m.name}` : `${isPromotion ? "[Promotion possible] " : ""}Nouveau message du site : ${m.subject || "Demande"} — ${m.name}`,
        text: lines.join("\n"),
        ...(attachment ? { attachments: [{ filename: attachment.filename, content: attachment.content.toString("base64") }] } : {}),
      }),
    });
    if (!res.ok) console.error("contact notification rejected", res.status, await res.text());
  } catch (err) {
    console.error("contact notification failed", err);
  }
}
