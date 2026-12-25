import type { ReactNode } from "react";

const INLINE_PATTERN = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;

/** Defensive display-only strip: internal product IDs stay in API data, never in chat text. */
export function stripInternalIds(text: string): string {
  return text
    .replace(/\s*\((?:product\s*)?(?:id|ID)\s*:\s*[a-f0-9]{24}\)\s*/gi, " ")
    .replace(/\b(?:product\s*)?(?:id|ID)\s*:\s*[a-f0-9]{24}\b/gi, "")
    .replace(/\b[a-f0-9]{24}\b/gi, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+([.,!?])/g, "$1")
    .trim();
}

function parseInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  INLINE_PATTERN.lastIndex = 0;

  while ((match = INLINE_PATTERN.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}-${match.index}`;
    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(<strong className="font-semibold text-base-content" key={key}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(<code className="rounded bg-base-200 px-1 py-0.5 font-mono text-[0.85em] text-base-content" key={key}>{token.slice(1, -1)}</code>);
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(<em className="italic" key={key}>{token.slice(1, -1)}</em>);
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return nodes;
}

const HEADING_PATTERN = /^(#{1,3})\s+(.+)$/;
const BULLET_PATTERN = /^\s*[-*+]\s+(.+)$/;
const ORDERED_PATTERN = /^\s*\d+[.)]\s+(.+)$/;

/**
 * Minimal safe Markdown renderer for assistant messages.
 * Produces React elements only (never dangerouslySetInnerHTML), so raw HTML is
 * displayed as escaped text and cannot execute.
 */
export function MarkdownMessage({ text }: { text: string }) {
  const cleaned = stripInternalIds(text);
  if (!cleaned) return null;

  const lines = cleaned.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  let paragraph: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;

  const flushParagraph = () => {
    if (paragraph.length === 0) return;
    const content = paragraph.join(" ");
    blocks.push(
      <p className="m-0 leading-[1.7] text-base-content" key={`p-${blocks.length}`}>
        {parseInline(content, `p-${blocks.length}`)}
      </p>
    );
    paragraph = [];
  };

  const flushList = () => {
    if (!list) return;
    const items = list.items.map((item, index) => (
      <li className="leading-[1.65] text-base-content" key={`li-${blocks.length}-${index}`}>
        {parseInline(item, `li-${blocks.length}-${index}`)}
      </li>
    ));
    const className = list.ordered
      ? "my-0 list-decimal space-y-1.5 pl-5 text-[0.875rem]"
      : "my-0 list-disc space-y-1.5 pl-5 text-[0.875rem]";
    blocks.push(
      list.ordered ? (
        <ol className={className} key={`list-${blocks.length}`}>{items}</ol>
      ) : (
        <ul className={className} key={`list-${blocks.length}`}>{items}</ul>
      )
    );
    list = null;
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      flushParagraph();
      flushList();
      continue;
    }

    const heading = HEADING_PATTERN.exec(trimmed);
    if (heading) {
      flushParagraph();
      flushList();
      const level = heading[1].length;
      const content = parseInline(heading[2], `h-${blocks.length}`);
      if (level === 1) {
        blocks.push(<h3 className="m-0 font-display text-[1.05rem] font-bold text-base-content" key={`h-${blocks.length}`}>{content}</h3>);
      } else if (level === 2) {
        blocks.push(<h4 className="m-0 font-display text-[0.98rem] font-bold text-base-content" key={`h-${blocks.length}`}>{content}</h4>);
      } else {
        blocks.push(<h5 className="m-0 text-[0.9rem] font-bold text-base-content" key={`h-${blocks.length}`}>{content}</h5>);
      }
      continue;
    }

    const bullet = BULLET_PATTERN.exec(trimmed);
    const ordered = ORDERED_PATTERN.exec(trimmed);
    if (bullet || ordered) {
      flushParagraph();
      const isOrdered = Boolean(ordered);
      if (!list || list.ordered !== isOrdered) {
        flushList();
        list = { ordered: isOrdered, items: [] };
      }
      list.items.push((bullet ?? ordered)![1].trim());
      continue;
    }

    flushList();
    paragraph.push(trimmed);
  }

  flushParagraph();
  flushList();

  return <div className="space-y-3 break-words text-[0.875rem]">{blocks}</div>;
}
