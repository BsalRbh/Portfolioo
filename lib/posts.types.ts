export type PostMeta = {
  slug: string;
  title: string;
  date: string;
  dateDisplay: string;
  /** "07 MIN", worked out from the word count (see lib/posts.ts) */
  reading: string;
  excerpt: string;
  tags: string[];
  /** ISO date of the last real edit; equals `date` when never updated */
  updated: string;
};
