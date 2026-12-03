import type { Metadata } from "next";
import { getAllPostsMeta } from "@/lib/posts";
import { blogIndexMetadata } from "@/lib/blog";
import { TempoBlogIndex } from "../blog";

// Tempo Dash edition of the all-posts page. Canonical URL is /blogs (lib/blog.ts).

export const metadata: Metadata = blogIndexMetadata();

export default function TempoBlogIndexPage() {
  return <TempoBlogIndex posts={getAllPostsMeta()} />;
}
