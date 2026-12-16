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

/**
 * Parses tabular rows (from Excel, CSV, Google Sheets export, or pasted Google Sheets cells).
 */
export function parseFlashcardRows(rows, defaults = {}) {
  if (!Array.isArray(rows) || rows.length === 0) return [];
  const cards = [];

  // Array of objects (XLSX sheet_to_json with headers)
  if (!Array.isArray(rows[0]) && typeof rows[0] === 'object') {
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
        'No flashcards found. Include at least "Term" and "Definition" columns in Google Sheets / Excel.'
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
        'Could not detect flashcards in this .docx file. Use "Term: ..." and "Definition: ..." blocks or "Term | Definition" lines.'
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

export function downloadFlashcardSheetsTemplate() {
  const sampleRows = [
    {
      Paper: 'Paper 2',
      Topic: 'Literary Theory & Postcolonialism',
      Term: 'Subaltern Counter-Archive',
      Cue: 'Historiography from below',
      Definition:
        'Recuperating voices, folk songs, and oral testimonies omitted by colonial and elite records.',
      Author: 'Gayatri Spivak / Ranajit Guha',
      Work: 'Subaltern Studies',
      Year: '1988',
      Tip: 'Link with Karisal Seemai agrarian memory and oral historiography questions.',
    },
    {
      Paper: 'Paper 1',
      Topic: 'Research Methodology',
      Term: 'Triangulation',
      Cue: 'Cross-verifying qualitative validity',
      Definition:
        'Using multiple sources, methods, or researchers to corroborate findings and reduce bias.',
      Author: 'Norman Denzin',
      Work: 'The Research Act',
      Year: '1978',
      Tip: 'Frequently paired with Mixed-Methods & Validity Match questions in Paper 1.',
    },
  ];
  const ws = XLSX.utils.json_to_sheet(sampleRows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Flashcards');
  XLSX.writeFile(wb, 'Google_Sheets_Flashcards_Template.xlsx');
}

export function downloadFlashcardWordTemplate() {
  const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8"><title>Flashcards Word Template</title></head>
<body style="font-family: Calibri, sans-serif; line-height: 1.5;">
<h1>UGC-NET Flashcards Word Template</h1>
<p>Fill in cards below using the labels, then save as <strong>.docx</strong> or <strong>.txt</strong> and click <strong>Import Sheets / Docs</strong>.</p>
<hr />
<p><strong>Paper:</strong> Paper 2<br/>
<strong>Topic:</strong> Literary Theory &amp; Postcolonialism<br/>
<strong>Term:</strong> Strategic Essentialism<br/>
<strong>Cue:</strong> Provisional political solidarity<br/>
<strong>Definition:</strong> A tactical solidarity adopted temporarily by marginalized groups while acknowledging internal diversity.<br/>
<strong>Author:</strong> Gayatri Chakravorty Spivak<br/>
<strong>Work:</strong> In Other Worlds<br/>
<strong>Year:</strong> 1987<br/>
<strong>Tip:</strong> Points to be Remembered — Commonly tested in Assertion-Reason and Postcolonial theory matching.</p>
<hr />
<p><strong>Paper:</strong> Paper 1<br/>
<strong>Topic:</strong> Teaching Aptitude<br/>
<strong>Term:</strong> Formative Assessment<br/>
<strong>Cue:</strong> Assessment FOR learning<br/>
<strong>Definition:</strong> Ongoing feedback during instruction used to diagnose gaps and adapt teaching before final grading.<br/>
<strong>Author:</strong> Paul Black &amp; Dylan Wiliam<br/>
<strong>Work:</strong> Inside the Black Box<br/>
<strong>Year:</strong> 1998<br/>
<strong>Tip:</strong> Points to be Remembered — Contrast with Summative Evaluation (assessment OF learning).</p>
</body></html>`;
  const blob = new Blob([html], { type: 'application/msword;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'Flashcards_Template.doc';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}

export function downloadFlashcardDocsTemplate() {
  const content = `GOOGLE DOCS FLASHCARD UPLOAD FORMAT
Copy or export as .docx / .txt (File -> Download -> Microsoft Word (.docx) or Plain Text (.txt)):

Paper: Paper 2
Topic: Literary Theory & Postcolonialism
Term: Strategic Essentialism
Cue: Provisional political solidarity
Definition: A tactical solidarity adopted temporarily by marginalized groups while acknowledging internal diversity.
Author: Gayatri Chakravorty Spivak
Work: In Other Worlds
Year: 1987
Tip: Commonly tested in Assertion-Reason and Postcolonial theory matching.

Paper: Paper 1
Topic: Teaching Aptitude
Term: Formative Assessment
Cue: Assessment FOR learning
Definition: Ongoing feedback during instruction used to diagnose gaps and adapt teaching before final grading.
Author: Paul Black & Dylan Wiliam
Work: Inside the Black Box
Year: 1998
Tip: Contrast with Summative Evaluation (assessment OF learning).

--- OR QUICK SINGLE-LINE PIPE FORMAT ---
Ecocriticism | Study of the relationship between literature and the physical environment | Cheryll Glotfelty | The Ecocriticism Reader | 1996 | Connect with Joe D'Cruz & Blue Humanities | Paper 2 | Ecocriticism
`;
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'Google_Docs_Flashcards_Template.txt';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}
