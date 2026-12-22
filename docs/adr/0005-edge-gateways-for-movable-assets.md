# ADR 0005: Edge device, gateway and manager

- Status: Accepted
- Date: 2026-12-22

## Context

Aircraft and vehicles bring their own edge device. It is often offline, on
slow or expensive links, and delivers queued data later.

## Decision

| Role | Does | Does not |
|---|---|---|
| Edge device (in the vehicle) | Measures, says what it is, delivers data | Run a broker, twin or fleet logic |
| Gateway (at its operator) | Turns the device protocol into topics and shells | Own the namespace, change foreign twins |
| Manager (this app, broker, AAS repository) | Twin, namespace, rights, context | Talk to the device |

The only contract is the topic namespace (ADR 0002) and the AAS API
(IDTA-01002). How the device reaches its gateway is its own matter; it does not have
to be MQTT. No product is named or needed here.

1. **Time:** each payload carries `timestamp`, the time of measurement. It is
   not the time of arrival.
2. **Late data** goes to `…/telemetry/location/late`, not retained. The retained topic
   always holds the newest position.
3. **No Sparkplug for them:** a DEATH on every take-off would be wrong. The
   gateway has its own last will.
4. **One way:** the role `mobile-gateway` in `deploy/mosquitto/acl` may write
   telemetry, status and events of assets, and read nothing.
5. **Shared shells:** "Push to BaSyx" keeps submodel references that others
   added to a shell. Before, a push cut them off.

## Consequences

- One ACL role covers all assets of a gateway. Two operators on one broker need
  one role each, limited to their asset ids.
- The app shows live messages of a movable asset, but does not store them.
