import React, {useState} from 'react';
import {Check, Copy, Printer, Square, Volume2} from 'lucide-react';
import type {LessonInput} from '../types';

interface LessonPlanViewProps {
  messageId: string;
  text: string;
  planMeta?: LessonInput;
  editLabel?: string;
  canReadAloud: boolean;
  isSpeaking: boolean;
  onToggleReadAloud: (id: string, text: string) => void;
  onPrintPlan: (text: string, meta?: LessonInput) => void;
}

// Safely renders inline **bold** segments without raw HTML injection
export function renderInlineFormatting(line: string): React.ReactNode[] {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#12332B]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

// Safely renders structured lesson plan text into scannable headings, lists, and paragraphs
export function FormattedPlanBody({text}: {text: string}) {
  const rawLines = text.split('\n');

  return (
    <div className="space-y-2 text-[15px] leading-relaxed text-[#12332B] break-words">
      {rawLines.map((rawLine, index) => {
        const line = rawLine.trim();
        if (!line) {
          return <div key={index} className="h-1" aria-hidden="true" />;
        }

        // Mandatory draft disclaimer line
        if (line.toLowerCase().includes('this is a draft. please review it before use')) {
          return (
            <p
              key={index}
              className="mt-3 pt-2.5 border-t border-[#D8E6DF] text-xs font-semibold text-[#0B6B4F]"
            >
              {line.replace(/\*\*/g, '')}
            </p>
          );
        }

        // Markdown heading (# or ##)
        if (/^#{1,3}\s+/.test(line)) {
          const cleanHeading = line.replace(/^#{1,3}\s+/, '').replace(/\*\*/g, '');
          return (
            <h3 key={index} className="pt-2 text-sm font-bold text-[#0B6B4F]">
              {cleanHeading}
            </h3>
          );
        }

        // Section heading with inline content: **Heading:** text
        const boldHeadingMatch = line.match(/^(?:[-*•]\s*)?\*\*([^*]+?):?\*\*:?\s*(.*)$/);
        if (boldHeadingMatch) {
          const [, heading, rest] = boldHeadingMatch;
          const isTip = heading.toLowerCase().includes('tip');
          if (isTip) {
            return (
              <div
                key={index}
                className="mt-2 rounded-lg bg-[#FFFBEB] border border-[#F3DC7B] px-3 py-2 text-xs text-[#12332B]"
              >
                <span className="font-bold text-[#0B6B4F]">{heading}: </span>
                <span>{renderInlineFormatting(rest)}</span>
              </div>
            );
          }

          return (
            <div key={index} className="pt-1.5">
              <span className="font-bold text-[#0B6B4F]">{heading}:</span>
              {rest ? <span> {renderInlineFormatting(rest)}</span> : null}
            </div>
          );
        }

        // Bullet list item
        if (/^[-*•]\s+/.test(line)) {
          const content = line.replace(/^[-*•]\s+/, '');
          return (
            <div key={index} className="flex items-start gap-2 pl-1">
              <span className="text-[#0B6B4F] font-bold select-none" aria-hidden="true">
                •
              </span>
              <span className="flex-1">{renderInlineFormatting(content)}</span>
            </div>
          );
        }

        // Numbered step item
        const numberedMatch = line.match(/^(\d+[.)])\s+(.*)$/);
        if (numberedMatch) {
          return (
            <div key={index} className="flex items-start gap-2 pl-1">
              <span className="font-semibold text-[#0B6B4F] tabular-nums shrink-0">
                {numberedMatch[1]}
              </span>
              <span className="flex-1">{renderInlineFormatting(numberedMatch[2])}</span>
            </div>
          );
        }

        return <p key={index}>{renderInlineFormatting(line)}</p>;
      })}
    </div>
  );
}

export const LessonPlanView: React.FC<LessonPlanViewProps> = ({
  messageId,
  text,
  planMeta,
  editLabel,
  canReadAloud,
  isSpeaking,
  onToggleReadAloud,
  onPrintPlan,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const plain = text.replace(/\*\*/g, '');
    try {
      await navigator.clipboard.writeText(plain);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = plain;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  // Clean unboxed metadata header line separated by middle dots
  const metaParts: string[] = [];
  if (planMeta?.classLevel) metaParts.push(planMeta.classLevel);
  if (planMeta?.subject) metaParts.push(planMeta.subject);
  if (planMeta?.lessonLength) metaParts.push(planMeta.lessonLength);
  if (planMeta?.classSize) metaParts.push(`${planMeta.classSize} pupils`);
  if (editLabel) metaParts.push(editLabel);

  return (
    <div>
      {metaParts.length > 0 && (
        <div className="mb-2.5 pb-2 border-b border-[#D8E6DF] text-xs font-medium text-[#526B63] flex flex-wrap items-center gap-x-1.5 gap-y-0.5 tabular-nums">
          {metaParts.map((part, idx) => (
            <React.Fragment key={`${part}-${idx}`}>
              {idx > 0 && <span aria-hidden="true">·</span>}
              <span>{part}</span>
            </React.Fragment>
          ))}
        </div>
      )}

      <FormattedPlanBody text={text} />

      {/* Plan utility actions: Copy, Save as PDF, Read aloud */}
      <div className="no-print mt-3 pt-2.5 border-t border-[#D8E6DF] flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded-xl border border-[#C6DBD1] bg-[#F4F8F5] hover:bg-[#E7F2EC] text-[#12332B] text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#0B6B4F]"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 text-[#0B6B4F]" aria-hidden="true" />
              <span className="text-[#0B6B4F]">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4 text-[#0B6B4F]" aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => onPrintPlan(text, planMeta)}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded-xl border border-[#C6DBD1] bg-[#F4F8F5] hover:bg-[#E7F2EC] text-[#12332B] text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#0B6B4F]"
        >
          <Printer className="w-4 h-4 text-[#0B6B4F]" aria-hidden="true" />
          <span>Save as PDF</span>
        </button>

        {canReadAloud && (
          <button
            type="button"
            onClick={() => onToggleReadAloud(messageId, text)}
            className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded-xl border text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#0B6B4F] ${
              isSpeaking
                ? 'border-[#0B6B4F] bg-[#0B6B4F] text-white'
                : 'border-[#C6DBD1] bg-[#F4F8F5] hover:bg-[#E7F2EC] text-[#12332B]'
            }`}
          >
            {isSpeaking ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>Stop reading</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4 text-[#0B6B4F]" aria-hidden="true" />
                <span>Read aloud</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
};
