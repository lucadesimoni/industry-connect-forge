import { Component, ErrorInfo, ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ErrorBoundaryProps {
  children: ReactNode;
  /** Shown instead of the full-page message. */
  fallback?: ReactNode;
}

/**
 * Keeps a failure from leaving a blank page. The usual cause is a tab that was
 * open during a release: the parts it loads on demand have new file names, so
 * a reload fixes it. Reloading stays the user's choice, unsaved input is theirs.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Screen failed to render', error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    if (this.props.fallback !== undefined) return this.props.fallback;
    return (
      <div role="alert" className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-6 text-center">
        <h1 className="text-lg font-semibold">This page could not be loaded</h1>
        <p className="max-w-md text-sm text-muted-foreground">
          There may be a newer version of the app, or the connection was interrupted. Your stored data is not affected.
        </p>
        <Button onClick={() => window.location.reload()}><RefreshCw className="mr-2 h-4 w-4" />Reload</Button>
      </div>
    );
  }
}
