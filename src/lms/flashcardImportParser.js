import * as XLSX from 'xlsx';
import mammoth from 'mammoth';

function normalizeHeader(h = '') {
  return String(h || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function buildFlashcard(fields = {}, idx = 0, defaults = {}) {
  const keyword = String(fields.keyword || fields.term || '').trim();
  const definition = String(fields.definition || fields.meaning || '').trim();
  if (!keyword || !definition) return null;

  const rawPaper = String(fields.paper || defaults.paper || 'Paper 2').trim();
  const paper = /paper\s*1/i.test(rawPaper) ? 'Paper 1' : 'Paper 2';

  return {
    id: `fc-imp-${Date.now()}-${idx}`,
    paper,
    subject:
      String(fields.subject || fields.topic || defaults.subject || 'Literary Theory & Postcolonialism').trim(),
    keyword,
    cue: String(fields.cue || fields.hint || 'Imported Revision Keyword').trim(),
    definition,
    author: String(fields.author || fields.theorist || 'Core Theorist').trim(),
    work: String(fields.work || fields.book || 'Primary Text').trim(),
    year: String(fields.year || '—').trim(),
    examTip: String(fields.examTip || fields.tip || 'Revise term alongside PYQ applications.').trim(),
    points: Array.isArray(fields.points)
      ? fields.points
      : fields.pointsText
        ? String(fields.pointsText).split(/[;\n|]/).map((p) => p.trim()).filter(Boolean)
        : undefined,
    termImage: '',
    definitionImage: '',
  };
}

const LETTER_INDEX = { a: 0, b: 1, c: 2, d: 3 };

/**
 * Builds a question-style flashcard (the current Excel / Word template):
 * Question, Option A-D, Correct (letter), Explanation, Keywords and Notes.
 */
function buildQuestionCard(fields = {}, idx = 0, defaults = {}) {
  const question = String(fields.question || '').trim();
  const options = [fields.optionA, fields.optionB, fields.optionC, fields.optionD]
    .map((o) => String(o ?? '').trim())
    .filter(Boolean);
  if (!question || options.length < 2) return null;

  const rawCorrect = String(fields.correct ?? '').trim();
  const letter = rawCorrect.replace(/^option\s*/i, '').replace(/[^a-d]/gi, '').toLowerCase();
  let correctIndex = rawCorrect.length <= 9 && letter.length === 1 ? LETTER_INDEX[letter] : -1;
  if (correctIndex < 0 || correctIndex === undefined) {
    correctIndex = options.findIndex((o) => o.toLowerCase() === rawCorrect.toLowerCase());
  }
  if (correctIndex < 0 || correctIndex >= options.length) return null;

  const rawPaper = String(fields.paper || defaults.paper || 'Paper 2').trim();
  const notes = String(fields.notes || '').trim();
  return {
    id: `fc-imp-${Date.now()}-${idx}`,
    paper: /paper\s*1/i.test(rawPaper) ? 'Paper 1' : 'Paper 2',
    subject: String(fields.subject || defaults.subject || '').trim(),
    question,
    options,
    correctIndex,
    keyword: options[correctIndex],
    definition: String(fields.explanation || '').trim(),
    points: notes ? notes.split(/\r?\n|;/).map((p) => p.trim()).filter(Boolean) : [],
    termImage: '',
    definitionImage: '',
  };
}

/** Maps a normalised header to a question-card field, or '' if it is not one. */
function questionField(k) {
  if (k === 'question' || k === 'questions') return 'question';
  if (k === 'optiona' || k === 'a') return 'optionA';
  if (k === 'optionb' || k === 'b') return 'optionB';
  if (k === 'optionc' || k === 'c') return 'optionC';
  if (k === 'optiond' || k === 'd') return 'optionD';
  if (k === 'correct' || k === 'correctanswer' || k === 'answer' || k === 'correctoption') return 'correct';
  if (k === 'explanation') return 'explanation';
  if (k === 'keywordsandnotes' || k === 'keywordsnotes' || k === 'keywords' || k === 'notes') return 'notes';
  if (k === 'paper') return 'paper';
  if (k === 'subject' || k === 'topic') return 'subject';
  return '';
}

/**
 * Parses tabular rows (from Excel, CSV, Google Sheets export, or pasted Google Sheets cells).
 */
export function parseFlashcardRows(rows, defaults = {}) {
  if (!Array.isArray(rows) || rows.length === 0) return [];
  const cards = [];

  // Array of objects (XLSX sheet_to_json with headers)
  if (!Array.isArray(rows[0]) && typeof rows[0] === 'object') {
    const isQuestionSheet = Object.keys(rows[0]).some((key) => normalizeHeader(key) === 'question');
    if (isQuestionSheet) {
      rows.forEach((row, idx) => {
        const mapped = {};
        Object.entries(row).forEach(([key, val]) => {
          const field = questionField(normalizeHeader(key));
          if (field) mapped[field] = val;
        });
        const built = buildQuestionCard(mapped, idx, defaults);
        if (built) cards.push(built);
      });
      return cards;
    }
    rows.forEach((row, idx) => {
      const mapped = {};
      Object.entries(row).forEach(([key, val]) => {
        const k = normalizeHeader(key);
        if (k === 'term' || k === 'keyword' || k === 'front' || k === 'word') mapped.keyword = val;
        else if (k === 'definition' || k === 'meaning' || k === 'back' || k === 'explanation')
          mapped.definition = val;
        else if (k === 'paper' || k === 'exampaper') mapped.paper = val;
        else if (k === 'subject' || k === 'topic' || k === 'module') mapped.subject = val;
        else if (k === 'cue' || k === 'hint') mapped.cue = val;
        else if (k === 'author' || k === 'theorist' || k === 'writer') mapped.author = val;
        else if (k === 'work' || k === 'book' || k === 'text' || k === 'title') mapped.work = val;
        else if (k === 'year' || k === 'date') mapped.year = val;
        else if (k === 'tip' || k === 'examtip' || k === 'application') mapped.examTip = val;
        else if (k === 'points' || k === 'pointstoberemembered' || k === 'remember') mapped.pointsText = val;
      });
      const built = buildFlashcard(mapped, idx, defaults);
      if (built) cards.push(built);
    });
    return cards;
  }

  return cards;
}

/**
 * Parses text pasted from Google Docs, Google Sheets (tab-separated), CSV, or .docx / .txt files.
 */
export function parseFlashcardsFromText(rawText = '', defaults = {}) {
  const text = String(rawText || '').trim();
  if (!text) return [];

  const lines = text.split(/\r?\n/).map((l) => l.trimEnd());
  const nonEmptyLines = lines.filter((l) => l.trim().length > 0);
  if (!nonEmptyLines.length) return [];

  // 1. Detect Tab-Separated (Direct Copy-Paste from Google Sheets)
  const tabCount = nonEmptyLines.filter((l) => l.includes('\t')).length;
  if (tabCount >= Math.max(1, Math.floor(nonEmptyLines.length / 2))) {
    const firstCols = nonEmptyLines[0].split('\t').map((c) => normalizeHeader(c));
    if (firstCols.includes('question')) {
      const headers = nonEmptyLines[0].split('\t');
      const rows = nonEmptyLines.slice(1).map((line) => {
        const cols = line.split('\t');
        return Object.fromEntries(headers.map((h, ci) => [h, (cols[ci] || '').trim()]));
      });
      const qCards = parseFlashcardRows(rows, defaults);
      if (qCards.length) return qCards;
    }
    const hasHeader =
      firstCols.includes('term') ||
      firstCols.includes('keyword') ||
      firstCols.includes('definition') ||
      firstCols.includes('front');

    const startIdx = hasHeader ? 1 : 0;
    const cards = [];
    for (let i = startIdx; i < nonEmptyLines.length; i += 1) {
      const cols = nonEmptyLines[i].split('\t').map((c) => c.trim());
      if (hasHeader) {
        const obj = {};
        firstCols.forEach((colKey, ci) => {
          obj[colKey] = cols[ci] || '';
        });
        const built = buildFlashcard(
          {
            keyword: obj.term || obj.keyword || obj.front || obj.word,
            definition: obj.definition || obj.meaning || obj.back || obj.explanation,
            paper: obj.paper || obj.exampaper,
            subject: obj.subject || obj.topic || obj.module,
            cue: obj.cue || obj.hint,
            author: obj.author || obj.theorist,
            work: obj.work || obj.book || obj.text,
            year: obj.year,
            examTip: obj.tip || obj.examtip || obj.application,
          },
          i,
          defaults
        );
        if (built) cards.push(built);
      } else if (cols.length >= 2) {
        const built = buildFlashcard(
          {
            keyword: cols[0],
            definition: cols[1],
            author: cols[2],
            work: cols[3],
            year: cols[4],
            examTip: cols[5],
            paper: cols[6],
            subject: cols[7],
          },
          i,
          defaults
        );
        if (built) cards.push(built);
      }
    }
    if (cards.length) return cards;
  }

  // 2a. Question-template blocks ("Question: ...", "Option A: ...", "Correct: B", ...)
  if (/^\s*question\s*[:\-]/im.test(text)) {
    const qCards = [];
    let fields = null;
    const flush = () => {
      if (fields) {
        const built = buildQuestionCard(fields, qCards.length, defaults);
        if (built) qCards.push(built);
      }
      fields = null;
    };
    let lastField = '';
    lines.forEach((line) => {
      const m = line.match(
        /^\s*(?:\d+[.)]\s*)?(Question|Option\s*[A-D]|[A-D]\)|Correct(?:\s*Answer)?|Answer|Explanation|Keywords\s*(?:and|&)\s*Notes|Keywords|Notes|Paper|Subject|Topic)\s*[:\-)]?\s*(.*)$/i
      );
      const field = m ? questionField(normalizeHeader(m[1])) : '';
      if (m && field) {
        if (field === 'question') flush();
        if (!fields) fields = {};
        fields[field] = m[2].trim();
        lastField = field;
      } else if (fields && lastField && line.trim() && !/^[-_=]{3,}$/.test(line.trim()) && !/^(flashcard|card)\s*\d+\s*$/i.test(line.trim())) {
        fields[lastField] = `${fields[lastField]} ${line.trim()}`.trim();
      }
    });
    flush();
    if (qCards.length) return qCards;
  }

  // 2. Detect Structured Google Docs Key-Value Blocks ("Term: ...", "Definition: ...")
  const blocks = text
    .split(/\n\s*\n+/)
    .map((b) => b.trim())
    .filter(Boolean);

  const keyValueCards = [];
  blocks.forEach((block, bIdx) => {
    const bLines = block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const fields = {};
    let matchedAnyKey = false;

    bLines.forEach((line) => {
      const m = line.match(
        /^(Term|Keyword|Front|Definition|Meaning|Back|Paper|Topic|Subject|Cue|Hint|Author|Theorist|Work|Book|Year|Tip|Exam\s*Tip|Application)\s*[:\-]\s*(.+)$/i
      );
      if (m) {
        matchedAnyKey = true;
        const k = normalizeHeader(m[1]);
        const val = m[2].trim();
        if (k === 'term' || k === 'keyword' || k === 'front') fields.keyword = val;
        else if (k === 'definition' || k === 'meaning' || k === 'back') fields.definition = val;
        else if (k === 'paper') fields.paper = val;
        else if (k === 'topic' || k === 'subject') fields.subject = val;
        else if (k === 'cue' || k === 'hint') fields.cue = val;
        else if (k === 'author' || k === 'theorist') fields.author = val;
        else if (k === 'work' || k === 'book') fields.work = val;
        else if (k === 'year') fields.year = val;
        else if (k === 'tip' || k === 'examtip' || k === 'application') fields.examTip = val;
      }
    });

    if (matchedAnyKey) {
      const built = buildFlashcard(fields, bIdx, defaults);
      if (built) keyValueCards.push(built);
    }
  });
  if (keyValueCards.length) return keyValueCards;

  // 3. Pipe (|) or "::" or " - " single-line pairs (common in Google Docs bullet lists)
  const lineCards = [];
  nonEmptyLines.forEach((line, idx) => {
    const cleaned = line.replace(/^[-*•\d.)]+\s*/, '').trim();
    if (cleaned.includes('|')) {
      const cols = cleaned.split('|').map((c) => c.trim());
      if (cols.length >= 2 && normalizeHeader(cols[0]) !== 'term') {
        const built = buildFlashcard(
          {
            keyword: cols[0],
            definition: cols[1],
            author: cols[2],
            work: cols[3],
            year: cols[4],
            examTip: cols[5],
            paper: cols[6],
            subject: cols[7],
          },
          idx,
          defaults
        );
        if (built) lineCards.push(built);
      }
    } else if (cleaned.includes('::')) {
      const [kw, ...rest] = cleaned.split('::');
      const built = buildFlashcard(
        { keyword: kw, definition: rest.join('::') },
        idx,
        defaults
      );
      if (built) lineCards.push(built);
    } else if (cleaned.includes(' — ') || cleaned.includes(' - ')) {
      const sep = cleaned.includes(' — ') ? ' — ' : ' - ';
      const [kw, ...rest] = cleaned.split(sep);
      const built = buildFlashcard(
        { keyword: kw, definition: rest.join(sep) },
        idx,
        defaults
      );
      if (built) lineCards.push(built);
    }
  });
  if (lineCards.length) return lineCards;

  // 4. Fallback CSV parse via XLSX
  try {
    const wb = XLSX.read(text, { type: 'string' });
    const firstSheet = wb.SheetNames[0];
    if (firstSheet) {
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[firstSheet], { defval: '' });
      return parseFlashcardRows(rows, defaults);
    }
  } catch {
    // Ignore fallback parse error
  }
  return [];
}

