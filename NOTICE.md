# Notices

**Industry Connect Forge** © 2026 Outthinkx by Luca De Simoni. All rights reserved. Proprietary, publicly visible,
not open source: see [LICENSE](LICENSE). The parts below belong to others and stay under their own licences.

## Software in the web application

The build contains open-source npm packages under permissive licences (MIT, ISC, BSD, Apache-2.0 and similar).
Their notices and licence texts are part of every build, in `third-party-licenses.txt` next to `index.html`.
`scripts/vite-licenses.ts` writes that file from the packages really in the bundle; the build **fails** if a
package has a copyleft or unknown licence. Components in `src/components/ui/` come from
[shadcn/ui](https://github.com/shadcn-ui/ui): MIT, © shadcn; the changes to them belong to Outthinkx.

## Submodel templates of the IDTA

`src/lib/aasTemplates.ts`, `src/lib/aasElements.ts` and `src/lib/__tests__/fixtures/idta-templates.json` contain structures, names and semantic IDs of the
[IDTA Submodel Templates](https://github.com/admin-shell-io/submodel-templates) (Digital Nameplate, Technical Data,
Handover Documentation, Contact Information), published by the Industrial Digital Twin Association,
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). **Changed:** reduced to the elements used, converted to another format,
extended with own templates. The IDTA does not endorse this software.

## Standards and dictionaries

Identifiers of IEC 61360 CDD and ECLASS (`0112/2///…`, `0173-1#…`) are used as references only; their definitions belong to IEC and ECLASS e.V.
and need a licence where those bodies ask for one. `src/lib/rdsStandards.ts` uses class letters of IEC 81346-2 with own wording not checked against the standard.

## Services and images the software uses but does not contain

`deploy/docker-compose.yml` pulls these images from their makers; this repository does not distribute them:

| Image | Licence |
|---|---|
| Eclipse Mosquitto | EPL-2.0 OR BSD-3-Clause |
| Eclipse BaSyx (environment, registries, web UI) | MIT |
| nginx | BSD-2-Clause |
| MongoDB 8.0 | SSPL-1.0: own use is fine; offering MongoDB itself as a service to others has strict conditions |

The fonts Inter and JetBrains Mono (SIL Open Font License 1.1) are loaded from Google Fonts.

## Trademarks

Eclipse, BaSyx, Mosquitto, Sparkplug, ECLASS, MongoDB, nginx, Lovable and other names belong to their owners and only describe compatibility.
