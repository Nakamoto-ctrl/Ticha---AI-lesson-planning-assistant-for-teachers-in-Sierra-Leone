import React from 'react';
import {Mic, MicOff, SendHorizontal} from 'lucide-react';

interface ChatComposerProps {
  value: string;
  onChange: (next: string) => void;
  onSubmit: () => void;
  placeholder: string;
  disabled?: boolean;
  voiceSupported: boolean;
  isListening: boolean;
  voiceError: string | null;
  onToggleVoice: () => void;
  highlightVoice?: boolean;
}

// WhatsApp-style bottom input bar with optional browser voice input button
export const ChatComposer: React.FC<ChatComposerProps> = ({
  value,
  onChange,
  onSubmit,
  placeholder,
  disabled = false,
  voiceSupported,
  isListening,
  voiceError,
  onToggleVoice,
  highlightVoice = false,
}) => {
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!disabled && value.trim()) {
      onSubmit();
    }
  };

  return (
    <div className="no-print bg-white border-t border-[#D8E6DF] px-2.5 sm:px-4 pt-2 pb-safe shrink-0">
      {(isListening || voiceError) && (
        <div
          role="status"
          aria-live="polite"
          className={`mb-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
            voiceError
              ? 'bg-red-50 text-red-900 border border-red-200'
              : 'bg-[#F4F8F5] text-[#0B6B4F] border border-[#C6DBD1]'
          }`}
        >
          {voiceError || 'Listening... speak your lesson topic clearly, then tap Send.'}
        </div>
      )}

      <form onSubmit={handleFormSubmit} className="flex items-center gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          maxLength={300}
          placeholder={placeholder}
          aria-label={placeholder}
          className="flex-1 min-h-[44px] px-4 rounded-full bg-[#F4F8F5] border border-[#C6DBD1] text-[15px] text-[#12332B] placeholder:text-[#5E7870] focus:outline-none focus:bg-white focus:border-[#0B6B4F] disabled:opacity-60"
        />

        {voiceSupported && (
          <button
            type="button"
            onClick={onToggleVoice}
            disabled={disabled}
            aria-label={isListening ? 'Stop voice input' : 'Speak topic with microphone'}
            title={isListening ? 'Stop voice input' : 'Speak topic'}
            className={`min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#0B6B4F] ${
              isListening
                ? 'bg-red-600 text-white hover:bg-red-700'
                : highlightVoice
                  ? 'bg-[#FFD84D] text-[#12332B] hover:bg-[#F3CA38]'
                  : 'bg-[#F4F8F5] text-[#0B6B4F] border border-[#C6DBD1] hover:bg-[#E7F2EC]'
            }`}
          >
            {isListening ? (
              <MicOff className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Mic className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        )}

        <button
          type="submit"
          disabled={disabled || !value.trim()}
          aria-label="Send message"
          className="min-h-[44px] min-w-[44px] rounded-full bg-[#0B6B4F] hover:bg-[#095941] disabled:bg-slate-300 text-white flex items-center justify-center shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#0B6B4F]"
        >
          <SendHorizontal className="w-5 h-5" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
};
