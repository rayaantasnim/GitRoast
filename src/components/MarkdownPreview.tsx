import ReactMarkdown from 'react-markdown';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import remarkGfm from 'remark-gfm';

interface MarkdownPreviewProps {
  content: string;
}

const markdownSanitizeSchema = {
  ...defaultSchema,
  tagNames: [...(defaultSchema.tagNames ?? []), 'details', 'summary'],
  attributes: {
    ...defaultSchema.attributes,
    div: [...(defaultSchema.attributes?.div ?? []), 'align'],
    p: [...(defaultSchema.attributes?.p ?? []), 'align'],
    h1: [...(defaultSchema.attributes?.h1 ?? []), 'align'],
    h2: [...(defaultSchema.attributes?.h2 ?? []), 'align'],
    h3: [...(defaultSchema.attributes?.h3 ?? []), 'align'],
    img: [
      ...(defaultSchema.attributes?.img ?? []),
      'align',
      'width',
      'height',
      'alt',
      'src',
    ],
    details: ['open'],
    code: [...(defaultSchema.attributes?.code ?? []), 'className'],
  },
};

export function MarkdownPreview({ content }: MarkdownPreviewProps) {
  return (
    <div className="readme-markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, [rehypeSanitize, markdownSanitizeSchema]]}
        components={{
          a: ({ href, children, ...props }) => (
            <a
              href={href}
              target={href?.startsWith('#') ? undefined : '_blank'}
              rel={href?.startsWith('#') ? undefined : 'noopener noreferrer'}
              {...props}
            >
              {children}
            </a>
          ),
          img: ({ src, alt, width, ...props }) => {
            const isFullWidthBanner =
              width === '100%' ||
              (typeof src === 'string' && src.includes('capsule-render.vercel.app'));
            return (
              <img
                src={src}
                alt={alt || 'Repository visual'}
                referrerPolicy="no-referrer"
                className={
                  isFullWidthBanner
                    ? 'block w-full max-w-full h-auto rounded-lg my-2'
                    : 'inline-block max-w-full h-auto align-middle'
                }
                {...props}
              />
            );
          },
          table: ({ children, ...props }) => (
            <div className="overflow-x-auto my-4 rounded-xl border border-zinc-800/90 bg-zinc-950/60">
              <table {...props}>{children}</table>
            </div>
          ),
          pre: ({ children, ...props }) => {
            const childProps =
              children && typeof children === 'object' && 'props' in children
                ? (children.props as { className?: string })
                : undefined;
            const match = /language-(\w+)/.exec(childProps?.className || '');
            const langLabel = match?.[1]?.toUpperCase();

            return (
              <div className="my-4 rounded-xl border border-zinc-800/90 bg-[#09090b] overflow-hidden">
                {langLabel && (
                  <div className="px-3.5 py-1.5 border-b border-zinc-800/80 bg-zinc-900/80 flex items-center justify-between text-[11px] font-mono text-zinc-400">
                    <span>
                      {langLabel === 'MERMAID' ? 'MERMAID DIAGRAM' : langLabel}
                    </span>
                  </div>
                )}
                <pre className="!my-0 !border-0 !rounded-none" {...props}>
                  {children}
                </pre>
              </div>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
