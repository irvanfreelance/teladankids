import sanitizeHtml from "sanitize-html";

const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ["p", "strong", "em", "ul", "ol", "li", "a", "h2", "h3", "br"],
  allowedAttributes: { a: ["href"] },
  allowedSchemes: ["http", "https", "mailto"],
};

export function sanitizeRich(html: string | null | undefined): string {
  return sanitizeHtml(html ?? "", OPTIONS);
}
