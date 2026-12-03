import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { MDXRemote } from "next-mdx-remote-client/rsc";
import { getAllSlugs, getAllPostsMeta, getPost } from "@/lib/posts";
import { blogIndexHref, ldJson, neighbours, postHref, postJsonLd, postMetadata } from "@/lib/blog";
import { BlogBack } from "@/components/sections/BlogBack";
import { EditionSwitcher } from "@/components/site/EditionSwitcher";
import { ContactFooter } from "@/components/sections/ContactFooter";

// Terminal edition of a post. Canonical URL is /blogs/<slug> (lib/blog.ts).

export function generateStaticParams() {
  return getAllSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return postMetadata(getPost(slug));
}

export default async function TerminalPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const { newer, older, position, total } = neighbours(getAllPostsMeta(), slug);

  return (
    <div className="post-shroud post-shroud--page blog-page">
      <article className="post-reader">
        <header className="post-head">
          <div className="post-meta">
            <time dateTime={post.date}>{post.dateDisplay}</time> · {post.reading} · ESSAY
          </div>
          <BlogBack />
        </header>
        <h1 className="post-title">{post.title}</h1>
        {post.tags.length > 0 && (
          <p className="post-tags">
            {post.tags.map((t) => (
              <span key={t}>#{t}</span>
            ))}
          </p>
        )}
        <div className="post-body">
          <MDXRemote source={post.content} />
        </div>
        <nav className="post-nav" aria-label="More posts">
          {older ? (
            <Link href={postHref("terminal", older.slug)}>
              ← OLDER
              <strong>{older.title}</strong>
            </Link>
          ) : (
            <span />
          )}
          {newer && (
            <Link href={postHref("terminal", newer.slug)} className="post-nav__newer">
              NEWER →<strong>{newer.title}</strong>
            </Link>
          )}
        </nav>
        <footer className="post-foot">
          <Link href={blogIndexHref("terminal")}>ALL POSTS</Link>
          <span>
            {position} / {total}
          </span>
        </footer>
      </article>
      <ContactFooter />
      <div className="terminal-edition">
        <EditionSwitcher current="terminal" path={`/blogs/${slug}`} />
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(postJsonLd(post)) }} />
    </div>
  );
}
