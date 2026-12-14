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
          if (cancelled) return;
          setState((prev) => ({
            pages: [...prev.pages, { src }],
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
