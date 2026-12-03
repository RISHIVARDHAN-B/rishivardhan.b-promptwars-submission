import React from 'react';

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-xs text-[#FFB703]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function MarkdownBlock({ content }: { content: string }) {
  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let inCode = false;
  let codeLines: string[] = [];

  lines.forEach((line, idx) => {
    if (line.trim().startsWith('```')) {
      if (!inCode) {
        inCode = true;
        codeLines = [];
      } else {
        elements.push(
          <pre
            key={`code-${idx}`}
            className="my-3 overflow-x-auto rounded-lg border border-white/10 bg-[#0B0C10] p-3.5 font-mono text-xs leading-relaxed text-[#E2E4EA]"
          >
            <code>{codeLines.join('\n')}</code>
          </pre>
        );
        inCode = false;
        codeLines = [];
      }
      return;
    }

    if (inCode) {
      codeLines.push(line);
      return;
    }

    const trimmed = line.trim();
    if (!trimmed) {
      elements.push(<div key={`sp-${idx}`} className="h-2" />);
      return;
    }

    if (trimmed.startsWith('### ')) {
      elements.push(
        <h4 key={`h3-${idx}`} className="mt-4 mb-1.5 font-display text-sm font-semibold text-white">
          {renderInline(trimmed.slice(4))}
        </h4>
      );
      return;
    }
    if (trimmed.startsWith('## ')) {
      elements.push(
        <h3 key={`h2-${idx}`} className="mt-4 mb-2 font-display text-base font-semibold text-white">
          {renderInline(trimmed.slice(3))}
        </h3>
      );
      return;
    }
    if (trimmed.startsWith('# ')) {
      elements.push(
        <h2 key={`h1-${idx}`} className="mt-4 mb-2 font-display text-lg font-bold text-white">
          {renderInline(trimmed.slice(2))}
        </h2>
      );
      return;
    }
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      elements.push(
        <div key={`li-${idx}`} className="flex gap-2.5 pl-1 text-sm leading-relaxed text-[#C7CAD3]">
          <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#FF7A33]" />
          <span>{renderInline(trimmed.slice(2))}</span>
        </div>
      );
      return;
    }
    if (/^\d+\.\s/.test(trimmed)) {
      const match = trimmed.match(/^(\d+\.)\s(.*)$/);
      if (match) {
        elements.push(
          <div key={`ol-${idx}`} className="flex gap-2.5 pl-1 text-sm leading-relaxed text-[#C7CAD3]">
            <span className="font-mono text-xs font-medium text-[#FFB703] mt-0.5 shrink-0">{match[1]}</span>
            <span>{renderInline(match[2])}</span>
          </div>
        );
        return;
      }
    }

    elements.push(
      <p key={`p-${idx}`} className="text-sm leading-relaxed text-[#C7CAD3]">
        {renderInline(trimmed)}
      </p>
    );
  });

  return <div className="space-y-1">{elements}</div>;
}