/**
 * Parses an uploaded Google Sheets export (.xlsx, .xls, .csv) or Google Docs export (.docx, .txt).
 */
export async function parseFlashcardsFromFile(file, defaults = {}) {
  if (!file) throw new Error('Please choose a file first.');
  // A real question sheet is far smaller; a huge file is a mistake or a trap that freezes the page
  if (file.size > 5 * 1024 * 1024) throw new Error('This file is larger than 5 MB. Please split it into smaller files.');
  const name = file.name.toLowerCase();

  if (name.endsWith('.xlsx') || name.endsWith('.xls') || name.endsWith('.csv') || name.endsWith('.tsv')) {
    const data = await file.arrayBuffer();
    const wb = XLSX.read(data, { type: 'array' });
    const sheetName = wb.SheetNames[0];
    if (!sheetName) throw new Error('No sheet found inside the uploaded spreadsheet.');
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: '' });
    const cards = parseFlashcardRows(rows, defaults);
    if (!cards.length) {
      throw new Error(
        'No flashcards found. Use the Excel template columns: Question, Option A-D, Correct, Explanation, Keywords and Notes.'
      );
    }
    return cards;
  }

  if (name.endsWith('.docx')) {
    const arrayBuffer = await file.arrayBuffer();
    const res = await mammoth.extractRawText({ arrayBuffer });
    const cards = parseFlashcardsFromText(res.value || '', defaults);
    if (!cards.length) {
      throw new Error(
        'Could not detect flashcards in this .docx file. Use the Word template: Question, Option A-D, Correct, Explanation, Keywords and Notes.'
      );
    }
    return cards;
  }

  // .txt / .md exported from Google Docs
  const text = await file.text();
  const cards = parseFlashcardsFromText(text, defaults);
  if (!cards.length) {
    throw new Error(
      'Could not detect flashcards. Use "Term: ..." and "Definition: ..." or tab/pipe-separated rows.'
    );
  }
  return cards;
}

