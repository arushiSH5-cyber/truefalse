/**
 * Instant answers for the class demo: real answers our live checker gave on 3 Dec 2026, saved so
 * these examples open at once instead of waiting 15-60 s on the free server. Typing one of these
 * messages, or tapping it on the home page, shows the saved answer. Anything else is checked live.
 */
import type { JobRecord, PublicResult } from "@/lib/api";

export interface InstantExample {
  id: string;
  text: string;
  result: PublicResult;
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
  }
] as unknown as InstantExample[];

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}%]+/gu, " ").trim();

/** The saved example whose text matches what was typed (ignoring case and punctuation). */
export function findInstant(text: string): InstantExample | undefined {
  const n = norm(text);
  return n ? INSTANT.find((e) => norm(e.text) === n) : undefined;
}

export function instantJob(id: string): JobRecord | null {
  const ex = INSTANT.find((e) => e.id === id);
  return ex ? { id, status: "done", messages: [], result: ex.result } : null;
}
