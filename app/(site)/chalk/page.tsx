import type { CSSProperties } from "react";
import Link from "next/link";
import { EditionSwitcher } from "@/components/site/EditionSwitcher";
import { FooterContact } from "@/components/site/FooterContact";
import { InboxNote } from "@/components/site/InboxNote";
import { EDUCATION, EXPERIENCE, PRINCIPLES, PROFILE, SERVICES, WORK } from "@/lib/content";
import { getAllPostsMeta } from "@/lib/posts";
import { blogIndexHref, editionNav, postHref } from "@/lib/blog";
import { hand, sketch } from "./fonts";
import { ChalkBoard } from "./ChalkBoard";
import { PopQuiz } from "./PopQuiz";
import { ChalkDefs, Doodle } from "./doodles";
import "./chalk.css";

// The teacher's edition: a live blackboard. Headings write themselves in chalk
// as they scroll into view (ChalkBoard.tsx), doodles draw themselves in, and
// the chalk tray lets visitors draw on the board. Without JS, or with reduced
// motion, everything is simply already written.

// The career on a number line: where each year went.
const NUMBER_LINE = [
  { year: 2016, label: "Bank intern", note: "how systems fail people" },
  { year: 2017, label: "Junior accountant", note: "spreadsheets are stubborn frontends" },
  { year: 2018, label: "Teacher", note: "explain it so it lands the first time" },
  { year: 2023, label: "Software engineer", note: "somewhere to spend all of the above" },
];
const LINE_FROM = 2015;
const LINE_TO = new Date().getFullYear() + 1;
const linePos = (y: number) => ((y - LINE_FROM) / (LINE_TO - LINE_FROM)) * 100;

const NAV = editionNav("chalk", "");

const d = (ms: number) => ({ "data-w-delay": ms });

