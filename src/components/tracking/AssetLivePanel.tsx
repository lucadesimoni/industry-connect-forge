import { useMemo } from 'react';
import { TrackedAsset } from '@/types/industrial';
import { liveScopeForAsset } from '@/lib/liveUns';
import { LivePanel } from '@/components/uns/LiveDataPanel';

/** Live messages of one movable asset (enterprise/assets/{id}/#), read-only. */
export const AssetLivePanel = ({ asset }: { asset: TrackedAsset }) => {
  const scope = useMemo(() => liveScopeForAsset(asset.assetId), [asset.assetId]);
  return <LivePanel scope={scope} />;
};
