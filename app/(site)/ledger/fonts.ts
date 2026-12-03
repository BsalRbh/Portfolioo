// Fonts for the ledger edition, shared by its home page and its blog pages.
import { IBM_Plex_Mono, IBM_Plex_Sans_Condensed, Reenie_Beanie } from "next/font/google";

export const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--lg-mono",
  display: "swap",
});

export const cond = IBM_Plex_Sans_Condensed({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  style: ["normal", "italic"],
  variable: "--lg-cond",
  display: "swap",
});

export const hand = Reenie_Beanie({
  subsets: ["latin"],
  weight: "400",
  variable: "--lg-hand",
  display: "swap",
});
