"use client";

import { useState } from "react";
import Doodle from "@/components/Doodle";
import { localAICheck } from "@/lib/aiLocal";
import { aiCheck, type AICheckResult, type AIOverall } from "@/lib/api";
import { isWebUrl } from "@/lib/browser";
import { type Labels, useLabels } from "@/lib/i18n";

const MAX_BYTES = 20 * 1024 * 1024;

const LOOK: Record<AIOverall, { buddy: string; pattern: string }> = {
  likely_ai: { buddy: "berry-wow", pattern: "pat-gingham" },
  possibly_ai: { buddy: "pudding-think", pattern: "pat-check" },
  recycled: { buddy: "pudding-think", pattern: "pat-check" },
  edited: { buddy: "pudding-think", pattern: "pat-check" },
  no_signal: { buddy: "scout-think", pattern: "pat-stripe" },
};

const STRENGTH = { strong: "strong", moderate: "medium", weak: "weak hint" };

/** The stand-alone AI detector: one file in, every AI-content check out. */
export default function AICheck() {
  const t = useLabels();
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AICheckResult | null>(null);
  const [quick, setQuick] = useState(false); // the server couldn't: checked on this device

  async function run() {
    if (!file) return;
    if (file.size > MAX_BYTES) {
      setError("That file is too big (max 20 MB).");
      return;
    }
    setBusy(true);
    setError(null);
    setResult(null);
    setQuick(false);
    try {
      setResult(await aiCheck(file));
    } catch (err) {
      const status = (err as { status?: number }).status;
      // An older checker without this feature (404), or no connection: read the file's own labels.
      if (status === undefined || status === 404 || status === 405 || status >= 500) {
        try {
          setResult(await localAICheck(file));
          setQuick(true);
        } catch {
          setError("We could not read that file.");
        }
      } else {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <h1 className="title">{t.aiTitle}</h1>
      <section className="card stack">
        <p>{t.aiIntro}</p>
        <label className="btn cursor-pointer">
          <Doodle name="photo" size={30} />
          <span className="wrap-any">{file ? file.name : t.aiPick}</span>
          <input
            type="file"
            accept="image/*,video/*,audio/*,.heic,.heif"
            className="sr-only"
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null);
              setResult(null);
            }}
          />
        </label>
        <button type="button" className="btn btn-main btn-big" disabled={!file || busy} onClick={run}>
          {busy ? t.aiBusy : file ? t.aiRun : t.aiPickFirst}
        </button>
        {error && (
          <p role="alert" className="small">
            {error}
          </p>
        )}
      </section>
      {result && quick && <p className="card small">{t.aiQuick}</p>}
      {result && <Answer r={result} t={t} />}
    </div>
  );
}

function Answer({ r, t }: { r: AICheckResult; t: Labels }) {
  const look = LOOK[r.overall];
  const opinion = r.look && { likely_ai: t.aiOpinionAi, likely_real: t.aiOpinionReal, unsure: t.aiOpinionUnsure }[r.look.opinion];
  return (
    <article className="receipt" aria-live="polite">
      <header className={look.pattern}>
        <Doodle name={look.buddy} size={110} />
        <h2 className="stamp min-w-0">{r.headline}</h2>
      </header>

      {r.warnings.length > 0 && (
        <ul className="receipt-part">
          {r.warnings.map((w) => (
            <li key={w} className="line-item">
              <Doodle name="warning" size={30} />
              <div className="wrap-any">{w}</div>
            </li>
          ))}
        </ul>
      )}

      {r.look && (
        <section className="receipt-part">
          <h3 className="receipt-label">{t.aiLook}</h3>
          <p>
            <strong>{opinion}</strong> · {r.look.explanation}
          </p>
          {r.look.cues.length > 0 && (
            <ul className="small">
              {r.look.cues.map((c) => (
                <li key={c}>• {c}</li>
              ))}
            </ul>
          )}
          <p className="small soft">{t.aiLookNote}</p>
        </section>
      )}

      {r.sources.length > 0 && (
        <section className="receipt-part">
          <h3 className="receipt-label">{t.aiEarlier}</h3>
          <ol>
            {r.sources.map((s, i) => (
              <li key={`${s.url}-${i}`} className="line-item source">
                <Doodle name="link" size={28} />
                <div className="wrap-any">
                  {isWebUrl(s.url) ? (
                    <a href={s.url} target="_blank" rel="noopener noreferrer">
                      {s.title}
                    </a>
                  ) : (
                    s.title
                  )}
                  <p className="small soft">{[s.publisher, s.published].filter(Boolean).join(" · ")}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="receipt-part small">
        <h3 className="receipt-label">{t.aiChecksRun}</h3>
        <p>{r.checks_run.join(" · ") || "—"}</p>
      </section>

      {r.signals.length > 0 && (
        <details className="receipt-part small">
          <summary className="receipt-label cursor-pointer">{t.aiAll}</summary>
          <ul>
            {r.signals.map((s, i) => (
              <li key={`${s.detector}-${i}`} className="wrap-any py-1">
                {s.detail || `${s.detector}: ${s.finding}`} ({STRENGTH[s.strength]})
              </li>
            ))}
          </ul>
          <p className="soft">{t.weakNote}</p>
        </details>
      )}
    </article>
  );
}
