import { useEffect, useState } from 'react';
import { Clock, Download, FileCode, FileText, FileType, Trash2, UploadCloud } from 'lucide-react';

const TMP_STORAGE_KEY = 'mizpah_admin_pdf_converter_tmp_v2';
const THREE_HOURS_MS = 3 * 60 * 60 * 1000;

let pdfjsLoader;
function getPdfjs() {
  if (!pdfjsLoader) {
    pdfjsLoader = Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]).then(([pdfjs, worker]) => {
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      return pdfjs;
    });
  }
  return pdfjsLoader;
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function cleanPunctuationSpaces(text = '') {
  return text
    .replace(/([A-Za-z]{2,})\s+-\s+([a-z]{2,})/g, '$1$2')
    .replace(/\s+([,.;:!?%)\]])/g, '$1')
    .replace(/([(\[])\s+/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function extractPageParagraphs(textContent) {
  const rawItems = (textContent?.items || []).filter((it) => typeof it.str === 'string' && it.str.length > 0);
  if (!rawItems.length) return [];

  const lines = [];
  for (const it of rawItems) {
    const x = it.transform?.[4] ?? 0;
    const y = it.transform?.[5] ?? 0;
    const fontSize = Math.max(6, Math.hypot(it.transform?.[0] ?? 0, it.transform?.[1] ?? 0) || it.height || 10);
    const width = it.width ?? 0;

    let line = lines.find((l) => Math.abs(l.y - y) <= Math.max(fontSize, l.fontSize) * 0.45);
    if (!line) {
      line = { y, fontSize, items: [] };
      lines.push(line);
    }
    line.fontSize = Math.max(line.fontSize, fontSize);
    line.items.push({ str: it.str, x, width, fontSize });
  }

  lines.sort((a, b) => b.y - a.y);

  const builtLines = lines
    .map((line) => {
      line.items.sort((a, b) => a.x - b.x);
      let text = '';
      let prevEnd = null;
      for (const seg of line.items) {
        const s = seg.str;
        if (!s) continue;
        if (prevEnd !== null) {
          const gap = seg.x - prevEnd;
          const spaceThreshold = Math.max(2.0, seg.fontSize * 0.25);
          const endsWithSpace = /\s$/.test(text);
          const startsWithSpace = /^\s/.test(s);
          if (gap > spaceThreshold && !endsWithSpace && !startsWithSpace) {
            text += ' ';
          }
        }
        text += s;
        prevEnd = seg.x + seg.width;
      }
      return {
        y: line.y,
        fontSize: line.fontSize,
        text: cleanPunctuationSpaces(text),
      };
    })
    .filter((l) => l.text.length > 0);

  if (!builtLines.length) return [];

  const sortedSizes = [...builtLines].map((l) => l.fontSize).sort((a, b) => a - b);
  const medianSize = sortedSizes[Math.floor(sortedSizes.length / 2)] || 10;

  const paragraphs = [];
  let current = '';
  let prevY = builtLines[0].y;
  let prevSize = builtLines[0].fontSize;

  for (let i = 0; i < builtLines.length; i++) {
    const { y, fontSize, text } = builtLines[i];
    const yGap = i === 0 ? 0 : prevY - y;
    const isHeading =
      (fontSize >= medianSize * 1.22 && text.length < 140) ||
      (/^(?:\d+\.(?:\d+\.)*\s+[A-Z]|Abstract|Introduction|Methodology|Conclusion|References)\b/.test(text) && text.length < 100);

    const isNewParagraph = i === 0 || isHeading || yGap > Math.max(prevSize, fontSize) * 1.55;

    if (isNewParagraph) {
      if (current) paragraphs.push({ isHeading: false, text: cleanPunctuationSpaces(current) });
      if (isHeading) {
        paragraphs.push({ isHeading: true, text });
        current = '';
      } else {
        current = text;
      }
    } else if (/[A-Za-z]-$/.test(current) && /^[a-z]/.test(text)) {
      current = current.slice(0, -1) + text;
    } else {
      current = current ? `${current} ${text}` : text;
    }
    prevY = y;
    prevSize = fontSize;
  }

  if (current) {
    paragraphs.push({ isHeading: false, text: cleanPunctuationSpaces(current) });
  }

  return paragraphs;
}

function htmlToSections(htmlString, fallbackTitle = 'Document') {
  const doc = new DOMParser().parseFromString(htmlString, 'text/html');
  const blocks = [];
  const nodes = doc.body.querySelectorAll('h1, h2, h3, h4, p, li');
  nodes.forEach((node) => {
    const text = cleanPunctuationSpaces(node.textContent || '');
    if (!text) return;
    const tag = node.tagName.toLowerCase();
    blocks.push({
      isHeading: tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4',
      text: tag === 'li' ? `• ${text}` : text,
    });
  });
  if (!blocks.length) {
    const plain = cleanPunctuationSpaces(doc.body.textContent || '');
    if (plain) blocks.push({ isHeading: false, text: plain });
  }
  return [{ sectionLabel: fallbackTitle, paragraphs: blocks }];
}

async function extractSectionsFromFile(file) {
  const name = file.name.toLowerCase();
  const buffer = await file.arrayBuffer();

  if (file.type === 'application/pdf' || name.endsWith('.pdf')) {
    const pdfjs = await getPdfjs();
    const doc = await pdfjs.getDocument({ data: buffer }).promise;
    const sections = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const textContent = await page.getTextContent();
      sections.push({
        sectionLabel: `Page ${i}`,
        paragraphs: extractPageParagraphs(textContent),
      });
    }
    return sections;
  }

  if (name.endsWith('.docx')) {
    const mammoth = await import('mammoth');
    const { value: html } = await mammoth.convertToHtml({ arrayBuffer: buffer });
    return htmlToSections(html, 'Document Content');
  }

  if (name.endsWith('.doc')) {
    const text = new TextDecoder('utf-8', { fatal: false }).decode(buffer);
    if (/<html|<body|<p|<h1/i.test(text)) {
      return htmlToSections(text, 'Document Content');
    }
    const clean = text
      .split(/\r?\n\s*\r?\n/)
      .map((p) => cleanPunctuationSpaces(p))
      .filter(Boolean)
      .map((p) => ({ isHeading: false, text: p }));
    return [{ sectionLabel: 'Document Content', paragraphs: clean }];
  }

  if (name.endsWith('.pptx')) {
    const JSZip = (await import('jszip')).default;
    const zip = await JSZip.loadAsync(buffer);
    const slidePaths = Object.keys(zip.files)
      .filter((p) => /^ppt\/slides\/slide\d+\.xml$/i.test(p))
      .sort((a, b) => {
        const na = Number(a.match(/slide(\d+)\.xml/i)?.[1] || 0);
        const nb = Number(b.match(/slide(\d+)\.xml/i)?.[1] || 0);
        return na - nb;
      });

    if (!slidePaths.length) {
      throw new Error('No slides found inside this .pptx file.');
    }

    const parser = new DOMParser();
    const sections = [];
    for (let i = 0; i < slidePaths.length; i++) {
      const xmlText = await zip.files[slidePaths[i]].async('string');
      const xmlDoc = parser.parseFromString(xmlText, 'application/xml');
      const pNodes = Array.from(xmlDoc.getElementsByTagName('a:p'));
      const paragraphs = [];
      pNodes.forEach((pNode, pIdx) => {
        const tNodes = Array.from(pNode.getElementsByTagName('a:t'));
        const text = cleanPunctuationSpaces(tNodes.map((t) => t.textContent || '').join(' '));
        if (!text) return;
        paragraphs.push({ isHeading: pIdx === 0 && text.length < 100, text });
      });
      sections.push({
        sectionLabel: `Slide ${i + 1}`,
        paragraphs,
      });
    }
    return sections;
  }

  throw new Error('Unsupported file type. Please upload a .pdf, .docx, .doc, or .pptx file.');
}

function triggerDownload(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function readValidTempItems() {
  try {
    const raw = localStorage.getItem(TMP_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const now = Date.now();
    const valid = (Array.isArray(parsed) ? parsed : []).filter((it) => it.expiresAt > now);
    if (valid.length !== (Array.isArray(parsed) ? parsed.length : 0)) {
      localStorage.setItem(TMP_STORAGE_KEY, JSON.stringify(valid));
    }
    return valid;
  } catch {
    return [];
  }
}

function formatRemaining(expiresAt) {
  const diff = Math.max(0, expiresAt - Date.now());
  const hrs = Math.floor(diff / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  return `${hrs}h ${mins}m left`;
}

export default function AdminPdfConverter() {
  const [items, setItems] = useState(() => readValidTempItems());
  const [converting, setConverting] = useState(false);
  const [error, setError] = useState('');
  const [, setTick] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setItems(readValidTempItems());
      setTick((t) => t + 1);
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  const persistLocal = (next) => {
    setItems(next);
    try {
      localStorage.setItem(TMP_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors for temporary local cache
    }
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError('');
    setConverting(true);
    try {
      const sections = await extractSectionsFromFile(file);
      const baseName = file.name.replace(/\.(pdf|docx?|pptx)$/i, '');

      const txtBody = sections
        .map((s) => {
          const body = s.paragraphs.map((b) => b.text).join('\n\n');
          return `--- ${s.sectionLabel} ---\n\n${body}`;
        })
        .join('\n\n');

      const mdBody =
        `# ${baseName}\n\n` +
        sections
          .map((s) => {
            const body = s.paragraphs
              .map((b) => (b.isHeading ? `### ${b.text}` : b.text))
              .join('\n\n');
            return `## ${s.sectionLabel}\n\n${body}`;
          })
          .join('\n\n');

      const wordHtml = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8">
<title>${escapeHtml(baseName)}</title>
<style>
  body { font-family: Calibri, Georgia, serif; font-size: 11pt; line-height: 1.55; color: #1e1b4b; }
  h1 { font-size: 18pt; margin-bottom: 12pt; }
  h2 { font-size: 13pt; color: #4338ca; margin-top: 16pt; margin-bottom: 6pt; border-bottom: 1px solid #e5e7eb; padding-bottom: 3pt; }
  h3 { font-size: 11.5pt; font-weight: bold; margin-top: 10pt; margin-bottom: 4pt; }
  p { margin-top: 0; margin-bottom: 8pt; text-align: justify; }
</style>
</head>
<body>
<h1>${escapeHtml(baseName)}</h1>
${sections
  .map(
    (s) =>
      `<h2>${escapeHtml(s.sectionLabel)}</h2>` +
      s.paragraphs
        .map((b) => (b.isHeading ? `<h3>${escapeHtml(b.text)}</h3>` : `<p>${escapeHtml(b.text)}</p>`))
        .join('')
  )
  .join('')}
</body>
</html>`;

      const entry = {
        id: `conv-${Date.now()}`,
        fileName: file.name,
        baseName,
        sectionCount: sections.length,
        txtBody,
        mdBody,
        wordHtml,
        expiresAt: Date.now() + THREE_HOURS_MS,
      };

      persistLocal([entry, ...readValidTempItems()].slice(0, 5));
    } catch (err) {
      setError(err?.message || 'Could not convert this file.');
    } finally {
      setConverting(false);
    }
  };

  return (
    <section aria-labelledby="pdf-converter-heading" className="clay-card p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-violet-700">
            Admin Utility • Temporary (Auto-Deletes After 3 Hours, Not Saved to DB)
          </p>
          <h3 id="pdf-converter-heading" className="mt-0.5 text-base font-extrabold text-indigo-950">
            PDF, Word &amp; PPT to Markdown (.md), Word (.doc) &amp; Text (.txt) Converter
          </h3>
        </div>
        <label className="clay-pill-purple inline-flex items-center gap-2 px-4 py-2 text-xs font-extrabold cursor-pointer">
          <UploadCloud className="h-4 w-4" aria-hidden="true" />
          <span>{converting ? 'Converting…' : 'Upload PDF / Word / PPT'}</span>
          <input
            type="file"
            accept=".pdf,.doc,.docx,.pptx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation"
            onChange={handleFileSelect}
            disabled={converting}
            className="sr-only"
          />
        </label>
      </div>

      {error && (
        <p role="alert" className="text-xs font-bold text-rose-700">
          {error}
        </p>
      )}

      {items.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-violet-200 bg-violet-50/40 p-4 text-xs text-slate-600">
          Upload any <strong>PDF (.pdf)</strong>, <strong>Word (.docx / .doc)</strong>, or{' '}
          <strong>PowerPoint (.pptx)</strong> file to convert it into downloadable <strong>.md</strong>,{' '}
          <strong>.doc (Word)</strong>, and <strong>.txt</strong> files. Conversions stay only in your browser for 3 hours and are never saved in the database.
        </p>
      ) : (
        <ul className="space-y-2.5" role="list">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-white p-3.5 text-xs"
            >
              <div className="min-w-0">
                <p className="truncate font-extrabold text-indigo-950">
                  {item.fileName || `${item.baseName}.pdf`} ({item.sectionCount || item.pageCount} section{(item.sectionCount || item.pageCount) === 1 ? '' : 's'})
                </p>
                <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-bold text-amber-800">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  <span>Auto-deletes in {formatRemaining(item.expiresAt)}</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => triggerDownload(`${item.baseName}.md`, item.mdBody, 'text/markdown;charset=utf-8')}
                  className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-3 py-1.5 font-extrabold text-indigo-950 hover:bg-violet-100 cursor-pointer"
                >
                  <FileCode className="h-3.5 w-3.5 text-violet-700" aria-hidden="true" />
                  <span>.MD</span>
                  <Download className="h-3 w-3" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => triggerDownload(`${item.baseName}.doc`, item.wordHtml, 'application/msword;charset=utf-8')}
                  className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-3 py-1.5 font-extrabold text-sky-950 hover:bg-sky-100 cursor-pointer"
                >
                  <FileType className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
                  <span>Word (.doc)</span>
                  <Download className="h-3 w-3" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => triggerDownload(`${item.baseName}.txt`, item.txtBody, 'text/plain;charset=utf-8')}
                  className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-extrabold text-emerald-950 hover:bg-emerald-100 cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                  <span>.TXT</span>
                  <Download className="h-3 w-3" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => persistLocal(items.filter((x) => x.id !== item.id))}
                  aria-label={`Delete ${item.baseName} temporary conversion`}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-100 text-rose-700 hover:bg-rose-200 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
