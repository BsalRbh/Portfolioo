import Link from "next/link";
import type { Metadata } from "next";
import { getAllPostsMeta } from "@/lib/posts";
import { blogIndexJsonLd, blogIndexMetadata, BLOG_DESCRIPTION, ldJson, postHref } from "@/lib/blog";
import { BlogBack } from "@/components/sections/BlogBack";
import { EditionSwitcher } from "@/components/site/EditionSwitcher";
import { ContactFooter } from "@/components/sections/ContactFooter";

// Terminal edition of the all-posts page. Canonical URL is /blogs.

export const metadata: Metadata = blogIndexMetadata();

export default function TerminalBlogIndex() {
  const posts = getAllPostsMeta();
  return (
    <div className="post-shroud post-shroud--page blog-page">
      <section className="post-reader" aria-labelledby="blog-title">
        <header className="post-head">
          <div className="post-meta">
            {posts.length} {posts.length === 1 ? "ESSAY" : "ESSAYS"} · ~/WRITING
          </div>
          <BlogBack />
        </header>
        <h1 id="blog-title" className="post-title">
          Writing
        </h1>
        <p className="post-lede">{BLOG_DESCRIPTION}</p>
        <ol className="post-index">
          {posts.map((p) => (
            <li key={p.slug}>
              <Link href={postHref("terminal", p.slug)}>
                <span className="post-index__meta">
                  <time dateTime={p.date}>{p.dateDisplay}</time> · {p.reading}
                </span>
                <strong>{p.title}</strong>
                <span className="post-index__excerpt">{p.excerpt}</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
      <ContactFooter />
      <div className="terminal-edition">
        <EditionSwitcher current="terminal" path="/blogs" />
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(blogIndexJsonLd(posts)) }} />
    </div>
  );
}
