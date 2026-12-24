# Industry Connect Forge

**© 2026 Outthinkx by Luca De Simoni. All rights reserved.** Proprietary software, publicly visible for viewing only, **not open source**. No use, copy or change without a written agreement.
See [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md) (third-party parts).

## Project info

**URL**: https://lovable.dev/projects/ced66360-a04c-41c7-83a6-5793a7dc3061

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/ced66360-a04c-41c7-83a6-5793a7dc3061) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/ced66360-a04c-41c7-83a6-5793a7dc3061) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/features/custom-domain#custom-domain)

## Standards & topic conventions

| Domain | Standard | Implementation |
|---|---|---|
| UNS hierarchy | ISA-95 (Enterprise → Site → Area → Line → Cell) | `src/lib/hierarchyUtils.ts` |
| Domains (industry, aviation, building, infrastructure) | Level names only, [ADR 0004](docs/adr/0004-domains.md) | `src/lib/domains.ts` |
| MQTT topics | OASIS MQTT 3.1.1 / 5.0 §4.7 | `src/lib/mqttTopics.ts` |
| Sparkplug B | Eclipse Sparkplug 3.0 (`spBv1.0/{group}/{type}/{edge}[/{device}]`, `spBv1.0/STATE/{host}`) | `src/lib/mqttTopics.ts`, `src/lib/sparkplugPayload.ts` |
| Asset Administration Shell | IEC 63278, IDTA-01001 (metamodel), IDTA-01005 (AASX), IDTA submodel templates | `src/lib/basyxEnvironment.ts`, `src/lib/aasxPackage.ts`, `src/lib/aasTemplates.ts` |
| Reference designations | IEC 81346-1/-2 | `src/lib/hierarchyUtils.ts`, `src/lib/rdsStandards.ts` |
| Track & Trace topics | `enterprise/{assets,locations,contexts}/…` | `src/lib/trackingTopics.ts` |

How to configure an MQTT broker for these namespaces: [docs/MQTT_BROKER_CONFIGURATION.md](docs/MQTT_BROKER_CONFIGURATION.md).

Optional runtime stack (Mosquitto + Eclipse BaSyx AAS Environment, Docker Compose) and "Push to BaSyx": [deploy/README.md](deploy/README.md).

## Quality checks

```sh
npm run typecheck   # TypeScript
npm run lint        # ESLint
npm test            # Vitest: standards conformance tests in src/lib/__tests__
npm run build
npm run test:broker # real Mosquitto + TLS + ACL test (needs mosquitto, openssl; run as root)
npm run test:stack  # BaSyx + Mosquitto stack end to end (needs docker, mosquitto_sub)
```

CI (`.github/workflows/ci.yml`) runs all of them on every push and pull request.

## Verification & sources

| Area | Verified against | Test |
|---|---|---|
| Sparkplug B 3.0 topics, seq, aliases, STATE | Spec sources `eclipse-sparkplug/sparkplug` (normative `[tck-testable]` statements) | `sparkplugAndTracking.test.ts`, `mqttTopics.test.ts` |
| AAS metamodel (idShort AASd-002, AASd-120) | `aas-core-works/aas-core-meta` (v3.0, v3.1, v3.2) | `aas.test.ts`, `dbConstraints.test.ts` |
| IDTA submodel templates | Official template files `admin-shell-io/submodel-templates` (commit in the fixture) | `idtaConformance.test.ts` |
| Database constraints | Migration executed on PostgreSQL (PGlite) | `dbConstraints.test.ts` |
| Broker configuration | Mosquitto 2.0.18, TLS client certificates, internal BaSyx listener | `scripts/test-broker.sh` |
| BaSyx integration (push, read-back, registry, MQTT events, CORS) | Eclipse BaSyx 2.0.0-milestone-15 in Docker | `scripts/test-stack.sh`, `basyx.integration.test.ts` |

Known limitations:
- **IEC 81346-2 class catalogue**: not verified against the licensed 2019 edition (see `src/lib/rdsStandards.ts`).
- **Sparkplug**: payloads are JSON previews; the app neither encodes protobuf nor publishes, and it does not model the edge node NBIRTH (`bdSeq`, `Node Control/Rebirth`).
- **BaSyx**: the AAS API is reachable only via the HTTPS proxy with one shared login (no per-user roles); registries and Web UI are host-local without login. The "Push to BaSyx" click path is covered by unit and API tests, not by a logged-in browser test.
- **UI flows** (dialogs with a logged-in user) are not covered by automated tests.
- `src/integrations/supabase/{client,previewAuthStorage}.ts` and `drizzle/` are generated by Lovable and excluded from review and lint.

Design decisions: [`docs/adr/`](docs/adr/) · Changes: [`CHANGELOG.md`](CHANGELOG.md) · Archived 2024 reviews: [`docs/archive/`](docs/archive/)
