import React from 'react';
import {RotateCcw} from 'lucide-react';
import type {LessonInput} from '../types';
import {PWAInstallButton} from './PWAInstallButton';
import {TichaWordmark} from './TichaLogo';

interface DesktopSidebarProps {
  lessonInput: LessonInput;
  onNewLesson: () => void;
  onOpenAbout: () => void;
  disabled?: boolean;
}

// WhatsApp-Web-style left summary panel on larger screens showing Ticha brand and current lesson details
export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  lessonInput,
  onNewLesson,
  onOpenAbout,
  disabled = false,
}) => {
  const details: Array<{label: string; value?: string}> = [
    {label: 'Class', value: lessonInput.classLevel},
    {label: 'Subject', value: lessonInput.subject},
    {label: 'Topic', value: lessonInput.topic},
    {label: 'Length', value: lessonInput.lessonLength},
    {label: 'Pupils', value: lessonInput.classSize},
    {label: 'Materials', value: lessonInput.materials},
    {
      label: 'Multi-grade',
      value:
        lessonInput.isMultiGrade === undefined
          ? undefined
          : lessonInput.isMultiGrade
            ? 'Yes (multi-grade)'
            : 'No (single grade)',
    },
  ];

  return (
    <aside className="no-print hidden lg:flex lg:flex-col w-80 shrink-0 bg-white border-r border-[#D8E6DF]">
      <div className="p-5 border-b border-[#E3EFE9] bg-[#F4F8F5]">
        <TichaWordmark size="md" />
        <p className="mt-1.5 text-xs font-medium text-[#12332B]">
          Lesson plans that know your classroom
        </p>
        <p className="mt-0.5 text-[11px] text-[#526B63]">
          Prototype for teacher testing · KYIC
        </p>
      </div>

      <div className="p-5 border-b border-[#E3EFE9]">
        <h2 className="text-xs font-bold text-[#0B6B4F]">Current lesson details</h2>
        <dl className="mt-3 space-y-2.5 text-sm">
          {details.map((row) => (
            <div
              key={row.label}
              className="flex items-start justify-between gap-3 border-b border-[#EDF4F0] pb-2 last:border-b-0 last:pb-0"
            >
              <dt className="text-xs font-medium text-[#526B63] shrink-0">
                {row.label}
              </dt>
              <dd
                className={`text-xs text-right break-words ${
                  row.value ? 'font-semibold text-[#12332B]' : 'text-[#8FA59D]'
                }`}
              >
                {row.value || 'Not selected yet'}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onNewLesson}
            disabled={disabled}
            className="w-full min-h-[44px] px-4 rounded-xl bg-[#0B6B4F] hover:bg-[#095941] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Start new lesson</span>
          </button>

          <PWAInstallButton variant="panel" />
        </div>

        <div className="pt-4 border-t border-[#E3EFE9] space-y-1.5 text-xs leading-relaxed text-[#526B63]">
          <p>
            Ticha is a prototype from KYIC for evaluation. Plans are AI-generated
            drafts and must be reviewed by the teacher.
          </p>
          <button
            type="button"
            onClick={onOpenAbout}
            className="text-[#0B6B4F] font-semibold hover:underline min-h-[44px] inline-flex items-center"
          >
            About Ticha
          </button>
        </div>
      </div>
    </aside>
  );
};
