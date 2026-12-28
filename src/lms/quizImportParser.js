import * as XLSX from 'xlsx';
import mammoth from 'mammoth';

export const QUESTION_TYPES = [
  'Direct',
  'Assertion & Reason',
  'Match the Following',
  'Chronological Order',
  'Ascending / Descending Order',
  'Statement Type',
];

export function normalizeQuestionType(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (s.includes('assert')) return 'Assertion & Reason';
  if (s.includes('match')) return 'Match the Following';
  if (s.includes('chrono')) return 'Chronological Order';
  if (s.includes('ascend') || s.includes('descend') || s.includes('order')) {
    return 'Ascending / Descending Order';
  }
  if (s.includes('statement')) return 'Statement Type';
  return 'Direct';
}

function letterToIndex(val) {
  if (typeof val === 'number') {
    const n = Math.trunc(val);
    return n >= 1 && n <= 4 ? n - 1 : 0;
  }
  const s = String(val || '').trim().toUpperCase();
  if (s === 'A' || s === '1') return 0;
  if (s === 'B' || s === '2') return 1;
  if (s === 'C' || s === '3') return 2;
  if (s === 'D' || s === '4') return 3;
  return 0;
}

function parsePairsString(raw) {
  if (!raw) return [];
  return String(raw)
    .split(/;|\|/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function parseQuestionsFromText(rawText) {
  const blocks = rawText
    .split(/\n\s*\n+/)
    .map((b) => b.trim())
    .filter(Boolean);

  const parsed = [];
  for (const block of blocks) {
    const lines = block
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 3) continue;

    let firstLine = lines[0].replace(/^(Q\d+[.):\s-]*|\d+[.):\s-]+)/i, '').trim();
    let questionType = 'Direct';
    const bracketType = firstLine.match(/^\[([^\]]+)\]\s*(.*)$/);
    if (bracketType) {
      questionType = normalizeQuestionType(bracketType[1]);
      firstLine = bracketType[2].trim();
    }

    const options = [];
    let correctIndex = 0;
    let explanation = 'Review the core concept and author citation for this question.';
    let keywords = [];
    let assertion = '';
    let reason = '';
    let statement1 = '';
    let statement2 = '';
    let listI = [];
    let listII = [];
    let sequenceItems = [];
    let orderDirection = 'Ascending';

    for (let i = 1; i < lines.length; i += 1) {
      const line = lines[i];
      const typeMatch = line.match(/^(?:Format|Type)\s*[:\-]\s*(.+)$/i);
      const assertMatch = line.match(/^Assertion(?:\s*\(A\))?\s*[:\-]\s*(.+)$/i);
      const reasonMatch = line.match(/^Reason(?:\s*\(R\))?\s*[:\-]\s*(.+)$/i);
      const st1Match = line.match(/^Statement\s*(?:I|1)\s*[:\-]\s*(.+)$/i);
      const st2Match = line.match(/^Statement\s*(?:II|2)\s*[:\-]\s*(.+)$/i);
      const l1Match = line.match(/^List\s*(?:I|1)\s*[:\-]\s*(.+)$/i);
      const l2Match = line.match(/^List\s*(?:II|2)\s*[:\-]\s*(.+)$/i);
      const itemsMatch = line.match(/^(?:Items|Sequence)\s*[:\-]\s*(.+)$/i);
      const dirMatch = line.match(/^Direction\s*[:\-]\s*(.+)$/i);
      const optMatch = line.match(/^([A-D])[.):\s-]+(.+)$/i);
      const ansMatch = line.match(/^(?:Answer|Ans|Correct)\s*[:\-]\s*([A-D1-4])/i);
      const expMatch = line.match(/^(?:Explanation|Note|Exp)\s*[:\-]\s*(.+)$/i);
      const kwMatch = line.match(/^(?:Keywords?|Tags?)\s*[:\-]\s*(.+)$/i);

      if (typeMatch) questionType = normalizeQuestionType(typeMatch[1]);
      else if (assertMatch) assertion = assertMatch[1].trim();
      else if (reasonMatch) reason = reasonMatch[1].trim();
      else if (st1Match) statement1 = st1Match[1].trim();
      else if (st2Match) statement2 = st2Match[1].trim();
      else if (l1Match) listI = parsePairsString(l1Match[1]);
      else if (l2Match) listII = parsePairsString(l2Match[1]);
      else if (itemsMatch) sequenceItems = parsePairsString(itemsMatch[1]);
      else if (dirMatch) orderDirection = dirMatch[1].trim();
      else if (optMatch) options.push(optMatch[2].trim());
      else if (ansMatch) correctIndex = letterToIndex(ansMatch[1]);
      else if (expMatch) explanation = expMatch[1].trim();
      else if (kwMatch) {
        keywords = kwMatch[1]
          .split(',')
          .map((k) => k.trim())
          .filter(Boolean);
      }
    }

    if (firstLine && options.length >= 2) {
      while (options.length < 4) options.push(`Option ${options.length + 1}`);
      parsed.push({
        id: `imp-${Date.now()}-${parsed.length}`,
        questionType,
        prompt: firstLine,
        ...(assertion ? { assertion } : {}),
        ...(reason ? { reason } : {}),
        ...(statement1 ? { statement1 } : {}),
        ...(statement2 ? { statement2 } : {}),
        ...(listI.length ? { listI } : {}),
        ...(listII.length ? { listII } : {}),
        ...(sequenceItems.length ? { sequenceItems, orderDirection } : {}),
        options: options.slice(0, 4),
        correctIndex: Math.min(correctIndex, 3),
        explanation,
        keywords: keywords.length ? keywords : [questionType],
      });
    }
  }
  return parsed;
}

