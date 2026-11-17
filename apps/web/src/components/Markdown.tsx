import { memo, useMemo } from 'react';
import type { Bot } from '@shared/types';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { inlineChildren, WebReference } from './MessageReferences';

export const Markdown = memo(function Markdown({ text, bot }: { text: string; bot: Bot }) {
  const components = useMemo<Components>(() => ({
    a: ({ node: _n, href, children, ...props }) => href && /^https?:\/\//i.test(href) ? <WebReference url={href} bot={bot}>{children}</WebReference> : <a {...props} href={href}>{children}</a>,
    p: ({ node: _n, children, ...props }) => <p {...props}>{inlineChildren(children, bot)}</p>,
    li: ({ node: _n, children, ...props }) => <li {...props}>{inlineChildren(children, bot)}</li>,
    td: ({ node: _n, children, ...props }) => <td {...props}>{inlineChildren(children, bot)}</td>,
    th: ({ node: _n, children, ...props }) => <th {...props}>{inlineChildren(children, bot)}</th>,
    table: ({ node: _n, ...props }) => <div className="md-table"><table {...props} /></div>,
  }), [bot]);
  return <div className="md" dir="auto"><ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>{text}</ReactMarkdown></div>;
});
