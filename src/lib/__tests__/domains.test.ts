/** Domains (ADR 0004) and data of an edge gateway (ADR 0005). */
import { describe, expect, it } from 'vitest';
import { Domain, ISA95Level, UNSNode } from '@/types/industrial';
import { SUBMODEL_TEMPLATES } from '../aasTemplates';
import { parseAASImport } from '../aasExportImport';
import { DOMAINS, DOMAIN_KEYS, domainOfNode, isDomain, levelLabel } from '../domains';
import { buildLocationRDSDesignation, buildUNSMetadata, ISA95_LEVEL_ORDER, regenerateUNSMetadata, validateRDSDesignation } from '../hierarchyUtils';
import { liveScopeForAsset, liveScopeForNode } from '../liveUns';
import { generateAssetTopics } from '../trackingTopics';
import { validateAssetId, validateUNSNodeName } from '../validation';
import gateway from './fixtures/edge-gateway-environment.json';

const at = new Date(0);
const tree = (domain?: Domain): UNSNode[] => {
  const nodes: UNSNode[] = [];
  for (const level of ISA95_LEVEL_ORDER) {
    const parent = nodes[nodes.length - 1] ?? null;
    const name = DOMAINS[domain ?? 'industry'].examples[level];
    nodes.push({ id: level, name, level, parentId: parent?.id ?? null, createdAt: at, updatedAt: at,
      metadata: buildUNSMetadata(level, name, parent, nodes, null, [], { domain }) });
  }
  return nodes;
};
const byLevel = (nodes: UNSNode[], level: ISA95Level) => nodes.find(n => n.level === level)!;

describe('domains', () => {
  it.each(DOMAIN_KEYS)('%s: complete, and its examples are valid names and codes', domain => {
    const nodes = tree(domain);
    for (const n of nodes) {
      expect(validateUNSNodeName(n.name).valid, n.name).toBe(true);
      expect(DOMAINS[domain].levels[n.level]).toBeTruthy();
      const parent = nodes.find(p => p.id === n.parentId) ?? null;
      const rds = buildLocationRDSDesignation(n.level, n.name, parent, n.metadata!.uns_path!, { domain });
      if (rds) {
        expect(validateRDSDesignation(rds.designation).valid, rds.designation).toBe(true);
        expect(rds.objectClass).toBe(DOMAINS[domain].objectClass[n.level]);
      }
    }
  });

  it('is stored on the site only and applies below it', () => {
    const nodes = tree('building');
    expect(nodes.filter(n => n.metadata!.domain).map(n => n.level)).toEqual(['Site']);
    expect(levelLabel(byLevel(nodes, 'Cell'), nodes)).toBe('Room');
    expect(levelLabel(byLevel(nodes, 'Line'), nodes)).toBe('Storey');
    // the enterprise may own plants and buildings: it has no domain of its own
    expect(domainOfNode(byLevel(nodes, 'Enterprise'), nodes)).toBe('industry');
  });

  it('changes names only: topics and codes are the same in every domain', () => {
    const plain = tree();
    const same = plain.map(n => (n.level === 'Site' ? { ...n, metadata: { ...n.metadata, domain: 'infrastructure' as Domain } } : n));
    expect(same.map(n => liveScopeForNode(n, same).subscriptions)).toEqual(plain.map(n => liveScopeForNode(n, plain).subscriptions));
    expect(plain.some(n => 'domain' in n.metadata!)).toBe(false);
  });

  it('survives "Regenerate Topics"', () => {
    const { nodes } = regenerateUNSMetadata(tree('aviation'), []);
    expect(domainOfNode(byLevel(nodes, 'Cell'), nodes)).toBe('aviation');
  });

  it('ignores unknown values and does not hang on a cycle', () => {
    expect(isDomain('toString')).toBe(false);
    const a = { ...tree()[0], id: 'a', parentId: 'b', metadata: { domain: 'moon' as Domain } };
    const b = { ...tree()[1], id: 'b', parentId: 'a', metadata: {} };
    expect(domainOfNode(a, [a, b])).toBe('industry');
  });

  it('domain templates carry no values, so nothing looks like a reading', () => {
    const own = SUBMODEL_TEMPLATES.filter(t => t.domain);
    expect(new Set(own.map(t => t.domain))).toEqual(new Set(['aviation', 'building', 'infrastructure']));
    for (const t of own) for (const p of t.properties) expect(p.value, `${t.idShort}.${p.idShort}`).toBe('');
  });
});

describe('aircraft and their edge gateway', () => {
  const asset = { id: '1', assetId: 'urn:example:fleet:aircraft:X-ABC1', assetType: 'aircraft', description: '', currentLocationPath: null,
    currentState: 'in_transit', currentQualityState: 'ok', createdAt: at, updatedAt: at };

  it('an aircraft has position topics, no shock or temperature', () => {
    expect(generateAssetTopics(asset).telemetry.map(t => t.split('/telemetry/')[1])).toEqual(['location', 'location/late']);
    expect(generateAssetTopics({ ...asset, assetType: 'container' }).telemetry).toHaveLength(3);
  });

  it('live view covers what the asset publishes and nothing else', () => {
    const s = liveScopeForAsset(asset.assetId);
    for (const t of [...generateAssetTopics(asset).telemetry, ...generateAssetTopics(asset).status, ...generateAssetTopics(asset).events]) expect(s.accepts(t), t).toBe(true);
    expect(s.accepts('enterprise/assets/urn:example:fleet:aircraft:X-ABC12/status/state')).toBe(false);
    expect(liveScopeForAsset('a/#').subscriptions[0]).not.toContain('/#/');
  });

  it('imports the shells a gateway delivers (AAS v3 environment)', () => {
    const entries = parseAASImport(JSON.stringify(gateway));
    expect(entries.map(e => e.assetId).sort()).toEqual(['urn:example:fleet:aircraft:X-ABC1', 'urn:example:fleet:edge-device:box-7']);
    for (const e of entries) expect(validateAssetId(e.assetId).valid, e.assetId).toBe(true);
    const aircraft = entries.find(e => e.assetId.includes('aircraft'))!;
    const data = aircraft.submodels.find(s => s.idShort === 'AircraftOperationalData')!;
    expect(data.properties.find(p => p.idShort === 'Latitude')).toMatchObject({ value: '46.97', valueType: 'xs:double' });
    expect(aircraft.submodels.map(s => s.idShort)).toContain('HierarchicalStructures');
  });
});
