import React, {useCallback, useEffect, useRef, useState} from 'react';
import {AboutModal} from './components/AboutModal';
import {AdminPage} from './components/AdminPage';
import {ChatBubble} from './components/ChatBubble';
import {ChatComposer} from './components/ChatComposer';
import {ChatHeader} from './components/ChatHeader';
import {DesktopSidebar} from './components/DesktopSidebar';
import {OfflineIndicator} from './components/OfflineIndicator';
import {PrintablePlan} from './components/PrintablePlan';
import {QuickReplyBar, type QuickReplyOption} from './components/QuickReplyBar';
import {RatingCard} from './components/RatingCard';
import {TichaBubbleIcon, TichaWordmark} from './components/TichaLogo';
import {useReadAloud, useVoiceInput} from './hooks/useSpeech';
import {
  requestFollowUpChat,
  requestLessonPlan,
  requestPlanEdit,
} from './services/api';
import {
  createPlanLogEntry,
  recordEditButtonUsage,
  updatePlanRating,
} from './services/storage';
import {
  CLASS_OPTIONS,
  CLASS_SIZE_OPTIONS,
  EDIT_ACTIONS,
  LENGTH_OPTIONS,
  MATERIALS_OPTIONS,
  SUBJECT_OPTIONS,
  type ChatMessage,
  type ClassLevel,
  type ClassSize,
  type ConversationStep,
  type EditAction,
  type FeedbackTick,
  type LessonInput,
  type LessonLength,
  type MaterialsOption,
  type Subject,
} from './types';

function formatTime(): string {
  return new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
}

function makeMessage(
  sender: 'assistant' | 'teacher',
  text: string,
  extra?: Partial<ChatMessage>,
): ChatMessage {
  return {
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    sender,
    text,
    timestamp: formatTime(),
    ...extra,
  };
}

function createInitialMessages(): ChatMessage[] {
  return [
    makeMessage(
      'assistant',
      'Welcome to Ticha. I help you plan lessons for your class.\n\nFirst, which class are you teaching?',
    ),
  ];
}

