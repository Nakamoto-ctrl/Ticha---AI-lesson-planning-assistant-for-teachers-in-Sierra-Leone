import React from 'react';
import {Info, RotateCcw} from 'lucide-react';
import {PWAInstallButton} from './PWAInstallButton';
import {TichaBubbleIcon} from './TichaLogo';

interface ChatHeaderProps {
  onNewLesson: () => void;
  onOpenAbout: () => void;
  disabled?: boolean;
}

// Deep green (#0B6B4F) WhatsApp-style top bar featuring the Ticha α bubble logo and name
export const ChatHeader: React.FC<ChatHeaderProps> = ({
  onNewLesson,
  onOpenAbout,
  disabled = false,
}) => {
  return (
    <header className="no-print sticky top-0 z-30 h-14 bg-[#0B6B4F] text-white px-3 sm:px-5 flex items-center justify-between gap-2 shadow-sm shrink-0">
      {/* Brand mark: small α bubble tile + Ticha name */}
      <div className="flex items-center gap-2.5 min-w-0">
        <span
          aria-hidden="true"
          className="w-9 h-9 rounded-xl bg-[#F4F8F5] flex items-center justify-center shrink-0 shadow-xs p-1"
        >
          <TichaBubbleIcon className="w-7 h-7" />
        </span>
        <h1 className="text-lg font-extrabold tracking-tight text-white truncate whitespace-nowrap">
          Ticha
        </h1>
      </div>

      {/* Header actions */}
      <div className="flex items-center gap-1 shrink-0">
        <div className="hidden sm:block">
          <PWAInstallButton variant="header" />
        </div>
        <button
          type="button"
          onClick={onNewLesson}
          disabled={disabled}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-2.5 rounded-lg text-white hover:bg-white/15 disabled:opacity-50 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#FFD84D]"
          title="Start a new lesson plan"
          aria-label="Start a new lesson plan"
        >
          <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">New</span>
        </button>
        <button
          type="button"
          onClick={onOpenAbout}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-2.5 rounded-lg text-white hover:bg-white/15 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#FFD84D]"
          title="About Ticha"
          aria-label="About Ticha"
        >
          <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">About</span>
        </button>
      </div>
    </header>
  );
};
