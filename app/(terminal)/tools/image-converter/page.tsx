import type { Metadata } from "next";
import Link from "next/link";
import { ImageConverter } from "@/components/tools/ImageConverter";
import { ContactFooter } from "@/components/sections/ContactFooter";
import { ldJson } from "@/lib/blog";
import { PERSON_ID } from "@/lib/site";

const SITE_URL = "https://bishalrajbahak.com.np";
const AUTHOR_NAME = "Bishal Rajbahak";

export const metadata: Metadata = {
  title: "Image Converter",
  description:
    "Convert images between JPEG, PNG and WebP right in your browser — set quality, batch convert. Nothing is uploaded; everything runs locally.",
  alternates: { canonical: "/tools/image-converter" },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/tools/image-converter`,
    title: "Image Converter",
    description:
      "Private, browser-only image converter. JPEG / PNG / WebP, quality, batch.",
    siteName: AUTHOR_NAME,
    images: [{ url: `${SITE_URL}/opengraph-image`, width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    images: [`${SITE_URL}/opengraph-image`],
    title: "Image Converter",
    description: "Private, browser-only image converter. JPEG / PNG / WebP.",
  },
  robots: { index: true, follow: true },
};

const PAGE_URL = `${SITE_URL}/tools/image-converter`;

const FAQS = [
  {
    q: "Are my images uploaded anywhere?",
    a: "No. The browser decodes each file, draws it on a canvas and encodes it again on your own device. Nothing is sent to a server, so it also works offline once the page has loaded.",
  },
  {
    q: "What quality should I use for WebP?",
    a: "The default of 82% is a good balance for photos: files are usually much smaller than the JPEG original with no visible difference. Go higher for images with fine text or sharp edges, lower if size matters more than detail.",
  },
  {
    q: "Why did my transparent PNG get a white background?",
    a: "JPEG cannot store transparency, so transparent areas are filled with white instead of turning black. Convert to WebP or PNG if you need to keep the transparency.",
  },
  {
    q: "Does it keep EXIF data such as location or camera details?",
    a: "No. Re-encoding through a canvas drops EXIF metadata, including GPS location, which is useful if you want to share photos without it.",
  },
  {
    q: "Does it resize my images?",
    a: "No. Every image keeps its original width and height; only the format and compression change.",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      "@id": `${PAGE_URL}#app`,
      name: "Image Converter",
      url: PAGE_URL,
      description:
        "Convert images between JPEG, PNG and WebP in the browser with adjustable quality and batch conversion. Nothing is uploaded.",
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Any (runs in a modern web browser)",
      browserRequirements: "Requires JavaScript and HTML canvas",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      author: { "@id": PERSON_ID },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "Tools", item: `${SITE_URL}/tools` },
        { "@type": "ListItem", position: 3, name: "Image Converter", item: PAGE_URL },
      ],
    },
    {
      "@type": "FAQPage",
      "@id": `${PAGE_URL}#faq`,
      url: PAGE_URL,
      mainEntity: FAQS.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ],
};

export default function ImageConverterPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(jsonLd) }} />
      <main className="ic-page">
        <header className="ic-head">
          <div className="ic-meta">TOOL · BROWSER-ONLY · NOTHING UPLOADED</div>
          <Link href="/" className="ic-back">
            ← back
          </Link>
        </header>
        <h1 className="ic-title">Image Converter</h1>
        <p className="ic-lede">
          Convert between JPEG, PNG and WebP — tune quality, batch. Files
          never leave your browser.
        </p>
        <ImageConverter />

        <section className="ic-about">
          <h2>How it works</h2>
          <p>
            This is a free image converter that runs entirely in your browser.
            Drop in JPEG, PNG or WebP files, pick an output format and a
            quality, and download the results one at a time or all at once. Each
            image is loaded,
            drawn onto an HTML canvas at its original size and encoded again in
            the format you chose, all on your own device. I wrote up the code
            behind it in{" "}
            <Link href="/blogs/convert-images-to-webp-in-the-browser">
              Convert Images to WebP in the Browser with JavaScript
            </Link>
            .
          </p>

          <h2>Which format should I pick?</h2>
          <ul>
            <li>
              <strong>WebP</strong> for images on a website: usually the
              smallest file, with transparency support.
            </li>
            <li>
              <strong>JPEG</strong> when something only accepts JPEG, such as
              some upload forms and older software.
            </li>
            <li>
              <strong>PNG</strong> for screenshots, logos and graphics that must
              stay pixel-perfect. It is lossless, so the quality slider does
              not apply.
            </li>
          </ul>

          <h2>Frequently asked questions</h2>
          {FAQS.map((f) => (
            <div key={f.q}>
              <h3>{f.q}</h3>
              <p>{f.a}</p>
            </div>
          ))}
        </section>
        <footer className="ic-foot">
          <span>bishal rajbahak · tools</span>
          <span>runs entirely client-side</span>
        </footer>
      </main>
      <ContactFooter />
    </>
  );
}
