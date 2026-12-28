import { uploadStudyFile } from './studyFiles';
import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  Clock,
  FileSpreadsheet,
  FileText,
  Plus,
  Presentation,
  Trash2,
  UploadCloud,
  Video,
  X,
} from 'lucide-react';
import { PAPERS, getPaper, getUnit, placementFields } from './syllabus';
import FlipbookViewer, { PAGE_EFFECTS } from './FlipbookViewer';
import { CORE_TOPICS, LIT_TOPICS, MIXED_TOPIC, PAPER1_TOPICS, foldersOf, quizFields } from './quizTopics';
import { usePdfPages } from './pdfPages';
import {
  QUESTION_TYPES,
  downloadQuizExcelTemplate,
  downloadQuizWordTemplate,
  parseQuizFile,
} from './quizImportParser';

const UPLOAD_TYPES = [
  { id: 'quiz', label: 'Quiz (6 Formats)', icon: Plus },
  { id: 'import', label: 'Excel / Word Quiz', icon: FileSpreadsheet },
  { id: 'video', label: 'YouTube Video', icon: Video },
  { id: 'material', label: 'PDF Flipbook', icon: BookOpen },
  { id: 'ppt', label: 'Interactive PPT', icon: Presentation },
];

const AR_DEFAULT_OPTIONS = [
  'Both (A) and (R) are true and (R) is the correct explanation of (A).',
  'Both (A) and (R) are true, but (R) is not the correct explanation of (A).',
  '(A) is true, but (R) is false.',
  '(A) is false, but (R) is true.',
];

const STATEMENT_DEFAULT_OPTIONS = [
  'Both Statement I and Statement II are true.',
  'Both Statement I and Statement II are false.',
  'Statement I is true, but Statement II is false.',
  'Statement I is false, but Statement II is true.',
];

function createEmptyQuestion(questionType = 'Direct') {
  return {
    questionType,
    prompt:
      questionType === 'Assertion & Reason'
        ? 'Given below are two statements, one labelled as Assertion (A) and the other as Reason (R):'
        : questionType === 'Statement Type'
        ? 'Read Statement I and Statement II carefully and select the correct answer:'
        : questionType === 'Match the Following'
        ? 'Match List I with List II:'
        : questionType === 'Chronological Order'
        ? 'Arrange the following in chronological order (earliest to latest):'
        : questionType === 'Ascending / Descending Order'
        ? 'Arrange the following items in ascending order:'
        : '',
    assertion: '',
    reason: '',
    statement1: '',
    statement2: '',
    listIText: '(a) Item 1 | (b) Item 2 | (c) Item 3 | (d) Item 4',
    listIIText: '(i) Match A | (ii) Match B | (iii) Match C | (iv) Match D',
    itemsText: '(i) First | (ii) Second | (iii) Third | (iv) Fourth',
    orderDirection: 'Ascending Order',
    options:
      questionType === 'Assertion & Reason'
        ? [...AR_DEFAULT_OPTIONS]
        : questionType === 'Statement Type'
        ? [...STATEMENT_DEFAULT_OPTIONS]
        : ['', '', '', ''],
    correctIndex: 0,
    explanation: '',
    keywords: '',
  };
}

export const DAILY_QUIZ_SIZE = 20;

