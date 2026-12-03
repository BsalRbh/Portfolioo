import { Fragment } from "react";
import { PROFILE } from "@/lib/content";

// Contact line for the site editions' footers (home + blog pages). Unstyled on
// purpose: it picks up each edition's own footer text and link styles.
export function FooterContact() {
  return (
    <p>
      <a href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>
      {PROFILE.links.map((l) => (
        <Fragment key={l.href}>
          {" · "}
          <a href={l.href} target="_blank" rel="noreferrer">
            {l.label}
          </a>
        </Fragment>
      ))}
    </p>
  );
}
