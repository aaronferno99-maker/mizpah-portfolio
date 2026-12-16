import { useState } from 'react';
import { Award, CheckCircle2, Sparkles, Target, X } from 'lucide-react';

const DIAGNOSTIC_QUESTIONS = [
  {
    id: 'diag-1',
    subject: 'Teaching & Research Aptitude',
    marks: 15,
    prompt: 'Which research design investigates cause-and-effect relationships after the event has already occurred without manipulating variables?',
    options: ['Ex-Post Facto Research', 'True Experimental Design', 'Action Research', 'Ethnographic Observation'],
    correctIndex: 0,
  },
  {
    id: 'diag-2',
    subject: 'Teaching & Research Aptitude',
    marks: 10,
    prompt: 'In Bloom’s Revised Taxonomy, which cognitive level sits immediately above "Analyzing"?',
    options: ['Applying', 'Evaluating', 'Understanding', 'Remembering'],
    correctIndex: 1,
  },
  {
    id: 'diag-3',
    subject: 'Communication & ICT',
    marks: 15,
    prompt: 'Which national digital initiative provides a unified portal for Indian higher-education e-content and MOOCs?',
    options: ['SWAYAM', 'NICNET', 'ERNET', 'DELNET'],
    correctIndex: 0,
  },
  {
    id: 'diag-4',
    subject: 'Communication & ICT',
    marks: 10,
    prompt: 'Semantic noise in classroom communication primarily arises from:',
    options: ['Physical loudspeaker distortion', 'Ambiguous terminology or jargon', 'Poor classroom lighting', 'Late arrival of students'],
    correctIndex: 1,
  },
  {
    id: 'diag-5',
    subject: 'Literary Theory & Postcolonialism',
    marks: 15,
    prompt: 'Who introduced the concept of "Strategic Essentialism" in postcolonial feminist critique?',
    options: ['Homi K. Bhabha', 'Gayatri Chakravorty Spivak', 'Edward Said', 'Frantz Fanon'],
    correctIndex: 1,
  },
  {
    id: 'diag-6',
    subject: 'Literary Theory & Postcolonialism',
    marks: 10,
    prompt: 'Homi K. Bhabha’s "Third Space" refers to:',
    options: [
      'A purely pre-colonial archive',
      'The ambivalent hybrid zone of cultural enunciation',
      'Colonial administrative architecture',
      'Classical Aristotelian unities',
    ],
    correctIndex: 1,
  },
  {
    id: 'diag-7',
    subject: 'Regional & Indian Writing in English',
    marks: 15,
    prompt: 'Which Tamil writer is celebrated for Karisal (black-soil) regional realism in works such as "Karisal"?',
    options: ['Ponneelan', 'R.K. Narayan', 'Mulk Raj Anand', 'Raja Rao'],
    correctIndex: 0,
  },
  {
    id: 'diag-8',
    subject: 'Regional & Indian Writing in English',
    marks: 10,
    prompt: 'A. Madhaviah’s "Padmavati Charitram" (1898) is a landmark in:',
    options: ['Early Tamil social reform fiction', 'Post-independence Urdu poetry', 'Victorian gothic drama', 'Modernist Marathi theatre'],
    correctIndex: 0,
  },
  {
    id: 'diag-9',
    subject: 'ELT & Pronunciation Pedagogy',
    marks: 15,
    prompt: 'In World Englishes pronunciation pedagogy, "intelligibility" primarily prioritizes:',
    options: [
      'Strict imitation of Received Pronunciation (RP)',
      'Mutual understanding among speakers across linguistic backgrounds',
      'Eliminating all regional lexical items',
      'Memorizing archaic spelling rules',
    ],
    correctIndex: 1,
  },
  {
    id: 'diag-10',
    subject: 'ELT & Pronunciation Pedagogy',
    marks: 10,
    prompt: 'Which approach integrates Task-Based Language Teaching (TBLT) with authentic communicative outcomes?',
    options: ['Grammar-Translation Method', 'Communicative Language Teaching', 'Audio-Lingual Drill Method', 'Silent Way'],
    correctIndex: 1,
  },
  {
    id: 'diag-11',
    subject: 'British & World Literature',
    marks: 15,
    prompt: 'T.S. Eliot’s "The Waste Land" (1922) draws its structural myth and fertility symbolism heavily from:',
    options: ['Jessie L. Weston’s From Ritual to Romance', 'Matthew Arnold’s Culture and Anarchy', 'Samuel Johnson’s Lives of the Poets', 'John Dryden’s Essay of Dramatick Poesie'],
    correctIndex: 0,
  },
  {
    id: 'diag-12',
    subject: 'British & World Literature',
    marks: 10,
    prompt: 'Gabriel García Márquez’s "One Hundred Years of Solitude" is a canonical example of:',
    options: ['Magical Realism', 'Kitchen Sink Realism', 'Neoclassicism', 'Victorian Melodrama'],
    correctIndex: 0,
  },
];

