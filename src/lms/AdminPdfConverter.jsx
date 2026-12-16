import { useEffect, useState } from 'react';
import { Clock, Download, FileCode, FileText, FileType, Trash2, UploadCloud } from 'lucide-react';

const TMP_STORAGE_KEY = 'mizpah_admin_pdf_converter_tmp';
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

  // Auto-purge expired items every minute (3-hour TTL, never saved to database)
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

  const handlePdfSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a valid .pdf file.');
      return;
    }

    setError('');
    setConverting(true);
    try {
      const pdfjs = await getPdfjs();
      const buffer = await file.arrayBuffer();
      const doc = await pdfjs.getDocument({ data: buffer }).promise;

      const pages = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        const textContent = await page.getTextContent();
        const line = textContent.items.map((it) => it.str).join(' ').replace(/\s+/g, ' ').trim();
        pages.push({ pageNum: i, text: line });
      }

      const baseName = file.name.replace(/\.pdf$/i, '');
      const txtBody = pages.map((p) => `--- Page ${p.pageNum} ---\n${p.text}`).join('\n\n');
      const mdBody = `# ${baseName}\n\n` + pages.map((p) => `## Page ${p.pageNum}\n\n${p.text}`).join('\n\n');
      const wordHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(baseName)}</title></head><body><h1>${escapeHtml(baseName)}</h1>${pages
        .map((p) => `<h2>Page ${p.pageNum}</h2><p>${escapeHtml(p.text)}</p>`)
        .join('')}</body></html>`;

      const entry = {
        id: `conv-${Date.now()}`,
        baseName,
        pageCount: doc.numPages,
        txtBody,
        mdBody,
        wordHtml,
        expiresAt: Date.now() + THREE_HOURS_MS,
      };

      persistLocal([entry, ...readValidTempItems()].slice(0, 5));
    } catch (err) {
      setError(err?.message || 'Could not convert this PDF.');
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
            PDF to Markdown (.md), Word (.doc) &amp; Text (.txt) Converter
          </h3>
        </div>
        <label className="clay-pill-purple inline-flex items-center gap-2 px-4 py-2 text-xs font-extrabold cursor-pointer">
          <UploadCloud className="h-4 w-4" aria-hidden="true" />
          <span>{converting ? 'Converting PDF…' : 'Upload PDF to Convert'}</span>
          <input
            type="file"
            accept="application/pdf,.pdf"
            onChange={handlePdfSelect}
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
          Upload any PDF to convert it into downloadable <strong>.md</strong>, <strong>.doc (Word)</strong>, and{' '}
          <strong>.txt</strong> files. Files stay only in your browser for 3 hours and are never saved in the database.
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
                  {item.baseName}.pdf ({item.pageCount} page{item.pageCount === 1 ? '' : 's'})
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
