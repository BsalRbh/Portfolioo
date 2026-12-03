import type { Metadata } from "next";
import { getAllPostsMeta } from "@/lib/posts";
import { blogIndexMetadata } from "@/lib/blog";
import { KathmanduBlogIndex } from "../kathmandu/blog";

// Canonical all-posts page. Renders the default (Kathmandu) edition; middleware
// rewrites here to /tempo/blogs or /ledger/blogs for visitors who chose those.

export const metadata: Metadata = blogIndexMetadata();

export default function BlogIndexPage() {
  return <KathmanduBlogIndex posts={getAllPostsMeta()} />;
}
