import { Fragment, type ReactNode } from 'react';
import { parseInlineTokens, parseMarkdownBlocks } from '@/lib/markdown';

function renderInline(text: string): ReactNode[] {
  return parseInlineTokens(text).map((token, idx) => {
    switch (token.type) {
      case 'strong':
        return (
          <strong key={idx} className="font-semibold text-[var(--sd-text)]">
            {token.value}
          </strong>
        );
      case 'em':
        return (
          <em key={idx} className="italic">
            {token.value}
          </em>
        );
      case 'del':
        return (
          <del key={idx} className="opacity-70">
            {token.value}
          </del>
        );
      case 'code':
        return (
          <code
            key={idx}
            className="rounded bg-[var(--sd-surface-subtle)] px-1.5 py-0.5 font-mono text-[0.86em] text-[var(--sd-accent)]"
          >
            {token.value}
          </code>
        );
      case 'link':
        return (
          <a
            key={idx}
            href={token.href}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-[var(--sd-accent)]/60 underline-offset-2 hover:text-[var(--sd-accent)]"
          >
            {token.label}
          </a>
        );
      default:
        return <Fragment key={idx}>{token.value}</Fragment>;
    }
  });
}

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export function MarkdownRenderer({ content, className = '' }: MarkdownRendererProps) {
  const blocks = parseMarkdownBlocks(content);

  return (
    <div className={`space-y-3.5 text-[15px] leading-relaxed text-[var(--sd-text)] ${className}`}>
      {blocks.map((block, idx) => {
        switch (block.type) {
          case 'heading': {
            const sizeClass =
              block.level === 1
                ? 'font-serif-diary text-2xl font-bold pt-1'
                : block.level === 2
                  ? 'font-serif-diary text-xl font-semibold pt-1'
                  : block.level === 3
                    ? 'font-serif-diary text-lg font-semibold pt-0.5'
                    : 'text-base font-semibold';
            return (
              <div key={idx} className={sizeClass}>
                {renderInline(block.text)}
              </div>
            );
          }
          case 'blockquote':
            return (
              <blockquote
                key={idx}
                className="rounded-r-xl border-l-[3px] border-[var(--sd-accent)] bg-[var(--sd-surface-subtle)]/70 px-4 py-2.5 text-[14px] italic text-[var(--sd-text-muted)]"
              >
                {block.lines.map((line, lIdx) => (
                  <p key={lIdx} className={lIdx > 0 ? 'mt-1.5' : ''}>
                    {renderInline(line)}
                  </p>
                ))}
              </blockquote>
            );
          case 'code':
            return (
              <pre
                key={idx}
                className="overflow-x-auto rounded-xl border border-[var(--sd-border)] bg-[var(--sd-surface-subtle)] px-4 py-3 font-mono text-xs leading-relaxed text-[var(--sd-text)]"
              >
                <code>{block.code}</code>
              </pre>
            );
          case 'hr':
            return <hr key={idx} className="my-4 border-[var(--sd-border)]" />;
          case 'ul':
            return (
              <ul key={idx} className="space-y-1.5 pl-1">
                {block.items.map((item, iIdx) => (
                  <li key={iIdx} className="flex items-start gap-2.5">
                    {item.checked !== undefined ? (
                      <span
                        aria-hidden="true"
                        className={`mt-1 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] font-bold ${
                          item.checked
                            ? 'border-[var(--sd-sage)] bg-[var(--sd-sage)] text-white'
                            : 'border-[var(--sd-border-strong)] bg-[var(--sd-surface)]'
                        }`}
                      >
                        {item.checked ? '✓' : ''}
                      </span>
                    ) : (
                      <span
                        aria-hidden="true"
                        className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--sd-accent)]/75"
                      />
                    )}
                    <span className={item.checked ? 'line-through opacity-75' : ''}>
                      {renderInline(item.text)}
                    </span>
                  </li>
                ))}
              </ul>
            );
          case 'ol':
            return (
              <ol key={idx} className="list-decimal space-y-1.5 pl-5 marker:text-[var(--sd-text-muted)]">
                {block.items.map((item, iIdx) => (
                  <li key={iIdx} className="pl-1">
                    {renderInline(item)}
                  </li>
                ))}
              </ol>
            );
          case 'paragraph':
            return (
              <p key={idx} className="whitespace-pre-line">
                {renderInline(block.text)}
              </p>
            );
        }
      })}
    </div>
  );
}
