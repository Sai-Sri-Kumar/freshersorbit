import { MessageCircle } from "lucide-react";
import { SOCIAL_LINKS } from "@/lib/social-links";

const externalLinkProps = {
  target: "_blank",
  rel: "noopener noreferrer",
} as const;

export function SocialMediaCta() {
  return (
    <section
      aria-labelledby="social-media-cta-heading"
      className="border-y border-sand bg-[#DCE6DA] px-4 py-6 sm:px-6 sm:py-7 lg:px-8 lg:py-8"
    >
      <div className="mx-auto flex max-w-[1375px] flex-col gap-5 sm:gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          <h2
            id="social-media-cta-heading"
            className="font-serif text-xl font-medium tracking-tight text-forest sm:text-2xl"
          >
            Stay updated with the latest fresher opportunities
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-charcoal sm:max-w-2xl">
            Get the latest fresher job openings, off-campus drives and internship updates through our social channels. Follow FreshersOrbit and never miss an opportunity.
          </p>
        </div>

        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:gap-2 lg:shrink-0">
          <a
            href={SOCIAL_LINKS.whatsapp}
            {...externalLinkProps}
            className="col-span-2 inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-forest px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-forest-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest sm:col-span-1"
          >
            <MessageCircle aria-hidden="true" className="h-4 w-4" />
            <span>Join WhatsApp Channel</span>
          </a>
          <a
            href={SOCIAL_LINKS.instagram}
            {...externalLinkProps}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-forest/50 bg-transparent px-4 py-2.5 text-sm font-medium text-forest transition-colors hover:bg-white/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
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
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-forest/50 bg-transparent px-4 py-2.5 text-sm font-medium text-forest transition-colors hover:bg-white/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
              <path d="M5.2 8.3H2.4V21h2.8V8.3ZM3.8 6.6a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4ZM21.6 13.7c0-3.8-2-5.6-4.7-5.6a4.1 4.1 0 0 0-3.7 2v-1.8H10.4V21h2.8v-6.3c0-1.7.3-3.4 2.5-3.4s2.3 2 2.3 3.5V21h2.8l.8-7.3Z" />
            </svg>
            <span>LinkedIn</span>
          </a>
        </div>
      </div>
    </section>
  );
}
