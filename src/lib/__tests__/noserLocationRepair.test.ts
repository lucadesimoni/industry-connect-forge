import { PGlite } from '@electric-sql/pglite';
import { beforeEach, describe, expect, it } from 'vitest';
import { locations, nodes, orphan, repairSQL, rollbackSQL } from '../../../scripts/repair-noser-locations';
import { ISA95Level, UNSNode } from '@/types/industrial';
import { regenerateUNSMetadata, sanitizeRDSCode } from '../hierarchyUtils';

const SITE = '00000000-0000-0000-0000-000000000001';
const [AREA, LINE, CELL] = nodes.map(n => n.id);
const ENT = '14c3c4c5-b4f8-44db-9458-bff3c7a428e5', ROOT = '0e5c33d9-1949-4365-b25c-c3d300aaa421';
const now = new Date('2027-01-01T00:00:00Z');

// The tree as it is stored: metadata comes from the app's own "Regenerate Topics"
const rdsBefore = [
  { designation: '+NOSER', aspectCode: '+', linkedUNSNodeId: ENT },
  { designation: '+NOSER.ROOTD4', aspectCode: '+', linkedUNSNodeId: ROOT },
  ...locations.map(l => ({ designation: `+${l.from}`, aspectCode: '+', linkedUNSNodeId: l.node })),
];
const node = (id: string, name: string, level: ISA95Level, parentId: string | null, metadata = {}): UNSNode => ({ id, name, level, parentId, metadata, createdAt: now, updatedAt: now });
const before = regenerateUNSMetadata([
  node(ENT, 'Noser', 'Enterprise', null), node(ROOT, 'Root D4', 'Site', ENT), node(AREA, 'Stockwerk-4', 'Area', ROOT),
  node(LINE, 'Tisch Reihe 2', 'Line', AREA), node(CELL, 'n301', 'Cell', LINE, { function_aspect: '=X', product_aspect: '-M' }),
], rdsBefore).nodes;

let db: PGlite;
const rows = async (sql: string) => (await db.query(sql)).rows;
const dump = async () => ({
  rds: await rows('SELECT id,site_id,designation,aspect_code,location_aspect,object_class,description,is_instance,metadata,linked_uns_node_id FROM rds_designations ORDER BY id'),
  uns: await rows('SELECT id,metadata FROM uns_nodes ORDER BY id'),
});

beforeEach(async () => {
  db = new PGlite();
  await db.exec(`CREATE TABLE uns_nodes(id uuid PRIMARY KEY, metadata jsonb);
    CREATE TABLE rds_designations(id uuid PRIMARY KEY, site_id uuid, designation text UNIQUE, aspect_code text, location_aspect text, object_class text, description text, is_instance boolean, metadata jsonb, linked_uns_node_id uuid, linked_aas_id uuid, parent_definition_id uuid, created_at timestamptz DEFAULT now());
    CREATE TABLE aas(id uuid PRIMARY KEY, linked_rds_id uuid);
    CREATE TABLE entity_links(source_id uuid, target_id uuid);`);
  for (const n of before) await db.query('INSERT INTO uns_nodes VALUES ($1,$2)', [n.id, JSON.stringify(n.metadata)]);
  for (const l of locations) await db.query(`INSERT INTO rds_designations(id,site_id,designation,aspect_code,location_aspect,object_class,description,is_instance,metadata,linked_uns_node_id) VALUES ($1,$2,$3,'+',$4,'LN','x',false,'{}',$5)`, [l.id, SITE, `+${l.from}`, l.from, l.node]);
  await db.query(`INSERT INTO rds_designations(id,site_id,designation,aspect_code,location_aspect,object_class,description,is_instance,metadata) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [orphan.id, orphan.site_id, orphan.designation, orphan.aspect_code, orphan.location_aspect, orphan.object_class, orphan.description, orphan.is_instance, JSON.stringify(orphan.metadata)]);
}, 60_000);

describe('Noser location repair', () => {
  it('uses the full code of the node names', () => {
    expect(locations[0].to).toBe(`NOSER.ROOTD4.${sanitizeRDSCode('Stockwerk-4')}`);
    expect(locations[1].to).toBe(`${locations[0].to}.${sanitizeRDSCode('Tisch Reihe 2')}`);
  });

  it('gives exactly the metadata "Regenerate Topics" would compute, removes the leftover, and is repeatable', async () => {
    await db.exec(repairSQL());
    const rds = await rows('SELECT designation, location_aspect, aspect_code AS "aspectCode", linked_uns_node_id AS "linkedUNSNodeId" FROM rds_designations ORDER BY designation') as Array<{ designation: string; location_aspect: string; aspectCode: string; linkedUNSNodeId: string }>;
    expect(rds.map(r => [r.designation, r.location_aspect])).toEqual(locations.map(l => [`+${l.to}`, l.to]));
    const expected = regenerateUNSMetadata(before, [...rdsBefore.slice(0, 2), ...rds]).nodes;
    const stored = Object.fromEntries((await rows('SELECT id, metadata FROM uns_nodes') as Array<{ id: string; metadata: unknown }>).map(r => [r.id, r.metadata]));
    for (const n of expected) expect(stored[n.id], n.name).toEqual(JSON.parse(JSON.stringify(n.metadata)));
    const once = await dump();
    await db.exec(repairSQL());
    expect(await dump()).toEqual(once);
  });

  it('can be rolled back completely', async () => {
    const original = await dump();
    await db.exec(repairSQL());
    await db.exec(rollbackSQL());
    expect(await dump()).toEqual(original);
  });

  it.each([
    ['a location RDS was edited', `UPDATE rds_designations SET designation='+NOSER.OTHER' WHERE id='${locations[1].id}'`, /Unexpected designation/],
    ['a location RDS is linked elsewhere', `UPDATE rds_designations SET linked_uns_node_id='${ROOT}' WHERE id='${locations[0].id}'`, /Location RDS changed/],
    ['a node was edited', `UPDATE uns_nodes SET metadata='{"rds_location":"+X"}' WHERE id='${CELL}'`, /UNS node changed/],
    ['an asset uses the cut code', `INSERT INTO rds_designations(id,designation) VALUES (gen_random_uuid(),'=M1+NOSER.ROOTD4.STOCKWER.TISCHREI')`, /cut code/],
    ['the leftover got linked', `UPDATE rds_designations SET linked_uns_node_id='${ROOT}' WHERE id='${orphan.id}'`, /in use or changed/],
    ['an asset points to the leftover', `INSERT INTO aas VALUES (gen_random_uuid(),'${orphan.id}')`, /in use or changed/],
    ['an entity link points to the leftover', `INSERT INTO entity_links VALUES (gen_random_uuid(),'${orphan.id}')`, /in use or changed/],
  ])('changes nothing if %s', async (_name, change, message) => {
    await db.exec(change);
    const original = await dump();
    await expect(db.exec(repairSQL())).rejects.toThrow(message);
    await db.exec('ROLLBACK').catch(() => undefined);
    expect(await dump()).toEqual(original);
  });
});
