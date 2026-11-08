import type { Metadata } from "next";
import { ContentSection, PublicContentPage } from "@/components/public-content-page";

export const metadata: Metadata = {
  title: "Contact Us | FreshersOrbit",
  description:
    "Find planned contact channels for FreshersOrbit enquiries, listing corrections, recruitment questions and privacy requests.",
};

const plannedContacts = [
  { purpose: "General enquiries", address: "contact@freshersorbit.in" },
  { purpose: "Incorrect or expired listings", address: "jobs@freshersorbit.in" },
  { purpose: "Privacy-related requests", address: "privacy@freshersorbit.in" },
  { purpose: "Employer and recruitment enquiries", address: "partnerships@freshersorbit.in" },
];

export default function ContactPage() {
  return (
    <PublicContentPage
      eyebrow="Contact"
      title="Contact FreshersOrbit"
      introduction="We plan to support general questions, listing corrections, recruitment enquiries and privacy requests. Contact channels are not active yet."
    >
      <div role="status" className="rounded-lg border border-terracotta/30 bg-terracotta-soft p-4 sm:p-5">
        <h2 className="font-semibold text-charcoal">Contact setup pending</h2>
        <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
          The freshersorbit.in domain and email hosting have not been purchased or configured. The addresses below are planned only; they are not active contact channels. Please do not send messages or personal information to them yet.
        </p>
      </div>

      <ContentSection title="Planned contact channels">
        <dl className="divide-y divide-sand rounded-lg border border-sand bg-ivory/60 px-4 sm:px-5">
          {plannedContacts.map(({ purpose, address }) => (
            <div key={address} className="grid gap-1 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-4">
              <dt className="text-sm font-medium text-charcoal">{purpose}</dt>
              <dd className="flex flex-wrap items-center gap-2">
                <code className="break-all text-sm text-forest">{address}</code>
                <span className="inline-flex rounded-full border border-sand bg-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-charcoal-muted">
                  Planned · inactive
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </ContentSection>

      <ContentSection title="Before you contact us">
        <p>
          Once the domain and mailboxes are configured, this page can be updated with working contact links. Until then, FreshersOrbit does not provide a working public email address or contact form.
        </p>
      </ContentSection>
    </PublicContentPage>
  );
}
