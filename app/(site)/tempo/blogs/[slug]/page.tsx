import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getAllPostsMeta, getAllSlugs, getPost } from "@/lib/posts";
import { postMetadata } from "@/lib/blog";
import { TempoPost } from "../../blog";

// Tempo Dash edition of a post. Canonical URL is /blogs/<slug> (lib/blog.ts).

export function generateStaticParams() {
  return getAllSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return postMetadata(getPost(slug));
}

export default async function TempoPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();
  return <TempoPost post={post} all={getAllPostsMeta()} />;
}
