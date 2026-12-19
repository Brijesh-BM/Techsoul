import ReactMarkdown, { type Components } from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/cn";
import { splitMentions } from "@/modules/workspace/rules";

/**
 * Renders user-written Markdown safely: raw HTML is never rendered (react-markdown escapes it),
 * only http(s)/mailto links are kept, and links are nofollow and open in a new tab.
 * Images are shown as links, so a problem can't load third-party trackers.
 */
const components: Components = {
  a: ({ href, children }) =>
    href?.startsWith("/u/") ? (
      <a href={href} className="font-medium text-foreground hover:underline">
        {children}
      </a>
    ) : (
    <a href={href} target="_blank" rel="nofollow noopener noreferrer ugc" className="text-foreground underline underline-offset-2 hover:text-accent">
      {children}
    </a>
  ),
  img: ({ src, alt }) =>
    typeof src === "string" ? (
      <a href={src} target="_blank" rel="nofollow noopener noreferrer ugc" className="underline underline-offset-2">
        {alt || "image"}
      </a>
    ) : null,
  // User headings stay below the page's own section headings in the hierarchy.
  h1: ({ children }) => <h3 className="mt-5 text-sm font-semibold first:mt-0">{children}</h3>,
  h2: ({ children }) => <h3 className="mt-5 text-sm font-semibold first:mt-0">{children}</h3>,
  h3: ({ children }) => <h4 className="mt-4 text-[13px] font-semibold first:mt-0">{children}</h4>,
  h4: ({ children }) => <h4 className="mt-4 text-[13px] font-semibold first:mt-0">{children}</h4>,
  p: ({ children }) => <p className="mt-3 first:mt-0">{children}</p>,
  ul: ({ children }) => <ul className="mt-3 list-disc pl-5">{children}</ul>,
  ol: ({ children }) => <ol className="mt-3 list-decimal pl-5">{children}</ol>,
  li: ({ children }) => <li className="mt-1">{children}</li>,
  blockquote: ({ children }) => <blockquote className="mt-3 border-l-2 border-border-strong pl-3 text-muted">{children}</blockquote>,
  pre: ({ children }) => (
    <pre className="mt-3 overflow-x-auto rounded-md border border-border bg-surface p-3 font-mono text-[13px] leading-relaxed">{children}</pre>
  ),
  code: ({ className, children }) =>
    className ? (
      <code className={className}>{children}</code>
    ) : (
      <code className="rounded-sm bg-surface px-1 py-0.5 font-mono text-[0.85em]">{children}</code>
    ),
  table: ({ children }) => (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full border-collapse text-left text-[13px]">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="border-b border-border px-2 py-1.5 font-semibold">{children}</th>,
  td: ({ children }) => <td className="border-b border-border px-2 py-1.5 align-top">{children}</td>,
  hr: () => <hr className="my-5 border-border" />,
};

/** External links, mail, anchors, and profile links created from @mentions. */
const SAFE_URL = /^(https?:|mailto:|#|\/u\/[A-Za-z0-9_-]+$)/i;

type MdNode = { type: string; value?: string; url?: string; children?: MdNode[] };

/**
 * remark plugin: turns @username into a profile link for usernames in `known` (lowercase).
 * Only plain text is touched — never code, inline code or existing links.
 */
function remarkMentions(known: Set<string>) {
  return () => (tree: MdNode) => {
    const walk = (node: MdNode) => {
      if (!node.children || node.type === "link" || node.type === "linkReference") return;
      node.children = node.children.flatMap((child) => {
        if (child.type !== "text" || !child.value?.includes("@")) {
          walk(child);
          return [child];
        }
        return splitMentions(child.value, known).map((part) =>
          "username" in part
            ? { type: "link", url: `/u/${part.username}`, children: [{ type: "text", value: `@${part.username}` }] }
            : { type: "text", value: part.text },
        );
      });
    };
    walk(tree);
  };
}

export function Markdown({ children, className, mentions }: { children: string; className?: string; mentions?: string[] }) {
  const plugins = mentions?.length ? [remarkGfm, remarkMentions(new Set(mentions))] : [remarkGfm];
  return (
    <div className={cn("text-sm leading-relaxed break-words text-foreground", className)}>
      <ReactMarkdown
        remarkPlugins={plugins}
        rehypePlugins={[[rehypeHighlight, { detect: false, ignoreMissing: true }]]}
        skipHtml
        urlTransform={(url) => (SAFE_URL.test(url.trim()) ? url : "")}
        components={components}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
