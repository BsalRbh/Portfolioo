// Blog plumbing shared by every edition's post and index pages.
//
// The canonical blog lives at /blogs and /blogs/<slug>. Middleware serves those
// URLs in the visitor's saved edition (Kathmandu when there is none). Each
// edition also has its own copy (/tempo/blogs/…, /ledger/blogs/…,
// /terminal/blogs/…) so readers stay in the edition they're browsing; every
// copy declares the /blogs URL as canonical, so search engines index one page.

import type { Metadata } from "next";
import { DEFAULT_STYLE, type StyleId } from "./styles";
import type { Post, PostMeta } from "./posts";
import { AUTHOR, PERSON_ID, SITE_URL, WEBSITE_ID } from "./site";

/** Where an edition's own blog pages live. The default edition uses /blogs. */
function editionBase(edition: StyleId): string {
  return edition === DEFAULT_STYLE ? "/blogs" : `/${edition}/blogs`;
}

export function blogIndexHref(edition: StyleId): string {
  return editionBase(edition);
}

export function postHref(edition: StyleId, slug: string): string {
  return `${editionBase(edition)}/${slug}`;
}

/**
 * The primary nav, shared by an edition's home page and its blog pages.
 * `home` prefixes the section anchors: "" on the home page itself (plain
 * "#work" also works when the edition is shown via a share link), "/" elsewhere.
 */
export function editionNav(edition: StyleId, home: "" | "/") {
  return [
    { href: `${home}#work`, label: "Work" },
    { href: `${home}#story`, label: "Story" },
    { href: `${home}#experience`, label: "Experience" },
    { href: blogIndexHref(edition), label: "Writing" },
    { href: `${home}#contact`, label: "Contact" },
  ];
}

/** Where "back to the portfolio" goes from a blog page in this edition. */
export function homeHref(edition: StyleId): string {
  return edition === "terminal" ? "/terminal#writing" : "/#writing";
}

const RSS = { "application/rss+xml": [{ url: "/feed.xml", title: `${AUTHOR} — Writing` }] };

export const BLOG_TITLE = "Writing";
export const BLOG_DESCRIPTION =
  "Essays by Bishal Rajbahak on building software with React, Next.js and Go, switching careers into tech, and working as a developer from Kathmandu.";

export function blogIndexMetadata(): Metadata {
  const url = `${SITE_URL}/blogs`;
  return {
    title: BLOG_TITLE,
    description: BLOG_DESCRIPTION,
    alternates: { canonical: url, types: RSS },
    openGraph: {
      type: "website",
      url,
      title: `${BLOG_TITLE} — ${AUTHOR}`,
      description: BLOG_DESCRIPTION,
      siteName: AUTHOR,
    },
    twitter: { card: "summary_large_image", title: `${BLOG_TITLE} — ${AUTHOR}`, description: BLOG_DESCRIPTION },
  };
}

export function postMetadata(post: Post | undefined): Metadata {
  if (!post) return { title: "Not found" };
  const url = `${SITE_URL}/blogs/${post.slug}`;
  const image = `${SITE_URL}/blogs/${post.slug}/og.png`;
  return {
    title: post.title,
    description: post.excerpt,
    keywords: post.tags.length ? post.tags : undefined,
    alternates: { canonical: url, types: RSS },
    openGraph: {
      type: "article",
      url,
      title: post.title,
      description: post.excerpt,
      siteName: AUTHOR,
      publishedTime: post.date,
      modifiedTime: post.updated,
      authors: [SITE_URL],
      tags: post.tags,
      images: [{ url: image, width: 1200, height: 630, alt: post.title }],
    },
    twitter: { card: "summary_large_image", title: post.title, description: post.excerpt, images: [image] },
  };
}

export function postJsonLd(post: Post) {
  const url = `${SITE_URL}/blogs/${post.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    datePublished: post.date,
    dateModified: post.updated,
    author: { "@type": "Person", "@id": PERSON_ID, name: AUTHOR, url: SITE_URL },
    publisher: { "@id": PERSON_ID },
    isPartOf: { "@id": WEBSITE_ID },
    inLanguage: "en",
    keywords: post.tags.length ? post.tags.join(", ") : undefined,
    wordCount: post.content.split(/\s+/).filter(Boolean).length,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    image: `${SITE_URL}/blogs/${post.slug}/og.png`,
    url,
  };
}

export function blogIndexJsonLd(posts: PostMeta[]) {
  return {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": `${SITE_URL}/blogs#blog`,
    name: `${BLOG_TITLE} — ${AUTHOR}`,
    description: BLOG_DESCRIPTION,
    url: `${SITE_URL}/blogs`,
    author: { "@id": PERSON_ID },
    isPartOf: { "@id": WEBSITE_ID },
    blogPost: posts.map((p) => ({
      "@type": "BlogPosting",
      headline: p.title,
      url: `${SITE_URL}/blogs/${p.slug}`,
      datePublished: p.date,
    })),
  };
}

/** Previous/next post (posts are newest first). */
export function neighbours(all: PostMeta[], slug: string) {
  const i = all.findIndex((p) => p.slug === slug);
  return {
    newer: i > 0 ? all[i - 1] : undefined,
    older: i >= 0 && i < all.length - 1 ? all[i + 1] : undefined,
    position: i + 1,
    total: all.length,
  };
}

/** JSON for a <script type="application/ld+json">, safe against "</script>" in text. */
export function ldJson(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
