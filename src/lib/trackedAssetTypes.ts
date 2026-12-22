/**
 * Movable assets the app offers. The database accepts the same values
 * (validate_tracked_asset, latest migration); trackedAssetTypes.test.ts keeps
 * both in step.
 */
export interface TrackedAssetType {
  value: string;
  label: string;
  placeholder: string;
  /** Telemetry topics below enterprise/assets/{id}/ */
  telemetry: string[];
}

const LOGISTICS = ['telemetry/location', 'telemetry/temperature', 'telemetry/shock'];
/** Queued on the way and delivered later: never overwrites the newest position (ADR 0005). */
const VEHICLE = ['telemetry/location', 'telemetry/location/late'];

export const TRACKED_ASSET_TYPES: TrackedAssetType[] = [
  { value: 'container', label: 'Container', placeholder: 'Transport container for…', telemetry: LOGISTICS },
  { value: 'pallet', label: 'Pallet', placeholder: 'Pallet for…', telemetry: LOGISTICS },
  { value: 'carrier', label: 'Carrier', placeholder: 'Workpiece carrier for…', telemetry: LOGISTICS },
  { value: 'sensor', label: 'Mobile sensor', placeholder: 'Sensor for…', telemetry: LOGISTICS },
  { value: 'tool', label: 'Tool', placeholder: 'Tool for…', telemetry: LOGISTICS },
  { value: 'aircraft', label: 'Aircraft', placeholder: 'Type and registration', telemetry: VEHICLE },
  { value: 'vehicle', label: 'Vehicle', placeholder: 'Type and number plate', telemetry: VEHICLE },
  { value: 'edge_device', label: 'Edge device', placeholder: 'Device and what it is fitted to', telemetry: [] },
];

export const trackedAssetTypeLabel = (value: string): string =>
  TRACKED_ASSET_TYPES.find(t => t.value === value)?.label ?? value;

export const telemetryTopicsOf = (value: string): string[] =>
  TRACKED_ASSET_TYPES.find(t => t.value === value)?.telemetry ?? LOGISTICS;
