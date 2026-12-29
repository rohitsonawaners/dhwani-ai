import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import CodeBlock from './CodeBlock.jsx';

/**
 * Safely renders Markdown without dangerouslySetInnerHTML or raw HTML execution.
 */
export default function MarkdownMessage({ content }) {
  return (
    <div className="markdown-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        skipHtml
        components={{
          a({ href, children }) {
            const safeHref =
              typeof href === 'string' && /^(https?:|mailto:)/i.test(href) ? href : '#';
            return (
              <a href={safeHref} target="_blank" rel="noopener noreferrer" className="md-link">
                {children}
              </a>
            );
          },
          code({ className, children, ...props }) {
            const match = /language-([\w+-]+)/.exec(className || '');
            const text = String(children).replace(/\n$/, '');
            const isBlock = Boolean(match) || text.includes('\n');

            if (isBlock) {
              return <CodeBlock language={match?.[1] || ''} code={text} />;
            }
            return (
              <code className="inline-code" {...props}>
                {children}
              </code>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
