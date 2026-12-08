import React, {useState} from 'react';
import {Check, Star} from 'lucide-react';
import {FEEDBACK_TICKS, type FeedbackTick} from '../types';

interface RatingCardProps {
  logId: string;
  onSaveFeedback: (
    logId: string,
    rating: number,
    ticks: FeedbackTick[],
    comment: string,
  ) => void;
}

// Inline anonymous evaluation card rendered below each generated lesson plan
export const RatingCard: React.FC<RatingCardProps> = ({logId, onSaveFeedback}) => {
  const [rating, setRating] = useState<number>(0);
  const [ticks, setTicks] = useState<FeedbackTick[]>([]);
  const [comment, setComment] = useState('');
  const [saved, setSaved] = useState(false);

  const toggleTick = (tick: FeedbackTick) => {
    setSaved(false);
    setTicks((prev) =>
      prev.includes(tick) ? prev.filter((t) => t !== tick) : [...prev, tick],
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (rating < 1) return;
    onSaveFeedback(logId, rating, ticks, comment);
    setSaved(true);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="no-print ml-10 max-w-[86%] sm:max-w-[78%] bg-white border border-[#D8E6DF] rounded-2xl rounded-tl-sm px-4 py-3.5 shadow-xs"
      aria-label="Rate this lesson plan"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-[#12332B]">
          Rate this plan (anonymous)
        </h3>
        {saved && (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B6B4F]">
            <Check className="w-3.5 h-3.5" aria-hidden="true" />
            Saved
          </span>
        )}
      </div>

      {/* 1-5 star selector with Ticha gold (#FFD84D) active fill and 44px touch targets */}
      <div className="mt-2 flex items-center gap-1" role="radiogroup" aria-label="Star rating from 1 to 5">
        {[1, 2, 3, 4, 5].map((star) => {
          const active = star <= rating;
          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={rating === star}
              aria-label={`${star} out of 5 stars`}
              onClick={() => {
                setRating(star);
                setSaved(false);
              }}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-[#F4F8F5] focus-visible:outline-2 focus-visible:outline-[#0B6B4F]"
            >
              <Star
                className={`w-6 h-6 transition-colors ${
                  active
                    ? 'fill-[#FFD84D] text-[#C49600]'
                    : 'text-[#C6DBD1]'
                }`}
                aria-hidden="true"
              />
            </button>
          );
        })}
        {rating > 0 && (
          <span className="ml-1 text-xs font-semibold text-[#526B63] tabular-nums">
            {rating}/5
          </span>
        )}
      </div>

      {/* Optional feedback checkboxes */}
      <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        {FEEDBACK_TICKS.map((tick) => {
          const checked = ticks.includes(tick);
          return (
            <label
              key={tick}
              className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium flex items-center gap-2.5 cursor-pointer select-none transition-colors ${
                checked
                  ? 'border-[#0B6B4F] bg-[#F4F8F5] text-[#0B6B4F]'
                  : 'border-[#D8E6DF] bg-white text-[#12332B] hover:bg-[#F4F8F5]'
              }`}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggleTick(tick)}
                className="w-4 h-4 accent-[#0B6B4F] rounded"
              />
              <span>{tick}</span>
            </label>
          );
        })}
      </div>

      {/* Optional anonymous comment */}
      <div className="mt-2.5 flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={comment}
          onChange={(e) => {
            setComment(e.target.value);
            setSaved(false);
          }}
          maxLength={250}
          placeholder="Optional note (do not enter any names)"
          aria-label="Optional anonymous feedback comment"
          className="flex-1 min-h-[44px] px-3 rounded-xl border border-[#C6DBD1] bg-white text-sm text-[#12332B] placeholder:text-[#6C847C] focus:outline-none focus:border-[#0B6B4F]"
        />
        <button
          type="submit"
          disabled={rating < 1}
          className="min-h-[44px] px-4 rounded-xl bg-[#0B6B4F] hover:bg-[#095941] disabled:bg-slate-300 text-white text-sm font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#0B6B4F]"
        >
          {saved ? 'Update rating' : 'Save rating'}
        </button>
      </div>
    </form>
  );
};
