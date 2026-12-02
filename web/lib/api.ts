import { DEMO, demoJob } from "@/lib/demo";
import { pickedLanguage } from "@/lib/lang";

export type Verdict = "true" | "misleading" | "false" | "unverified";

export interface PublicSource {
  title: string;
  url: string;
  publisher: string | null;
  tier: number;
  published: string | null;
}

export type AIOverall = "likely_ai" | "possibly_ai" | "recycled" | "edited" | "no_signal";

export interface AISignal {
  detector: string;
  media: "image" | "video" | "audio" | "text";
  finding: "ai_generated" | "edited" | "recycled" | "camera_original" | "no_finding";
  strength: "strong" | "moderate" | "weak";
  score: number | null;
  detail: string;
  source_url: string | null;
}

/** One AI judge's vote on one claim. */
export interface Ballot {
  judge: string; // balanced | skeptic | context
  model: string; // "provider:model", e.g. "google:gemini-3.5-flash-lite"
  verdict: Verdict | null; // null: this judge did not answer
  confidence: "high" | "medium" | "low" | null;
  reason: string; // the judge's own explanation, in English
  cited_evidence_ids: string[];
  overruled: boolean; // the "no source, no verdict" rule turned it into Unverified
}

export interface PublicClaim {
  claim: string;
  verdict: Verdict;
  ballots?: Ballot[];
  how_decided?: string;
}

export interface PublicResult {
  verdict: Verdict;
  verdict_label: string;
  confidence: "high" | "medium" | "low";
  language: string;
  reply_text: string;
  /** Two-line reason, in the reply language. */
  explanation: string;
  /** Short message to forward to the chat the claim came from; ends with the top source link. */
  correction: string;
  confidence_label: string;
  sources_heading: string;
  forward_heading: string;
  warnings: string[];
  sources: PublicSource[];
  claims: string[];
  /** Each claim's own verdict, same order as `claims`. Missing on results from older servers. */
  claim_results?: PublicClaim[];
  needs_human_review: boolean;
  ai_overall: AIOverall;
  /** Every AI-content check result, weak hints included (shown under "More" only). */
  ai_signals: AISignal[];
}

export interface JobRecord {
  id: string;
  status: "queued" | "working" | "done" | "failed";
  messages: string[];
  result: PublicResult | null;
}

// Same origin by default (next.config rewrites /backend to the API), so a phone on your Wi-Fi works.
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "/backend";
export const CLIENT_COOKIE = "tf_cid";

/** crypto.randomUUID only exists on HTTPS and localhost; a phone testing over Wi-Fi has neither. */
function randomId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Random anonymous id (no personal data). Mirrored into a cookie for the share target. */
export function clientId(): string {
  const key = "truefalse.clientId";
  let id: string | null = null;
  try {
    id = localStorage.getItem(key);
    if (!id) {
      id = randomId();
      localStorage.setItem(key, id);
    }
  } catch {
    id = randomId();
  }
  document.cookie = `${CLIENT_COOKIE}=${id}; path=/; max-age=31536000; samesite=lax`;
  return id;
}

export async function submitCheck(form: FormData): Promise<string> {
  const lang = pickedLanguage();
  if (lang && !form.has("reply_language")) form.append("reply_language", lang);
  const res = await fetch(`${API_URL}/api/check`, {
    method: "POST",
    body: form,
    headers: { "X-Client-Id": clientId() },
  });
  if (!res.ok) {
    const detail = await res.json().catch(() => ({}));
    throw new Error(typeof detail.detail === "string" ? detail.detail : `Error ${res.status}`);
  }
  return (await res.json()).id as string;
}

export async function getJob(id: string): Promise<JobRecord | null> {
  if (DEMO) return demoJob(id);
  const res = await fetch(`${API_URL}/api/check/${encodeURIComponent(id)}`, { cache: "no-store" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Error ${res.status}`);
  return (await res.json()) as JobRecord;
}

/** Local mode reports whether it has an AI key. Other deployments don't have this route. */
export type ServerState = "ok" | "no-key" | "bad-key" | "down";

export async function getStatus(): Promise<ServerState> {
  try {
    const res = await fetch(`${API_URL}/api/status`, { cache: "no-store" });
    if (res.status === 404) return "ok";
    if (!res.ok) return "down";
    const status = await res.json();
    if (status.ready) return "ok";
    return status.key_problem ? "bad-key" : "no-key";
  } catch {
    return "down";
  }
}

export interface ForYouItem {
  title: string;
  url: string;
  publisher: string;
  language: string;
  summary: string;
  published: number | null;
  why: string;
  myth: string;
  verdict: "false" | "misleading" | "true" | "mixed" | "";
  truth: string;
}

export interface ForYouResult {
  topics: string[];
  items: ForYouItem[];
  myths?: ForYouItem[];
}

/** Any texts (an answer, For you cards) in another language; same order back. */
export async function translateTexts(texts: string[], language: string): Promise<string[]> {
  const res = await fetch(`${API_URL}/api/translate`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Client-Id": clientId() },
    body: JSON.stringify({ texts, language }),
  });
  if (!res.ok) throw new Error(String(res.status));
  return ((await res.json()) as { texts: string[] }).texts;
}

/** Fact-checks picked from the claims in "My checks" (sent, never stored by the server). */
export async function getForYou(recent: string[], language: string): Promise<ForYouResult> {
  const res = await fetch(`${API_URL}/api/for-you`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Client-Id": clientId() },
    body: JSON.stringify({ recent: recent.slice(0, 10), language }),
  });
  if (!res.ok) throw new Error(String(res.status));
  return (await res.json()) as ForYouResult;
}

export interface AICheckResult {
  media: "image" | "video" | "audio" | "text";
  overall: AIOverall;
  headline: string;
  warnings: string[];
  signals: AISignal[];
  look: { opinion: "likely_ai" | "likely_real" | "unsure"; cues: string[]; explanation: string } | null;
  sources: { title: string; url: string; publisher: string | null; published: string | null }[];
  checks_run: string[];
}

/** "Was this made or changed with AI?" for one photo, video or voice note. Answers directly. */
export async function aiCheck(file: File): Promise<AICheckResult> {
  const form = new FormData();
  form.set("file", file);
  const res = await fetch(`${API_URL}/api/ai-check`, {
    method: "POST",
    body: form,
    headers: { "X-Client-Id": clientId() },
  });
  if (!res.ok) {
    const detail = await res.json().catch(() => ({}));
    const err = new Error(typeof detail.detail === "string" ? detail.detail : `Error ${res.status}`);
    (err as Error & { status?: number }).status = res.status;
    throw err;
  }
  return (await res.json()) as AICheckResult;
}

export function cardUrl(id: string): string {
  return `${API_URL}/api/check/${encodeURIComponent(id)}/card.png`;
}

export async function sendFeedback(id: string, rating: "up" | "down", note = ""): Promise<void> {
  if (DEMO) return;
  const res = await fetch(`${API_URL}/api/check/${encodeURIComponent(id)}/feedback`, {
    method: "POST",
    body: JSON.stringify({ rating, note }),
    headers: { "Content-Type": "application/json", "X-Client-Id": clientId() },
  });
  if (!res.ok) throw new Error(`Error ${res.status}`);
}
