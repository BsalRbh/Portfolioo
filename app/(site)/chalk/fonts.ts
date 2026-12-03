// Fonts for the chalkboard edition, shared by its home page and its blog pages.
import { Cabin_Sketch, Kalam } from "next/font/google";

/** Big, rough chalk lettering for headings. */
export const sketch = Cabin_Sketch({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--ck-sketch",
  display: "swap",
});

/** Readable handwriting for everything else. */
export const hand = Kalam({
  subsets: ["latin"],
  weight: ["300", "400", "700"],
  variable: "--ck-hand",
  display: "swap",
});
