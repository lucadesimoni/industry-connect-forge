import { lazy, Suspense, useEffect, useState } from 'react';
import { Loader2, MessageSquare, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ErrorBoundary } from './ErrorBoundary';
import { scopeKey, type ForgeGuideScope } from '@/lib/forgeGuide';

// The chat brings its own Markdown, code and diagram renderers, which are larger
// than the rest of the app: load them with the first use, not with the first page
const loadDialog = () => import('./ForgeGuideDialog');
const ForgeGuideDialog = lazy(() => loadDialog().then(m => ({ default: m.ForgeGuideDialog })));
/** Start loading when the user is about to open the chat; a failure is shown on open. */
const preloadDialog = () => { loadDialog().catch(() => undefined); };

const BUTTON = 'fixed bottom-20 right-4 z-40 h-12 gap-2 rounded-full px-4 shadow-lg md:bottom-6 md:right-6';

/**
 * Floating chat button, available on every screen. It opens Forge Guide for
 * what is in view: the selected asset, the selected UNS node, or the plant.
 */
export const ForgeGuideLauncher = ({ scope, open, onOpenChange }: {
  scope: ForgeGuideScope;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) => {
  // Stays mounted after the first opening, so closing keeps the conversation
  const [used, setUsed] = useState(open);
  useEffect(() => { if (open) setUsed(true); }, [open]);

  return (
    <>
      {!open && (
        <Button
          onClick={() => onOpenChange(true)}
          onPointerEnter={preloadDialog}
          onFocus={preloadDialog}
          className={BUTTON}
          aria-label={`Ask Forge Guide about ${scope.label}`}
          title={`Ask Forge Guide about ${scope.label}`}
        >
          <MessageSquare className="h-5 w-5" />
          <span className="hidden sm:inline">Ask Forge Guide</span>
        </Button>
      )}
      {used && (
        <ErrorBoundary
          fallback={open && (
            <Button role="alert" variant="destructive" className={BUTTON} onClick={() => window.location.reload()}>
              <RefreshCw className="h-5 w-5" />Chat could not be loaded – reload page
            </Button>
          )}
        >
          <Suspense fallback={open && <Button disabled className={BUTTON}><Loader2 className="h-5 w-5 animate-spin" />Opening chat…</Button>}>
            <ForgeGuideDialog key={scopeKey(scope)} scope={scope} open={open} onOpenChange={onOpenChange} />
          </Suspense>
        </ErrorBoundary>
      )}
    </>
  );
};
