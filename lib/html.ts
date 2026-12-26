import sanitizeHtml from "sanitize-html";

const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ["p", "strong", "em", "u", "s", "ul", "ol", "li", "a", "h2", "h3", "br", "blockquote", "hr", "img"],
  allowedAttributes: {
    a: ["href", "target", "rel"],
    p: ["style"],
    h2: ["style"],
    h3: ["style"],
    img: ["src", "alt", "title", "width", "height"],
  },
  allowedStyles: {
    "*": {
      "text-align": [/^left$/, /^center$/, /^right$/],
    },
  },
  allowedSchemes: ["http", "https", "mailto"],
  allowedSchemesByTag: {
    img: ["http", "https"],
  },
};

export function sanitizeRich(html: string | null | undefined): string {
  return sanitizeHtml(html ?? "", OPTIONS);
}