export async function parseQuizFile(file) {
  // A real question sheet is far smaller; a huge file is a mistake or a trap that freezes the page
  if (file.size > 5 * 1024 * 1024) throw new Error('This file is larger than 5 MB. Please split it into smaller files.');
  const lower = file.name.toLowerCase();

  if (lower.endsWith('.xlsx') || lower.endsWith('.xls') || lower.endsWith('.csv')) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });

    const questions = rows
      .map((row, idx) => {
        const questionType = normalizeQuestionType(
          row.Format || row.Type || row.format || row.type || 'Direct'
        );
        // Only fall back to the first column when the sheet has no Question column, so empty template rows are skipped
        const promptKey = ['Question', 'question', 'Prompt', 'prompt'].find((k) => k in row);
        const prompt = promptKey ? row[promptKey] : Object.values(row)[0];
        const partA =
          row['Part A / Assertion / List I / Statement I'] ||
          row.Assertion ||
          row['Statement I'] ||
          row['List I'] ||
          row.Items ||
          '';
        const partB =
          row['Part B / Reason / List II / Statement II'] ||
          row.Reason ||
          row['Statement II'] ||
          row['List II'] ||
          row.Direction ||
          '';

        const optA = row['Option A'] ?? row.A ?? row.a ?? row.Option1 ?? '';
        const optB = row['Option B'] ?? row.B ?? row.b ?? row.Option2 ?? '';
        const optC = row['Option C'] ?? row.C ?? row.c ?? row.Option3 ?? '';
        const optD = row['Option D'] ?? row.D ?? row.d ?? row.Option4 ?? '';
        const ans = row.Correct ?? row.Answer ?? row.answer ?? row.correct ?? 'A';
        const explanation =
          row.Explanation ||
          row.explanation ||
          'Check the primary text, publication year, and theoretical framework.';
        const rawKw = row.Keywords || row.keywords || row.Subject || '';
        const keywords = String(rawKw)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

        if (!String(prompt ?? '').trim()) return null;

        const extra = {};
        if (questionType === 'Assertion & Reason') {
          extra.assertion = String(partA);
          extra.reason = String(partB);
        } else if (questionType === 'Statement Type') {
          extra.statement1 = String(partA);
          extra.statement2 = String(partB);
        } else if (questionType === 'Match the Following') {
          extra.listI = parsePairsString(partA);
          extra.listII = parsePairsString(partB);
        } else if (
          questionType === 'Chronological Order' ||
          questionType === 'Ascending / Descending Order'
        ) {
          extra.sequenceItems = parsePairsString(partA);
          if (partB) extra.orderDirection = String(partB);
        }

        return {
          id: `xlsx-${Date.now()}-${idx}`,
          questionType,
          prompt: String(prompt).trim(),
          ...extra,
          options: [
            String(optA || 'Option A'),
            String(optB || 'Option B'),
            String(optC || 'Option C'),
            String(optD || 'Option D'),
          ],
          correctIndex: letterToIndex(ans),
          explanation: String(explanation),
          keywords: keywords.length ? keywords : [questionType],
        };
      })
      .filter(Boolean);

    return {
      format: 'Excel',
      questions,
    };
  }

  if (lower.endsWith('.docx')) {
    const buffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer: buffer });
    // Word gives one paragraph per line (blank line between each), so start a new block at every "Q1." / "1." line instead
    const text = (result.value || '')
      .split(/\r?\n+/)
      .map((l) => (/^\s*(Q\s*\d+|\d+)\s*[.):]/i.test(l) ? `\n${l}` : l))
      .join('\n');
    const questions = parseQuestionsFromText(text);
    return {
      format: 'Word (.docx)',
      questions,
    };
  }

  const text = await file.text();
  const questions = parseQuestionsFromText(text);
  return {
    format: 'Document',
    questions,
  };
}

function downloadFile(href, name) {
  const link = document.createElement('a');
  link.href = href;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

const TEMPLATE_MARKS = [20, 50, 100, 150];
const templateMarks = (marks) => (TEMPLATE_MARKS.includes(Number(marks)) ? Number(marks) : 50);

/** Excel template with one question row per mark; the first six rows show the six UGC NET formats. */
export function downloadQuizExcelTemplate(marks) {
  const m = templateMarks(marks);
  downloadFile(`${import.meta.env.BASE_URL}templates/Quiz_${m}_Marks_Template.xlsx`, `Quiz_${m}_Marks_Template.xlsx`);
}

/** Word (.docx) template with one question slot per mark; empty slots are skipped on upload. */
export function downloadQuizWordTemplate(marks) {
  const m = templateMarks(marks);
  downloadFile(`${import.meta.env.BASE_URL}templates/Quiz_${m}_Marks_Template.docx`, `Quiz_${m}_Marks_Template.docx`);
}
