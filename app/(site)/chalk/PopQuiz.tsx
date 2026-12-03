"use client";
import { useState } from "react";

const QUESTION = "Before he wrote code for a living, Bishal spent five years…";
const OPTIONS = [
  { id: "a", text: "flying cargo planes over the Himalaya" },
  { id: "b", text: "teaching in a Kathmandu classroom", correct: true },
  { id: "c", text: "running a momo stall in Asan" },
];

/** One-question pop quiz. Picking an answer chalks a tick or a cross beside it. */
export function PopQuiz() {
  const [picked, setPicked] = useState<string[]>([]);
  const solved = OPTIONS.some((o) => o.correct && picked.includes(o.id));
  const last = OPTIONS.find((o) => o.id === picked[picked.length - 1]);

  return (
    <div className="ck-quiz" data-w="fade">
      <p className="ck-quiz__q">{QUESTION}</p>
      <ol className="ck-quiz__opts">
        {OPTIONS.map((o) => {
          const mark = picked.includes(o.id) ? (o.correct ? "right" : "wrong") : null;
          return (
            <li key={o.id}>
              <button
                type="button"
                className="ck-quiz__opt"
                onClick={() => !solved && !picked.includes(o.id) && setPicked([...picked, o.id])}
                aria-disabled={solved || picked.includes(o.id)}
              >
                <span className="ck-quiz__letter">({o.id})</span> {o.text}
                {mark && (
                  <svg className={`ck-quiz__mark ck-quiz__mark--${mark}`} viewBox="0 0 40 40" aria-hidden>
                    {mark === "right" ? (
                      <path d="M6 22 L16 32 L35 6" pathLength={1} />
                    ) : (
                      <path d="M8 8 L32 32 M32 8 L8 32" pathLength={1} />
                    )}
                  </svg>
                )}
              </button>
            </li>
          );
        })}
      </ol>
      <p className="ck-quiz__result" aria-live="polite">
        {solved
          ? "Correct — gold star ★ That's where the habit of explaining things so they land the first time comes from."
          : last
            ? "Not quite. Try again — no one's counting."
            : ""}
      </p>
    </div>
  );
}