export default function LmsUploadModal({ open, initialType = 'quiz', allowedTypes, initialPlacement, initialDaily = false, initialQuizPlace, initialEditQuiz = null, onClose, onPublish }) {
  const dialogRef = useRef(null);
  const [type, setType] = useState(initialType);
  const [paper, setPaper] = useState('Paper 2');
  const [unitId, setUnitId] = useState('p2-u9');
  const [subtopic, setSubtopic] = useState('Postcolonialism');
  const unit = getUnit(unitId);
  const subject = subtopic || unit?.name || 'General';
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [duration, setDuration] = useState('');
  const [timerMinutes, setTimerMinutes] = useState(10);
  const [examLayout, setExamLayout] = useState(true);
  const [daily, setDaily] = useState(false);
  const [quizLayout, setQuizLayout] = useState('exam');
  const [quizMarks, setQuizMarks] = useState('20');
  const [isWeeklyQuiz, setIsWeeklyQuiz] = useState(false);
  const [isPreTest, setIsPreTest] = useState(false);
  const [qTopic, setQTopic] = useState('british');
  const [qFolder, setQFolder] = useState('drama');
  const [pageEffect, setPageEffect] = useState('magazine');
  const [allowDownload, setAllowDownload] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [releaseMode, setReleaseMode] = useState('now');
  const [releaseAt, setReleaseAt] = useState('');
  const [videoUrl, setVideoUrl] = useState('https://www.youtube.com/watch?v=FWpoERNO9_s');
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const [importedQuestions, setImportedQuestions] = useState([]);
  const [importStatus, setImportStatus] = useState('');

  const [questions, setQuestions] = useState([createEmptyQuestion('Direct')]);

  const [flipbookBody, setFlipbookBody] = useState(
    'Analyze the primary text through {{Key Concept}} to identify historical tensions and narrative form.'
  );
  const [termEntry, setTermEntry] = useState({
    term: 'Key Concept',
    definition: '',
    year: '1994',
    author: '',
    book: '',
    analysisApplication: '',
  });
  const [slideBullet, setSlideBullet] = useState('');

  useEffect(() => {
    if (open) setType(initialType);
  }, [open, initialType]);

  useEffect(() => {
    if (!open || !initialQuizPlace) return;
    setQTopic(initialQuizPlace.topic);
    setQFolder(initialQuizPlace.folder || foldersOf(initialQuizPlace.topic)[0]?.id || '');
  }, [open, initialQuizPlace]);

  useEffect(() => {
    if (!open) return;
    if (initialEditQuiz) {
      setType('quiz');
      setTitle(initialEditQuiz.title || '');
      setDescription(initialEditQuiz.description || '');
      setTimerMinutes(initialEditQuiz.timerMinutes || 10);
      setExamLayout(initialEditQuiz.examLayout !== false);
      setDaily(Boolean(initialEditQuiz.daily));
      setQuizLayout(
        initialEditQuiz.quizLayout ||
          (initialEditQuiz.daily
            ? 'twenty'
            : Number(initialEditQuiz.quizMarks) === 50
              ? 'fifty'
              : Number(initialEditQuiz.quizMarks) === 150
                ? 'onefifty'
              : Number(initialEditQuiz.quizMarks) >= 100
                ? 'hundred'
                : initialEditQuiz.examLayout === false
                  ? 'simple'
                  : 'exam')
      );
      setQuizMarks(String(initialEditQuiz.quizMarks || (initialEditQuiz.daily ? '20' : '50')));
      setIsWeeklyQuiz(Boolean(initialEditQuiz.isWeeklyQuiz));
      setIsPreTest(Boolean(initialEditQuiz.isPreTest));
      setQTopic(initialEditQuiz.quizTopic || 'british');
      setQFolder(initialEditQuiz.quizFolder || 'drama');
      if (Array.isArray(initialEditQuiz.questions) && initialEditQuiz.questions.length > 0) {
        setQuestions(
          initialEditQuiz.questions.map((q) => ({
            ...createEmptyQuestion(q.questionType || 'Direct'),
            prompt: q.prompt || '',
            assertion: q.assertion || '',
            reason: q.reason || '',
            statement1: q.statement1 || '',
            statement2: q.statement2 || '',
            listIText: Array.isArray(q.listI) ? q.listI.join(' | ') : '',
            listIIText: Array.isArray(q.listII) ? q.listII.join(' | ') : '',
            itemsText: Array.isArray(q.sequenceItems) ? q.sequenceItems.join(' | ') : '',
            orderDirection: q.orderDirection || 'Ascending Order',
            options: Array.isArray(q.options) ? [...q.options] : ['', '', '', ''],
            correctIndex: q.correctIndex ?? 0,
            explanation: q.explanation || '',
            keywords: Array.isArray(q.keywords) ? q.keywords.join(', ') : '',
          }))
        );
      }
      return;
    }
    setDaily(Boolean(initialDaily));
    setQuizLayout(initialDaily ? 'twenty' : 'exam');
    setQuizMarks(initialDaily ? '20' : '50');
    setIsWeeklyQuiz(false);
    setIsPreTest(false);
    if (initialDaily) {
      setTitle((t) => t || `20-Mark Quiz — ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`);
    }
  }, [open, initialDaily, initialEditQuiz]);

  const fillToDailySize = () =>
    setQuestions((prev) =>
      prev.length >= DAILY_QUIZ_SIZE
        ? prev
        : [...prev, ...Array.from({ length: DAILY_QUIZ_SIZE - prev.length }, () => createEmptyQuestion('Direct'))]
    );

  const shownTypes = allowedTypes?.length ? UPLOAD_TYPES.filter((t) => allowedTypes.includes(t.id)) : UPLOAD_TYPES;
  const pdfPreview = usePdfPages(type === 'material' && selectedFile?.file?.type === 'application/pdf' ? selectedFile.file : null, 700);

  useEffect(() => {
    if (!open || !initialPlacement) return;
    setPaper(initialPlacement.paper);
    const firstUnit = getPaper(initialPlacement.paper).units[0];
    const placedUnit = getUnit(initialPlacement.unitId) ? initialPlacement.unitId : firstUnit.id;
    setUnitId(placedUnit);
    setSubtopic(placedUnit === initialPlacement.unitId ? initialPlacement.subtopic || '' : '');
  }, [open, initialPlacement]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  const handleImportQuizFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setImportStatus('Parsing file...');
    try {
      const res = await parseQuizFile(file);
      setImportedQuestions(res.questions);
      setImportStatus(
        res.questions.length > 0
          ? `Imported ${res.questions.length} questions from ${res.format} (${file.name})!`
          : `No questions detected in ${file.name}. Use the 6-format Excel/Word template.`
      );
      if (!title) {
        setTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '));
      }
    } catch (err) {
      setImportStatus(
        err?.message?.includes('5 MB')
          ? err.message
          : 'Could not parse this file. Please try .xlsx, .csv, .docx, or .txt.'
      );
    }
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0] || event.dataTransfer?.files?.[0];
    if (!file) return;
    const sizeMB = `${(file.size / (1024 * 1024)).toFixed(2)} MB`;
    setUploadError('');
    setSelectedFile({
      file,
      fileName: file.name,
      fileSize:
        file.size < 1024 * 1024 ? `${Math.max(1, Math.round(file.size / 1024))} KB` : sizeMB,
    });
    if (!title) {
      setTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '));
    }
  };

  const handleChangeQuestionType = (qIdx, nextType) => {
    const template = createEmptyQuestion(nextType);
    setQuestions((prev) =>
      prev.map((q, i) => (i === qIdx ? { ...template, explanation: q.explanation } : q))
    );
  };

  const handleAddQuestion = () => {
    setQuestions((prev) => [...prev, createEmptyQuestion('Direct')]);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!title.trim() || uploading) return;

    const finalType = type === 'import' ? 'quiz' : type;
    const isQuiz = finalType === 'quiz';

    if (isQuiz && daily) {
      const source = type === 'import' ? importedQuestions : questions;
      if (source.length !== DAILY_QUIZ_SIZE) {
        setUploadError(`A 20-mark quiz needs exactly ${DAILY_QUIZ_SIZE} questions. This one has ${source.length}.`);
        return;
      }
      const missing = source.findIndex((q) => !String(q.explanation || '').trim());
      if (missing !== -1) {
        setUploadError(`Question ${missing + 1} needs an explanation. Every 20-mark quiz question shows one after it is answered.`);
        return;
      }
      setUploadError('');
    }

    // Upload the chosen file first, so students can open it too
    let previewUrl;
    if (!isQuiz && selectedFile) {
      setUploading(true);
      setUploadError('');
      try {
        previewUrl = await uploadStudyFile(selectedFile.file, selectedFile.fileName);
      } catch (error) {
        setUploadError(error.message);
        return;
      } finally {
        setUploading(false);
      }
    }

    const finalQuestions =
      type === 'import'
        ? importedQuestions.length > 0
          ? importedQuestions
          : [
              {
                id: `imp-fallback-${Date.now()}`,
                questionType: 'Direct',
                prompt: `Sample imported question for ${title.trim()}`,
                options: ['Option A', 'Option B', 'Option C', 'Option D'],
                correctIndex: 0,
                explanation: 'Uploaded from Excel/Word test package.',
                keywords: [subject],
              },
            ]
        : questions.map((q, idx) => {
            const extra = {};
            if (q.questionType === 'Assertion & Reason') {
              extra.assertion = q.assertion;
              extra.reason = q.reason;
            } else if (q.questionType === 'Statement Type') {
              extra.statement1 = q.statement1;
              extra.statement2 = q.statement2;
            } else if (q.questionType === 'Match the Following') {
              extra.listI = q.listIText.split('|').map((s) => s.trim()).filter(Boolean);
              extra.listII = q.listIIText.split('|').map((s) => s.trim()).filter(Boolean);
            } else if (
              q.questionType === 'Chronological Order' ||
              q.questionType === 'Ascending / Descending Order'
            ) {
              extra.sequenceItems = q.itemsText.split('|').map((s) => s.trim()).filter(Boolean);
              extra.orderDirection = q.orderDirection;
            }

            return {
              id: `q-${Date.now()}-${idx}`,
              questionType: q.questionType,
              prompt: q.prompt.trim() || `Question ${idx + 1}`,
              ...extra,
              options: q.options.map((o, j) => o.trim() || `Option ${j + 1}`),
              correctIndex: q.correctIndex,
              explanation:
                q.explanation.trim() || 'Review the corresponding Paper notes and theorist citation.',
              keywords: q.keywords
                ? q.keywords.split(',').map((k) => k.trim()).filter(Boolean)
                : [q.questionType, subject],
            };
          });

    const newItem = {
      id: initialEditQuiz?.id || `${finalType}-${Date.now()}`,
      type: finalType,
      ...(isQuiz ? quizFields({ topic: qTopic, folder: qFolder }) : placementFields({ paper, unitId, subtopic })),
      title: title.trim(),
      description:
        description.trim() ||
        `Published by Professor Mizpah R (${isQuiz ? quizFields({ topic: qTopic, folder: qFolder }).module : `${paper} — ${subject}`}) for student revision.`,
      duration:
        duration.trim() ||
        (isQuiz
          ? `${timerMinutes} mins`
          : finalType === 'ppt'
          ? '3 slides'
          : finalType === 'video'
          ? '20:00'
          : 'Interactive Flipbook'),
      uploadedBy: initialEditQuiz?.uploadedBy || 'Mizpah R',
      createdAt: initialEditQuiz?.createdAt || 'Just now',
      ...(isQuiz
        ? {
            timerMinutes: Number(timerMinutes) || 10,
            examLayout: quizLayout === 'exam' || quizLayout === 'hundred' || quizLayout === 'onefifty',
            quizLayout,
            quizMarks: Number(quizMarks) || (daily ? 20 : 50),
            isWeeklyQuiz: Boolean(isWeeklyQuiz),
            isFullQuiz: Number(quizMarks) >= 100,
            isPreTest: Boolean(isPreTest),
            ...(quizLayout === 'twenty' || daily ? { daily: true, publishedOn: initialEditQuiz?.publishedOn || new Date().toISOString() } : { daily: false }),
            releaseAt: releaseMode === 'scheduled' && releaseAt ? releaseAt : null,
            isLocked: initialEditQuiz?.isLocked || false,
            questions: finalQuestions,
          }
        : {}),
      ...(finalType === 'video' ? {
            videoUrl: videoUrl.trim(),
            ...(selectedFile
              ? { fileName: selectedFile.fileName, fileSize: selectedFile.fileSize, previewUrl }
              : {}),
          } : {}),
      ...(finalType === 'material'
        ? {
            pageEffect,
            allowDownload,
            fileName: selectedFile?.fileName || `${title.trim().replace(/\s+/g, '_')}.pdf`,
            fileSize: selectedFile?.fileSize || '1.8 MB',
            previewUrl,
            flipbookPages: [
              {
                pageNumber: 1,
                heading: title.trim(),
                paragraphs: [flipbookBody],
              },
            ],
            terms: [
              {
                term: termEntry.term.trim() || 'Key Concept',
                definition:
                  termEntry.definition.trim() ||
                  'Core critical concept uploaded by Professor Mizpah R.',
                year: termEntry.year.trim() || '2025',
                author: termEntry.author.trim() || 'Core Scholar',
                book: termEntry.book.trim() || title.trim(),
                analysisApplication:
                  termEntry.analysisApplication.trim() ||
                  'Apply this concept to textual close-reading and exam essays.',
              },
            ],
          }
        : {}),
      ...(finalType === 'ppt'
        ? {
            fileName: selectedFile?.fileName || `${title.trim().replace(/\s+/g, '_')}.pptx`,
            fileSize: selectedFile?.fileSize || '3.2 MB',
            previewUrl,
            slides: [
              {
                title: title.trim(),
                badge: `Slide 01 • ${paper}`,
                summary: description.trim() || `Interactive motion & sound deck for ${subject}.`,
                bullets: [
                  slideBullet.trim() || `Core framework and exam keywords for ${subject}.`,
                  'Use Next/Prev or audio narration to revise key literary arguments.',
                ],
                speakerNote: description.trim() || `Focus on ${subject} key terms for exam prep.`,
              },
            ],
          }
        : {}),
    };

    onPublish(newItem);
    setTitle('');
    setDescription('');
    setDuration('');
    setSelectedFile(null);
    setImportedQuestions([]);
    setImportStatus('');
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="upload-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="clay-dialog clay-dialog-full"
    >
      <div className="mx-auto w-full max-w-6xl p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-violet-700">
              Professor Upload Studio
            </p>
            <h2 id="upload-dialog-title" className="mt-1 text-2xl font-extrabold text-indigo-950">
              Publish Directly to Student Portal
            </h2>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="submit"
              form="lms-upload-form"
              disabled={uploading}
              className="clay-pill-purple px-5 py-2 text-xs font-extrabold cursor-pointer sm:text-sm"
            >
              {uploading ? 'Saving…' : initialEditQuiz ? 'Save Quiz Changes' : 'Publish to Student Portal'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close upload studio"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-indigo-950 shadow-sm hover:bg-violet-100 cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Upload Type Tabs */}
        {shownTypes.length > 1 && (
        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {shownTypes.map((item) => {
            const Icon = item.icon;
            const active = type === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setType(item.id)}
                className={`flex min-h-11 items-center justify-center gap-1.5 rounded-2xl px-2.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? 'clay-pill-purple text-white'
                    : 'bg-white text-indigo-950 shadow-sm hover:bg-violet-50'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
        )}

        <form id="lms-upload-form" onSubmit={handleSubmit} className="mt-6 space-y-4">
          {(type === 'quiz' || type === 'import') ? (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2.5 sm:max-w-2xl">
              {[
                { id: 'Paper 1', label: 'Paper 1 Quiz', defaultTopic: PAPER1_TOPICS[0].id },
                { id: 'Paper 2', label: 'Paper 2 Quiz', defaultTopic: LIT_TOPICS[0].id },
                { id: 'Mixed', label: 'Mixed Quiz (Paper 1 + 2)', defaultTopic: MIXED_TOPIC.id },
              ].map((p) => {
                const group = qTopic === MIXED_TOPIC.id ? 'Mixed' : qTopic.startsWith('p1-') ? 'Paper 1' : 'Paper 2';
                const active = p.id === group;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      if (active) return;
                      setQTopic(p.defaultTopic);
                      setQFolder(foldersOf(p.defaultTopic)[0]?.id || '');
                    }}
                    className={`rounded-2xl border-2 px-4 py-2.5 text-sm font-extrabold transition cursor-pointer ${
                      active
                        ? 'border-indigo-950 bg-indigo-950 text-white shadow-sm'
                        : 'border-violet-200 bg-white text-indigo-950 hover:bg-violet-50'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            {qTopic === MIXED_TOPIC.id ? (
            <div className="sm:max-w-md">
              <label htmlFor="upload-qmixed" className="mb-1 block text-xs font-bold text-indigo-950">
                Mixed Quiz type (questions from Paper 1 and Paper 2)
              </label>
              <select id="upload-qmixed" value={qFolder} onChange={(e) => setQFolder(e.target.value)} className="clay-input">
                {foldersOf(MIXED_TOPIC.id).map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
            ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="upload-qtopic" className="mb-1 block text-xs font-bold text-indigo-950">
                  Main topic ({qTopic.startsWith('p1-') ? 'Paper 1' : 'Paper 2'})
                </label>
                <select
                  id="upload-qtopic"
                  value={qTopic}
                  onChange={(e) => {
                    setQTopic(e.target.value);
                    setQFolder(foldersOf(e.target.value)[0]?.id || '');
                  }}
                  className="clay-input"
                >
                  {(qTopic.startsWith('p1-') ? PAPER1_TOPICS : [...LIT_TOPICS, ...CORE_TOPICS]).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="upload-qfolder" className="mb-1 block text-xs font-bold text-indigo-950">
                  {qTopic.startsWith('p1-') || qTopic.startsWith('p2-') ? 'Sub-topic' : 'Genre'}
                </label>
                <select id="upload-qfolder" value={qFolder} onChange={(e) => setQFolder(e.target.value)} className="clay-input">
                  {foldersOf(qTopic).map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            )}
          </div>
          ) : (
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="upload-paper" className="mb-1 block text-xs font-bold text-indigo-950">
                UGC-NET Paper
              </label>
              <select
                id="upload-paper"
                value={paper}
                onChange={(e) => {
                  const nextPaper = e.target.value;
                  setPaper(nextPaper);
                  setUnitId(getPaper(nextPaper).units[0].id);
                  setSubtopic('');
                }}
                className="clay-input"
              >
                {PAPERS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} ({p.title})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="upload-unit" className="mb-1 block text-xs font-bold text-indigo-950">
                Unit / Topic
              </label>
              <select
                id="upload-unit"
                value={unitId}
                onChange={(e) => {
                  setUnitId(e.target.value);
                  setSubtopic('');
                }}
                className="clay-input"
              >
                {getPaper(paper).units.map((u) => (
                  <option key={u.id} value={u.id}>
                    Unit {u.numeral}: {u.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="upload-subtopic" className="mb-1 block text-xs font-bold text-indigo-950">
                Subtopic
              </label>
              <select
                id="upload-subtopic"
                value={subtopic}
                onChange={(e) => setSubtopic(e.target.value)}
                className="clay-input"
              >
                <option value="">Whole unit</option>
                {(unit?.subtopics || []).map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>
          )}

          <div>
            <label htmlFor="upload-title" className="mb-1 block text-xs font-bold text-indigo-950">
              Title <span aria-hidden="true">*</span>
            </label>
            <input
              id="upload-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Paper 2 Full UGC-NET 6-Format Test"
              className="clay-input"
            />
          </div>

          <div>
            <label htmlFor="upload-desc" className="mb-1 block text-xs font-bold text-indigo-950">
              Description
            </label>
            <textarea
              id="upload-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Instructions or learning summary..."
              className="clay-input"
            />
          </div>

          {/* Quiz Timing & Release Controls */}
          {(type === 'quiz' || type === 'import') && (
            <div className="clay-card-lavender grid gap-4 p-4 sm:grid-cols-4">
              <div>
                <label htmlFor="quiz-marks-type" className="mb-1 block text-xs font-extrabold text-indigo-950">
                  Quiz Marks Type
                </label>
                <select
                  id="quiz-marks-type"
                  value={quizMarks}
                  onChange={(e) => {
                    const val = e.target.value;
                    setQuizMarks(val);
                    if (val === '20') {
                      setDaily(true);
                      setQuizLayout('twenty');
                    } else if (val === '50') {
                      setDaily(false);
                      setQuizLayout('fifty');
                    } else if (val === '100') {
                      setDaily(false);
                      setQuizLayout('hundred');
                    } else if (val === '150') {
                      setDaily(false);
                      setQuizLayout('onefifty');
                    } else if (daily) {
                      setDaily(false);
                      setQuizLayout('exam');
                    }
                  }}
                  className="clay-input min-h-10! py-1.5! text-xs!"
                >
                  <option value="20">20 Marks</option>
                  <option value="50">50 Marks</option>
                  <option value="100">100 Marks (Full Quiz)</option>
                  <option value="150">150 Marks (Full / Pre-Test)</option>
                </select>
              </div>
              <div>
                <label htmlFor="quiz-layout" className="mb-1 block text-xs font-extrabold text-indigo-950">
                  Test layout for students
                </label>
                <select
                  id="quiz-layout"
                  value={quizLayout}
                  onChange={(e) => {
                    const val = e.target.value;
                    setQuizLayout(val);
                    setDaily(val === 'twenty');
                    setExamLayout(val === 'exam' || val === 'hundred' || val === 'onefifty');
                    if (val === 'twenty') setQuizMarks('20');
                    else if (val === 'fifty') setQuizMarks('50');
                    else if (val === 'hundred') setQuizMarks('100');
                    else if (val === 'onefifty') setQuizMarks('150');
                  }}
                  className="clay-input min-h-10! py-1.5! text-xs!"
                >
                  <option value="exam">UGC NET exam layout</option>
                  <option value="simple">Simple layout</option>
                  <option value="twenty">20-Marks Style (Chalkboard)</option>
                  <option value="fifty">50-Marks Style (Quiz Time!)</option>
                  <option value="hundred">100-Marks Style (Full Mock)</option>
                  <option value="onefifty">150-Marks Style (Full Mock / Pre-Test)</option>
                </select>
              </div>
              <div className="sm:col-span-2 flex flex-wrap items-center gap-4 pt-4">
                <label className="inline-flex items-center gap-2 text-xs font-extrabold text-indigo-950 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isWeeklyQuiz}
                    onChange={(e) => setIsWeeklyQuiz(e.target.checked)}
                    className="h-4 w-4 rounded border-violet-300 text-violet-700"
                  />
                  <span>Weekly Quiz (Unlocks Full Quiz)</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-extrabold text-indigo-950 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPreTest}
                    onChange={(e) => {
                      setIsPreTest(e.target.checked);
                      if (e.target.checked) {
                        setQuizMarks('150');
                        setDaily(false);
                        setQuizLayout('onefifty');
                        setExamLayout(true);
                      }
                    }}
                    className="h-4 w-4 rounded border-violet-300 text-violet-700"
                  />
                  <span>150-Mark Diagnostic Pre-Test</span>
                </label>
              </div>
              {!daily && (
              <div>
                  <label
                    htmlFor="quiz-timer-mins"
                    className="mb-1 flex items-center gap-1 text-xs font-extrabold text-indigo-950"
                  >
                    <Clock className="h-3.5 w-3.5 text-violet-700" aria-hidden="true" />
                    Quiz Timer (mins)
                  </label>
                  <input
                    id="quiz-timer-mins"
                    type="number"
                    min={1}
                    max={180}
                    value={timerMinutes}
                    onChange={(e) => setTimerMinutes(e.target.value)}
                    className="clay-input min-h-10! py-1.5! text-sm!"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="quiz-release-mode"
                  className="mb-1 flex items-center gap-1 text-xs font-extrabold text-indigo-950"
                >
                  <CalendarClock className="h-3.5 w-3.5 text-violet-700" aria-hidden="true" />
                  Release Timing
                </label>
                <select
                  id="quiz-release-mode"
                  value={releaseMode}
                  onChange={(e) => setReleaseMode(e.target.value)}
                  className="clay-input min-h-10! py-1.5! text-xs!"
                >
                  <option value="now">Release Immediately</option>
                  <option value="scheduled">Schedule Release Time</option>
                </select>
              </div>

              {releaseMode === 'scheduled' && (
                <div>
                  <label
                    htmlFor="quiz-release-at"
                    className="mb-1 block text-xs font-extrabold text-indigo-950"
                  >
                    Release Date &amp; Time
                  </label>
                  <input
                    id="quiz-release-at"
                    type="datetime-local"
                    required
                    value={releaseAt}
                    onChange={(e) => setReleaseAt(e.target.value)}
                    className="clay-input min-h-10! py-1.5! text-xs!"
                  />
                </div>
              )}
            </div>
          )}

          {/* Excel / Word File Importer (All 6 Formats Supported) */}
          {type === 'import' && (
            <div className="space-y-3 rounded-2xl border-2 border-dashed border-violet-300 bg-violet-50/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-indigo-950">
                  Upload Excel (.xlsx/.csv) or Word (.docx/.txt) in All 6 Exam Formats
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => downloadQuizExcelTemplate(Number(quizMarks) || 50)}
                    className="rounded-full bg-white px-3 py-1 text-[11px] font-bold text-violet-800 shadow-sm hover:bg-violet-100 cursor-pointer"
                  >
                    {quizMarks}-Mark Excel template
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadQuizWordTemplate(Number(quizMarks) || 50)}
                    className="rounded-full bg-white px-3 py-1 text-[11px] font-bold text-violet-800 shadow-sm hover:bg-violet-100 cursor-pointer"
                  >
                    {quizMarks}-Mark Word template
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {QUESTION_TYPES.map((qt) => (
                  <span
                    key={qt}
                    className="rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-extrabold text-violet-800"
                  >
                    {qt}
                  </span>
                ))}
              </div>

              <label
                htmlFor="quiz-import-file"
                className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl bg-white/80 p-4 text-center"
              >
                <FileSpreadsheet className="h-7 w-7 text-violet-600" aria-hidden="true" />
                <span className="text-xs font-bold text-indigo-950">
                  Click to choose .xlsx, .xls, .csv, .docx, or .txt
                </span>
                <span className="text-[11px] text-slate-500">
                  Includes Format, Assertion/Reason, List I/II, Sequence Items, Statement I/II &amp;
                  End-of-Quiz Explanations
                </span>
                <input
                  id="quiz-import-file"
                  type="file"
                  accept=".xlsx,.xls,.csv,.docx,.txt"
                  onChange={handleImportQuizFile}
                  className="visually-hidden"
                />
              </label>

              {importStatus && (
                <div className="rounded-xl bg-white p-3 text-xs font-bold text-violet-900 space-y-1">
                  <p>{importStatus}</p>
                  {importedQuestions.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {importedQuestions.map((iq, idx) => (
                        <span
                          key={iq.id}
                          className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px]"
                        >
                          Q{idx + 1}: {iq.questionType}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Manual Quiz Builder supporting ALL 6 Formats */}
          {type === 'quiz' && (
            <div className="space-y-3 rounded-2xl bg-violet-50/80 p-4 border border-violet-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-indigo-950">
                  Questions ({questions.length}{daily ? ` of ${DAILY_QUIZ_SIZE}` : ''}) — Choose Format per Question
                </h3>
                {daily && questions.length < DAILY_QUIZ_SIZE && (
                  <button
                    type="button"
                    onClick={fillToDailySize}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white shadow-sm cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add {DAILY_QUIZ_SIZE - questions.length} more for the 20-mark quiz
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleAddQuestion}
                  className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-bold text-violet-700 shadow-sm cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add Question
                </button>
              </div>

              {questions.map((q, qIdx) => (
                <div key={qIdx} className="rounded-2xl bg-white p-4 shadow-sm space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold text-violet-700">
                        Question {qIdx + 1}
                      </span>
                      <select
                        aria-label={`Question ${qIdx + 1} format`}
                        value={q.questionType}
                        onChange={(e) => handleChangeQuestionType(qIdx, e.target.value)}
                        className="clay-input min-h-8! w-auto! rounded-full! py-1! px-3! text-xs! font-bold!"
                      >
                        {QUESTION_TYPES.map((qt) => (
                          <option key={qt} value={qt}>
                            {qt}
                          </option>
                        ))}
                      </select>
                    </div>
                    {questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setQuestions((prev) => prev.filter((_, i) => i !== qIdx))
                        }
                        aria-label={`Remove question ${qIdx + 1}`}
                        className="text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    required
                    value={q.prompt}
                    onChange={(e) =>
                      setQuestions((prev) =>
                        prev.map((item, i) =>
                          i === qIdx ? { ...item, prompt: e.target.value } : item
                        )
                      )
                    }
                    placeholder="Question prompt..."
                    className="clay-input min-h-10! py-1.5! text-sm!"
                  />

                  {/* Format-Specific Structured Inputs */}
                  {q.questionType === 'Assertion & Reason' && (
                    <div className="grid gap-2 rounded-xl bg-violet-50/70 p-2.5">
                      <input
                        type="text"
                        required
                        value={q.assertion}
                        onChange={(e) =>
                          setQuestions((prev) =>
                            prev.map((item, i) =>
                              i === qIdx ? { ...item, assertion: e.target.value } : item
                            )
                          )
                        }
                        placeholder="Assertion (A)..."
                        className="clay-input min-h-9! py-1! text-xs!"
                      />
                      <input
                        type="text"
                        required
                        value={q.reason}
                        onChange={(e) =>
                          setQuestions((prev) =>
                            prev.map((item, i) =>
                              i === qIdx ? { ...item, reason: e.target.value } : item
                            )
                          )
                        }
                        placeholder="Reason (R)..."
                        className="clay-input min-h-9! py-1! text-xs!"
                      />
                    </div>
                  )}

                  {q.questionType === 'Statement Type' && (
                    <div className="grid gap-2 rounded-xl bg-sky-50/80 p-2.5">
                      <input
                        type="text"
                        required
                        value={q.statement1}
                        onChange={(e) =>
                          setQuestions((prev) =>
                            prev.map((item, i) =>
                              i === qIdx ? { ...item, statement1: e.target.value } : item
                            )
                          )
                        }
                        placeholder="Statement I..."
                        className="clay-input min-h-9! py-1! text-xs!"
                      />
                      <input
                        type="text"
                        required
                        value={q.statement2}
                        onChange={(e) =>
                          setQuestions((prev) =>
                            prev.map((item, i) =>
                              i === qIdx ? { ...item, statement2: e.target.value } : item
                            )
                          )
                        }
                        placeholder="Statement II..."
                        className="clay-input min-h-9! py-1! text-xs!"
                      />
                    </div>
                  )}

                  {q.questionType === 'Match the Following' && (
                    <div className="grid gap-2 rounded-xl bg-amber-50/80 p-2.5">
                      <input
                        type="text"
                        required
                        value={q.listIText}
                        onChange={(e) =>
                          setQuestions((prev) =>
                            prev.map((item, i) =>
                              i === qIdx ? { ...item, listIText: e.target.value } : item
                            )
                          )
                        }
                        placeholder="List I separated by | (e.g., (a) Author 1 | (b) Author 2)"
                        className="clay-input min-h-9! py-1! text-xs!"
                      />
                      <input
                        type="text"
                        required
                        value={q.listIIText}
                        onChange={(e) =>
                          setQuestions((prev) =>
                            prev.map((item, i) =>
                              i === qIdx ? { ...item, listIIText: e.target.value } : item
                            )
                          )
                        }
                        placeholder="List II separated by | (e.g., (i) Work 1 | (ii) Work 2)"
                        className="clay-input min-h-9! py-1! text-xs!"
                      />
                    </div>
                  )}

                  {(q.questionType === 'Chronological Order' ||
                    q.questionType === 'Ascending / Descending Order') && (
                    <div className="grid gap-2 rounded-xl bg-violet-50/70 p-2.5">
                      {q.questionType === 'Ascending / Descending Order' && (
                        <select
                          value={q.orderDirection}
                          onChange={(e) =>
                            setQuestions((prev) =>
                              prev.map((item, i) =>
                                i === qIdx ? { ...item, orderDirection: e.target.value } : item
                              )
                            )
                          }
                          className="clay-input min-h-9! py-1! text-xs!"
                        >
                          <option value="Ascending Order">Ascending Order</option>
                          <option value="Descending Order">Descending Order</option>
                        </select>
                      )}
                      <input
                        type="text"
                        required
                        value={q.itemsText}
                        onChange={(e) =>
                          setQuestions((prev) =>
                            prev.map((item, i) =>
                              i === qIdx ? { ...item, itemsText: e.target.value } : item
                            )
                          )
                        }
                        placeholder="Items separated by | (e.g., (i) Work A | (ii) Work B | (iii) Work C | (iv) Work D)"
                        className="clay-input min-h-9! py-1! text-xs!"
                      />
                    </div>
                  )}

                  <div className="grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt, optIdx) => (
                      <div key={optIdx} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name={`manual-correct-${qIdx}`}
                          checked={q.correctIndex === optIdx}
                          onChange={() =>
                            setQuestions((prev) =>
                              prev.map((item, i) =>
                                i === qIdx ? { ...item, correctIndex: optIdx } : item
                              )
                            )
                          }
                          aria-label={`Mark option ${optIdx + 1} correct`}
                          className="h-4 w-4 accent-violet-600"
                        />
                        <input
                          type="text"
                          required
                          value={opt}
                          onChange={(e) =>
                            setQuestions((prev) =>
                              prev.map((item, i) =>
                                i === qIdx
                                  ? {
                                      ...item,
                                      options: item.options.map((o, j) =>
                                        j === optIdx ? e.target.value : o
                                      ),
                                    }
                                  : item
                              )
                            )
                          }
                          placeholder={`Option ${String.fromCharCode(65 + optIdx)}`}
                          className="clay-input min-h-9! py-1! text-xs!"
                        />
                      </div>
                    ))}
                  </div>
                  <input
                    type="text"
                    required
                    value={q.explanation}
                    onChange={(e) =>
                      setQuestions((prev) =>
                        prev.map((item, i) =>
                          i === qIdx ? { ...item, explanation: e.target.value } : item
                        )
                      )
                    }
                    placeholder={daily ? 'Explanation shown right after the student answers (required)' : 'End-of-quiz explanation for this question...'}
                    className="clay-input min-h-9! py-1! text-xs!"
                  />
                </div>
              ))}
            </div>
          )}

          {/* YouTube Video Input */}
          {type === 'video' && (
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="upload-video-url"
                  className="mb-1 block text-xs font-bold text-indigo-950"
                >
                  YouTube Video Link <span aria-hidden="true">*</span>
                </label>
                <input
                  id="upload-video-url"
                  type="url"
                  required
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="clay-input"
                />
              </div>
              <div>
                <label htmlFor="upload-duration" className="mb-1 block text-xs font-bold text-indigo-950">
                  Duration
                </label>
                <input
                  id="upload-duration"
                  type="text"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="22:00"
                  className="clay-input"
                />
              </div>
            </div>
          )}

          {/* PDF Flipbook & Clickable Term Builder */}
          {type === 'material' && (
            <div className="space-y-4 rounded-2xl border border-violet-200 bg-violet-50/70 p-4">
              <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_1fr]">
                <div className="space-y-4">
                  <div>
                    <label htmlFor="upload-page-effect" className="mb-1 block text-sm font-extrabold text-indigo-950">
                      Choose the page effect
                    </label>
                    <select
                      id="upload-page-effect"
                      value={pageEffect}
                      onChange={(e) => setPageEffect(e.target.value)}
                      className="clay-input"
                    >
                      {PAGE_EFFECTS.map((fx) => (
                        <option key={fx.id} value={fx.id}>
                          {fx.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <p className="mb-1 text-sm font-extrabold text-indigo-950">Upload your PDF</p>
                    <label
                      htmlFor="upload-pdf-file"
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOver(true);
                      }}
                      onDragLeave={() => setDragOver(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragOver(false);
                        handleFileChange(e);
                      }}
                      className={`flex cursor-pointer flex-col items-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center ${
                        dragOver ? 'border-emerald-500 bg-emerald-50' : 'border-emerald-300 bg-white'
                      }`}
                    >
                      <span className="text-sm text-slate-600">
                        {selectedFile ? `${selectedFile.fileName} (${selectedFile.fileSize})` : 'Drag and drop the PDF here'}
                      </span>
                      <span className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-extrabold text-white">
                        <UploadCloud className="h-4 w-4" aria-hidden="true" />
                        {selectedFile ? 'Choose another PDF' : 'Upload'}
                      </span>
                      <input
                        id="upload-pdf-file"
                        type="file"
                        accept="application/pdf,.pdf"
                        onChange={handleFileChange}
                        className="visually-hidden"
                      />
                    </label>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-bold text-indigo-950">
                    <input
                      type="checkbox"
                      checked={allowDownload}
                      onChange={(e) => setAllowDownload(e.target.checked)}
                      className="h-4 w-4 accent-violet-600"
                    />
                    Let students download the PDF
                  </label>
                </div>
                <div className="min-w-0">
                  <FlipbookViewer
                    pages={pdfPreview.pages}
                    aspect={pdfPreview.aspect}
                    effect={pageEffect}
                    loading={pdfPreview.status === 'loading'}
                  />
                  {!selectedFile && (
                    <p className="mt-2 text-center text-xs text-slate-500">Your PDF appears here with the chosen page effect.</p>
                  )}
                </div>
              </div>

              <details className="rounded-xl bg-white/70 p-3">
                <summary className="cursor-pointer text-xs font-extrabold text-violet-900">Highlighted terms (optional)</summary>
                <div className="mt-3 space-y-3">
              <p className="text-xs font-extrabold text-violet-900">
                Flipbook Interactive Term Popup (wrap term in {'{{Term}}'}):
              </p>
              <textarea
                rows={2}
                value={flipbookBody}
                onChange={(e) => setFlipbookBody(e.target.value)}
                className="clay-input text-xs!"
              />
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={termEntry.term}
                  onChange={(e) => setTermEntry((t) => ({ ...t, term: e.target.value }))}
                  placeholder="Highlighted Term"
                  className="clay-input min-h-9! py-1! text-xs!"
                />
                <input
                  type="text"
                  value={termEntry.year}
                  onChange={(e) => setTermEntry((t) => ({ ...t, year: e.target.value }))}
                  placeholder="Year (e.g., 1994)"
                  className="clay-input min-h-9! py-1! text-xs!"
                />
                <input
                  type="text"
                  value={termEntry.author}
                  onChange={(e) => setTermEntry((t) => ({ ...t, author: e.target.value }))}
                  placeholder="Author Name"
                  className="clay-input min-h-9! py-1! text-xs!"
                />
                <input
                  type="text"
                  value={termEntry.book}
                  onChange={(e) => setTermEntry((t) => ({ ...t, book: e.target.value }))}
                  placeholder="Book / Work Name"
                  className="clay-input min-h-9! py-1! text-xs!"
                />
                <input
                  type="text"
                  value={termEntry.definition}
                  onChange={(e) => setTermEntry((t) => ({ ...t, definition: e.target.value }))}
                  placeholder="Definition..."
                  className="clay-input min-h-9! py-1! text-xs! sm:col-span-2"
                />
                <input
                  type="text"
                  value={termEntry.analysisApplication}
                  onChange={(e) =>
                    setTermEntry((t) => ({ ...t, analysisApplication: e.target.value }))
                  }
                  placeholder="How it can be applied in literary analysis..."
                  className="clay-input min-h-9! py-1! text-xs! sm:col-span-2"
                />
              </div>
                </div>
              </details>
            </div>
          )}

          {/* Interactive Motion + Sound PPT Builder */}
          {type === 'ppt' && (
            <div className="space-y-3 rounded-2xl bg-amber-50/70 p-4 border border-amber-200">
              <label
                htmlFor="upload-ppt-file"
                className="flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border-2 border-dashed border-amber-300 bg-white p-4 text-center"
              >
                <FileText className="h-6 w-6 text-amber-600" aria-hidden="true" />
                <span className="text-xs font-bold text-indigo-950">
                  {selectedFile
                    ? `Selected PPT: ${selectedFile.fileName} (${selectedFile.fileSize})`
                    : 'Upload PPT / PPTX file (rendered with Motion & Sound)'}
                </span>
                <input
                  id="upload-ppt-file"
                  type="file"
                  accept=".ppt,.pptx,.pdf"
                  onChange={handleFileChange}
                  className="visually-hidden"
                />
              </label>
              <input
                type="text"
                value={slideBullet}
                onChange={(e) => setSlideBullet(e.target.value)}
                placeholder="Key animated slide takeaway..."
                className="clay-input min-h-10! py-1.5! text-xs!"
              />
            </div>
          )}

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
              disabled={uploading}
              className="clay-pill-purple px-6 py-2.5 text-sm font-extrabold cursor-pointer"
            >
              {uploading ? 'Saving…' : initialEditQuiz ? 'Save Quiz Changes' : 'Publish to Student Portal'}
            </button>
          </div>
          {uploadError && (
            <p role="alert" className="text-end text-xs font-bold text-red-700">
              {uploadError}
            </p>
          )}
        </form>
      </div>
    </dialog>
  );
}
