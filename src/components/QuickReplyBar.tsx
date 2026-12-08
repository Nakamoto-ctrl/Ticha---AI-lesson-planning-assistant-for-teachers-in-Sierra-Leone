import React from 'react';

export interface QuickReplyOption {
  label: string;
  value: string;
  primary?: boolean;
}

interface QuickReplyBarProps {
  options: QuickReplyOption[];
  onSelect: (value: string, label: string) => void;
  disabled?: boolean;
  caption?: string;
}

// Tap-friendly WhatsApp-style quick-reply buttons aligned beneath the assistant avatar with 44px+ hitboxes
export const QuickReplyBar: React.FC<QuickReplyBarProps> = ({
  options,
  onSelect,
  disabled = false,
  caption,
}) => {
  if (options.length === 0) return null;

  return (
    <div className="no-print pl-10 pt-1 pb-2">
      {caption && (
        <p className="text-xs font-medium text-[#526B63] mb-2">{caption}</p>
      )}
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => (
          <button
            key={opt.value}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(opt.value, opt.label)}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-transform active:scale-[0.98] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#0B6B4F] ${
              opt.primary
                ? 'bg-[#0B6B4F] text-white hover:bg-[#095941] shadow-xs'
                : 'bg-white text-[#0B6B4F] border border-[#0B6B4F] hover:bg-[#E7F2EC] shadow-xs'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
};