/**
 * Converts a shared Google Sheets or Google Docs URL into its direct CSV/TXT export URL.
 */
export function getGoogleExportUrl(rawUrl = '') {
  const url = String(rawUrl || '').trim();
  const sheetMatch = url.match(/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/i);
  if (sheetMatch) {
    const gidMatch = url.match(/gid=(\d+)/i);
    const gidParam = gidMatch ? `&gid=${gidMatch[1]}` : '';
    return `https://docs.google.com/spreadsheets/d/${sheetMatch[1]}/export?format=csv${gidParam}`;
  }
  const docMatch = url.match(/docs\.google\.com\/document\/d\/([a-zA-Z0-9_-]+)/i);
  if (docMatch) {
    return `https://docs.google.com/document/d/${docMatch[1]}/export?format=txt`;
  }
  return '';
}

function downloadFile(href, name) {
  const link = document.createElement('a');
  link.href = href;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/** The Excel template: Question, Option A-D, Correct, Explanation, Keywords and Notes, with five samples. */
export function downloadFlashcardSheetsTemplate() {
  downloadFile(`${import.meta.env.BASE_URL}templates/Flashcards_Direct_Questions_Template.xlsx`, 'Flashcards_Direct_Questions_Template.xlsx');
}

/** The matching Word template, one labelled block per flashcard. */
export function downloadFlashcardWordTemplate() {
  downloadFile(`${import.meta.env.BASE_URL}templates/Flashcards_Direct_Questions_Template.docx`, 'Flashcards_Direct_Questions_Template.docx');
}
