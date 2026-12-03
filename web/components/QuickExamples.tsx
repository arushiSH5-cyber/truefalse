"use client";

import Link from "next/link";
import Doodle from "@/components/Doodle";
import { STATIC } from "@/lib/demo";
import { INSTANT } from "@/lib/instant";
import { VERDICTS } from "@/lib/verdicts";

/** Real answers saved from the live checker, so the class demo opens them instantly. */
export default function QuickExamples() {
  return (
    <section className="stack">
      <h2 className="receipt-label">Try one (instant answer)</h2>
      <ul className="history">
        {INSTANT.map((ex) => (
          <li key={ex.id} className={VERDICTS[ex.result.verdict].pattern}>
            <Link href={STATIC ? `/result/saved/?id=${ex.id}` : `/result/${ex.id}`}>
              <Doodle name={VERDICTS[ex.result.verdict].buddy} size={62} />
              <span className="block wrap-any">{ex.text}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="small soft">These were checked earlier by our live checker and saved, so they open right away. Anything else is checked live.</p>
    </section>
  );
}
