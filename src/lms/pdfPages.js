import { useEffect, useState } from 'react';

const MAX_PAGES = 300;
let pdfjsPromise;

// pdf.js is large, so it only loads when a flipbook is opened
function loadPdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]).then(([pdfjs, worker]) => {
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      return pdfjs;
    });
  }
  return pdfjsPromise;
}

function canvasToUrl(canvas) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob ? URL.createObjectURL(blob) : canvas.toDataURL('image/jpeg', 0.86)), 'image/jpeg', 0.86);
  });
}

/**
 * The text runs on a page with their boxes as fractions of the page size,
 * so search hits can be highlighted on top of the page image.
 */
async function pageWords(pdfjs, page, viewport) {
  try {
    const content = await page.getTextContent();
    const out = [];
    for (const item of content.items) {
      if (!item.str || !item.str.trim()) continue;
      const tx = pdfjs.Util.transform(viewport.transform, item.transform);
      const h = Math.hypot(tx[2], tx[3]);
      const w = item.width * viewport.scale;
      out.push({
        str: item.str,
        x: tx[4] / viewport.width,
        y: (tx[5] - h) / viewport.height,
        w: w / viewport.width,
        h: (h * 1.2) / viewport.height,
      });
    }
    return out;
  } catch {
    return [];
  }
}

/** Every place a search term appears, grouped by page: { [pageIndex]: [{ x, y, w, h }] } plus a list of results. */
export function searchPages(pages, query) {
  const q = query.trim().toLowerCase();
  const boxes = {};
  const results = [];
  if (q.length < 2) return { boxes, results };
  pages.forEach((page, index) => {
    (page.words || []).forEach((run) => {
      const lower = run.str.toLowerCase();
      let at = lower.indexOf(q);
      while (at !== -1) {
        const len = run.str.length || 1;
        (boxes[index] ||= []).push({
          x: run.x + run.w * (at / len),
          y: run.y,
          w: Math.max(run.w * (q.length / len), 0.01),
          h: run.h,
        });
        if (results.length < 200) {
          const start = Math.max(0, at - 30);
          results.push({ index, snippet: `${start > 0 ? '…' : ''}${run.str.slice(start, at + q.length + 40)}` });
        }
        at = lower.indexOf(q, at + q.length);
      }
    });
  });
  return { boxes, results };
}

/**
 * Turns a PDF (a URL or a File) into page images.
 * Returns { pages: [{ src }], aspect, status: 'idle' | 'loading' | 'ready' | 'error', total }.
 */
export function usePdfPages(source, targetWidth = 1100) {
  const [state, setState] = useState({ pages: [], aspect: 0.707, status: 'idle', total: 0 });

  useEffect(() => {
    if (!source) {
      setState({ pages: [], aspect: 0.707, status: 'idle', total: 0 });
      return undefined;
    }
    let cancelled = false;
    const made = [];
    setState({ pages: [], aspect: 0.707, status: 'loading', total: 0 });

    (async () => {
      try {
        const pdfjs = await loadPdfjs();
        const data = source instanceof Blob ? { data: new Uint8Array(await source.arrayBuffer()) } : { url: source };
        const doc = await pdfjs.getDocument({ ...data, isEvalSupported: false }).promise;
        const total = Math.min(doc.numPages, MAX_PAGES);
        for (let n = 1; n <= total; n += 1) {
          if (cancelled) return;
          const page = await doc.getPage(n);
          const base = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({ scale: targetWidth / base.width });
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(viewport.width);
          canvas.height = Math.round(viewport.height);
          await page.render({ canvasContext: canvas.getContext('2d'), viewport, canvas }).promise;
          const src = await canvasToUrl(canvas);
          made.push(src);
          const words = await pageWords(pdfjs, page, viewport);
          if (cancelled) return;
          setState((prev) => ({
            pages: [...prev.pages, { src, words }],
            aspect: n === 1 ? base.width / base.height : prev.aspect,
            status: n === total ? 'ready' : 'loading',
            total,
          }));
        }
      } catch {
        if (!cancelled) setState((prev) => ({ ...prev, status: 'error' }));
      }
    })();

    return () => {
      cancelled = true;
      made.forEach((src) => src.startsWith('blob:') && URL.revokeObjectURL(src));
    };
  }, [source, targetWidth]);

  return state;
}