export default function App() {
  // Lightweight client-side routing for / and hidden /admin
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/',
  );

  useEffect(() => {
    const handlePopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (target: string) => {
    if (typeof window !== 'undefined' && window.location.pathname !== target) {
      window.history.pushState({}, '', target);
      setPathname(target);
    }
  };

  // Guided conversation state
  const [step, setStep] = useState<ConversationStep>('classLevel');
  const [lessonInput, setLessonInput] = useState<LessonInput>({});
  const [messages, setMessages] = useState<ChatMessage[]>(() => createInitialMessages());
  const [composerText, setComposerText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);

  // Active plan references for post-plan refinements, retries, and PDF printing
  const [latestPlanText, setLatestPlanText] = useState('');
  const [latestPlanLogId, setLatestPlanLogId] = useState<string | null>(null);
  const [lastFailedAction, setLastFailedAction] = useState<(() => void) | null>(null);
  const [printTarget, setPrintTarget] = useState<{text: string; meta?: LessonInput}>({
    text: '',
  });

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const {
    isSupported: canReadAloud,
    speakingId,
    toggleSpeak,
    stop: stopSpeaking,
  } = useReadAloud();

  const handleVoiceTranscript = useCallback((transcript: string) => {
    setComposerText((prev) => (prev ? `${prev} ${transcript}` : transcript));
  }, []);

  const {
    isSupported: voiceSupported,
    isListening,
    voiceError,
    toggleListening,
    stopListening,
  } = useVoiceInput(handleVoiceTranscript);

  // Keep latest message visible on mobile screens
  useEffect(() => {
    bottomRef.current?.scrollIntoView({behavior: 'smooth', block: 'end'});
  }, [messages, isLoading, step]);

  // Reset conversation cleanly for a brand-new lesson plan
  const handleNewLesson = useCallback(() => {
    stopSpeaking();
    stopListening();
    setStep('classLevel');
    setLessonInput({});
    setLatestPlanText('');
    setLatestPlanLogId(null);
    setLastFailedAction(null);
    setComposerText('');
    setIsLoading(false);
    setMessages(createInitialMessages());
  }, [stopListening, stopSpeaking]);

  // Trigger Gemini plan generation on the server
  const generateLessonPlan = useCallback(async (completedInput: LessonInput) => {
    setStep('generating');
    setIsLoading(true);
    setLastFailedAction(null);

    try {
      const planText = await requestLessonPlan(completedInput);
      const logId = createPlanLogEntry(
        completedInput.classLevel ?? 'Unknown',
        completedInput.subject ?? 'Unknown',
      );
      setLatestPlanText(planText);
      setLatestPlanLogId(logId);
      setStep('complete');
      setMessages((prev) => [
        ...prev,
        makeMessage('assistant', planText, {
          isPlan: true,
          planLogId: logId,
          planMeta: completedInput,
        }),
      ]);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not create the lesson plan. Please try again.';
      setStep('complete');
      setLastFailedAction(() => () => {
        void generateLessonPlan(completedInput);
      });
      setMessages((prev) => [
        ...prev,
        makeMessage('assistant', msg, {isError: true}),
      ]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Handle post-plan edit quick-reply buttons
  const handleEditAction = useCallback(
    async (action: EditAction) => {
      if (!latestPlanText || isLoading) return;

      stopSpeaking();
      setIsLoading(true);
      setLastFailedAction(null);

      // Log edit button usage anonymously against the current lesson plan entry
      if (latestPlanLogId) {
        recordEditButtonUsage(latestPlanLogId, action);
      }

      setMessages((prev) => [...prev, makeMessage('teacher', action)]);

      try {
        const revised = await requestPlanEdit(action, latestPlanText, lessonInput);
        setLatestPlanText(revised);
        setMessages((prev) => [
          ...prev,
          makeMessage('assistant', revised, {
            isPlan: true,
            planMeta: lessonInput,
            editLabel: action,
          }),
        ]);
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Could not update the lesson plan. Please try again.';
        setLastFailedAction(() => () => {
          void handleEditAction(action);
        });
        setMessages((prev) => [
          ...prev,
          makeMessage('assistant', msg, {isError: true}),
        ]);
      } finally {
        setIsLoading(false);
      }
    },
    [isLoading, latestPlanLogId, latestPlanText, lessonInput, stopSpeaking],
  );

  // Advance guided conversation one question at a time when teacher taps a quick-reply
  const handleQuickReplySelect = (value: string, label: string) => {
    if (isLoading) return;

    if (step === 'classLevel') {
      const nextInput: LessonInput = {...lessonInput, classLevel: value as ClassLevel};
      setLessonInput(nextInput);
      setStep('subject');
      setMessages((prev) => [
        ...prev,
        makeMessage('teacher', label),
        makeMessage('assistant', `Great, ${label}. Which subject are you teaching?`),
      ]);
      return;
    }

    if (step === 'subject') {
      const nextInput: LessonInput = {...lessonInput, subject: value as Subject};
      setLessonInput(nextInput);
      setStep('topic');
      setMessages((prev) => [
        ...prev,
        makeMessage('teacher', label),
        makeMessage(
          'assistant',
          `What is the lesson topic for ${lessonInput.classLevel} ${label}?\n\nType the topic below${voiceSupported ? ' or tap the microphone button to speak it' : ''}. Please do not enter pupils' names.`,
        ),
      ]);
      return;
    }

    if (step === 'lessonLength') {
      const nextInput: LessonInput = {
        ...lessonInput,
        lessonLength: value as LessonLength,
      };
      setLessonInput(nextInput);
      setStep('classSize');
      setMessages((prev) => [
        ...prev,
        makeMessage('teacher', label),
        makeMessage(
          'assistant',
          'Now a few quick questions about your classroom.\n\nHow many pupils are in the class?',
        ),
      ]);
      return;
    }

    if (step === 'classSize') {
      const nextInput: LessonInput = {...lessonInput, classSize: value as ClassSize};
      setLessonInput(nextInput);
      setStep('materials');
      setMessages((prev) => [
        ...prev,
        makeMessage('teacher', label),
        makeMessage('assistant', 'What materials do you have available for this lesson?'),
      ]);
      return;
    }

    if (step === 'materials') {
      const nextInput: LessonInput = {
        ...lessonInput,
        materials: value as MaterialsOption,
      };
      setLessonInput(nextInput);
      setStep('isMultiGrade');
      setMessages((prev) => [
        ...prev,
        makeMessage('teacher', label),
        makeMessage(
          'assistant',
          'Is this a multi-grade class (more than one grade in the same room)?',
        ),
      ]);
      return;
    }

    if (step === 'isMultiGrade') {
      const isMulti = value === 'yes';
      const completedInput: LessonInput = {...lessonInput, isMultiGrade: isMulti};
      setLessonInput(completedInput);
      setMessages((prev) => [...prev, makeMessage('teacher', label)]);
      void generateLessonPlan(completedInput);
      return;
    }

    if (step === 'complete') {
      if (value === '__NEW_LESSON__') {
        handleNewLesson();
        return;
      }
      if (EDIT_ACTIONS.includes(value as EditAction)) {
        void handleEditAction(value as EditAction);
      }
    }
  };

  // Handle typed or spoken text submission from bottom composer
  const handleComposerSubmit = async () => {
    const text = composerText.trim();
    if (!text || isLoading) return;

    stopListening();
    setComposerText('');

    if (step === 'topic') {
      const nextInput: LessonInput = {...lessonInput, topic: text};
      setLessonInput(nextInput);
      setStep('lessonLength');
      setMessages((prev) => [
        ...prev,
        makeMessage('teacher', text),
        makeMessage('assistant', 'How long is the lesson?'),
      ]);
      return;
    }

    if (step === 'classLevel') {
      const match = CLASS_OPTIONS.find(
        (c) => c.toLowerCase() === text.toLowerCase(),
      );
      if (match) {
        handleQuickReplySelect(match, match);
        return;
      }
    }

    if (step === 'subject') {
      const match = SUBJECT_OPTIONS.find(
        (s) => s.toLowerCase() === text.toLowerCase(),
      );
      if (match) {
        handleQuickReplySelect(match, match);
        return;
      }
    }

    setMessages((prev) => [...prev, makeMessage('teacher', text)]);
    setIsLoading(true);
    setLastFailedAction(null);

    try {
      const reply = await requestFollowUpChat(text, latestPlanText || undefined);
      setMessages((prev) => [...prev, makeMessage('assistant', reply)]);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not send your message. Please try again.';
      setMessages((prev) => [...prev, makeMessage('assistant', msg, {isError: true})]);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Save as PDF using print-friendly dedicated plan sheet with Ticha logo
  const handlePrintPlan = (text: string, meta?: LessonInput) => {
    setPrintTarget({text, meta});
    setTimeout(() => {
      window.print();
    }, 60);
  };

  // Save anonymous evaluation feedback into localStorage
  const handleSaveFeedback = (
    logId: string,
    rating: number,
    ticks: FeedbackTick[],
    comment: string,
  ) => {
    updatePlanRating(logId, rating, ticks, comment);
  };

  // Build quick-reply buttons for the active conversation step
  const getQuickReplies = (): {caption?: string; options: QuickReplyOption[]} => {
    if (isLoading) return {options: []};

    switch (step) {
      case 'classLevel':
        return {
          caption: 'Tap your class:',
          options: CLASS_OPTIONS.map((c) => ({label: c, value: c})),
        };
      case 'subject':
        return {
          caption: 'Tap the subject:',
          options: SUBJECT_OPTIONS.map((s) => ({label: s, value: s})),
        };
      case 'lessonLength':
        return {
          caption: 'Tap lesson length:',
          options: LENGTH_OPTIONS.map((l) => ({label: l, value: l})),
        };
      case 'classSize':
        return {
          caption: 'Tap number of pupils:',
          options: CLASS_SIZE_OPTIONS.map((sz) => ({label: sz, value: sz})),
        };
      case 'materials':
        return {
          caption: 'Tap available materials:',
          options: MATERIALS_OPTIONS.map((m) => ({label: m, value: m})),
        };
      case 'isMultiGrade':
        return {
          caption: 'Tap one option:',
          options: [
            {label: 'No (single grade)', value: 'no'},
            {label: 'Yes (multi-grade)', value: 'yes'},
          ],
        };
      case 'complete':
        return {
          caption: latestPlanText ? 'Adjust this draft or start fresh:' : undefined,
          options: [
            ...(latestPlanText
              ? EDIT_ACTIONS.map((action) => ({label: action, value: action}))
              : []),
            {label: 'New lesson', value: '__NEW_LESSON__', primary: true},
          ],
        };
      default:
        return {options: []};
    }
  };

  const quickReplyConfig = getQuickReplies();

  const composerPlaceholder =
    step === 'topic'
      ? 'Type your lesson topic (e.g. Adding fractions)...'
      : step === 'complete'
        ? 'Ask to adjust this plan...'
        : 'Tap a button above or type a message...';

  // Render hidden /admin route directly
  if (pathname === '/admin' || pathname === '/admin/') {
    return <AdminPage onBackToApp={() => navigateTo('/')} />;
  }

  return (
    <>
      <div className="no-print h-[100dvh] flex flex-col bg-[#F4F8F5] text-[#12332B]">
        <ChatHeader
          onNewLesson={handleNewLesson}
          onOpenAbout={() => setAboutOpen(true)}
          disabled={isLoading}
        />

        <OfflineIndicator />

        <div className="flex-1 min-h-0 w-full max-w-6xl mx-auto flex lg:my-4 lg:rounded-2xl lg:overflow-hidden lg:shadow-md lg:border lg:border-[#D8E6DF]">
          <DesktopSidebar
            lessonInput={lessonInput}
            onNewLesson={handleNewLesson}
            onOpenAbout={() => setAboutOpen(true)}
            disabled={isLoading}
          />

          {/* Main WhatsApp-style chat column */}
          <main className="flex-1 min-w-0 flex flex-col chat-canvas-bg">
            <div
              className="flex-1 overflow-y-auto px-3 sm:px-5 py-4 space-y-3"
              aria-live="polite"
            >
              {/* Welcome brand card displaying the full Ticha logo, tagline, and KYIC notice */}
              <section
                aria-label="Welcome to Ticha"
                className="bg-white border border-[#D8E6DF] rounded-2xl px-5 py-4 shadow-xs text-center"
              >
                <div className="flex justify-center">
                  <TichaWordmark size="lg" />
                </div>
                <p className="mt-2 text-sm sm:text-base font-medium text-[#12332B]">
                  Lesson plans that know your classroom
                </p>
                <p className="mt-1 text-xs text-[#526B63]">
                  Prototype for teacher testing · KYIC · Do not enter pupils&apos; names
                </p>
              </section>

              {messages.map((msg) => (
                <React.Fragment key={msg.id}>
                  <ChatBubble
                    message={msg}
                    canReadAloud={canReadAloud}
                    isSpeaking={speakingId === msg.id}
                    onToggleReadAloud={toggleSpeak}
                    onPrintPlan={handlePrintPlan}
                    onRetry={msg.isError && lastFailedAction ? lastFailedAction : undefined}
                  />

                  {/* Anonymous 1-5 star evaluation card directly after each newly generated plan */}
                  {msg.isPlan && msg.planLogId && (
                    <RatingCard
                      logId={msg.planLogId}
                      onSaveFeedback={handleSaveFeedback}
                    />
                  )}
                </React.Fragment>
              ))}

              {/* Lightweight generating indicator with Ticha α avatar */}
              {isLoading && (
                <div
                  className="flex items-start gap-2 justify-start"
                  role="status"
                  aria-live="polite"
                >
                  <div
                    className="w-8 h-8 shrink-0 mt-0.5 flex items-center justify-center"
                    aria-hidden="true"
                  >
                    <TichaBubbleIcon className="w-7 h-7" />
                  </div>
                  <div className="bg-white border border-[#D8E6DF] rounded-2xl rounded-tl-sm px-4 py-3 text-sm text-[#526B63] shadow-xs">
                    Drafting your lesson plan...
                  </div>
                </div>
              )}

              {/* Contextual tap buttons */}
              <QuickReplyBar
                caption={quickReplyConfig.caption}
                options={quickReplyConfig.options}
                onSelect={handleQuickReplySelect}
                disabled={isLoading}
              />

              <div ref={bottomRef} />
            </div>

            <ChatComposer
              value={composerText}
              onChange={setComposerText}
              onSubmit={() => {
                void handleComposerSubmit();
              }}
              placeholder={composerPlaceholder}
              disabled={isLoading}
              voiceSupported={voiceSupported}
              isListening={isListening}
              voiceError={voiceError}
              onToggleVoice={toggleListening}
              highlightVoice={step === 'topic'}
            />
          </main>
        </div>

        <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
      </div>

      {/* Print-only clean PDF layout with Ticha logo */}
      <PrintablePlan planText={printTarget.text} planMeta={printTarget.meta} />
    </>
  );
}
