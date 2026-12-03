import Link from "next/link";
import { MDXRemote } from "next-mdx-remote-client/rsc";
import { EditionSwitcher } from "@/components/site/EditionSwitcher";
import { FooterContact } from "@/components/site/FooterContact";
import type { Post, PostMeta } from "@/lib/posts";
import { BLOG_DESCRIPTION, blogIndexHref, blogIndexJsonLd, editionNav, ldJson, neighbours, postHref, postJsonLd } from "@/lib/blog";
import { hand, sketch } from "./fonts";
import { ChalkBoard } from "./ChalkBoard";
import { ChalkDefs, Doodle } from "./doodles";
import "./chalk.css";
import "./blog.css";

// Chalkboard edition of the blog: posts are "homework", each one a page of
// notes on the same board — the chalk tray still works here.

function Shell({ path, children }: { path: string; children: React.ReactNode }) {
  return (
    <div className={`v-chalk ${sketch.variable} ${hand.variable}`} data-edition="chalk" data-tool="white">
      <ChalkDefs />
      <a href="#main" className="ck-skip">
        Skip to content
      </a>
      <div className="ck-board">
        <header className="ck-top" data-sticky-nav>
          <Link href="/" className="ck-top__title">
            <span className="ck-top__ed">Chalkboard</span> Bishal Rajbahak
          </Link>
          <nav aria-label="Primary">
            <ul>
              {editionNav("chalk", "/").map((n) => (
                <li key={n.href}>
                  <Link href={n.href}>{n.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </header>
        <main id="main">{children}</main>
        <footer className="ck-footer">
          <p className="ck-footer__dismissed">
            <span data-w>Class dismissed.</span>
          </p>
          <div className="ck-footer__small">
            <p>© {new Date().getFullYear()} Bishal Rajbahak</p>
            <FooterContact />
            <p>
              <Link href="/tools">Free tools</Link>
            </p>
          </div>
        </footer>
      </div>
      <ChalkBoard />
      <EditionSwitcher current="chalk" path={path} />
    </div>
  );
}

export function ChalkBlogIndex({ posts }: { posts: PostMeta[] }) {
  return (
    <Shell path="/blogs">
      <section className="ck-lesson ck-blog" aria-labelledby="writing-title">
        <div className="ck-lesson__head">
          <p className="ck-lesson__kicker" data-w>
            Homework · {posts.length} assignments
          </p>
          <h1 id="writing-title" className="ck-blog__title">
            <span data-w data-w-delay={250}>
              Writing
            </span>
          </h1>
          <Doodle kind="underline" className="ck-lesson__underline" delay={900} />
          <p className="ck-blog__lede" data-w="fade" data-w-delay={600}>
            {BLOG_DESCRIPTION}
          </p>
        </div>
        <ol className="ck-homework">
          {posts.map((p, i) => (
            <li key={p.slug} data-w="fade" data-w-delay={Math.min(i, 6) * 100}>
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
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(blogIndexJsonLd(posts)) }} />
    </Shell>
  );
}

export function ChalkPost({ post, all }: { post: Post; all: PostMeta[] }) {
  const { newer, older } = neighbours(all, post.slug);
  return (
    <Shell path={`/blogs/${post.slug}`}>
      <article className="ck-lesson ck-blog" aria-labelledby="post-title">
        <p className="ck-lesson__kicker">
          <Link href={blogIndexHref("chalk")}>← Homework</Link> · <time dateTime={post.date}>{post.dateDisplay}</time>{" "}
          · {post.reading}
        </p>
        <h1 id="post-title" className="ck-blog__title ck-blog__title--post" data-w="fade">
          {post.title}
        </h1>
        <Doodle kind="underline2" className="ck-blog__underline" delay={400} color="yellow" />
        <p className="ck-blog__lede">{post.excerpt}</p>
        <div className="ck-prose">
          <MDXRemote source={post.content} />
        </div>
        {post.tags.length > 0 && (
          <ul className="ck-blog__tags" aria-label="Tags">
            {post.tags.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        )}
      </article>
      <nav className="ck-blog__nav" aria-label="More posts">
        {older && (
          <Link href={postHref("chalk", older.slug)}>
            <span>← Previous assignment</span>
            <strong>{older.title}</strong>
          </Link>
        )}
        {newer && (
          <Link href={postHref("chalk", newer.slug)} className="ck-blog__next">
            <span>Next assignment →</span>
            <strong>{newer.title}</strong>
          </Link>
        )}
      </nav>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(postJsonLd(post)) }} />
    </Shell>
  );
}
