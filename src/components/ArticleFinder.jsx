import { useCallback, useEffect, useRef, useState } from 'react';
import { ExternalLink, FileText, Search } from 'lucide-react';
import { doiLink, findArticle, parseDoi } from '../articleLookup';

const EXAMPLE_DOI = '10.18510/hssr.2022.1019';

const primaryLink =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-white no-underline';
const secondaryLink =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-bold no-underline';
const secondaryStyle = {
  backgroundColor: 'var(--bg-elevated)',
  border: '1px solid var(--border-strong)',
  color: 'var(--text-primary)',
};

function OutLink({ href, primary, icon: Icon = ExternalLink, children }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={primary ? primaryLink : secondaryLink}
      style={primary ? { backgroundColor: 'var(--accent)' } : secondaryStyle}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{children}</span>
      <span className="visually-hidden">(opens in a new tab)</span>
    </a>
  );
}

function authorLine(authors) {
  if (authors.length <= 6) return authors.join(', ');
  return `${authors.slice(0, 6).join(', ')} and ${authors.length - 6} more`;
}

function Result({ article }) {
  const { copy, doi } = article;
  const scholar = `https://scholar.google.com/scholar?q=${encodeURIComponent(article.title || doi)}`;
  const details = copy && [copy.host && `From ${copy.host}`, copy.version, copy.license].filter(Boolean);

  return (
    <article
      className="rounded-2xl p-5 sm:p-8"
      style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-strong)' }}
    >
      <h2 className="break-anywhere font-serif text-2xl leading-snug sm:text-3xl">
        {article.title || 'Untitled record'}
      </h2>
      {article.authors.length > 0 && (
        <p className="mt-3 text-base" style={{ color: 'var(--text-secondary)' }}>
          {authorLine(article.authors)}
        </p>
      )}
      <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
        {[article.venue, article.year].filter(Boolean).join(', ')}
      </p>
      <p className="break-anywhere mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
        DOI {doi}
      </p>

      {article.retracted && (
        <p
          className="mt-5 rounded-xl px-4 py-3 text-sm font-semibold"
          style={{ backgroundColor: 'var(--error-bg)', color: 'var(--error)' }}
        >
          This article has been retracted. Check the publisher’s notice before citing it.
        </p>
      )}

      <div className="mt-6 border-t pt-6" style={{ borderColor: 'var(--border-subtle)' }}>
        {copy ? (
          <>
            <p className="font-semibold" style={{ color: 'var(--success)' }}>
              Free to read
            </p>
            {details.length > 0 && (
              <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                {details.join('. ')}
              </p>
            )}
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              {copy.pdfUrl ? (
                <OutLink href={copy.pdfUrl} primary icon={FileText}>
                  View or download PDF
                </OutLink>
              ) : (
                <OutLink href={copy.pageUrl} primary>
                  Read the full article
                </OutLink>
              )}
              <OutLink href={doiLink(doi)}>Publisher’s page</OutLink>
            </div>
          </>
        ) : (
          <>
            <p className="font-semibold">
              {article.copyChecked ? 'No free copy found' : 'Could not check for a free copy'}
            </p>
            <p className="prose-pretty mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
              {article.copyChecked
                ? 'The publisher may ask for payment or a college login. Students and staff of government colleges and universities in India may have access through One Nation One Subscription. Many authors will also send a copy if you email them.'
                : 'The article exists, but its open-access record is not available right now. The publisher’s page will show whether it is free.'}
            </p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <OutLink href={doiLink(doi)} primary>
                Publisher’s page
              </OutLink>
              <OutLink href={scholar} icon={Search}>
                Search Google Scholar
              </OutLink>
              {article.copyChecked && (
                <OutLink href="https://www.onos.gov.in/">One Nation One Subscription</OutLink>
              )}
            </div>
          </>
        )}
      </div>
    </article>
  );
}

