// Reviewed one-off data repair; emits SQL for the database data-write tool.
// 1. Location codes that an old version cut to 8 characters get their full name-derived code.
// 2. "+ROOTD4" is removed: an unlinked leftover from creating "Root D4" first as an
//    Enterprise; the node it was meant for has "+NOSER.ROOTD4".
// Run with `tsx scripts/repair-noser-locations.ts [rollback]`.
const SITE = '00000000-0000-0000-0000-000000000001';

/** Location RDS: id, UNS node, code before, code after (without the "+"). */
export const locations = [
  { id: '47a4100d-9b9f-4d80-a551-548e86b6e864', node: '65ac82b1-50dc-43bf-9b6c-6df05838163f', from: 'NOSER.ROOTD4.STOCKWER', to: 'NOSER.ROOTD4.STOCKWERK4' },
  { id: '9367d955-0bfa-458e-9a61-074487da0d19', node: '0610d106-081c-4cc9-aff2-36852fbce8db', from: 'NOSER.ROOTD4.STOCKWER.TISCHREI', to: 'NOSER.ROOTD4.STOCKWERK4.TISCHREIHE2' },
];

/** UNS nodes: metadata values before and after (a Cell inherits the code of its Line). */
export const nodes = [
  { id: locations[0].node, from: { rds_location: `+${locations[0].from}` }, to: { rds_location: `+${locations[0].to}` } },
  { id: locations[1].node, from: { rds_location: `+${locations[1].from}` }, to: { rds_location: `+${locations[1].to}` } },
  {
    id: '9d87580b-4e35-4df9-9b99-eff7f698ba09',
    from: { rds_location: `+${locations[1].from}`, full_rds_designation: `=X-M+${locations[1].from}` },
    to: { rds_location: `+${locations[1].to}`, full_rds_designation: `=X-M+${locations[1].to}` },
  },
];

/** The removed record, complete, so the rollback restores it as it was. */
export const orphan = {
  id: '8b5ba177-0ac7-451d-83fe-d3352330ada2', site_id: SITE, designation: '+ROOTD4', aspect_code: '+', location_aspect: 'ROOTD4',
  object_class: 'ENT', description: 'Location: Root D4 (Enterprise)', is_instance: false, created_at: '2026-02-05T15:07:18.98136+00:00',
  metadata: { auto_created: true, hierarchy_level: 'Enterprise', mqtt_topic: 'root_d4', mqtt_topics: ['root_d4', 'noser/root'], sparkplug_topic: 'spBv1.0/Root D4/NDATA/node', uns_topic: 'Root D4' },
};

const json = (v: unknown) => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;

const renameSQL = (rds: typeof locations, uns: typeof nodes) => `
  FOR e IN SELECT value FROM jsonb_array_elements(${json(rds)}) LOOP
    SELECT * INTO r FROM public.rds_designations WHERE id=(e->>'id')::uuid;
    IF NOT FOUND OR r.site_id IS DISTINCT FROM '${SITE}'::uuid OR r.linked_uns_node_id IS DISTINCT FROM (e->>'node')::uuid THEN
      RAISE EXCEPTION 'Location RDS changed: %', e->>'from';
    END IF;
    IF r.designation='+'||(e->>'to') THEN CONTINUE; END IF;
    IF r.designation<>'+'||(e->>'from') OR r.location_aspect IS DISTINCT FROM e->>'from' THEN
      RAISE EXCEPTION 'Unexpected designation: %', r.designation;
    END IF;
    UPDATE public.rds_designations SET designation='+'||(e->>'to'), location_aspect=e->>'to' WHERE id=r.id;
  END LOOP;
  FOR e IN SELECT value FROM jsonb_array_elements(${json(uns)}) LOOP
    SELECT metadata INTO md FROM public.uns_nodes WHERE id=(e->>'id')::uuid;
    IF md @> (e->'to') THEN CONTINUE; END IF;
    IF md IS NULL OR NOT md @> (e->'from') THEN RAISE EXCEPTION 'UNS node changed: %', e->>'id'; END IF;
    UPDATE public.uns_nodes SET metadata=metadata||(e->'to') WHERE id=(e->>'id')::uuid;
  END LOOP;`;

const block = (body: string) => `DO $repair$
DECLARE e jsonb; md jsonb; r public.rds_designations%ROWTYPE;
BEGIN
  LOCK TABLE public.rds_designations, public.uns_nodes, public.aas, public.entity_links IN SHARE ROW EXCLUSIVE MODE;${body}
END;
$repair$;`;

/** Atomic and repeatable; raises and changes nothing if a record is not as reviewed. */
export const repairSQL = () => block(`${renameSQL(locations, nodes)}
  -- nothing else may still carry a cut code (e.g. an asset designation at this location)
  IF EXISTS (SELECT 1 FROM public.rds_designations WHERE designation ~ 'NOSER\\.ROOTD4\\.STOCKWER(\\.|$)') THEN
    RAISE EXCEPTION 'Another designation uses a cut code';
  END IF;
  SELECT * INTO r FROM public.rds_designations WHERE id='${orphan.id}';
  IF FOUND THEN
    IF r.designation<>'${orphan.designation}' OR r.linked_uns_node_id IS NOT NULL OR r.linked_aas_id IS NOT NULL
       OR EXISTS (SELECT 1 FROM public.rds_designations WHERE parent_definition_id=r.id)
       OR EXISTS (SELECT 1 FROM public.aas WHERE linked_rds_id=r.id)
       OR EXISTS (SELECT 1 FROM public.entity_links WHERE source_id=r.id OR target_id=r.id) THEN
      RAISE EXCEPTION '${orphan.designation} is in use or changed';
    END IF;
    DELETE FROM public.rds_designations WHERE id=r.id;
  END IF;`);

const swap = <T extends { from: unknown; to: unknown }>(list: T[]) => list.map(x => ({ ...x, from: x.to, to: x.from })) as T[];

export const rollbackSQL = () => block(`${renameSQL(swap(locations), swap(nodes))}
  INSERT INTO public.rds_designations (id,site_id,designation,aspect_code,location_aspect,object_class,description,is_instance,created_at,metadata)
  VALUES ('${orphan.id}','${orphan.site_id}','${orphan.designation}','${orphan.aspect_code}','${orphan.location_aspect}','${orphan.object_class}','${orphan.description}',${orphan.is_instance},'${orphan.created_at}',${json(orphan.metadata)})
  ON CONFLICT (id) DO NOTHING;`);

if (process.argv[1]?.endsWith('repair-noser-locations.ts')) console.log(process.argv[2] === 'rollback' ? rollbackSQL() : repairSQL());
