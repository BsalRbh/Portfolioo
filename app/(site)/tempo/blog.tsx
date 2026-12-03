import Link from "next/link";
import { MDXRemote } from "next-mdx-remote-client/rsc";
import { EditionSwitcher } from "@/components/site/EditionSwitcher";
import { FooterContact } from "@/components/site/FooterContact";
import type { Post, PostMeta } from "@/lib/posts";
import { BLOG_DESCRIPTION, blogIndexHref, blogIndexJsonLd, ldJson, neighbours, postHref, postJsonLd } from "@/lib/blog";
import { PROFILE } from "@/lib/content";
import { body, sign } from "./fonts";
import "./tempo.css";
import "./blog.css";

// Tempo Dash edition of the blog: asphalt, cream and the yellow centre line.
// Each post's details are printed on a bus ticket.

function Shell({ path, children }: { path: string; children: React.ReactNode }) {
  return (
    <div className={`v-tempo ${sign.variable} ${body.variable}`} data-edition="tempo">
      <header className="td-top" data-sticky-nav>
        <Link href="/" className="td-brand">
          Bishal Rajbahak <span>· full-stack developer</span>
        </Link>
        <Link className="td-skip" href={blogIndexHref("tempo")}>
          All writing
        </Link>
      </header>
      <main className="tb-main">{children}</main>
      <footer className="td-foot">
        <p>
          © {new Date().getFullYear()} Bishal Rajbahak · {PROFILE.location} · <Link href="/tools">Free tools</Link>
        </p>
        <FooterContact />
      </footer>
      <EditionSwitcher current="tempo" path={path} />
    </div>
  );
}

export function TempoBlogIndex({ posts }: { posts: PostMeta[] }) {
  return (
    <Shell path="/blogs">
      <section className="tb-head" aria-labelledby="tb-title">
        <p className="tb-kicker">Route board · {posts.length} stops</p>
        <h1 id="tb-title" className="td-title">
          Writing, <span>by tempo</span>
        </h1>
        <p className="td-sub">{BLOG_DESCRIPTION}</p>
      </section>
      <ol className="tb-board">
        {posts.map((p, i) => (
          <li key={p.slug}>
            <Link href={postHref("tempo", p.slug)} className="tb-stop">
              <span className="tb-stop__no" aria-hidden>
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="tb-stop__text">
                <span className="tb-stop__title">{p.title}</span>
                <span className="tb-stop__excerpt">{p.excerpt}</span>
              </span>
              <span className="tb-stop__meta">
                <time dateTime={p.date}>{p.dateDisplay}</time>
                <span>{p.reading}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <p className="tb-home">
        <Link href="/#route" className="td-link">
          ← Back to the route map
        </Link>
      </p>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(blogIndexJsonLd(posts)) }} />
    </Shell>
  );
}

export function TempoPost({ post, all }: { post: Post; all: PostMeta[] }) {
  const { newer, older, position, total } = neighbours(all, post.slug);
  return (
    <Shell path={`/blogs/${post.slug}`}>
      <article className="tb-article">
        <header className="tb-head">
          <div className="tb-ticket" aria-label="Post details">
            <span className="tb-ticket__route">Ratnapark → Writing</span>
            <span>
              <time dateTime={post.date}>{post.dateDisplay}</time>
            </span>
            <span>{post.reading}</span>
            <span className="tb-ticket__no">
              No. {String(position).padStart(3, "0")}/{String(total).padStart(3, "0")}
            </span>
          </div>
          <h1 className="td-title tb-title">{post.title}</h1>
          <p className="td-sub">{post.excerpt}</p>
        </header>
        <div className="tb-prose">
          <MDXRemote source={post.content} />
        </div>
        {post.tags.length > 0 && (
          <ul className="tb-tags" aria-label="Tags">
            {post.tags.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        )}
      </article>
      <nav className="tb-nav" aria-label="More posts">
        {older && (
          <Link href={postHref("tempo", older.slug)} className="tb-nav__link">
            <span className="tb-nav__dir">← Previous stop</span>
            {older.title}
          </Link>
        )}
        {newer && (
          <Link href={postHref("tempo", newer.slug)} className="tb-nav__link tb-nav__link--next">
            <span className="tb-nav__dir">Next stop →</span>
            {newer.title}
          </Link>
        )}
      </nav>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(postJsonLd(post)) }} />
    </Shell>
  );
}
