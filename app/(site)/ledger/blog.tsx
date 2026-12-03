import Link from "next/link";
import { MDXRemote } from "next-mdx-remote-client/rsc";
import { EditionSwitcher } from "@/components/site/EditionSwitcher";
import { FooterContact } from "@/components/site/FooterContact";
import type { Post, PostMeta } from "@/lib/posts";
import { BLOG_DESCRIPTION, blogIndexHref, blogIndexJsonLd, editionNav, ldJson, neighbours, postHref, postJsonLd } from "@/lib/blog";
import { cond, hand, mono } from "./fonts";
import "./ledger.css";
import "./blog.css";

// Ledger edition of the blog: "correspondence" filed in the same ruled book,
// with the red double margin line. Each post is a letter with a folio number.

const pad = (n: number) => String(n).padStart(2, "0");

function Shell({ path, children }: { path: string; children: React.ReactNode }) {
  return (
    <div className={`v-ledger ${mono.variable} ${cond.variable} ${hand.variable}`} data-edition="ledger">
      <a href="#main" className="lg-skip">
        Skip to content
      </a>
      <div className="lg-book">
        <header className="lg-masthead" data-sticky-nav>
          <Link href="/" className="lg-masthead__title">
            <span className="lg-mono">Ledger</span> Bishal Rajbahak
          </Link>
          <nav aria-label="Primary">
            <ul>
              {editionNav("ledger", "/").map((n) => (
                <li key={n.href}>
                  <Link href={n.href}>{n.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </header>
        <main id="main">{children}</main>
        <footer className="lg-footer">
          <p>© {new Date().getFullYear()} Bishal Rajbahak</p>
          <FooterContact />
          <p>
            <Link href="/tools">Free tools</Link>
          </p>
          <p className="lg-mono">End of correspondence</p>
        </footer>
      </div>
      <EditionSwitcher current="ledger" path={path} />
    </div>
  );
}

export function LedgerBlogIndex({ posts }: { posts: PostMeta[] }) {
  return (
    <Shell path="/blogs">
      <section className="lg-section lg-blog" aria-labelledby="writing-title">
        <div className="lg-section__head">
          <p className="lg-folio">Correspondence · {pad(posts.length)} entries</p>
          <h1 id="writing-title" className="lg-blog__title">
            Writing
          </h1>
          <p className="lg-blog__lede">{BLOG_DESCRIPTION}</p>
        </div>
        <ol className="lg-posts">
          {posts.map((p) => (
            <li key={p.slug}>
              <time dateTime={p.date}>{p.dateDisplay}</time>
              <Link href={postHref("ledger", p.slug)}>
                <strong>{p.title}</strong>
                <span>{p.excerpt}</span>
              </Link>
              <span className="lg-posts__read">{p.reading}</span>
            </li>
          ))}
        </ol>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(blogIndexJsonLd(posts)) }} />
    </Shell>
  );
}

export function LedgerPost({ post, all }: { post: Post; all: PostMeta[] }) {
  const { newer, older, position, total } = neighbours(all, post.slug);
  // Folio numbers count up from the oldest letter.
  const folio = pad(total - position + 1);
  return (
    <Shell path={`/blogs/${post.slug}`}>
      <article className="lg-section lg-blog lg-letter" aria-labelledby="post-title">
        <div className="lg-section__head">
          <p className="lg-folio">Correspondence · Folio {folio}</p>
          <h1 id="post-title" className="lg-blog__title lg-blog__title--post">
            {post.title}
          </h1>
        </div>
        <dl className="lg-letter__meta">
          <div>
            <dt>Dated</dt>
            <dd>
              <time dateTime={post.date}>{post.dateDisplay}</time>
            </dd>
          </div>
          <div>
            <dt>Reading</dt>
            <dd>{post.reading}</dd>
          </div>
          <div>
            <dt>Ref.</dt>
            <dd>{post.slug}</dd>
          </div>
        </dl>
        <p className="lg-blog__lede">{post.excerpt}</p>
        <div className="lg-prose">
          <MDXRemote source={post.content} />
        </div>
        {post.tags.length > 0 && (
          <ul className="lg-letter__tags" aria-label="Tags">
            {post.tags.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        )}
        <p className="lg-letter__sign" aria-hidden>
          Bishal Rajbahak
        </p>
      </article>
      <nav className="lg-letter__nav" aria-label="More posts">
        {older && (
          <Link href={postHref("ledger", older.slug)}>
            <span className="lg-mono">← Previous folio</span>
            <strong>{older.title}</strong>
          </Link>
        )}
        {newer && (
          <Link href={postHref("ledger", newer.slug)} className="lg-letter__next">
            <span className="lg-mono">Next folio →</span>
            <strong>{newer.title}</strong>
          </Link>
        )}
      </nav>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(postJsonLd(post)) }} />
    </Shell>
  );
}
