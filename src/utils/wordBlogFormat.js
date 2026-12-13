import mammoth from 'mammoth';
import { BLOG_READING_STYLES } from '../data/blogData';

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function styleTemplateBody(styleId) {
  switch (styleId) {
    case 'magazine':
      return [
        '## Spotlight Feature: Opening Spread',
        'Write your opening magazine feature story here. The opening paragraph automatically receives a bold crimson editorial drop cap across the two-page magazine spread.',
        '',
        '> Add an editorial pull-quote here for the top-right hero image overlay.',
        '',
        '## Field Notes & Visual Context',
        'Continue your magazine story here. Separate sections with headings so each spread flows naturally across two-page layouts with image placeholders.',
        '',
        '## At a Glance: Key Highlights',
        '- Highlight one (renders in the tinted magazine sidebar box)',
        '- Highlight two (great for locations, dates, or reading takeaways)',
        '- Highlight three (remember to attach extra photos in Magazine Image Placeholders)',
      ];
    case 'research':
      return [
        '## Abstract & Research Question',
        'State the core thesis, literary texts examined, and critical framework.',
        '',
        '## Critical Analysis',
        'Develop your close reading and theoretical argument here.',
        '',
        '## Key Findings',
        '- Primary textual evidence or citation',
        '- Implications for contemporary scholarship',
      ];
    case 'poetry':
      return [
        'Line one of your opening stanza,',
        'Line two with rhythm and pause,',
        'Line three carrying image and memory.',
        '',
        'Second stanza continues here,',
        'Each blank line begins a new verse block.',
      ];
    case 'movie':
      return [
        '## Screening Overview',
        'Introduce the film, director, language, and central visual motif.',
        '',
        '## Cinematography, Sound & Subtitling',
        'Reflect on performances, framing, music, and cultural translation.',
        '',
        '> Memorable line or scene from the film',
      ];
    default:
      return [
        '## Lead Dispatch',
        'Write your opening broadsheet paragraph here. The first letter will automatically display as an editorial drop cap.',
        '',
        '## Deeper Perspective',
        'Continue your essay with clear subheadings, quotes, and bullet points.',
        '',
        '> Highlight a key literary reflection or pull-quote here.',
        '',
        '- Supporting observation one',
        '- Supporting observation two',
      ];
  }
}

export function downloadWordStyleTemplate(postForm) {
  const styleId = postForm?.readingStyle || 'newspaper';
  const styleMeta = BLOG_READING_STYLES.find((s) => s.id === styleId) || BLOG_READING_STYLES[0];
  const title = postForm?.title?.trim() || `Sample ${styleMeta.label} Essay`;
  const category = postForm?.category || 'Academia';
  const excerpt =
    postForm?.excerpt?.trim() ||
    `Short summary excerpt for this ${styleMeta.label} post.`;
  const bodyLines = postForm?.body?.trim()
    ? postForm.body.trim().split(/\r?\n/)
    : styleTemplateBody(styleId);

  const bodyHtml = bodyLines
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return '<p><br/></p>';
      if (trimmed.startsWith('## ')) return `<h2>${escapeHtml(trimmed.slice(3))}</h2>`;
      if (trimmed.startsWith('# ')) return `<h1>${escapeHtml(trimmed.slice(2))}</h1>`;
      if (trimmed.startsWith('> ')) return `<blockquote>${escapeHtml(trimmed.slice(2))}</blockquote>`;
      if (/^[-*•]\s+/.test(trimmed)) return `<p>• ${escapeHtml(trimmed.replace(/^[-*•]\s+/, ''))}</p>`;
      return `<p>${escapeHtml(trimmed)}</p>`;
    })
    .join('\n');

  const docHtml = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(title)}</title>
