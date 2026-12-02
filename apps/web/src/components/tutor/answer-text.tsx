import { Fragment, type ReactNode } from 'react';

/**
 * Renders the tutor's answer: paragraphs, bullet/numbered lists, **bold**,
 * *italic* and `code`, with [n] markers as citation buttons. Built from React
 * elements only — model output is never injected as HTML.
 */
export function AnswerText({ text, onCite }: { text: string; onCite?: (index: number) => void }) {
  const blocks = text.split(/\n{2,}/);
  return (
    <div className="space-y-3 text-sm leading-relaxed">
      {blocks.map((block, blockIndex) => {
        const lines = block.split('\n').filter((line) => line.trim());
        const bullet = lines.every((line) => /^\s*[-*•]\s+/.test(line));
        const numbered = lines.every((line) => /^\s*\d+[.)]\s+/.test(line));
        if (lines.length > 0 && (bullet || numbered)) {
          const List = numbered ? 'ol' : 'ul';
          // Items split by blank lines arrive as separate blocks: keep their numbers.
          const start = numbered ? Number(/^\s*(\d+)/.exec(lines[0]!)?.[1] ?? 1) : undefined;
          return (
            <List
              key={blockIndex}
              start={start}
              className={numbered ? 'list-decimal space-y-1 pl-5' : 'list-disc space-y-1 pl-5'}
            >
              {lines.map((line, lineIndex) => (
                <li key={lineIndex}>
                  {inline(line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, ''), onCite)}
                </li>
              ))}
            </List>
          );
        }
        return (
          <p key={blockIndex}>
            {lines.map((line, lineIndex) => (
              <Fragment key={lineIndex}>
                {lineIndex > 0 && <br />}
                {inline(line, onCite)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

const TOKEN = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`|\[\d+\])/g;

function inline(text: string, onCite?: (index: number) => void): ReactNode[] {
  return text.split(TOKEN).map((part, index) => {
    if (!part) return null;
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={index} className="rounded bg-elevated px-1 py-0.5 text-[0.85em]">
          {part.slice(1, -1)}
        </code>
      );
    }
    const citation = /^\[(\d+)\]$/.exec(part);
    if (citation) {
      const number = Number(citation[1]);
      return (
        // A real box (not <sup>, whose line-height is 0) so the marker is clickable.
        <button
          key={index}
          type="button"
          onClick={() => onCite?.(number)}
          className="mx-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded bg-primary-subtle px-1 align-super text-[10px] leading-none font-semibold text-primary-light hover:bg-primary/25"
          aria-label={`Ver fonte ${number}`}
        >
          {number}
        </button>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
}