export default function DiagnosticPreTestModal({ open, onClose, onCompletePreTest }) {
  const [answers, setAnswers] = useState({});
  const [submittedResult, setSubmittedResult] = useState(null);

  if (!open) return null;

  const totalMarks = DIAGNOSTIC_QUESTIONS.reduce((sum, q) => sum + q.marks, 0); // 150 marks

  const handleSubmit = (e) => {
    e.preventDefault();
    let earnedMarks = 0;
    const bySubject = {};

    DIAGNOSTIC_QUESTIONS.forEach((q) => {
      if (!bySubject[q.subject]) {
        bySubject[q.subject] = { earned: 0, total: 0 };
      }
      bySubject[q.subject].total += q.marks;
      if (answers[q.id] === q.correctIndex) {
        earnedMarks += q.marks;
        bySubject[q.subject].earned += q.marks;
      }
    });

    const subjectScores = {};
    const weakSubjects = [];
    const strongSubjects = [];

    Object.entries(bySubject).forEach(([subj, stats]) => {
      const pct = Math.round((stats.earned / stats.total) * 100);
      subjectScores[subj] = pct;
      if (pct < 65) weakSubjects.push({ name: subj, pct });
      else strongSubjects.push({ name: subj, pct });
    });

    const pctTotal = Math.round((earnedMarks / totalMarks) * 100);
    const result = {
      dateIso: new Date().toISOString().slice(0, 10),
      scoreOutOf150: earnedMarks,
      totalMarks,
      pct: pctTotal,
      subjectScores,
      weakSubjects: weakSubjects.sort((a, b) => a.pct - b.pct),
      strongSubjects: strongSubjects.sort((a, b) => b.pct - a.pct),
    };

    setSubmittedResult(result);
    onCompletePreTest(result);
  };

  const answeredCount = Object.keys(answers).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pretest-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-indigo-950/60 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[90dvh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-violet-200 bg-[#fdf9f6] p-5 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-3 border-b border-violet-100 pb-4">
          <div>
            <p className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-violet-700">
              150-Mark Diagnostic Baseline • Paper 1 &amp; Paper 2
            </p>
            <h2 id="pretest-modal-title" className="mt-1 text-xl font-extrabold text-indigo-950 sm:text-2xl">
              Learner Level Diagnostic Pre-Test (150 Marks)
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Identifies your weak subjects and upper-hand subjects, then tracks your growth through June 2027.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close diagnostic pre-test"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-indigo-950 shadow-sm hover:bg-violet-100 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {submittedResult ? (
          <div className="mt-5 space-y-5">
            <div className="clay-banner p-5 text-center">
              <Award className="mx-auto h-10 w-10 text-amber-600" aria-hidden="true" />
              <p className="mt-2 font-mono text-xs font-extrabold uppercase text-violet-800">
                Diagnostic Baseline Recorded
              </p>
              <p className="mt-1 text-3xl font-black text-indigo-950">
                {submittedResult.scoreOutOf150} / {submittedResult.totalMarks} Marks ({submittedResult.pct}%)
              </p>
              <p className="mt-1 text-xs text-slate-700">
                Your 6-month tracker (Jan 2027 – June 2027) is now anchored to this baseline.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
                <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-rose-800">
                  <Target className="h-4 w-4" aria-hidden="true" />
                  Needs Focus (Weak Subjects)
                </p>
                {submittedResult.weakSubjects.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-600">No weak subjects below 65%!</p>
                ) : (
                  <ul className="mt-2 space-y-1.5 text-xs font-bold text-rose-950">
                    {submittedResult.weakSubjects.map((s) => (
                      <li key={s.name} className="flex justify-between">
                        <span>{s.name}</span>
                        <span>{s.pct}%</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-emerald-800">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Upper-Hand Subjects
                </p>
                {submittedResult.strongSubjects.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-600">Keep practicing to build upper-hand mastery!</p>
                ) : (
                  <ul className="mt-2 space-y-1.5 text-xs font-bold text-emerald-950">
                    {submittedResult.strongSubjects.map((s) => (
                      <li key={s.name} className="flex justify-between">
                        <span>{s.name}</span>
                        <span>{s.pct}%</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="clay-pill-purple px-6 py-2.5 text-xs font-extrabold cursor-pointer"
              >
                View 6-Month Progress Tracker
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {DIAGNOSTIC_QUESTIONS.map((q, idx) => (
              <div key={q.id} className="rounded-2xl border border-violet-200 bg-white p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[10px] font-extrabold text-violet-900">
                    Q{idx + 1} • {q.subject}
                  </span>
                  <span className="font-mono text-[11px] font-bold text-amber-800">
                    {q.marks} Marks
                  </span>
                </div>
                <p className="text-sm font-bold text-indigo-950">{q.prompt}</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {q.options.map((opt, oIdx) => {
                    const checked = answers[q.id] === oIdx;
                    return (
                      <label
                        key={oIdx}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer transition ${
                          checked
                            ? 'border-violet-600 bg-violet-50 text-indigo-950'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name={q.id}
                          checked={checked}
                          onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                          className="text-violet-700"
                        />
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <span className="text-xs font-bold text-slate-600">
                Answered {answeredCount} of {DIAGNOSTIC_QUESTIONS.length} diagnostic items (Total: {totalMarks} Marks)
              </span>
              <button
                type="submit"
                className="clay-pill-purple inline-flex items-center gap-1.5 px-6 py-2.5 text-xs font-extrabold cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>Submit 150-Mark Pre-Test</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