<style>
  body { font-family: Georgia, serif; line-height: 1.6; color: #1f140c; padding: 24px; }
  .meta { font-family: Calibri, sans-serif; font-size: 11pt; color: #6b4832; margin-bottom: 12px; }
  h1, h2 { color: #7c1d1d; }
  blockquote { border-left: 3px solid #9f1239; padding-left: 12px; font-style: italic; color: #3f1c0b; }
</style>
</head>
<body>
  <p class="meta"><strong>Style:</strong> ${escapeHtml(styleId)}</p>
  <p class="meta"><strong>Title:</strong> ${escapeHtml(title)}</p>
  <p class="meta"><strong>Category:</strong> ${escapeHtml(category)}</p>
  <p class="meta"><strong>Excerpt:</strong> ${escapeHtml(excerpt)}</p>
  <hr />
  ${bodyHtml}
</body>
</html>`;

  const blob = new Blob(['\ufeff', docHtml], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `mizpah-blog-${styleId}-template.doc`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function parseBlogWordFile(file) {
  const lower = (file.name || '').toLowerCase();
  let rawText = '';

  if (lower.endsWith('.docx')) {
    const buffer = await file.arrayBuffer();
    const { value: html } = await mammoth.convertToHtml({ arrayBuffer: buffer });
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const blocks = [];
    for (const el of doc.body.children) {
      const tag = el.tagName.toLowerCase();
      const text = (el.textContent || '').trim();
      if (!text) continue;
      if (tag === 'h1' || tag === 'h2' || tag === 'h3') {
        blocks.push(`## ${text}`);
      } else if (tag === 'blockquote') {
        blocks.push(`> ${text}`);
      } else if (tag === 'ul') {
        const items = Array.from(el.querySelectorAll('li'))
          .map((li) => `- ${(li.textContent || '').trim()}`)
          .filter((s) => s.length > 2);
        if (items.length) blocks.push(items.join('\n'));
      } else if (tag === 'ol') {
        const items = Array.from(el.querySelectorAll('li'))
          .map((li, idx) => `${idx + 1}. ${(li.textContent || '').trim()}`)
          .filter((s) => s.length > 3);
        if (items.length) blocks.push(items.join('\n'));
      } else {
        blocks.push(text);
      }
    }
    rawText = blocks.join('\n\n');
  } else {
    const text = await file.text();
    if (text.includes('<html') || text.includes('<body')) {
      const doc = new DOMParser().parseFromString(text, 'text/html');
      const blocks = [];
      for (const el of doc.body.children) {
        const tag = el.tagName.toLowerCase();
        const t = (el.textContent || '').trim();
        if (!t) continue;
        if (tag === 'h1' || tag === 'h2' || tag === 'h3') blocks.push(`## ${t}`);
        else if (tag === 'blockquote') blocks.push(`> ${t}`);
        else blocks.push(t);
      }
      rawText = blocks.join('\n\n');
    } else {
      rawText = text.trim();
    }
  }

  const lines = rawText.split(/\n\s*\n/);
  const parsed = { title: '', category: '', excerpt: '', readingStyle: '', bodyBlocks: [] };
  for (const block of lines) {
    const t = block.trim();
    if (/^Title:\s*/i.test(t) && !parsed.title) {
      parsed.title = t.replace(/^Title:\s*/i, '').trim();
    } else if (/^Category:\s*/i.test(t) && !parsed.category) {
      parsed.category = t.replace(/^Category:\s*/i, '').trim();
    } else if (/^Excerpt:\s*/i.test(t) && !parsed.excerpt) {
      parsed.excerpt = t.replace(/^Excerpt:\s*/i, '').trim();
    } else if (/^Style:\s*/i.test(t) && !parsed.readingStyle) {
      const candidate = t.replace(/^Style:\s*/i, '').trim().toLowerCase();
      if (BLOG_READING_STYLES.some((s) => s.id === candidate)) {
        parsed.readingStyle = candidate;
      }
    } else {
      parsed.bodyBlocks.push(t);
    }
  }

  return {
    title: parsed.title,
    category: parsed.category,
    excerpt: parsed.excerpt,
    readingStyle: parsed.readingStyle,
    body: parsed.bodyBlocks.join('\n\n'),
  };
}
