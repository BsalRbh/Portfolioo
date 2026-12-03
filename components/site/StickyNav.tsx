"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Behaviour for the site editions' sticky top bar (the <header data-sticky-nav>
// on each edition's home and blog pages). Each edition's CSS does the styling;
// this only sets state on the header:
//   data-scrolled — page scrolled past the top: the bar gets a solid background
//   data-hidden   — phones, scrolling down: the bar slides away (back on scroll up)
//   aria-current  — on the nav link for the section in view (home) or on
//                   "Writing" (blog pages)
// It also publishes the bar's height as --nav-h on <html> and uses it as
// scroll-padding-top, so jumping to #work doesn't tuck the heading under the bar.

const PHONE = "(max-width: 720px)";
const SHOW_AFTER = 40; // px scrolled before the bar turns solid
const DELTA = 8; // px of scroll in one direction before hiding/showing

export function StickyNav() {
  const pathname = usePathname();

  useEffect(() => {
    const header = document.querySelector<HTMLElement>("[data-sticky-nav]");
    if (!header) return;
    const html = document.documentElement;
    const phone = window.matchMedia(PHONE);

    // Bar height → --nav-h + anchor offset
    const setHeight = () => {
      const h = Math.round(header.getBoundingClientRect().height);
      html.style.setProperty("--nav-h", `${h}px`);
      html.style.scrollPaddingTop = `${h + 12}px`;
    };
    setHeight();
    const ro = new ResizeObserver(setHeight);
    ro.observe(header);

    // Nav links: in-page section links (#work) are spied; "Writing" is current on blog pages.
    const links = Array.from(header.querySelectorAll<HTMLAnchorElement>("nav a[href]"));
    const sectionLinks = links
      .map((a) => ({ a, id: a.getAttribute("href")!.startsWith("#") ? a.getAttribute("href")!.slice(1) : "" }))
      .filter((l) => l.id && document.getElementById(l.id));
    const onBlog = pathname.split("/").includes("blogs");
    for (const a of links) {
      const href = a.getAttribute("href")!;
      if (onBlog && href.endsWith("/blogs")) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    }

    const spy = () => {
      if (!sectionLinks.length) return;
      const atBottom = window.innerHeight + window.scrollY >= html.scrollHeight - 4;
      let current = "";
      if (atBottom) current = sectionLinks[sectionLinks.length - 1].id;
      else
        for (const { id } of sectionLinks) {
          const top = document.getElementById(id)!.getBoundingClientRect().top;
          if (top < window.innerHeight * 0.4) current = id;
        }
      for (const { a, id } of sectionLinks) {
        if (id === current) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
      }
    };

    let lastY = window.scrollY;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      header.toggleAttribute("data-scrolled", y > SHOW_AFTER);

      const dy = y - lastY;
      if (Math.abs(dy) >= DELTA) {
        const hide =
          phone.matches && dy > 0 && y > header.offsetHeight * 2 && !header.contains(document.activeElement);
        header.toggleAttribute("data-hidden", hide);
        lastY = y;
      }
      if (y <= SHOW_AFTER) header.removeAttribute("data-hidden");
      spy();
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    // Keyboard users tabbing into a hidden bar get it back.
    const onFocus = () => header.removeAttribute("data-hidden");

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    header.addEventListener("focusin", onFocus);
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      header.removeEventListener("focusin", onFocus);
      if (frame) cancelAnimationFrame(frame);
      html.style.removeProperty("--nav-h");
      html.style.scrollPaddingTop = "";
    };
  }, [pathname]);

  return null;
}
