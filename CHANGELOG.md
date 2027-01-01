# Changelog

## 1.0.1 – 2027-01-01 – Tools and data

- **Build and test tools:** Vite 6.4.6, Vitest 4.1.12 and fixed versions of their dependencies. `npm audit` reports nothing for the app and 4 moderate advisories, all in `drizzle-kit` (development only); before 3 critical and 2 high.
- **Location codes of Noser corrected:** `STOCKWER` → `STOCKWERK4`, `TISCHREI` → `TISCHREIHE2`, in the designations and the three nodes that use them. An old version had cut codes to 8 characters. The unused duplicate `+ROOTD4` is removed. Done with the guarded script `scripts/repair-noser-locations.ts`, which can also undo it (`rollback`); its result equals what "Regenerate Topics" computes.

## 1.0.0 – 2027-01-01 – First tagged release

- **Faster first load:** the sign-in page loads 160 kB of compressed JavaScript and the app about 280 kB, before 840 kB. Screens and the chat with its Markdown, formula and diagram renderers are loaded when needed.
- **Assets load with one request** instead of one per asset and per submodel (44 requests with the current data).
- **No blank page after a release:** if a tab was open and its files are gone, the app shows a message with a Reload button; if only the chat is affected, the rest keeps working.
- **Security updates:** react-router 7, zod 4, katex 0.19 and all compatible fixes. Production dependencies went from 24 advisories (1 critical, 13 high) to 2 moderate ones in a build tool. `mermaid` stays at 11: version 12 brings `elkjs` (EPL/GPL), which the licence check stops.
- **Chat function:** uses zod 4, limits one conversation to 400 messages and keeps accepting the existing node ids, which are not strict RFC 9562 UUIDs.
- **Fixed:** formulas in chat answers appeared twice; subtitles in the sidebar were cut off.
- **Verification:** 194 unit tests and a browser run of the production build (sign-in, screens, chat with table, formula and diagram, phone, missing files after a release).

## 2026-12-24 – Licences

- **LICENSE and NOTICE.md:** proprietary, publicly visible, not open source. IDTA submodel templates are credited (CC BY 4.0).
- **Every build contains `third-party-licenses.txt`** with the licence texts of the bundled npm packages; a copyleft or unknown licence stops the build.

## 2026-12-22 – Aircraft, smart buildings and infrastructure

- **Domains:** a site is now a plant, an airfield, a building or infrastructure. The levels take the names of that field (e.g. Building → Storey → Room). Topics, codes and existing data do not change ([ADR 0004](docs/adr/0004-domains.md)).
- **Aircraft, vehicles and edge devices** as movable assets. **Needs the migration** `20261222000000_tracked_asset_types_aircraft.sql`; until it is applied, the database refuses these three types.
- **Six submodel templates** for aircraft, rooms and structures. All custom, all without default values.
- **Live view for movable assets:** tab *Live* on every asset, read-only.
- **Push to BaSyx keeps foreign submodels:** before, a push removed references that a gateway or supplier had added to the same shell.
- **Broker role `mobile-gateway`** for gateways of aircraft and vehicles: writes asset data, reads nothing ([ADR 0005](docs/adr/0005-edge-gateways-for-movable-assets.md)).
- **Tests:** 192 unit tests, 29 broker checks with real certificates and access rules, screens checked in the browser with example data.
- **CI works again:** `package-lock.json` did not match `package.json`, so every job stopped at `npm ci`.

## 2026-11-16 (3) – Live MQTT view in the UNS

- **Live data on every UNS node:** connects from the browser to the broker over secure WebSockets (`wss://…:8884`) as the read-only `uns-viewer`, and shows:
  - **Sparkplug B devices:** online/offline (BIRTH/DEATH), seq, and metrics with decoded values, units and age;
  - **UNS messages:** plain messages (JSON/text, retained flag);
  - **Movable-asset messages:** for the node and everything below it.

  Pause/resume and disconnect are available. The connection is shared across nodes. The password stays in the tab; only `wss://` is accepted.
