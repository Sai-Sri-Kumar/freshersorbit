import type { Metadata } from "next";
import Link from "next/link";
import { ContentSection, PublicContentPage } from "@/components/public-content-page";

const title = "About FreshersOrbit | Job Discovery for Freshers in India";
const description =
  "FreshersOrbit is an independently operated job discovery platform for freshers in India. Explore entry-level jobs, internships and off-campus opportunities.";

export const metadata: Metadata = {
  alternates: { canonical: "/about" },
  title,
  description,
  openGraph: {
    type: "website",
    siteName: "FreshersOrbit",
    locale: "en_IN",
    title,
    description,
    url: "/about",
  },
  twitter: { card: "summary", title, description },
};

export default function AboutPage() {
  return (
    <PublicContentPage
      eyebrow="About FreshersOrbit"
      title="About FreshersOrbit"
      introduction="FreshersOrbit is an independently operated job discovery platform for people at the start of their careers in India."
    >
      <ContentSection title="Built for the first job search">
        <p>
          We bring entry-level jobs, internships, graduate trainee roles and off-campus opportunities together in one place for freshers and early-career professionals.
        </p>
      </ContentSection>

      <ContentSection title="Why FreshersOrbit exists">
        <p>
          Early-career opportunities can be scattered across company career pages, campus notices and other sources. FreshersOrbit aims to make it easier to discover relevant opportunities and find the original application details.
        </p>
      </ContentSection>

      <ContentSection title="Who we serve">
        <ul className="list-disc space-y-2 pl-5">
          <li>Fresh graduates starting their careers.</li>
          <li>College students looking for internships.</li>
          <li>Early-career professionals exploring their next role.</li>
          <li>Employers and recruiters exploring FreshersOrbit or contacting us with enquiries. The public website does not provide a job-submission feature.</li>
        </ul>
      </ContentSection>

      <ContentSection title="What you can discover">
        <ul className="list-disc space-y-2 pl-5">
          <li>Entry-level IT jobs.</li>
          <li>Entry-level non-IT jobs.</li>
          <li>Internships.</li>
          <li>Graduate trainee positions.</li>
          <li>Off-campus recruitment drives.</li>
        </ul>
      </ContentSection>

      <ContentSection title="How it works">
        <ol className="space-y-4">
          {[
            "Browse the opportunities currently listed on FreshersOrbit.",
            "Review the job details, eligibility and deadline where available.",
            "Follow the application link to the employer's or recruitment platform's website.",
          ].map((step, index) => (
            <li key={step} className="flex gap-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sage-soft text-xs font-semibold text-forest" aria-hidden="true">
                {index + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </ContentSection>

      <ContentSection title="Our approach">
        <ul className="list-disc space-y-2 pl-5">
          <li>Listings are manually added and managed by the FreshersOrbit administrator.</li>
          <li>Job information can change after publication. Verify requirements, deadlines and application details on the employer&apos;s application website.</li>
          <li>FreshersOrbit does not make hiring decisions or guarantee an interview, selection or employment.</li>
          <li>Accessing job listings is free for job seekers and employers. Be cautious of anyone asking you to pay money in exchange for a job.</li>
        </ul>
      </ContentSection>

      <section aria-label="Explore FreshersOrbit" className="rounded-xl border border-sand bg-ivory/70 p-5 sm:p-6">
        <h2 className="font-serif text-xl font-medium tracking-tight text-forest">Ready to explore?</h2>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link href="/#jobs" className="inline-flex min-h-11 items-center justify-center rounded-md bg-forest px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-forest-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">
            Browse fresher jobs <span aria-hidden="true" className="ml-2">→</span>
          </Link>
          <Link href="/contact" className="inline-flex min-h-11 items-center justify-center rounded-md border border-sand bg-white px-5 py-3 text-sm font-semibold text-forest transition-colors hover:bg-sand-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">
            Contact us
          </Link>
        </div>
        <p className="mt-4 text-xs text-charcoal-muted">
          Learn more in our <Link href="/terms-and-conditions" className="font-medium text-forest underline underline-offset-2">Terms and Conditions</Link> and <Link href="/privacy-policy" className="font-medium text-forest underline underline-offset-2">Privacy Policy</Link>.
        </p>
      </section>
    </PublicContentPage>
  );
}
