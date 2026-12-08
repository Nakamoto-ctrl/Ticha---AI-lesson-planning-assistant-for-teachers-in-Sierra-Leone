import React from 'react';
import type {LessonInput} from '../types';
import {FormattedPlanBody} from './LessonPlanView';
import {TichaWordmark} from './TichaLogo';

interface PrintablePlanProps {
  planText: string;
  planMeta?: LessonInput;
}

// Print-friendly PDF layout displaying the Ticha logo at the top and KYIC draft footer
export const PrintablePlan: React.FC<PrintablePlanProps> = ({planText, planMeta}) => {
  if (!planText) return null;

  const metaParts: string[] = [];
  if (planMeta?.classLevel) metaParts.push(planMeta.classLevel);
  if (planMeta?.subject) metaParts.push(planMeta.subject);
  if (planMeta?.lessonLength) metaParts.push(planMeta.lessonLength);
  if (planMeta?.classSize) metaParts.push(`${planMeta.classSize} pupils`);
  if (planMeta?.materials) metaParts.push(planMeta.materials);
  if (planMeta?.isMultiGrade) metaParts.push('Multi-grade');

  return (
    <article className="hidden print-only bg-white text-[#12332B]">
      <header className="pb-4 mb-5 border-b-2 border-[#0B6B4F] flex items-start justify-between gap-4">
        <div>
          <TichaWordmark size="md" />
          <p className="mt-1 text-xs font-medium text-[#526B63]">
            Lesson plans that know your classroom · KYIC Prototype
          </p>
          <h1 className="mt-3 text-xl font-bold text-[#12332B]">
            {planMeta?.topic || 'Lesson Plan Draft'}
          </h1>
          {metaParts.length > 0 && (
            <p className="mt-1 text-xs text-[#526B63] tabular-nums">
              {metaParts.join(' · ')}
            </p>
          )}
        </div>
      </header>

      <FormattedPlanBody text={planText} />

      <footer className="mt-6 pt-3 border-t border-[#D8E6DF] text-[11px] text-[#526B63]">
        Ticha is a prototype from KYIC for evaluation. Plans are AI-generated drafts
        and must be reviewed by the teacher. Do not enter children&apos;s names or
        personal information.
      </footer>
    </article>
  );
};
