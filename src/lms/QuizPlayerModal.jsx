import { useEffect, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  ExternalLink,
  ListOrdered,
  Lock,
  Sparkles,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import { extractYouTubeEmbedUrl } from './lmsData';
import { playSuccessChord, playTone } from './soundEffects';

function formatSeconds(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function parseMatchListsFromPrompt(prompt = '', listI = [], listII = []) {
  if (listI?.length > 0 || listII?.length > 0) {
    return { cleanPrompt: prompt, itemsI: listI || [], itemsII: listII || [] };
  }
  const match = String(prompt).match(
    /([\s\S]*?)\bList\s*I\s*:\s*([\s\S]*?)\s*\bList\s*II\s*:\s*([\s\S]*)/i
  );
  if (!match) {
    return { cleanPrompt: prompt, itemsI: [], itemsII: [] };
  }
  const splitItems = (raw) =>
    raw
      .split(/\s*·\s*|\s*;\s*|\n+/)
      .map((s) => s.trim())
      .filter(Boolean);
  return {
    cleanPrompt: match[1].trim() || 'Match List I with List II:',
    itemsI: splitItems(match[2]),
    itemsII: splitItems(match[3]),
  };
}

function QuestionStructuredBody({ q, matchData }) {
  const type = q.questionType || 'Direct';
  const itemsI = matchData?.itemsI || q.listI || [];
  const itemsII = matchData?.itemsII || q.listII || [];
  const hasMatchLists = itemsI.length > 0 || itemsII.length > 0;
  const maxRows = Math.max(itemsI.length, itemsII.length);

  return (
    <div className="mt-2.5 space-y-2.5">
      {type === 'Assertion & Reason' && (q.assertion || q.reason) && (
        <div className="grid gap-2 rounded-xl bg-violet-50/90 p-3 text-xs text-indigo-950 border border-violet-100">
          {q.assertion && (
            <p>
              <span className="font-extrabold text-violet-900">Assertion (A): </span>
              {q.assertion}
            </p>
          )}
          {q.reason && (
            <p>
              <span className="font-extrabold text-violet-900">Reason (R): </span>
              {q.reason}
            </p>
          )}
        </div>
      )}

      {type === 'Statement Type' && (q.statement1 || q.statement2) && (
        <div className="grid gap-2 rounded-xl bg-sky-50/90 p-3 text-xs text-indigo-950 border border-sky-100">
          {q.statement1 && (
            <p>
              <span className="font-extrabold text-sky-900">Statement I: </span>
              {q.statement1}
            </p>
          )}
          {q.statement2 && (
            <p>
              <span className="font-extrabold text-sky-900">Statement II: </span>
              {q.statement2}
            </p>
          )}
        </div>
      )}

      {(type === 'Match the Following' || hasMatchLists) && hasMatchLists && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-xs text-indigo-950">
          <div className="grid grid-cols-2 gap-3 border-b border-amber-200/80 pb-1.5 font-extrabold uppercase tracking-wider text-amber-900">
            <span>List I</span>
            <span className="border-s border-amber-200/80 ps-3">List II</span>
          </div>
          <div className="mt-1.5 divide-y divide-amber-200/60">
            {Array.from({ length: maxRows }).map((_, idx) => (
              <div key={idx} className="grid grid-cols-2 gap-3 py-1.5 font-medium">
                <div className="text-start">{itemsI[idx] || ''}</div>
                <div className="border-s border-amber-200/80 ps-3 text-start">
                  {itemsII[idx] || ''}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {(type === 'Chronological Order' || type === 'Ascending / Descending Order') &&
        q.sequenceItems?.length > 0 && (
          <div className="rounded-xl bg-violet-50/80 p-3 text-xs text-indigo-950 border border-violet-100">
            {q.orderDirection && (
              <p className="mb-1.5 flex items-center gap-1 font-extrabold uppercase tracking-wider text-violet-800">
                <ListOrdered className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{q.orderDirection}</span>
              </p>
            )}
            <ul className="space-y-1 font-medium" role="list">
              {q.sequenceItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        )}
    </div>
  );
}

export default function QuizPlayerModal({
  item,
  previousResult,
  isInstructor,
  onClose,
  onCompleteItem,
  onJumpToFlashcards,
}) {
  const dialogRef = useRef(null);
  const explanationRef = useRef(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [reviewMode, setReviewMode] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const isScheduledFuture =
    !isInstructor && item?.releaseAt && new Date(item.releaseAt).getTime() > Date.now();
  const isBlocked = !isInstructor && (item?.isLocked || isScheduledFuture);

  useEffect(() => {
    setAnswers(previousResult?.answers || {});
    setResult(previousResult || null);
    setReviewMode(Boolean(previousResult));
    if (item?.type === 'quiz') {
      setSecondsLeft((item.timerMinutes || 10) * 60);
    }
  }, [item, previousResult]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (item && !dialog.open) dialog.showModal();
    else if (!item && dialog.open) dialog.close();
  }, [item]);

  useEffect(() => {
    if (!item || item.type !== 'quiz' || result || isBlocked) return undefined;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          const qs = item.questions || [];
          const correctCount = qs.reduce(
            (acc, q, idx) => (answers[idx] === q.correctIndex ? acc + 1 : acc),
            0
          );
          const pct = qs.length ? Math.round((correctCount / qs.length) * 100) : 100;
          const nextRes = { correctCount, total: qs.length, pct, answers, timedOut: true };
          setResult(nextRes);
          setReviewMode(true);
          onCompleteItem(item, pct, answers);
          return 0;
        }
        if (prev === 61) playTone({ freq: 640, duration: 0.12 });
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [answers, isBlocked, item, onCompleteItem, result]);

  if (!item) {
    return <dialog ref={dialogRef} className="clay-dialog" />;
  }

  const embedUrl = item.type === 'video' ? extractYouTubeEmbedUrl(item.videoUrl) : null;
  const questions = item.questions || [];

  const handleSubmitQuiz = (event) => {
    event.preventDefault();
    const correctCount = questions.reduce(
      (acc, q, idx) => (answers[idx] === q.correctIndex ? acc + 1 : acc),
      0
    );
    const pct = questions.length ? Math.round((correctCount / questions.length) * 100) : 100;
    playSuccessChord();
    const nextRes = { correctCount, total: questions.length, pct, answers };
    setResult(nextRes);
    setReviewMode(true);
    onCompleteItem(item, pct, answers);
    setTimeout(() => {
      explanationRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  const handleRetake = () => {
    setAnswers({});
    setResult(null);
    setReviewMode(false);
    setSecondsLeft((item.timerMinutes || 10) * 60);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="player-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="clay-dialog max-w-3xl!"
    >
      <div className="p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-block rounded-full bg-violet-100 px-3 py-0.5 text-xs font-extrabold uppercase tracking-wider text-violet-800">
                {item.paper || 'Paper 2'} • {item.type}
              </span>
              {item.subject && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                  {item.subject}
                </span>
              )}
            </div>
            <h2 id="player-dialog-title" className="mt-2 text-2xl font-extrabold text-indigo-950">
              {item.title}
            </h2>
            <p className="mt-1 text-sm text-slate-600">{item.description}</p>
          </div>

          <div className="flex items-center gap-2">
            {item.type === 'quiz' && !result && !isBlocked && (
              <div
                aria-live="off"
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 font-mono text-sm font-extrabold shadow-sm ${
                  secondsLeft <= 60
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-violet-100 text-violet-900'
                }`}
              >
                <Clock className="h-4 w-4" aria-hidden="true" />
                <span>{formatSeconds(secondsLeft)}</span>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close viewer"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-indigo-950 shadow-sm hover:bg-violet-100 cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scheduled / Locked Quiz Gate */}
        {item.type === 'quiz' && isBlocked && (
          <div className="clay-card-peach mt-6 p-6 text-center space-y-3">
            <Lock className="mx-auto h-10 w-10 text-rose-700" aria-hidden="true" />
            <h3 className="text-lg font-extrabold text-indigo-950">
              {item.isLocked ? 'Quiz Temporarily Locked by Professor' : 'Quiz Scheduled for Upcoming Release'}
            </h3>
            {item.releaseAt && (
              <p className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-bold text-rose-800 shadow-sm">
                <CalendarClock className="h-4 w-4" aria-hidden="true" />
                Releases on {new Date(item.releaseAt).toLocaleString()}
              </p>
            )}
            <p className="text-xs text-slate-700">
              Use Flashcards &amp; Flipbooks to revise keywords before the test opens.
            </p>
          </div>
        )}

        {/* Active Quiz + End-of-Quiz Explanations */}
        {item.type === 'quiz' && !isBlocked && (
          <div className="mt-6">
            {result && (
              <div className="clay-card-lavender mb-6 p-5 text-center space-y-2.5">
                <Award className="mx-auto h-9 w-9 text-violet-700" aria-hidden="true" />
                <h3 className="text-xl font-extrabold text-indigo-950">
                  {result.timedOut ? 'Time Up — ' : ''}Score: {result.pct}% (
                  {result.correctCount} / {result.total})
                </h3>
                <p className="text-xs font-medium text-slate-700">
                  Scroll to the <strong>End-of-Quiz Detailed Explanations</strong> section below to
                  review every question, answer key, and exam keywords.
                </p>
                <div className="flex flex-wrap justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleRetake}
                    className="rounded-full bg-white px-4 py-2 text-xs font-extrabold text-violet-800 shadow-sm hover:bg-violet-50 cursor-pointer"
                  >
                    Retake Timed Quiz
                  </button>
                  {onJumpToFlashcards && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onJumpToFlashcards();
                      }}
                      className="clay-pill-purple inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold cursor-pointer"
                    >
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      Revise Keyword Flashcards
                    </button>
                  )}
                </div>
              </div>
            )}

            <form onSubmit={handleSubmitQuiz} className="space-y-4">
              {questions.map((q, qIdx) => {
                const chosen = answers[qIdx];
                const isCorrect = chosen === q.correctIndex;
                return (
                  <fieldset
                    key={q.id}
                    className={`rounded-2xl p-4 shadow-sm border ${
                      reviewMode
                        ? isCorrect
                          ? 'bg-emerald-50/70 border-emerald-200'
                          : 'bg-rose-50/70 border-rose-200'
                        : 'bg-white border-violet-100'
                    }`}
                  >
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-extrabold text-violet-800">
                        {q.questionType || 'Direct'}
                      </span>
                      {reviewMode && (
                        <span
                          className={`text-xs font-extrabold ${
                            isCorrect ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {isCorrect ? '✓ Correct' : '✕ Incorrect'}
                        </span>
                      )}
                    </div>

                    {(() => {
                      const matchData = parseMatchListsFromPrompt(q.prompt, q.listI, q.listII);
                      return (
                        <>
                          <legend className="text-sm font-bold text-indigo-950">
                            {qIdx + 1}. {matchData.cleanPrompt}
                          </legend>
                          <QuestionStructuredBody q={q} matchData={matchData} />
                        </>
                      );
                    })()}

                    <div className="mt-3 space-y-2">
                      {q.options.map((opt, optIdx) => {
                        const isRightOption = optIdx === q.correctIndex;
                        const isPicked = chosen === optIdx;
                        return (
                          <label
                            key={optIdx}
                            className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm ${
                              reviewMode && isRightOption
                                ? 'bg-emerald-100/90 font-bold text-emerald-950'
                                : reviewMode && isPicked && !isRightOption
                                ? 'bg-rose-100/90 text-rose-950'
                                : 'text-slate-800 hover:bg-violet-50'
                            }`}
                          >
                            <span className="flex items-center gap-3">
                              <input
                                type="radio"
                                name={`quiz-q-${qIdx}`}
                                required={!reviewMode}
                                disabled={reviewMode}
                                checked={isPicked}
                                onChange={() =>
                                  setAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
                                }
                                className="h-4 w-4 accent-violet-600"
                              />
                              <span>
                                <strong>{String.fromCharCode(65 + optIdx)})</strong> {opt}
                              </span>
                            </span>
                            {reviewMode && isRightOption && (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                            )}
                            {reviewMode && isPicked && !isRightOption && (
                              <XCircle className="h-4 w-4 shrink-0 text-rose-700" />
                            )}
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                );
              })}

              {!reviewMode && (
                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-full bg-white px-5 py-2.5 text-sm font-bold text-slate-700 shadow-sm cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="clay-pill-purple px-6 py-2.5 text-sm font-extrabold cursor-pointer"
                  >
                    Submit &amp; View End-of-Quiz Explanations
                  </button>
                </div>
              )}
            </form>

            {/* Dedicated End-of-Quiz Explanations Section */}
            {reviewMode && (
              <section
                ref={explanationRef}
                aria-labelledby="end-quiz-explanations-heading"
                className="clay-card-butter mt-7 p-5 sm:p-6"
              >
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-amber-700" aria-hidden="true" />
                  <h3
                    id="end-quiz-explanations-heading"
                    className="text-base font-extrabold text-indigo-950"
                  >
                    End-of-Quiz Explanations &amp; Revision Answer Key
                  </h3>
                </div>
                <p className="mt-1 text-xs text-slate-700">
                  Complete explanation and exam keywords for every question in this test.
                </p>

                <ol className="mt-4 space-y-3" role="list">
                  {questions.map((q, qIdx) => {
                    const correctLetter = String.fromCharCode(65 + (q.correctIndex || 0));
                    const correctText = q.options[q.correctIndex] || '';
                    return (
                      <li
                        key={q.id}
                        className="rounded-2xl bg-white/95 p-4 text-xs text-indigo-950 shadow-sm"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-extrabold text-violet-900">
                            Q{qIdx + 1} • {q.questionType || 'Direct'}
                          </span>
                          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-extrabold text-emerald-800">
                            Correct: {correctLetter}) {correctText}
                          </span>
                        </div>
                        <p className="mt-2 leading-relaxed text-slate-700">
                          <strong>Explanation:</strong>{' '}
                          {q.explanation || 'Review the primary work, theorist, and publication year.'}
                        </p>
                        {q.keywords?.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {q.keywords.map((kw) => (
                              <span
                                key={kw}
                                className="rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-bold text-violet-900"
                              >
                                {kw}
                              </span>
                            ))}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </section>
            )}
          </div>
        )}

        {/* YouTube / Local Video Lecture Player */}
        {item.type === 'video' && (
          <div className="mt-6 space-y-4">
            {item.previewUrl ? (
              <video
                src={item.previewUrl}
                controls
                className="aspect-video w-full rounded-2xl bg-black shadow-lg"
              />
            ) : embedUrl ? (
              <iframe
                src={embedUrl}
                title={item.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="aspect-video w-full rounded-2xl border-0 shadow-lg"
              />
            ) : (
              <div className="clay-card-sky flex flex-col items-center gap-3 p-8 text-center">
                <Video className="h-10 w-10 text-blue-600" aria-hidden="true" />
                <p className="text-sm font-bold text-indigo-950">
                  YouTube Lecture ({item.duration})
                </p>
                {item.videoUrl && (
                  <a
                    href={item.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="clay-pill-purple inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold no-underline"
                  >
                    <span>Open on YouTube</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  onCompleteItem(item, null);
                  onClose();
                }}
                className="clay-pill-purple inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>Mark Lecture Completed</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
