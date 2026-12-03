import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getAllPostsMeta, getAllSlugs, getPost } from "@/lib/posts";
import { postMetadata } from "@/lib/blog";
import { KathmanduPost } from "../../kathmandu/blog";

// Canonical post URL. Renders the default (Kathmandu) edition; middleware
// rewrites here to /tempo/blogs/<slug> or /ledger/blogs/<slug> for visitors
// who chose those editions.

export function generateStaticParams() {
  return getAllSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return postMetadata(getPost(slug));
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();
  return <KathmanduPost post={post} all={getAllPostsMeta()} />;
}
