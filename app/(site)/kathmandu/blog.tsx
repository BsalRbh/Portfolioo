import Link from "next/link";
import { MDXRemote } from "next-mdx-remote-client/rsc";
import { EditionSwitcher } from "@/components/site/EditionSwitcher";
import { FooterContact } from "@/components/site/FooterContact";
import type { Post, PostMeta } from "@/lib/posts";
import { BLOG_DESCRIPTION, blogIndexHref, blogIndexJsonLd, editionNav, ldJson, neighbours, postHref, postJsonLd } from "@/lib/blog";
import { PROFILE } from "@/lib/content";
import { Himalaya } from "./art";
import { body, sign } from "./fonts";
import "./kathmandu.css";
import "./blog.css";

// Kathmandu edition of the blog: the same sky and street sign as the home
// page, then the post pinned to the brick wall like a sheet of lokta paper.

function Shell({ path, children }: { path: string; children: React.ReactNode }) {
  const year = new Date().getFullYear();
  return (
    <div className={`v-kathmandu ${sign.variable} ${body.variable}`} data-edition="kathmandu">
      <a href="#k-main" className="k-skip">
        Skip to content
      </a>
      {children}
      <footer className="k-street">
        <div className="k-wrap">
          <p>
            © {year} Bishal Rajbahak · {PROFILE.location} · {PROFILE.timezone}
          </p>
          <FooterContact />
          <p>
            <Link href="/tools">Free tools</Link>
          </p>
        </div>
      </footer>
      <EditionSwitcher current="kathmandu" path={path} />
    </div>
  );
}

function Top() {
  return (
    <header className="k-top k-wrap" data-sticky-nav>
      <Link href="/" className="k-mark">
        Bishal Rajbahak
      </Link>
      <nav aria-label="Primary">
        <ul>
          {editionNav("kathmandu", "/").map((n) => (
            <li key={n.href}>
              <Link href={n.href}>{n.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

export function KathmanduBlogIndex({ posts }: { posts: PostMeta[] }) {
  return (
    <Shell path="/blogs">
      <div className="k-sky k-sky--page">
        <Himalaya />
        <Top />
        <div className="k-wrap k-pagehead">
          <p className="k-plate">
            <span lang="ne">लेख</span>
            <span>
              {posts.length} {posts.length === 1 ? "essay" : "essays"}
            </span>
          </p>
          <h1 className="k-pagehead__title">Writing</h1>
          <p className="k-pagehead__lede">{BLOG_DESCRIPTION}</p>
        </div>
      </div>
      <main id="k-main" className="k-house">
        <section className="k-floor" aria-label="All posts">
          <div className="k-beam" aria-hidden />
          <div className="k-wrap">
            <ul className="k-posts k-posts--all">
              {posts.map((p) => (
                <li key={p.slug}>
                  <Link href={postHref("kathmandu", p.slug)} className="k-post">
                    <span className="k-meta">
                      <time dateTime={p.date}>{p.dateDisplay}</time> · {p.reading}
                    </span>
                    <span className="k-post__title">{p.title}</span>
                    <span className="k-post__excerpt">{p.excerpt}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(blogIndexJsonLd(posts)) }} />
    </Shell>
  );
}

export function KathmanduPost({ post, all }: { post: Post; all: PostMeta[] }) {
  const { newer, older } = neighbours(all, post.slug);
  return (
    <Shell path={`/blogs/${post.slug}`}>
      <div className="k-sky k-sky--page">
        <Himalaya />
        <Top />
        <div className="k-wrap k-pagehead">
          <p className="k-plate">
            <span lang="ne">लेख</span>
            <span>
              <time dateTime={post.date}>{post.dateDisplay}</time> · {post.reading}
            </span>
          </p>
          <h1 className="k-pagehead__title k-pagehead__title--post">{post.title}</h1>
          <p className="k-pagehead__lede">{post.excerpt}</p>
        </div>
      </div>
      <main id="k-main" className="k-house">
        <section className="k-floor" aria-label="Post">
          <div className="k-beam" aria-hidden />
          <div className="k-wrap">
            <article className="k-paper">
              <div className="k-prose">
                <MDXRemote source={post.content} />
              </div>
              {post.tags.length > 0 && (
                <ul className="k-tags" aria-label="Tags">
                  {post.tags.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              )}
            </article>

            <nav className="k-postnav" aria-label="More posts">
              {older && (
                <Link href={postHref("kathmandu", older.slug)} className="k-post">
                  <span className="k-meta">← Older</span>
                  <span className="k-post__title">{older.title}</span>
                </Link>
              )}
              {newer && (
                <Link href={postHref("kathmandu", newer.slug)} className="k-post k-postnav__newer">
                  <span className="k-meta">Newer →</span>
                  <span className="k-post__title">{newer.title}</span>
                </Link>
              )}
            </nav>
            <p className="k-posts__all">
              <Link href={blogIndexHref("kathmandu")} className="k-link">
                All writing
              </Link>
            </p>
          </div>
        </section>
      </main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(postJsonLd(post)) }} />
    </Shell>
  );
}
