"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Doodle from "@/components/Doodle";
import { useLabels } from "@/lib/i18n";
import { type QuizItem, quizRound } from "@/lib/quiz";

/** A quick true-or-false game with built-in questions: no typing, no AI calls. */
export default function Quiz() {
  const t = useLabels();
  const [round, setRound] = useState<QuizItem[]>([]);
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);

  // Shuffle on the client only, so the server-rendered page and the first render match.
  useEffect(() => setRound(quizRound()), []);

  function restart() {
    setRound(quizRound());
    setAt(0);
    setPicked(null);
    setScore(0);
  }

  function pick(answer: boolean) {
    if (picked !== null) return;
    setPicked(answer);
    if (answer === round[at].answer) setScore((s) => s + 1);
  }

  if (!round.length) return <h1 className="title">{t.quizTitle}</h1>;

  if (at >= round.length) {
    const great = score >= round.length * 0.7;
    return (
      <div className="stack">
        <h1 className="title">{t.quizScore}</h1>
        <section className="card stack items-center text-center" aria-live="polite">
          <Doodle name={great ? "mochi-happy" : "pudding-think"} size={130} />
          <p className="display text-5xl">
            {score} / {round.length}
          </p>
          <p>{t.quizEnd}</p>
          <button type="button" className="btn btn-main btn-big" onClick={restart}>
            {t.quizAgain}
          </button>
        </section>
      </div>
    );
  }

  const q = round[at];
  const answered = picked !== null;
  const right = picked === q.answer;
  const verdict = q.answer ? "true" : "false";

  return (
    <div className="stack">
      <div className="row justify-between">
        <h1 className="title">{t.quizTitle}</h1>
        <span className="chip">
          {at + 1} / {round.length} · ⭐ {score}
        </span>
      </div>
      {at === 0 && !answered && <p className="soft">{t.quizIntro}</p>}

      <section className="card stack text-center">
        <p className="display text-2xl wrap-any">{q.claim}</p>
        <div className="row justify-center">
          <button
            type="button"
            className={`btn btn-big ${answered && q.answer ? "btn-main" : ""}`}
            disabled={answered}
            onClick={() => pick(true)}
          >
            👍 {t.verdictTrue}
          </button>
          <button
            type="button"
            className={`btn btn-big ${answered && !q.answer ? "btn-main" : ""}`}
            disabled={answered}
            onClick={() => pick(false)}
          >
            👎 {t.verdictFalse}
          </button>
        </div>
      </section>

      {answered && (
        <section className="card stack" aria-live="polite">
          <div className="row">
            <Doodle name={right ? "mochi-happy" : "berry-wow"} size={72} />
            <div>
              <p className="display text-xl">{right ? t.quizRight : t.quizWrong}</p>
              <p>
                {t.quizItIs} <span className={`vstamp vstamp-${verdict} inline-block`}>{q.answer ? t.verdictTrue : t.verdictFalse}</span>
              </p>
            </div>
          </div>
          <p>{q.why}</p>
          <p className="small soft">
            {t.quizSource}:{" "}
            <a href={q.url} target="_blank" rel="noopener noreferrer" className="underline">
              {q.source}
            </a>
          </p>
          <div className="row">
            <Link className="btn" href={`/?text=${encodeURIComponent(q.claim)}`}>
              {t.quizCheck}
            </Link>
            <button
              type="button"
              className="btn btn-main"
              onClick={() => {
                setAt((i) => i + 1);
                setPicked(null);
              }}
            >
              {at + 1 < round.length ? t.quizNext : t.quizSeeScore}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
