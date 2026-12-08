import React from 'react';
import {X} from 'lucide-react';
import {PWAInstallButton} from './PWAInstallButton';
import {TichaWordmark} from './TichaLogo';

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
}

// About screen containing the required KYIC prototype evaluation disclaimer and offline install option
export const AboutModal: React.FC<AboutModalProps> = ({open, onClose}) => {
  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white p-5 sm:p-6 shadow-xl text-[#12332B] max-h-[90dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="about-modal-title" className="sr-only">
              About Ticha
            </h2>
            <TichaWordmark size="md" />
            <p className="mt-1 text-xs font-medium text-[#526B63]">
              Lesson plans that know your classroom
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close About screen"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#526B63] hover:bg-[#F4F8F5] focus-visible:outline-2 focus-visible:outline-[#0B6B4F]"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Exact mandatory KYIC prototype disclaimer */}
        <div className="mt-4 rounded-xl bg-[#F4F8F5] border border-[#C6DBD1] p-4 text-sm leading-relaxed text-[#12332B] font-medium">
          Ticha is a prototype from KYIC for evaluation. Plans are AI-generated drafts
          and must be reviewed by the teacher. Do not enter children&apos;s names or
          personal information.
        </div>

        <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#35524A]">
          <p>
            Ticha helps primary (Primary 1–6) and junior secondary (JSS 1–3) teachers
            in Sierra Leone draft practical, low-cost lesson plans step by step.
          </p>
          <p>
            Plans follow the Sierra Leone curriculum text loaded in{' '}
            <span className="font-mono text-xs text-[#12332B]">curriculum.txt</span>.
            When a topic is not listed in the loaded reference, the plan is marked for
            you to check against the official MBSSE syllabus.
          </p>
          <p>
            Ratings and feedback ticks are stored anonymously on this device only to
            support KYIC prototype testing. No teacher or pupil names are collected.
          </p>
        </div>

        <div className="mt-5 space-y-2.5">
          <PWAInstallButton variant="panel" />
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] rounded-xl border border-[#C6DBD1] bg-white hover:bg-[#F4F8F5] text-[#12332B] text-sm font-semibold transition-colors"
          >
            Back to chat
          </button>
        </div>
      </div>
    </div>
  );
};
