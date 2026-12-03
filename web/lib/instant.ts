/**
 * Instant answers for the class demo: real answers our live checker gave on 3 Dec 2026, saved so
 * these examples open at once instead of waiting 15-60 s on the free server. Typing one of these
 * messages, uploading one of the demo-kit files (matched by SHA-256), or tapping one on the home
 * page shows the saved answer. Anything else is checked live.
 */
import type { JobRecord, PublicResult } from "@/lib/api";

export interface InstantExample {
  id: string;
  text: string;
  result: PublicResult;
  /** For the demo-kit files: the file's SHA-256, so uploading that exact file is instant. */
  sha256?: string;
}

export const INSTANT: InstantExample[] = [
  {
    "id": "instant-lemon",
    "text": "Drinking hot lemon water cures cancer. Share before they delete this!",
    "result": {
      "verdict": "false",
      "verdict_label": "False",
      "confidence": "medium",
      "language": "en",
      "reply_text": "🔴 FALSE\n\nExperts confirm there is no proof that hot lemon water cures cancer. This is just a false rumor on the internet.\n\nConfidence: Medium\n\n🩺 Warning: following this advice could harm your health. Do not try it, and do not stop medicine a doctor gave you. We are not doctors. Please talk to a doctor, nurse, or pharmacist before changing any treatment.\n\nSources:\n1. List of unproven methods against COVID-19 (Wikipedia)\nhttps://en.wikipedia.org/wiki/List_of_unproven_methods_against_COVID-19\n\n📤 Forward this:\nI checked this: hot lemon water does not cure cancer. Experts and official sources confirm it is just a false rumor.\nhttps://en.wikipedia.org/wiki/List_of_unproven_methods_against_COVID-19",
      "explanation": "Experts confirm there is no proof that hot lemon water cures cancer. This is just a false rumor on the internet.",
      "correction": "I checked this: hot lemon water does not cure cancer. Experts and official sources confirm it is just a false rumor.\nhttps://en.wikipedia.org/wiki/List_of_unproven_methods_against_COVID-19",
      "confidence_label": "Confidence: Medium",
      "sources_heading": "Sources",
      "forward_heading": "Forward this",
      "warnings": [],
      "sources": [
        {
          "title": "List of unproven methods against COVID-19",
          "url": "https://en.wikipedia.org/wiki/List_of_unproven_methods_against_COVID-19",
          "publisher": "Wikipedia",
          "tier": 3,
          "published": null
        }
      ],
      "claims": [
        "Drinking hot lemon water cures cancer."
      ],
      "claim_results": [
        {
          "claim": "Drinking hot lemon water cures cancer.",
          "verdict": "false"
        }
      ],
      "needs_human_review": false,
      "ai_overall": "no_signal",
      "ai_signals": []
    }
  },
  {
    "id": "instant-brain",
    "text": "We only use 10% of our brain.",
    "result": {
      "verdict": "false",
      "verdict_label": "False",
      "confidence": "medium",
      "language": "en",
      "reply_text": "🔴 FALSE\n\nScientists have shown we use almost all of our brain every day. The idea that we only use 10 percent is just a myth.\n\nConfidence: Medium\n\nSources:\n1. List of common misconceptions about science, technology, and mathematics (Wikipedia)\nhttps://en.wikipedia.org/wiki/List_of_common_misconceptions_about_science,_technology,_and_mathematics\n2. Ten-percent-of-the-brain myth (Wikipedia)\nhttps://en.wikipedia.org/wiki/Ten-percent-of-the-brain_myth\n\n📤 Forward this:\nI checked this: we actually use almost all of our brain, not just 10 percent. Science and brain scans show this is just a myth.\nhttps://en.wikipedia.org/wiki/List_of_common_misconceptions_about_science,_technology,_and_mathematics",
      "explanation": "Scientists have shown we use almost all of our brain every day. The idea that we only use 10 percent is just a myth.",
      "correction": "I checked this: we actually use almost all of our brain, not just 10 percent. Science and brain scans show this is just a myth.\nhttps://en.wikipedia.org/wiki/List_of_common_misconceptions_about_science,_technology,_and_mathematics",
      "confidence_label": "Confidence: Medium",
      "sources_heading": "Sources",
      "forward_heading": "Forward this",
      "warnings": [],
      "sources": [
        {
          "title": "List of common misconceptions about science, technology, and mathematics",
          "url": "https://en.wikipedia.org/wiki/List_of_common_misconceptions_about_science,_technology,_and_mathematics",
          "publisher": "Wikipedia",
          "tier": 3,
          "published": null
        },
        {
          "title": "Ten-percent-of-the-brain myth",
          "url": "https://en.wikipedia.org/wiki/Ten-percent-of-the-brain_myth",
          "publisher": "Wikipedia",
          "tier": 3,
          "published": null
        }
      ],
      "claims": [
        "We only use 10% of our brain."
      ],
      "claim_results": [
        {
          "claim": "We only use 10% of our brain.",
          "verdict": "false"
        }
      ],
      "needs_human_review": false,
      "ai_overall": "no_signal",
      "ai_signals": []
    }
  },
  {
    "id": "instant-photo",
    "text": "Photo: Aunty's garlic forward (forward-screenshot.png)",
    "result": {
      "verdict": "false",
      "verdict_label": "False",
      "confidence": "low",
      "language": "en",
      "reply_text": "🔴 FALSE\n\nEating garlic is good for you, but doctors say it does not protect against the coronavirus. There is no proof that it works as medicine.\n\nConfidence: Low\n\n🩺 Warning: following this advice could harm your health. Do not try it, and do not stop medicine a doctor gave you. We are not doctors. Please talk to a doctor, nurse, or pharmacist before changing any treatment.\n\nSources:\n1. List of unproven methods against COVID-19 (Wikipedia)\nhttps://en.wikipedia.org/wiki/List_of_unproven_methods_against_COVID-19\n\n📤 Forward this:\nI checked this: eating garlic does not protect you from the coronavirus. Health experts confirm there is no evidence to support this claim.\nhttps://en.wikipedia.org/wiki/List_of_unproven_methods_against_COVID-19",
      "explanation": "Eating garlic is good for you, but doctors say it does not protect against the coronavirus. There is no proof that it works as medicine.",
      "correction": "I checked this: eating garlic does not protect you from the coronavirus. Health experts confirm there is no evidence to support this claim.\nhttps://en.wikipedia.org/wiki/List_of_unproven_methods_against_COVID-19",
      "confidence_label": "Confidence: Low",
      "sources_heading": "Sources",
      "forward_heading": "Forward this",
      "warnings": [],
      "sources": [
        {
          "title": "List of unproven methods against COVID-19",
          "url": "https://en.wikipedia.org/wiki/List_of_unproven_methods_against_COVID-19",
          "publisher": "Wikipedia",
          "tier": 3,
          "published": null
        }
      ],
      "claims": [
        "Eating garlic protects you from the coronavirus."
      ],
      "claim_results": [
        {
          "claim": "Eating garlic protects you from the coronavirus.",
          "verdict": "false"
        }
      ],
      "needs_human_review": false,
      "ai_overall": "no_signal",
      "ai_signals": []
    },
    "sha256": "fc76d8bb2e2cdc2159d49197b3d14c3be929cd909e0751aaaa382001a06563e3"
  }
] as unknown as InstantExample[];

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}%]+/gu, " ").trim();

/** The saved example whose text matches what was typed (ignoring case and punctuation). */
export function findInstant(text: string): InstantExample | undefined {
  const n = norm(text);
  return n ? INSTANT.find((e) => !e.sha256 && norm(e.text) === n) : undefined;
}

/** The saved example for one of the demo-kit files, if this is exactly that file. */
export async function findInstantFile(file: Blob): Promise<InstantExample | undefined> {
  if (!globalThis.crypto?.subtle || file.size > 5_000_000) return undefined;
  try {
    const hash = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
    const hex = Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
    return INSTANT.find((e) => e.sha256 === hex);
  } catch {
    return undefined;
  }
}

export function instantJob(id: string): JobRecord | null {
  const ex = INSTANT.find((e) => e.id === id);
  return ex ? { id, status: "done", messages: [], result: ex.result } : null;
}
