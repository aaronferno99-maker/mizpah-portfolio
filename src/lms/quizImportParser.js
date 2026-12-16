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
        const prompt =
          row.Question || row.question || row.Prompt || row.prompt || Object.values(row)[0];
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

        if (!String(prompt).trim()) return null;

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
    const questions = parseQuestionsFromText(result.value || '');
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

export function downloadSampleExcelTemplate() {
  const sampleRows = [
    {
      Format: 'Direct',
      Question: 'Who coined the term "Ecocriticism" in the 1978 essay "Literature and Ecology"?',
      'Part A / Assertion / List I / Statement I': '',
      'Part B / Reason / List II / Statement II': '',
      'Option A': 'Cheryll Glotfelty',
      'Option B': 'William Rueckert',
      'Option C': 'Lawrence Buell',
      'Option D': 'Greg Garrard',
      Correct: 'B',
      Explanation:
        'William Rueckert coined "ecocriticism" in his 1978 essay "Literature and Ecology: An Experiment in Ecocriticism".',
      Keywords: 'Ecocriticism, William Rueckert, 1978',
    },
    {
      Format: 'Assertion & Reason',
      Question: 'Given below are two statements, one labelled as Assertion (A) and the other as Reason (R):',
      'Part A / Assertion / List I / Statement I':
        'Spivak cautions against permanent essentialist identity politics while advocating strategic essentialism.',
      'Part B / Reason / List II / Statement II':
        'Temporary strategic solidarity allows subaltern collectives to act politically without freezing social categories.',
      'Option A': 'Both (A) and (R) are true and (R) is the correct explanation of (A).',
      'Option B': 'Both (A) and (R) are true, but (R) is not the correct explanation of (A).',
      'Option C': '(A) is true, but (R) is false.',
      'Option D': '(A) is false, but (R) is true.',
      Correct: 'A',
      Explanation:
        'Both statements accurately capture Gayatri Spivak’s argument: strategic essentialism is strictly tactical solidarity.',
      Keywords: 'Assertion & Reason, Spivak, Strategic Essentialism',
    },
    {
      Format: 'Match the Following',
      Question: 'Match List I (Author) with List II (Literary Work):',
      'Part A / Assertion / List I / Statement I':
        '(a) Ponneelan | (b) Joe D’Cruz | (c) David Davidar | (d) A. Madhaviah',
      'Part B / Reason / List II / Statement II':
        '(i) Clarinda | (ii) Black Soil | (iii) The House of Blue Mangoes | (iv) Ocean Rimmed World',
      'Option A': '(a)-(ii), (b)-(iv), (c)-(iii), (d)-(i)',
      'Option B': '(a)-(iv), (b)-(ii), (c)-(i), (d)-(iii)',
      'Option C': '(a)-(i), (b)-(iii), (c)-(ii), (d)-(iv)',
      'Option D': '(a)-(iii), (b)-(i), (c)-(iv), (d)-(ii)',
      Correct: 'A',
      Explanation:
        'Ponneelan wrote Black Soil, Joe D’Cruz wrote Ocean Rimmed World, David Davidar wrote The House of Blue Mangoes, and A. Madhaviah wrote Clarinda.',
      Keywords: 'Match the Following, South Tamil Nadu Fiction',
    },
    {
      Format: 'Chronological Order',
      Question: 'Arrange the following works in chronological order of publication:',
      'Part A / Assertion / List I / Statement I':
        '(i) Clarinda | (ii) Black Soil | (iii) The Location of Culture | (iv) The House of Blue Mangoes',
      'Part B / Reason / List II / Statement II': 'Earliest to Latest',
      'Option A': '(i), (ii), (iii), (iv)',
      'Option B': '(ii), (i), (iv), (iii)',
      'Option C': '(i), (iii), (ii), (iv)',
      'Option D': '(iii), (i), (ii), (iv)',
      Correct: 'A',
      Explanation:
        'Clarinda (1915) → Black Soil (1976) → The Location of Culture (1994) → The House of Blue Mangoes (2002).',
      Keywords: 'Chronological Order, Publication Years',
    },
    {
      Format: 'Ascending / Descending Order',
      Question: 'Arrange the cognitive levels of Revised Bloom’s Taxonomy in ascending order of complexity:',
      'Part A / Assertion / List I / Statement I':
        '(i) Creating | (ii) Remembering | (iii) Analyzing | (iv) Applying',
      'Part B / Reason / List II / Statement II': 'Ascending Order',
      'Option A': '(ii), (iv), (iii), (i)',
      'Option B': '(i), (iii), (iv), (ii)',
      'Option C': '(ii), (iii), (iv), (i)',
      'Option D': '(iv), (ii), (iii), (i)',
      Correct: 'A',
      Explanation:
        'In Anderson & Krathwohl (2001), ascending complexity runs: Remembering → Understanding → Applying → Analyzing → Evaluating → Creating.',
      Keywords: 'Ascending Order, Bloom Taxonomy, Paper 1',
    },
    {
      Format: 'Statement Type',
      Question: 'Read Statement I and Statement II carefully and select the correct answer:',
      'Part A / Assertion / List I / Statement I':
        'In Ex-Post Facto research, the researcher directly manipulates the independent variable.',
      'Part B / Reason / List II / Statement II':
        'Simple random sampling gives every member of the target population an equal probability of selection.',
      'Option A': 'Both Statement I and Statement II are true.',
      'Option B': 'Both Statement I and Statement II are false.',
      'Option C': 'Statement I is true, but Statement II is false.',
      'Option D': 'Statement I is false, but Statement II is true.',
      Correct: 'D',
      Explanation:
        'Statement I is false because Ex-Post Facto studies retrospective causes without manipulation. Statement II is true for simple random sampling.',
      Keywords: 'Statement Type, Research Methodology, Paper 1',
    },
  ];
  const sheet = XLSX.utils.json_to_sheet(sampleRows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, 'UGC_NET_6_Formats');
  XLSX.writeFile(wb, 'UGC_NET_6_Formats_Quiz_Template.xlsx');
}