- **Topic scope per level:** Line = its edge node and devices; Cell = its device plus the edge node's state; Site/Area = edge nodes whose id starts with the node's path (whole levels); Enterprise = the whole group (`src/lib/liveUns.ts`). The scope is built with the same topic builders as the stored metadata.
- **Sparkplug B decoder** (`src/lib/sparkplugDecode.ts`, no runtime dependency): all scalar types incl. the signed-integer convention, nulls, metric properties (engUnit). DataSet/Template are reported as unsupported. It is checked against the Eclipse Tahu reference encoder, which caught that Sparkplug 3.0 carries UInt32 in `long_value`.
- **Late joiners:** names come from births. Until the next birth the view shows `alias N` with an explanation. Births stored by Sparkplug-aware brokers (`$sparkplug/certificates/…`) supply names right away; they are used for names and last-known values, never for online state.
- **Broker:**
  - **Listener:** wss listener 8884 (TLS 1.2+, password, IPv4: without it the WebSocket listener failed in Docker).
  - **ACL:** role `uns-viewer` with `topic read #` and `$sparkplug/certificates/#`; no write rule.
  - **Setup:** `init-dev.sh` creates `MQTT_VIEWER_PASSWORD`; compose publishes 8884.
- mqtt.js 5.16.1 is loaded only on connect (separate chunk).

