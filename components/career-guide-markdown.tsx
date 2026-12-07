import ReactMarkdown, { type Components } from "react-markdown";

const MARKDOWN_BASE_URL = "https://www.freshersorbit.com";

export function safeCareerGuideMarkdownUrl(rawUrl: string): string {
  const url = rawUrl.trim();
  if (!url || url.startsWith("//")) return "";

  // Permit same-site relative links and fragments without allowing protocol-relative URLs.
  if (url.startsWith("/") || url.startsWith("#") || url.startsWith("?") || url.startsWith("./") || url.startsWith("../")) {
    return url;
  }

  try {
    const parsed = new URL(url);
    return ["http:", "https:", "mailto:"].includes(parsed.protocol) ? url : "";
  } catch {
    return "";
  }
}

export function isExternalCareerGuideMarkdownLink(href: string): boolean {
  try {
    const parsed = new URL(href, MARKDOWN_BASE_URL);
    return (parsed.protocol === "http:" || parsed.protocol === "https:")
      && parsed.origin !== MARKDOWN_BASE_URL;
  } catch {
    return false;
  }
}

/** Safe Markdown renderer for editorial text. Raw HTML and images are intentionally ignored. */
export function CareerGuideMarkdown({
  children,
  className,
  inline = false,
}: {
  children: string;
  className?: string;
  inline?: boolean;
}) {
  const components: Components = {
    p: ({ children: paragraph }) => inline
      ? <span className="whitespace-pre-line">{paragraph}</span>
      : <p className="mb-3 whitespace-pre-line leading-relaxed last:mb-0">{paragraph}</p>,
    ul: ({ children: items }) => <ul className="my-2 list-disc space-y-1.5 pl-5">{items}</ul>,
    ol: ({ children: items }) => <ol className="my-2 list-decimal space-y-1.5 pl-5">{items}</ol>,
    li: ({ children: item }) => <li className="pl-0.5">{item}</li>,
    h1: ({ children: heading }) => <h3 className="mb-2 mt-4 font-serif text-xl font-bold text-charcoal first:mt-0">{heading}</h3>,
    h2: ({ children: heading }) => <h3 className="mb-2 mt-4 font-serif text-lg font-bold text-charcoal first:mt-0">{heading}</h3>,
    h3: ({ children: heading }) => <h4 className="mb-2 mt-3 font-serif text-base font-bold text-charcoal first:mt-0">{heading}</h4>,
    h4: ({ children: heading }) => <h4 className="mb-2 mt-3 font-semibold text-charcoal first:mt-0">{heading}</h4>,
    h5: ({ children: heading }) => <h5 className="mb-1 mt-2 font-semibold text-charcoal first:mt-0">{heading}</h5>,
    h6: ({ children: heading }) => <h6 className="mb-1 mt-2 font-semibold text-charcoal first:mt-0">{heading}</h6>,
    strong: ({ children: text }) => <strong className="font-semibold text-charcoal">{text}</strong>,
    a: ({ href, children: linkText }) => {
      if (!href) return <>{linkText}</>;
      const external = isExternalCareerGuideMarkdownLink(href);
      return (
        <a
          href={href}
          target={external ? "_blank" : undefined}
          rel={external ? "noopener noreferrer" : undefined}
          className="font-medium text-forest underline decoration-forest/40 underline-offset-2 hover:decoration-forest focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest"
        >
          {linkText}
        </a>
      );
    },
    blockquote: ({ children: quote }) => (
      <blockquote className="my-3 border-l-2 border-sage pl-4 text-charcoal-muted">{quote}</blockquote>
    ),
    code: ({ children: text }) => (
      <code className="rounded bg-sand-light px-1 py-0.5 font-mono text-[0.9em]">{text}</code>
    ),
    img: () => null,
  };

  const Root = inline ? "span" : "div";
  return (
    <Root className={className}>
      <ReactMarkdown skipHtml disallowedElements={["img"]} urlTransform={safeCareerGuideMarkdownUrl} components={components}>
        {children}
      </ReactMarkdown>
    </Root>
  );
}

export function prepareProjectMarkdown(text: string): string {
  return text.replace(/(?<!\*)\b(Objective|What to implement|Deliverables)\b:?(?!\*)/gi, "**$&**");
}
