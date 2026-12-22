import { useEffect, useRef, useState } from 'react';
import { liveConnection, LiveStatus } from '@/lib/liveMqttClient';
import { LiveScope, LiveSnapshot, LiveStore } from '@/lib/liveUns';

/** Status of the app-wide live MQTT connection. */
export const useLiveStatus = () => {
  const [state, setState] = useState<{ status: LiveStatus; error?: string }>({ status: liveConnection.status, error: liveConnection.lastError });
  useEffect(() => liveConnection.onStatus((status, error) => setState({ status, error })), []);
  return state;
};

const EMPTY: LiveSnapshot = { devices: [], topics: [], messages: 0 };
/** Re-render at most this often, however busy the broker is. */
const REFRESH_MS = 500;

/**
 * Live state of a scope (UNS node or movable asset; keep the object stable
 * between renders): subscribes on the shared connection and keeps the latest values. `paused` freezes the view (messages
 * are still collected).
 */
export const useLiveUns = (scope: LiveScope, paused: boolean) => {
  const storeRef = useRef(new LiveStore());
  const [snapshot, setSnapshot] = useState<LiveSnapshot>(EMPTY);

  useEffect(() => {
    const store = new LiveStore();
    storeRef.current = store;
    setSnapshot(EMPTY);
    const offMessage = liveConnection.onMessage((topic, payload, retained) => {
      if (scope.accepts(topic)) store.handle(topic, payload, Date.now(), retained);
    });
    const unsubscribe = liveConnection.subscribe(scope.subscriptions);
    return () => { offMessage(); unsubscribe(); };
  }, [scope]);

  useEffect(() => {
    if (paused) return;
    let seen = -1;
    const timer = setInterval(() => {
      const store = storeRef.current;
      if (store.version !== seen) { seen = store.version; setSnapshot(store.snapshot()); }
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [paused, scope]);

  return snapshot;
};
