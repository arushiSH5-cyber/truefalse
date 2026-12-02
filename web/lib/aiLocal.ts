/**
 * A quick AI check that runs in the browser, for when the checker can't run the full one
 * (an older hosted checker, or no connection). It reads only labels written inside the file,
 * the same ones the server's metadata check reads (backend/app/ai_detect/metadata.py):
 *  - the IPTC "made by AI" source type in XMP: strong
 *  - Stable Diffusion / ComfyUI generation settings in PNG text chunks: strong
 *  - an AI tool's name in XMP or PNG text: medium (some, like Firefly, are also editors)
 *  - Content Credentials (C2PA) present: noted; their signature can't be verified here
 * Nothing leaves the device. Labels are easy to strip, so "no label" never means "real".
 */
import type { AICheckResult, AISignal } from "@/lib/api";

const SCAN_BYTES = 4_000_000;
const AI_SOURCE = ["trainedAlgorithmicMedia", "compositeWithTrainedAlgorithmicMedia"];
const GENERATION_KEYS = ["parameters", "prompt", "workflow", "sd-metadata", "invokeai_metadata"];
// Distinctive names only: short ones (flux, sora, veo...) appear by chance in compressed bytes.
const AI_TOOLS = [
  "dall-e", "dall·e", "midjourney", "stable diffusion", "adobe firefly", "imagen", "ideogram",
  "leonardo.ai", "comfyui", "automatic1111", "novelai", "bing image creator", "chatgpt", "gpt-4o",
  "openai", "gemini",
];

function latin1(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 8192) out += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return out;
}

/** PNG tEXt / iTXt chunks as [keyword, text]. */
function pngText(bytes: Uint8Array): [string, string][] {
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  if (!sig.every((b, i) => bytes[i] === b)) return [];
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const out: [string, string][] = [];
  let at = 8;
  while (at + 12 <= bytes.length) {
    const len = view.getUint32(at);
    const type = latin1(bytes.subarray(at + 4, at + 8));
    const data = bytes.subarray(at + 8, Math.min(at + 8 + len, bytes.length));
    if (type === "tEXt" || type === "iTXt") {
      const zero = data.indexOf(0);
      if (zero > 0) {
        const key = latin1(data.subarray(0, zero));
        // iTXt: keyword, compression flag, method, language, translated keyword, then text.
        let text = data.subarray(zero + 1);
        if (type === "iTXt") {
          let rest = text.subarray(2);
          for (let k = 0; k < 2; k++) rest = rest.subarray(rest.indexOf(0) + 1);
          text = rest;
        }
        out.push([key, new TextDecoder().decode(text)]);
      }
    }
    if (type === "IEND") break;
    at += 12 + len;
  }
  return out;
}

export async function localAICheck(file: File): Promise<AICheckResult> {
  const bytes = new Uint8Array(await file.slice(0, SCAN_BYTES).arrayBuffer());
  const raw = latin1(bytes);
  const xmp = raw.match(/<x:xmpmeta[\s\S]*?<\/x:xmpmeta>/)?.[0] ?? "";
  const chunks = pngText(bytes);
  const media = file.type.startsWith("video") ? "video" : file.type.startsWith("audio") ? "audio" : "image";
  const signals: AISignal[] = [];
  const add = (strength: AISignal["strength"], detail: string, detector = "metadata") =>
    signals.push({ detector, media, finding: "ai_generated", strength, score: null, detail, source_url: null });

  const lowText = (xmp + "\n" + chunks.map(([k, v]) => `${k} ${v}`).join("\n")).toLowerCase();
  const tool = AI_TOOLS.find((t) => lowText.includes(t));
  const named = tool ? ` (${tool})` : "";
  if (AI_SOURCE.some((m) => raw.includes(m))) {
    add("strong", `The file's own label says it was made by AI${named}.`);
  } else if (chunks.some(([k, v]) => GENERATION_KEYS.includes(k.toLowerCase()) && v.length > 20)) {
    add("strong", `The file contains AI image-generator settings (the prompt it was made from)${named}.`);
  } else if (tool) {
    add("moderate", `The file's information names an AI tool${named}.`);
  }
  const hasC2PA = raw.includes("c2pa") && raw.includes("jumb");
  const strong = signals.some((s) => s.strength === "strong");
  const overall = strong ? "likely_ai" : signals.length ? "possibly_ai" : "no_signal";
  const headline =
    overall === "likely_ai"
      ? "This was very likely made with AI."
      : overall === "possibly_ai"
        ? "This file mentions an AI tool. It may have been made or edited with AI."
        : "We found no AI label in this file. That does not prove it is real.";
  const warnings = signals.filter((s) => s.strength !== "weak").map((s) => s.detail);
  if (hasC2PA) {
    warnings.push(
      "This file has Content Credentials (a signed record of how it was made). Open contentcredentials.org/verify to read who made it and with what.",
    );
  }
  return {
    media,
    overall,
    headline,
    warnings,
    signals,
    look: null,
    sources: [],
    checks_run: ["File labels, checked on your device (quick check)"],
  };
}
