import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { getDictionary } from "./dictionaries";
import { isSpam, learn, type Learned } from "./spam";

type Client = SupabaseClient<Database>;

/** Subjects used for job applications ("Careers" / "Recrutement"). */
const applicationSubjects = new Set((["en", "fr"] as const).map((l) => getDictionary(l).contactPage.subjects[2]));

/** Sent from the careers form, or from the contact form about a job. */
export const isApplication = (m: { kind?: string; subject?: string | null }) => m.kind === "application" || applicationSubjects.has(m.subject ?? "");

/**
 * Staff's own decisions, for the spam check. Until the spam_override column exists (migration
 * 20261227120000) there are none, and the check works on the text alone.
 */
export async function learnedFrom(supabase: Client): Promise<Learned> {
  const { data } = await supabase
    .from("contact_messages")
    .select("name, email, message, kind, spam_override")
    .not("spam_override", "is", null)
    .order("created_at", { ascending: false })
    .limit(500);
  return learn(data ?? []);
}

/** Unread messages in the inbox: likely spam is not counted. */
export async function unreadCount(supabase: Client): Promise<number> {
  const [{ data }, learned] = await Promise.all([supabase.from("contact_messages").select("*").eq("status", "new").limit(1000), learnedFrom(supabase)]);
  return (data ?? []).filter((m) => !isSpam(m, learned)).length;
}

/** Messages in the Spam section. */
export async function spamCount(supabase: Client, learned: Learned): Promise<number> {
  const { data } = await supabase.from("contact_messages").select("*").neq("status", "archived").limit(1000);
  return (data ?? []).filter((m) => isSpam(m, learned)).length;
}
