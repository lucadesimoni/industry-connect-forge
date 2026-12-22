# ADR 0004: Domains for plants, aviation, buildings and infrastructure

- Status: Accepted
- Date: 2026-12-22

## Context

The app was made for plants and their machines. The same twin and namespace
should also cover aircraft, smart buildings and infrastructure.

## Decision

1. **One hierarchy.** The five levels, the topic scheme, the RDS rules and the
   database stay as they are. A **domain** on the Site node only gives the levels
   other names:

   | Level | Industry | Aviation | Building | Infrastructure |
   |---|---|---|---|---|
   | Enterprise | Enterprise | Operator | Owner | Operator |
   | Site | Site | Airfield | Property | Network |
   | Area | Area | Hangar or apron | Building | Section |
   | Line | Line | Bay | Storey | Structure |
   | Cell | Cell | Stand | Room | Component |

2. **Per site, not per installation:** one enterprise can own a plant, an
   airfield and an office building. The domain is stored once
   (`metadata.domain`) and applies below the site. No value means Industry, so
   existing data needs no change.
3. **What moves is not a place.** Aircraft and vehicles are movable assets
   (Track & Trace) with an AAS, never nodes of the hierarchy. What is
   built into an aircraft belongs in its AAS, not in the topic tree.
4. **Equipment** in a building (ventilation, lift, meter) is an AAS linked to
   the room or storey, as a machine is linked to its cell.
5. **Templates** for each domain are custom (`urn:industry-connect-forge:…`): there is
   no IDTA template for them. They have no default values.

## Alternatives

- **Free number of levels:** more exact for some buildings and networks, but it
  changes topics, Sparkplug mapping, RDS and access rules at once. Until a real
  site needs it, extra depth goes in names or the AAS.
- **IFC or Brick/Haystack as data model:** IFC (ISO 16739-1) describes the
  building, not its operation. The templates hold the IFC GlobalId as link; the
  model stays in the BIM tool. Brick and Haystack tags are not supported.

## Consequences and limits

- Level names are not a claim of conformity with IFC, ISO 81346-12 or a
  building or aviation standard.
- A storey takes the place of a line, so it is one Sparkplug edge node: right
  for a floor controller, too fine for one controller per building.
- BACnet, KNX and Modbus are not read by this app. A gateway has to publish them.
- Aircraft data is information, not an airworthiness record.