export default function ArticleFinder() {
  const [text, setText] = useState('');
  // status: idle | invalid | loading | found | missing | error
  const [state, setState] = useState({ status: 'idle' });
  const requestRef = useRef(null);
  const inputRef = useRef(null);

  const search = useCallback(async (value) => {
    requestRef.current?.abort();
    const doi = parseDoi(value);
    if (!doi) {
      setState({ status: 'invalid' });
      inputRef.current?.focus();
      return;
    }
    const request = new AbortController();
    requestRef.current = request;
    setState({ status: 'loading', doi });
    // Keeps the search in the address bar, so a result can be shared or reloaded
    window.history.replaceState(null, '', `${window.location.pathname}?doi=${encodeURIComponent(doi)}`);
    try {
      const article = await findArticle(doi, request.signal);
      if (!request.signal.aborted) setState(article ? { status: 'found', article } : { status: 'missing', doi });
    } catch {
      if (!request.signal.aborted) setState({ status: 'error', doi });
    }
  }, []);

  useEffect(() => {
    const shared = new URLSearchParams(window.location.search).get('doi');
    if (shared) {
      setText(shared);
      search(shared);
    }
    return () => requestRef.current?.abort();
  }, [search]);

  const tryExample = () => {
    setText(EXAMPLE_DOI);
    search(EXAMPLE_DOI);
  };

  const invalid = state.status === 'invalid';

  return (
    <section className="py-12 sm:py-20" aria-labelledby="article-finder-title">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <h1 id="article-finder-title" className="fluid-section-title">
          Find an article
        </h1>
        <p className="prose-pretty mt-4 text-base" style={{ color: 'var(--text-secondary)' }}>
          Paste a DOI to see the article’s details. If a free, legal copy exists, you can view or
          download it. If not, you get a link to the publisher.
        </p>

        <form
          className="mt-8"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            search(text);
          }}
        >
          <label htmlFor="doi-input" className="mb-2 block text-sm font-semibold">
            DOI number or link
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              ref={inputRef}
              id="doi-input"
              className="field-control sm:flex-1"
              type="text"
              inputMode="url"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck="false"
              placeholder={EXAMPLE_DOI}
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                if (invalid) setState({ status: 'idle' });
              }}
              aria-invalid={invalid}
              aria-describedby={invalid ? 'doi-error' : 'doi-hint'}
            />
            <button
              type="submit"
              className={`${primaryLink} cursor-pointer`}
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              Find article
            </button>
          </div>
          {invalid ? (
            <p id="doi-error" role="alert" className="mt-2 text-sm font-medium" style={{ color: 'var(--error)' }}>
              That does not look like a DOI. It starts with 10. and has a slash, like {EXAMPLE_DOI}.
            </p>
          ) : (
            <p id="doi-hint" className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>
              The DOI is usually on the article’s first page.{' '}
              <button
                type="button"
                onClick={tryExample}
                className="cursor-pointer font-semibold underline underline-offset-4"
                style={{ color: 'var(--accent-strong)' }}
              >
                Try one of Mizpah’s articles
              </button>
            </p>
          )}
        </form>

        <div className="mt-10" aria-live="polite" aria-busy={state.status === 'loading'}>
          {state.status === 'loading' && (
            <p style={{ color: 'var(--text-secondary)' }}>Looking up {state.doi}…</p>
          )}
          {state.status === 'missing' && (
            <div>
              <p className="font-semibold">No article found for {state.doi}</p>
              <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                Check the number for a missing or extra character, or{' '}
                <a
                  href={doiLink(state.doi)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold underline underline-offset-4"
                  style={{ color: 'var(--accent-strong)' }}
                >
                  try it on doi.org
                </a>
                .
              </p>
            </div>
          )}
          {state.status === 'error' && (
            <div>
              <p className="font-semibold">The lookup did not go through</p>
              <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                Check your connection and try again in a minute.
              </p>
              <button
                type="button"
                onClick={() => search(state.doi)}
                className={`${secondaryLink} mt-4 cursor-pointer`}
                style={secondaryStyle}
              >
                Try again
              </button>
            </div>
          )}
          {state.status === 'found' && <Result article={state.article} />}
        </div>
      </div>
    </section>
  );
}
