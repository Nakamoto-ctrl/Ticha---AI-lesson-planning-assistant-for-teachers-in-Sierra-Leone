import React from 'react';
import type {ChatMessage, LessonInput} from '../types';
import {LessonPlanView} from './LessonPlanView';
import {TichaBubbleIcon} from './TichaLogo';

interface ChatBubbleProps {
  message: ChatMessage;
  canReadAloud: boolean;
  isSpeaking: boolean;
  onToggleReadAloud: (id: string, text: string) => void;
  onPrintPlan: (text: string, meta?: LessonInput) => void;
  onRetry?: () => void;
}

// WhatsApp-style chat bubble: incoming white bubble with Ticha α avatar; outgoing deep green (#0B6B4F) bubble
export const ChatBubble: React.FC<ChatBubbleProps> = ({
  message,
  canReadAloud,
  isSpeaking,
  onToggleReadAloud,
  onPrintPlan,
  onRetry,
}) => {
  const isTeacher = message.sender === 'teacher';

  return (
    <div
      className={`flex w-full items-start gap-2 ${
        isTeacher ? 'justify-end' : 'justify-start'
      }`}
    >
      {/* Assistant chat avatar: the Ticha α speech bubble */}
      {!isTeacher && (
        <div
          className="w-8 h-8 shrink-0 mt-0.5 flex items-center justify-center"
          aria-hidden="true"
        >
          <TichaBubbleIcon className="w-7 h-7" />
        </div>
      )}

      <div
        className={`relative max-w-[86%] sm:max-w-[78%] px-3.5 py-2.5 shadow-xs ${
          isTeacher
            ? 'bg-[#0B6B4F] text-white rounded-2xl rounded-tr-sm'
            : message.isError
              ? 'bg-red-50 text-red-950 rounded-2xl rounded-tl-sm border border-red-200'
              : 'bg-white text-[#12332B] rounded-2xl rounded-tl-sm border border-[#D8E6DF]'
        }`}
      >
        {message.isPlan ? (
          <LessonPlanView
            messageId={message.id}
            text={message.text}
            planMeta={message.planMeta}
            editLabel={message.editLabel}
            canReadAloud={canReadAloud}
            isSpeaking={isSpeaking}
            onToggleReadAloud={onToggleReadAloud}
            onPrintPlan={onPrintPlan}
          />
        ) : (
          <div className="text-[15px] leading-relaxed whitespace-pre-line break-words">
            {message.text}
          </div>
        )}

        {message.isError && onRetry && (
          <div className="mt-2.5">
            <button
              type="button"
              onClick={onRetry}
              className="min-h-[44px] px-4 rounded-xl bg-[#0B6B4F] text-white text-xs font-semibold hover:bg-[#095941] transition-colors"
            >
              Try again
            </button>
          </div>
        )}

        <div className="mt-1 flex justify-end">
          <span
            className={`text-[11px] tabular-nums select-none ${
              isTeacher ? 'text-white/80' : 'text-[#526B63]'
            }`}
          >
            {message.timestamp}
          </span>
        </div>
      </div>
    </div>
  );
};
