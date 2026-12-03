// Fonts for the kathmandu edition, shared by its home page and its blog pages.
import { Mukta, Yatra_One } from "next/font/google";

export const sign = Yatra_One({
  subsets: ["latin", "devanagari"],
  weight: "400",
  variable: "--k-sign",
  display: "swap",
});

export const body = Mukta({
  subsets: ["latin", "devanagari"],
  weight: ["300", "400", "600", "700"],
  variable: "--k-body",
  display: "swap",
});