export function downloadSampleWordTextTemplate() {
  const sample = [
    'Q1. [Direct] Who coined the term "Ecocriticism" in 1978?',
    'A) Cheryll Glotfelty',
    'B) William Rueckert',
    'C) Lawrence Buell',
    'D) Greg Garrard',
    'Answer: B',
    'Explanation: William Rueckert coined the term in "Literature and Ecology" (1978).',
    'Keywords: Direct, Ecocriticism, 1978',
    '',
    'Q2. [Assertion & Reason] Given below are two statements:',
    'Assertion (A): Homi Bhabha’s Third Space destabilizes fixed colonial binaries.',
    'Reason (R): Cultural meaning is continuously negotiated through hybrid enunciation.',
    'A) Both (A) and (R) are true and (R) is the correct explanation of (A).',
    'B) Both (A) and (R) are true, but (R) is not the correct explanation of (A).',
    'C) (A) is true, but (R) is false.',
    'D) (A) is false, but (R) is true.',
    'Answer: A',
    'Explanation: In The Location of Culture (1994), Bhabha grounds hybridity in the Third Space of enunciation.',
    'Keywords: Assertion & Reason, Bhabha, Third Space',
    '',
    'Q3. [Match the Following] Match List I with List II:',
    'List I: (a) Ponneelan | (b) Perumal Murugan | (c) Joe D’Cruz | (d) A. Madhaviah',
    'List II: (i) Clarinda | (ii) Black Soil | (iii) Estuary | (iv) Ocean Rimmed World',
    'A) (a)-(ii), (b)-(iii), (c)-(iv), (d)-(i)',
    'B) (a)-(i), (b)-(ii), (c)-(iii), (d)-(iv)',
    'C) (a)-(iv), (b)-(iii), (c)-(ii), (d)-(i)',
    'D) (a)-(iii), (b)-(i), (c)-(iv), (d)-(ii)',
    'Answer: A',
    'Explanation: Ponneelan (Black Soil), Perumal Murugan (Estuary), Joe D’Cruz (Ocean Rimmed World), A. Madhaviah (Clarinda).',
    'Keywords: Match the Following, Tamil Regional Literature',
    '',
    'Q4. [Chronological Order] Arrange these landmark theoretical essays chronologically:',
    'Items: (i) Death of the Author | (ii) Can the Subaltern Speak? | (iii) The Location of Culture | (iv) The Ecocriticism Reader',
    'A) (i), (ii), (iii), (iv)',
    'B) (ii), (i), (iii), (iv)',
    'C) (i), (iii), (ii), (iv)',
    'D) (iv), (iii), (ii), (i)',
    'Answer: A',
    'Explanation: Barthes (1967) → Spivak (1988) → Bhabha (1994) → Glotfelty & Fromm (1996).',
    'Keywords: Chronological Order, Critical Theory',
    '',
    'Q5. [Ascending / Descending Order] Arrange Bloom’s Revised Taxonomy levels in descending order:',
    'Direction: Descending Order',
    'Items: (i) Creating | (ii) Evaluating | (iii) Analyzing | (iv) Remembering',
    'A) (i), (ii), (iii), (iv)',
    'B) (iv), (iii), (ii), (i)',
    'C) (ii), (i), (iii), (iv)',
    'D) (i), (iii), (ii), (iv)',
    'Answer: A',
    'Explanation: Descending order moves from highest cognitive skill (Creating) down to Evaluating, Analyzing, and Remembering.',
    'Keywords: Descending Order, Bloom Taxonomy, Paper 1',
    '',
    'Q6. [Statement Type] Evaluate Statement I and Statement II:',
    'Statement I: Qualitative triangulation combines multiple methods to strengthen validity.',
    'Statement II: Purposive sampling ensures every individual has a strictly equal selection probability.',
    'A) Both Statement I and Statement II are true.',
    'B) Both Statement I and Statement II are false.',
    'C) Statement I is true, but Statement II is false.',
    'D) Statement I is false, but Statement II is true.',
    'Answer: C',
    'Explanation: Triangulation strengthens validity (True), whereas Purposive sampling is non-probability sampling (False).',
    'Keywords: Statement Type, Research Aptitude, Paper 1',
  ].join('\n');

  const blob = new Blob([sample], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'UGC_NET_6_Formats_Word_Template.txt';
  a.click();
  URL.revokeObjectURL(url);
}
