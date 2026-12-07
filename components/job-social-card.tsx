import { MessageCircle } from "lucide-react";
import { SOCIAL_LINKS } from "@/lib/social-links";

const externalLinkProps = {
  target: "_blank",
  rel: "noopener noreferrer",
} as const;

export function JobSocialCard() {
  return (
    <section
      aria-labelledby="job-social-heading"
      className="mb-6 rounded-xl border border-sand bg-[#DCE6DA] p-4 sm:p-5"
    >
      <h2
        id="job-social-heading"
        className="font-serif text-lg font-medium leading-snug tracking-tight text-forest"
      >
        Stay connected with FreshersOrbit
      </h2>
      <p className="mt-2 text-xs leading-relaxed text-charcoal sm:text-sm">
        Don&apos;t miss the latest fresher job openings, off-campus drives and internship updates. Follow us for more opportunities!
      </p>

      <a
        href={SOCIAL_LINKS.whatsapp}
        {...externalLinkProps}
        aria-label="Join the FreshersOrbit WhatsApp Channel (opens in a new tab)"
        className="mt-4 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md bg-forest px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-forest-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
      >
        <MessageCircle aria-hidden="true" className="h-4 w-4" />
        <span>WhatsApp Channel</span>
      </a>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <a
          href={SOCIAL_LINKS.instagram}
          {...externalLinkProps}
          aria-label="Follow FreshersOrbit on Instagram (opens in a new tab)"
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md border border-forest/50 bg-white/50 px-3 py-2 text-xs font-medium text-forest transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7">
            <rect x="3" y="3" width="18" height="18" rx="5" />
            <circle cx="12" cy="12" r="4" />
            <circle cx="17.5" cy="6.7" r=".8" fill="currentColor" stroke="none" />
          </svg>
          <span>Instagram</span>
        </a>
        <a
          href={SOCIAL_LINKS.linkedin}
          {...externalLinkProps}
          aria-label="Follow FreshersOrbit on LinkedIn (opens in a new tab)"
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md border border-forest/50 bg-white/50 px-3 py-2 text-xs font-medium text-forest transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
            <path d="M5.2 8.3H2.4V21h2.8V8.3ZM3.8 6.6a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4ZM21.6 13.7c0-3.8-2-5.6-4.7-5.6a4.1 4.1 0 0 0-3.7 2v-1.8H10.4V21h2.8v-6.3c0-1.7.3-3.4 2.5-3.4s2.3 2 2.3 3.5V21h2.8l.8-7.3Z" />
          </svg>
          <span>LinkedIn</span>
        </a>
      </div>
    </section>
  );
}
