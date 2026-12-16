import { Check, CircleAlert, LoaderCircle, LogOut, RotateCcw, Smartphone } from 'lucide-react';

const MESSAGES = {
  idle: 'Edit mode is on',
  saving: 'Saving…',
  saved: 'Saved. Visitors can see it.',
  error: 'Not saved',
  'load-error': 'Could not load the saved content, so editing is paused',
};

/** Shown only to the signed-in client. */
export default function ClientEditBar({ status, onRetry, onUndo, canUndo = false, onSignOut, onAddDevice, earlierEdits, onUseEarlier, onSkipEarlier }) {
  const failed = status === 'error' || status === 'load-error';
  const Icon = failed ? CircleAlert : status === 'saving' ? LoaderCircle : Check;
  const button = 'min-h-9 rounded-full px-3.5 text-xs font-bold cursor-pointer';

  return (
    <div
      className="no-print fixed inset-x-3 bottom-3 z-40 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] flex-wrap items-center justify-center gap-2 rounded-3xl px-4 py-2 shadow-2xl"
      style={{ backgroundColor: '#0d1426', border: '1px solid #3b4a75', color: '#ffffff' }}
    >
      {earlierEdits ? (
        <>
          <p className="text-xs font-semibold">
            This browser has earlier edits that visitors cannot see. Publish them?
          </p>
          <button type="button" onClick={onUseEarlier} className={button} style={{ backgroundColor: '#2f74dc', color: '#1a0d00' }}>
            Publish them
          </button>
          <button type="button" onClick={onSkipEarlier} className={button} style={{ border: '1px solid #64748b' }}>
            No, skip
          </button>
        </>
      ) : (
        <>
          <p role="status" className="inline-flex items-center gap-2 text-xs font-semibold">
            <Icon
              className={`h-4 w-4 ${status === 'saving' ? 'animate-spin' : ''}`}
              style={{ color: failed ? '#fca5a5' : '#4ade80' }}
              aria-hidden="true"
            />
            {MESSAGES[status]}
          </p>
          {failed && (
            <button type="button" onClick={onRetry} className={button} style={{ backgroundColor: '#2f74dc', color: '#1a0d00' }}>
              Try again
            </button>
          )}
          {canUndo && onUndo && (
            <button
              type="button"
              onClick={onUndo}
              className={`${button} inline-flex items-center gap-1.5`}
              style={{ backgroundColor: '#fbbf24', color: '#1e1b4b' }}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Undo
            </button>
          )}
          {onAddDevice && (
            <button
              type="button"
              onClick={onAddDevice}
              className={`${button} inline-flex items-center gap-1.5`}
              style={{ border: '1px solid #64748b' }}
            >
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              Add a device
            </button>
          )}
          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              className={`${button} inline-flex items-center gap-1.5`}
              style={{ border: '1px solid #64748b' }}
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign out
            </button>
          )}
        </>
      )}
    </div>
  );
}