export default function ChalkPage() {
  const posts = getAllPostsMeta().slice(0, 3);
  const year = new Date().getFullYear();

  return (
    <div className={`v-chalk ${sketch.variable} ${hand.variable}`} data-edition="chalk" data-tool="white">
      <ChalkDefs />
      <a href="#main" className="ck-skip">
        Skip to content
      </a>

      <div className="ck-board">
        <header className="ck-top" data-sticky-nav>
          <a href="#main" className="ck-top__title">
            <span className="ck-top__ed">Chalkboard</span> Bishal Rajbahak
          </a>
          <nav aria-label="Primary">
            <ul>
              {NAV.map((n) => (
                <li key={n.href}>
                  <a href={n.href}>{n.label}</a>
                </li>
              ))}
            </ul>
          </nav>
        </header>

        <main id="main">
          {/* ── Lesson 0: introductions (hero) ── */}
          <section className="ck-hero" aria-labelledby="ck-title">
            <div className="ck-hero__meta">
              <p data-w {...d(100)}>Lesson 0 · Introductions</p>
              <p className="ck-hero__date" data-w {...d(300)}>
                <time data-today>{year}</time>
              </p>
            </div>

            <p className="ck-hero__hello" data-w {...d(500)}>
              Good morning, class. Today&apos;s topic:
            </p>
            <h1 id="ck-title" className="ck-hero__name">
              <span data-w {...d(1100)}>Bishal</span> <span data-w {...d(1900)}>Rajbahak</span>
              {/* Inside the h1 so it spans the name, on one line or two. */}
              <Doodle kind="underline2" className="ck-hero__underline" delay={2900} />
            </h1>

            <p className="ck-eq" aria-label="Teacher plus accountant plus curiosity equals full-stack developer.">
              <span data-w {...d(3300)} aria-hidden>
                teacher
              </span>
              <span className="ck-eq__op" data-w {...d(3800)} aria-hidden>
                +
              </span>
              <span data-w {...d(4000)} aria-hidden>
                accountant
              </span>
              <span className="ck-eq__op" data-w {...d(4600)} aria-hidden>
                +
              </span>
              <span data-w {...d(4800)} aria-hidden>
                curiosity
              </span>
              <span className="ck-eq__op" data-w {...d(5400)} aria-hidden>
                =
              </span>
              <span className="ck-eq__result" aria-hidden>
                <span data-w {...d(5600)}>full-stack developer</span>
                <Doodle kind="circle" className="ck-eq__circle" delay={6500} color="yellow" />
              </span>
            </p>

            <div className="ck-hero__body" data-w="fade" {...d(6200)}>
              <p className="ck-lede">
                I build web apps end to end in {PROFILE.location}: React and Next.js on the front, Go services and
                PostgreSQL behind them. Before that I spent five years at the front of a classroom, which is why
                I still explain things with a piece of chalk.
              </p>
              <div className="ck-actions">
                <a className="ck-btn" href={`mailto:${PROFILE.email}`}>
                  Email me
                </a>
                <a className="ck-textlink" href="#work">
                  See my work ↓
                </a>
              </div>
            </div>

            <p className="ck-hint" data-hint data-w="fade" {...d(7200)}>
              psst — pick up a chalk from the tray and draw anywhere
              <Doodle kind="arrowDown" className="ck-hint__arrow" delay={7600} color="pink" />
            </p>
          </section>

          {/* ── Lesson 1: services ── */}
          <section className="ck-lesson" aria-labelledby="services-title">
            <LessonHead n={1} id="services-title" title="What I do" />
            <ol className="ck-points">
              {SERVICES.map((s, i) => (
                <li key={s.title} data-w="fade" {...d(i * 180)}>
                  <span className="ck-points__n" aria-hidden>
                    {i + 1}.
                  </span>
                  <div>
                    <h3>{s.title}</h3>
                    <p>{s.body}</p>
                  </div>
                  <Doodle kind="tick" className="ck-points__tick" delay={i * 180 + 500} color="yellow" />
                </li>
              ))}
            </ol>
          </section>

          {/* ── Lesson 2: worked examples (work) ── */}
          <section id="work" className="ck-lesson" aria-labelledby="work-title">
            <LessonHead n={2} id="work-title" title="Worked examples" />
            <ol className="ck-examples">
              {WORK.map((w, i) => (
                <li key={w.title} className="ck-example" data-w="fade" {...d((i % 2) * 200)}>
                  <Doodle kind="box" className="ck-example__frame" delay={(i % 2) * 200} />
                  <p className="ck-example__label">
                    Example 2.{i + 1} <span className="ck-example__year">{w.year}</span>
                  </p>
                  <h3>{w.title}</h3>
                  <p className="ck-example__context">{w.context}</p>
                  <p>{w.summary}</p>
                  <p className="ck-sr">Built with: {w.tags.join(", ")}</p>
                  <div className="ck-diagram" aria-hidden>
                    {w.tags.map((t, j) => (
                      <span key={t} className="ck-diagram__step">
                        {j > 0 && (
                          <Doodle
                            kind="arrowRight"
                            className="ck-diagram__arrow"
                            delay={(i % 2) * 200 + 500 + j * 220}
                            color="blue"
                          />
                        )}
                        <span className="ck-diagram__node">{t}</span>
                      </span>
                    ))}
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {/* ── Lesson 3: the number line (story) ── */}
          <section id="story" className="ck-lesson" aria-labelledby="story-title">
            <LessonHead n={3} id="story-title" title="How I got here" />
            <div className="ck-story" data-w="fade">
              <p>
                I came to software the long way round: a year at a bank counter, a year as a junior accountant
                and five years in a classroom. Plot it on a number line and it looks like a detour. It wasn&apos;t
                — every stop paid for something I use daily.
              </p>
            </div>

            <div className="ck-numline">
              <Doodle kind="axis" className="ck-numline__axis" />
              <ol>
                {NUMBER_LINE.map((p, i) => (
                  <li
                    key={p.year}
                    className={i % 2 ? "is-below" : undefined}
                    style={{ "--pos": `${linePos(p.year)}%` } as CSSProperties}
                    data-w="fade"
                    {...d(500 + i * 350)}
                  >
                    <span className="ck-numline__tick" aria-hidden />
                    <strong>{p.year}</strong>
                    <span className="ck-numline__label">{p.label}</span>
                    <span className="ck-numline__note">{p.note}</span>
                  </li>
                ))}
                <li
                  className="ck-numline__now is-below"
                  style={{ "--pos": `${linePos(year)}%` } as CSSProperties}
                  data-w="fade"
                  {...d(500 + NUMBER_LINE.length * 350)}
                >
                  <span className="ck-numline__tick" aria-hidden />
                  <strong>x = now</strong>
                  <span className="ck-numline__label">Full-stack, remote</span>
                </li>
              </ol>
            </div>

            <div className="ck-rules">
              <h3 className="ck-rules__title">
                <span data-w>Class rules</span>
              </h3>
              <Doodle kind="underline" className="ck-rules__underline" delay={400} />
              <ol>
                {PRINCIPLES.map((p, i) => (
                  <li key={p.title} data-w="fade" {...d(300 + i * 200)}>
                    <strong>{p.title}.</strong> {p.body}
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {/* ── Lesson 4: attendance register (experience) ── */}
          <section id="experience" className="ck-lesson" aria-labelledby="experience-title">
            <LessonHead n={4} id="experience-title" title="Attendance register" />
            <ol className="ck-register">
              {EXPERIENCE.map((r, i) => (
                <li key={r.role + r.org} className={r.now ? "is-now" : undefined} data-w="fade" {...d(i * 120)}>
                  <span className="ck-register__year">{r.year}</span>
                  <div>
                    <h3>
                      {r.role}
                      {r.now && <span className="ck-present">present ★</span>}
                    </h3>
                    <p className="ck-register__org">{r.org}</p>
                    <p>{r.desc}</p>
                  </div>
                </li>
              ))}
            </ol>

            <h3 className="ck-subhead">
              <span data-w>Still a student</span>
            </h3>
            <ol className="ck-register ck-register--compact">
              {EDUCATION.map((r, i) => (
                <li key={r.role} data-w="fade" {...d(i * 120)}>
                  <span className="ck-register__year">{r.year}</span>
                  <div>
                    <h3>{r.role}</h3>
                    <p className="ck-register__org">{r.org}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {/* ── Homework (writing) ── */}
          {posts.length > 0 && (
            <section id="writing" className="ck-lesson" aria-labelledby="writing-title">
              <LessonHead n={5} id="writing-title" title="Homework" kicker="Reading assignment" />
              <ol className="ck-homework">
                {posts.map((p, i) => (
                  <li key={p.slug} data-w="fade" {...d(i * 150)}>
                    <Link href={postHref("chalk", p.slug)}>
                      <span className="ck-homework__q">Q{i + 1}.</span>
                      <span className="ck-homework__body">
                        <strong>{p.title}</strong>
                        <span>{p.excerpt}</span>
                      </span>
                      <span className="ck-homework__meta">
                        <time dateTime={p.date}>{p.dateDisplay}</time> · {p.reading}
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
              <p className="ck-homework__all">
                <Link href={blogIndexHref("chalk")}>All homework →</Link>
              </p>
            </section>
          )}

          {/* ── Pop quiz ── */}
          <section className="ck-lesson ck-quiz-wrap" aria-labelledby="quiz-title">
            <LessonHead n={6} id="quiz-title" title="Pop quiz!" kicker="No grades, I promise" />
            <PopQuiz />
          </section>

          {/* ── Office hours (contact) ── */}
          <section id="contact" className="ck-lesson ck-office" aria-labelledby="contact-title">
            <LessonHead n={7} id="contact-title" title="Office hours" kicker="Questions?" />
            <p className="ck-office__lede" data-w="fade">
              Hiring, or need something built? Raise your hand — the door&apos;s always open.
            </p>
            <p className="ck-office__email">
              <a href={`mailto:${PROFILE.email}`}>
                <span data-w {...d(300)}>
                  {PROFILE.email}
                </span>
              </a>
              <Doodle kind="underline" className="ck-office__underline" delay={1300} color="yellow" />
            </p>
            <div data-w="fade" {...d(800)}>
              <InboxNote className="ck-inbox-note" />
              <ul className="ck-office__links">
                {PROFILE.links.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} target="_blank" rel="noreferrer">
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </main>

        <footer className="ck-footer">
          <p className="ck-footer__dismissed">
            <span data-w>Class dismissed.</span>
          </p>
          <p className="ck-footer__sign" data-w="fade" {...d(700)}>
            — Bishal sir
          </p>
          <div className="ck-footer__small">
            <p>© {year} Bishal Rajbahak</p>
            <FooterContact />
            <p>
              <Link href="/tools">Free tools</Link>
            </p>
          </div>
        </footer>
      </div>

      <ChalkBoard />
      <EditionSwitcher current="chalk" />
    </div>
  );
}

function LessonHead({ n, id, title, kicker }: { n: number; id: string; title: string; kicker?: string }) {
  return (
    <div className="ck-lesson__head">
      <p className="ck-lesson__kicker" data-w>
        {kicker ?? `Lesson ${n}`}
      </p>
      <h2 id={id}>
        <span data-w {...d(250)}>
          {title}
        </span>
      </h2>
      <Doodle kind="underline" className="ck-lesson__underline" delay={900} />
    </div>
  );
}