### Verification
- 24 new unit tests (decoder vs Tahu, scopes, store).
- Broker test: 4 new checks with the app's own code over wss against Mosquitto:
  - login, and a wrong password refused;
  - aliases resolved through the DBIRTH;
  - no publishing (positive control: the edge node's write does arrive);
  - no `$SYS` (positive control: the monitoring role can read it).
- Stack test: viewer login over wss on the Docker stack, and a wrong password refused.
- Counter-checks: 15 deliberate breakages (decoder, scope prefix, NDEATH, NBIRTH reset, stored births, ACL write/`$SYS`, missing listener, alias map) each fail a test.
- Browser check against a real broker with a simulated edge node:
  - late join explained;
  - names/units/online after the rebirth;
  - values update;
  - the scope narrows on node switch;
  - wrong password and `ws://` rejected.

## 2026-11-16 (2) – Mobile layout and chat

- **Chat on phones:** opens full screen and follows the on-screen keyboard. The header is compact, so the scope name is no longer cut off. The input is one line with the send button inside it (63 px instead of 123 px). The keyboard no longer pops up over the starter questions or after an answer.
- **Answers fit a phone:** smaller headings, numbered and bulleted lists show their markers, long codes and topics wrap instead of being cut off, and tables scroll sideways.
- **UNS and AAS on phones:** they show the list first; tapping a node or AAS opens its details full width with a Back link. Fixed-height boxes, which had made the tree and the details scroll in small windows, now apply only on large screens.
- Extra bottom space so the chat button does not cover the last content.
- **UNS details:** the parent node is shown by name and level instead of an ID; empty "Additional topics" and "Additional metadata" sections are hidden.

## 2026-11-16 – Asset chat reachable, movable assets live in the UNS

### Asset chat
- The read-only "Forge Guide" chat (Lovable, `explain-asset` function) existed but no screen opened it. The AAS detail panel now has an **Ask** button and shows the asset overview (UNS placement, RDS, data checks).

### UNS: movable assets and dashboards
- Movable (tracked) assets appear in the UNS tree under the node they are located at; collapsed nodes show how many are below. Assets whose location matches no node, or several nodes, are listed separately as "not in the UNS" and never guessed.
- Matching rule (`src/lib/unsContext.ts`): the asset's location path, normalized like an MQTT topic level, equals the node's Track & Trace location path (ISA-95 path without the enterprise, ADR 0002). Paths deeper than the UNS go to the deepest matching node (sub-location). Case-sensitive like MQTT.
- Every UNS node has a dashboard for itself and everything below it: child nodes, Sparkplug edge nodes/devices, instance AAS with data gaps, RDS count, movable assets by state and quality, recent movements in and out, and the MQTT filters that cover those assets. It shows stored state, not live broker values.
- Move and create dialogs offer a UNS location picker. New asset types: `sensor` (mobile sensor) and `tool`.
- **Live moves:** the app subscribes to Supabase Realtime on `tracked_assets` and `asset_events`. When an asset moves (from any user or system), it moves in the tree and dashboards right away and is highlighted for a few seconds.

### UI and UX
- **Chat on every screen:** floating "Ask Forge Guide" button. It answers about what is in view: the selected asset, the selected UNS node and everything below it, or the whole plant (new node and plant scopes in `explain-asset`, read-only, RLS-filtered, max 300 rows per table with a truncation flag). The AAS **Ask** button opens the same chat.
- Fixed content being cut off on the right in all panels (scroll areas grew to their widest child). Mobile has no horizontal overflow any more.
- UNS opens on the largest enterprise, so its dashboard is visible at once; the dashboard comes before topics and identifiers. Tree rows keep names readable (level shown by icon, RDS code shrinks first).
- Removed controls that did nothing: page-level Import/Export, "Link" buttons, the notification bell with a permanent dot. "Add New" is now "Add node / Add AAS / Add designation / Add movable asset".
- AAS: four export buttons merged into one Export menu (page and detail); duplicated Asset ID/manufacturer/serial fields removed from the detail.
- Movable-asset list shows the UNS node each asset is on, or "Not in the UNS".
- On phones, selecting a node or AAS scrolls its details into view.
- Fixed: the chat input was never focused after sending (AI Elements passes `ref` as a React 19 prop; the app runs React 18).

### Database
- `20261116000000_tracked_asset_types_sensor_tool.sql`: tracked-asset trigger accepts `sensor` and `tool`; other checks unchanged.
- `20261116000100_realtime_tracked_assets.sql`: adds both tables to the `supabase_realtime` publication (idempotent; RLS still applies to what clients receive).

### Verification
- 22 new tests (UNS placement and dashboard, PGlite runs of both migrations, move detection). Counter-checks: 10 deliberate breakages (prefix match without level boundary, sub-location flag, ambiguity check, quality filter, type AAS filter, missing/extra asset type, missing published table, non-idempotent migration, every update counted as a move) each fail a test.

## 2026-10-14 – BaSyx secured, constraints validated

### Security
- `basyx-proxy` (nginx 1.30.5) is now the only network entry to the AAS API: HTTPS (TLS 1.2/1.3) and login (HTTP Basic, SHA-512 crypt). BaSyx, the registries and the Web UI are bound to `127.0.0.1`. An HTTPS-hosted app can now call BaSyx without mixed-content blocking.
- "Push to BaSyx": new username/password fields. The password stays in memory only. The default URL is `https://localhost:8443`.

### Database
- Migration `20261015000000` validates the 4 syntax constraints for existing rows (0 violations checked beforehand). PGlite tests show it succeeds on clean data, and fails without changing anything on an invalid old row.

### Verification
- `test-stack.sh` now has 15 checks:
  - without login → 401, wrong password → 401, valid login → 200;
  - the TLS certificate is verified;
  - CORS preflight without login allows the `Authorization` header;
  - services are bound to localhost only;
  - push through the proxy with login.
  Counter-checks: without `auth_basic` exactly the two 401 checks fail; a port published to the network is reported.
- Unit tests use the RFC 7617 test vectors for the login header.

## 2026-10-13 – Runtime stack: Eclipse BaSyx + Mosquitto

### Added
- `deploy/`: Docker Compose stack with Mosquitto (tested configuration), the Eclipse BaSyx AAS Environment, the AAS and Submodel registries, MongoDB and the AAS Web UI. All images pinned. `init-dev.sh` creates development certificates and secrets (ADR 0003).
- **Push to BaSyx** in the app (all AAS, or a single AAS from the detail view): AAS API (IDTA-01002), idempotent (POST, then PUT on 409), with a per-element result list and a connection test.
- Broker: internal listener (password) for BaSyx repository events. ACL role `basyx` limited to `aas-repository/#` and `sm-repository/#`; read access for `uns-reader`.

### Changed
- The Mosquitto configuration moved from `docs/broker/mosquitto/` to `deploy/mosquitto/`. It is the single source for the documentation, the tests and the stack.

### Verification
- `scripts/test-stack.sh` (CI job *Runtime stack*) runs against real BaSyx and Mosquitto. It checks:
  - push and idempotent re-push, and read-back with unchanged semantics through the app's own parser;
  - registry entry;
  - BaSyx MQTT events at the broker over TLS;
  - CORS: app origin allowed, foreign origin rejected, PUT preflight;
  - internal listener not published;
  - Web UI reachable.
  It was counter-checked: without the ACL role `basyx`, the two event checks fail.
- `test-broker.sh` has 23 checks, including the BaSyx role, wrong password, anonymous client and fake events.
- `basyxClient.test.ts`: the identifier encoding is checked against the test vector from the BaSyx source code.

## 2026-10-13 – Fixes after the first "Regenerate Topics" on production data

### Fixed
- **Sparkplug roles**: Cells were given a node topic (`NDATA/{…-Cell}`) with the Cell name inside the edge node id, and Enterprise nodes got the placeholder edge id `node`. Now Lines publish `NDATA` as edge nodes, Cells publish `DDATA/{line edge}/{cell}` as devices, and Enterprise, Site and Area get no Sparkplug topic (ADR 0001).
- **Location codes**:
  - The location RDS (aspect `+`) linked to a node is now the source of truth for its `rds_location`. Regenerate and edit keep it, so the UNS metadata matches the RDS designations again (e.g. `+PIL.STANS.HALL3.LN01` instead of `+PILATUSA.STANSFAC.ASSEMBLY.ASSEMBLY`).
  - Codes derived from names are no longer truncated to 8 characters. Truncation made "Assembly Hall 3" and "Assembly Line 01" collide as `ASSEMBLY`, and "CNC Line 01" and "CNC Line 02" as `CNCLINE0`.
  - Regenerate reports location code clashes instead of writing them silently.
  - Creating a location node whose code is already used by another location is blocked. Before, the location RDS was silently not created.

### Verification
- `unsRegenerate.test.ts` replays Regenerate on the real hierarchy and location RDS. With the old behavior restored, 4 of its tests fail.

## 2026-10-14 – Standards verification against primary sources

### Breaking / behavior changes
- **AAS idShort rule is stricter**: `^[a-zA-Z][a-zA-Z0-9_]+$` (max. 128): no hyphens, at least 2 characters. This is the rule valid in AAS v3.0 (our export format) *and* v3.1/v3.2 (source: aas-core-meta). Imports with other idShorts are rejected before anything is written, and the database enforces the rule for new writes (migration `20261014000000`).
- **Sparkplug payload preview**: DBIRTH now has `seq = 1` (after NBIRTH `seq = 0`) and DDATA `seq = 2`. DDATA metrics carry **only the alias**, no name (Sparkplug 3.0: required when aliases are used). Standalone submodel payloads use names without aliases. Callers can pass `{ seq, aliasBase }`; the signatures of `generateAASBirthPayload` / `generateAASDataPayload` changed.
- **IDTA templates upgraded** to the current published versions: Digital Nameplate 3.0 (IDTA 02006-3-0), Technical Data 2.0 (IDTA 02003-2-0), Handover Documentation 2.0 (IDTA 02004-2-0). Submodels created earlier keep their old semanticIds, so re-create them from the template if you need the new version.
- **Template structure**: templates now export the official element types (MultiLanguageProperty, SubmodelElementCollection/List, File) and container semanticIds. Items of a SubmodelElementList are exported without idShort (AASd-120).

### Fixed
- RDS class catalogue: class `N` restored. Its removal was based on an unverified assumption; the catalogue now documents its provenance and the known differences to IEC 81346-2:2019.
- MultiLanguageProperty without a value is exported without `value` instead of an empty list.
- Container semanticIds (collections, lists, entities) survive the import/export round trip.

### Verification added
- `idtaConformance.test.ts`: templates are compared element by element with the official IDTA template files (fixture extracted by `scripts/extract-idta-fixture.mjs`, source commit recorded in the fixture).
- `dbConstraints.test.ts`: runs the constraint migration on PostgreSQL (PGlite) and checks that it accepts or rejects exactly what the TypeScript validators accept or reject.
- `scripts/test-broker.sh`: real Mosquitto 2.0.18 with TLS client certificates and 16 ACL checks against `docs/broker/mosquitto/*`.
- GitHub Actions CI (`.github/workflows/ci.yml`): typecheck, lint, tests, build and the broker test on every push and pull request.
- Design decisions documented as ADRs (`docs/adr/`).

## 2026-10-13 – Standards alignment (commit 8b94070)

### Breaking / behavior changes
- **AAS shell id** in BaSyx/AASX exports is now `{globalAssetId}/aas` (previously identical to the globalAssetId). Systems that imported earlier exports will see new shell ids. Import still matches on `globalAssetId`.
- Sparkplug topics for AAS use `device_id = idShort` (previously the IRI, which produced invalid topics).
- RDS codes generated from UNS node names contain only `A–Z0–9`. Stored codes change after "Regenerate Topics".

See the commit message of `8b94070` for the full list of fixes.
