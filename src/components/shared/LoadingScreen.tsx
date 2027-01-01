import appIcon from '@/assets/app-icon-96.png';

/** Full-page placeholder while the session or a screen is loading. */
export const LoadingScreen = () => (
  <div className="min-h-screen bg-background flex items-center justify-center" role="status">
    <div className="flex flex-col items-center gap-4">
      <img src={appIcon} alt="Industry Connect Forge" width={48} height={48} className="h-12 w-12 rounded-xl animate-pulse" />
      <p className="text-muted-foreground">Loading...</p>
    </div>
  </div>
);
