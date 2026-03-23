import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

type Props = { text: string; className?: string };

export function MarkdownBlock({ text, className = '' }: Props) {
  if (!text?.trim()) return <p className="text-slate-400 text-sm">暂无内容</p>;
  return (
    <div className={`prose-relilearn ${className}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown>
    </div>
  );
}
