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
    "id": "instant-bananas",
    "text": "Bananas are slightly radioactive.",
    "result": {
      "verdict": "true",
      "verdict_label": "True",
      "confidence": "medium",
      "language": "en",
      "reply_text": "🟢 TRUE\n\nBananas have a tiny bit of natural radiation because of the potassium inside them. But do not worry, they are completely safe to eat.\n\nConfidence: Medium\n\nSources:\n1. Banana equivalent dose (Wikipedia)\nhttps://en.wikipedia.org/wiki/Banana_equivalent_dose\n2. Potassium-40 (Wikipedia)\nhttps://en.wikipedia.org/wiki/Potassium-40\n\n📤 Forward this:\nI checked this: bananas are actually slightly radioactive because of natural potassium, but they are totally safe to eat.\nhttps://en.wikipedia.org/wiki/Banana_equivalent_dose",
      "explanation": "Bananas have a tiny bit of natural radiation because of the potassium inside them. But do not worry, they are completely safe to eat.",
      "correction": "I checked this: bananas are actually slightly radioactive because of natural potassium, but they are totally safe to eat.\nhttps://en.wikipedia.org/wiki/Banana_equivalent_dose",
      "confidence_label": "Confidence: Medium",
      "sources_heading": "Sources",
      "forward_heading": "Forward this",
      "warnings": [],
      "sources": [
        {
          "title": "Banana equivalent dose",
          "url": "https://en.wikipedia.org/wiki/Banana_equivalent_dose",
          "publisher": "Wikipedia",
          "tier": 3,
          "published": null
        },
        {
          "title": "Potassium-40",
          "url": "https://en.wikipedia.org/wiki/Potassium-40",
          "publisher": "Wikipedia",
          "tier": 3,
          "published": null
        }
      ],
      "claims": [
        "Bananas are slightly radioactive."
      ],
      "claim_results": [
        {
          "claim": "Bananas are slightly radioactive.",
          "verdict": "true"
        }
      ],
      "needs_human_review": false,
      "ai_overall": "no_signal",
      "ai_signals": []
    }
  },
  {
    "id": "instant-carrots",
    "text": "Eating carrots helps you see in the dark.",
    "result": {
      "verdict": "misleading",
      "verdict_label": "Misleading",
      "confidence": "medium",
      "language": "en",
      "reply_text": "🟠 MISLEADING\n\nEating carrots does not give you super night vision unless you lack vitamin A. This story started as a trick during the war.\n\nConfidence: Medium\n\n🩺 We are not doctors. Please talk to a doctor, nurse, or pharmacist before changing any treatment.\n\nSources:\n1. Carrot (Wikipedia)\nhttps://en.wikipedia.org/wiki/Carrot\n2. List of common misconceptions about science, technology, and mathematics (Wikipedia)\nhttps://en.wikipedia.org/wiki/List_of_common_misconceptions_about_science,_technology,_and_mathematics\n\n📤 Forward this:\nI checked this: eating carrots does not give you super night vision unless you already lack vitamin A. The idea started as a wartime trick to hide new radar.\nhttps://en.wikipedia.org/wiki/Carrot",
      "explanation": "Eating carrots does not give you super night vision unless you lack vitamin A. This story started as a trick during the war.",
      "correction": "I checked this: eating carrots does not give you super night vision unless you already lack vitamin A. The idea started as a wartime trick to hide new radar.\nhttps://en.wikipedia.org/wiki/Carrot",
      "confidence_label": "Confidence: Medium",
      "sources_heading": "Sources",
      "forward_heading": "Forward this",
      "warnings": [],
      "sources": [
        {
          "title": "Carrot",
          "url": "https://en.wikipedia.org/wiki/Carrot",
          "publisher": "Wikipedia",
          "tier": 3,
          "published": null
        },
        {
          "title": "List of common misconceptions about science, technology, and mathematics",
          "url": "https://en.wikipedia.org/wiki/List_of_common_misconceptions_about_science,_technology,_and_mathematics",
          "publisher": "Wikipedia",
          "tier": 3,
          "published": null
        }
      ],
      "claims": [
        "Eating carrots helps you see in the dark."
      ],
      "claim_results": [
        {
          "claim": "Eating carrots helps you see in the dark.",
          "verdict": "misleading"
        }
      ],
      "needs_human_review": false,
      "ai_overall": "no_signal",
      "ai_signals": []
    }
  },
  {
    "id": "instant-photo",
    "text": "Photo: a forward saying we only use 10% of our brain (forward-screenshot.png)",
    "result": {
      "verdict": "false",
      "verdict_label": "False",
      "confidence": "high",
      "language": "en",
      "reply_text": "🔴 FALSE\n\nBrain scans show we use almost all of our brain. The idea that we only use ten percent is just a myth.\n\nConfidence: High\n\nSources:\n1. Evolution of the Human Brain and the Myth of its Ten-Percent Use (Social Evolution &amp; History)\nhttps://www.semanticscholar.org/paper/71d14b2c73eccf1879ab2685f4d2fd8b64e1d6ef\n\n📤 Forward this:\nI checked this: we actually use almost all of our brain, not just ten percent. Science shows this idea is just a myth.\nhttps://www.semanticscholar.org/paper/71d14b2c73eccf1879ab2685f4d2fd8b64e1d6ef",
      "explanation": "Brain scans show we use almost all of our brain. The idea that we only use ten percent is just a myth.",
      "correction": "I checked this: we actually use almost all of our brain, not just ten percent. Science shows this idea is just a myth.\nhttps://www.semanticscholar.org/paper/71d14b2c73eccf1879ab2685f4d2fd8b64e1d6ef",
      "confidence_label": "Confidence: High",
      "sources_heading": "Sources",
      "forward_heading": "Forward this",
      "warnings": [],
      "sources": [
        {
          "title": "Evolution of the Human Brain and the Myth of its Ten-Percent Use",
          "url": "https://www.semanticscholar.org/paper/71d14b2c73eccf1879ab2685f4d2fd8b64e1d6ef",
          "publisher": "Social Evolution &amp; History",
          "tier": 1,
          "published": "2024-09-30"
        }
      ],
      "claims": [
        "Scientists say we only use 10% of our brain!"
      ],
      "claim_results": [
        {
          "claim": "Scientists say we only use 10% of our brain!",
          "verdict": "false"
        }
      ],
      "needs_human_review": false,
      "ai_overall": "no_signal",
      "ai_signals": []
    },
    "sha256": "06d49e29afe621535fc54154cd0d561184cecfdf416995c4e758b3118f094d2a"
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
