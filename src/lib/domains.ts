/**
 * What a site stands for: a plant, an airfield, a building or infrastructure
 * (ADR 0004). The hierarchy itself does not change: five levels, one topic
 * scheme, one RDS rule. A domain only gives the levels the names people in
 * that field use. It is stored once, on the Site node, and applies below it.
 */
import { Domain, ISA95Level, UNSNode } from '@/types/industrial';

export interface DomainProfile {
  label: string;
  hint: string;
  /** Name of each level in this domain. */
  levels: Record<ISA95Level, string>;
  /** Examples for the name field. */
  examples: Record<ISA95Level, string>;
  /** Object class of the location designation (descriptive, not an IEC 81346-2 class). */
  objectClass: Record<ISA95Level, string>;
  /** Closest IFC class (ISO 16739-1), for the exchange with BIM models. */
  ifc?: Partial<Record<ISA95Level, string>>;
}

export const DEFAULT_DOMAIN: Domain = 'industry';

export const DOMAINS: Record<Domain, DomainProfile> = {
  industry: {
    label: 'Industry',
    hint: 'Plants, lines and machines (ISA-95)',
    levels: { Enterprise: 'Enterprise', Site: 'Site', Area: 'Area', Line: 'Line', Cell: 'Cell' },
    examples: { Enterprise: 'Acme', Site: 'Plant-North', Area: 'Hall3', Line: 'AssemblyLine1', Cell: 'Station01' },
    objectClass: { Enterprise: 'ENT', Site: 'SITE', Area: 'AREA', Line: 'LN', Cell: 'CELL' },
  },
  aviation: {
    label: 'Aviation',
    hint: 'Airfields, hangars and stands. Aircraft move, so add them as movable assets',
    levels: { Enterprise: 'Operator', Site: 'Airfield', Area: 'Hangar or apron', Line: 'Bay', Cell: 'Stand' },
    examples: { Enterprise: 'Acme', Site: 'Airfield-1', Area: 'Hangar-2', Line: 'Bay-A', Cell: 'Stand-04' },
    objectClass: { Enterprise: 'ENT', Site: 'AFLD', Area: 'HGR', Line: 'BAY', Cell: 'STAND' },
  },
  building: {
    label: 'Building',
    hint: 'Properties, buildings, storeys and rooms. Equipment is an AAS linked to its room',
    levels: { Enterprise: 'Owner', Site: 'Property', Area: 'Building', Line: 'Storey', Cell: 'Room' },
    examples: { Enterprise: 'Acme', Site: 'Campus-West', Area: 'Building-A', Line: 'Storey-02', Cell: 'Room-214' },
    objectClass: { Enterprise: 'ENT', Site: 'PROP', Area: 'BLDG', Line: 'STOREY', Cell: 'ROOM' },
    ifc: { Site: 'IfcSite', Area: 'IfcBuilding', Line: 'IfcBuildingStorey', Cell: 'IfcSpace' },
  },
  infrastructure: {
    label: 'Infrastructure',
    hint: 'Road, rail, energy and water networks with their structures',
    levels: { Enterprise: 'Operator', Site: 'Network', Area: 'Section', Line: 'Structure', Cell: 'Component' },
    examples: { Enterprise: 'Acme', Site: 'Road-Network', Area: 'Section-12', Line: 'Bridge-07', Cell: 'Bearing-2' },
    objectClass: { Enterprise: 'ENT', Site: 'NET', Area: 'SECT', Line: 'STRUCT', Cell: 'COMP' },
    ifc: { Line: 'IfcFacility', Cell: 'IfcFacilityPart' },
  },
};

export const DOMAIN_KEYS = Object.keys(DOMAINS) as Domain[];

/** A stored value may come from an import: accept known domains only. */
export const isDomain = (value: unknown): value is Domain =>
  typeof value === 'string' && Object.prototype.hasOwnProperty.call(DOMAINS, value);

/** Domain of a node: its own, else that of the nearest node above (cycle-safe). */
export const domainOfNode = (node: UNSNode | null | undefined, nodes: UNSNode[]): Domain => {
  const seen = new Set<string>();
  let current = node ?? undefined;
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    if (isDomain(current.metadata?.domain)) return current.metadata.domain;
    const parentId: string | null = current.parentId;
    current = parentId ? nodes.find(n => n.id === parentId) : undefined;
  }
  return DEFAULT_DOMAIN;
};

/** Name of a level as used in the node's domain, e.g. "Storey" for a Line in a building. */
export const levelLabel = (node: UNSNode, nodes: UNSNode[]): string =>
  DOMAINS[domainOfNode(node, nodes)].levels[node.level] ?? node.level;
