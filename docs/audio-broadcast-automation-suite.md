# DRIX Studio broadcast operations and automation suite

This release increment wires the requested seven areas into the current application where the existing engine and graph expose safe control points. It deliberately distinguishes working functionality from integrations that still require the native shared graph or VST3 host.

## 1. Broadcast incident history and operator acknowledgement — implemented
- Live Rescue peak and silence warnings are recorded with timestamps and source labels.
- Unexpected input stream termination is recorded.
- Operators can acknowledge each incident.
- The latest 100 incidents are persisted in local browser storage on that workstation.

Boundary: this incident history is local to the workstation/browser profile. It is not yet a shared, server-side broadcast audit log and does not yet include remote operator identities.

## 2. Approved backup-source switching — implemented
- Each live input channel can have a separate backup input selected.
- Switching requires an explicit operator click.
- DRIX stops the active browser input stream, then attempts to connect the selected backup.
- The action is written to the local incident history.

Boundary: this is a controlled reconnect, not seamless gapless failover. It depends on the OS exposing the backup device and the browser granting capture permission. It cannot change interface analogue preamp, phantom-power or hardware clock settings.

## 3. Remote musician monitor control — connected Supabase Realtime implementation
- Authenticated users can create monitor rooms and generate an expiring invitation.
- Invitations contain a random secret; only its SHA-256 hash is stored in the database.
- A musician joins by presenting the room ID, invite ID and secret. A database trigger consumes the invite atomically.
- RLS restricts room data to the owner and joined musicians.
- Only the room owner can publish private Realtime monitor commands.
- Commands are persisted for up to ten minutes and acknowledged by the target musician.
- Gain, pan and mute are applied to the musician's local software monitor output.

Required project setting: in Supabase Dashboard → Realtime Settings, disable Allow public access so private-channel authorization is enforced. The client uses private channels and the RLS policies are already installed.

Boundary: this control channel does not transport audio. It adjusts the local software monitor output of the musician's Live Input Console. It does not control an interface's analogue headphone amplifier and is not a replacement for independent native hardware cue mixes. Users must be signed in.

## 4. Cross-session intelligence — implemented locally
- Session snapshots are versioned and retain up to 30 prior session fingerprints.
- Track fingerprints, peak, RMS and spectral-centroid readings can be compared against a previous snapshot.
- History is stored locally in the browser profile; it is not uploaded automatically.

Boundary: comparison uses track names as the matching key. Renamed tracks are treated as different tracks. No cloud training or automatic processing is performed.

## 5. Intelligent VST3 substitution — compatibility engine implemented
- A validated VST3 metadata catalog can be imported as JSON.
- Candidate scoring considers plugin category, instrument/effect role, input/output channel capacity, sidechain capability and platform support.
- The panel reports compatibility reasons and warnings.

Boundary: the current repository still does not contain the VST3 scanner/host integration. The panel does not scan the machine, install plugins, load replacements, migrate plugin state or claim sonic equivalence. It only ranks metadata supplied by a scanner export.

## 6. Signal-path automation — approved DAW fader automation implemented
- DRIX builds a track-by-track path preview from source to track channel, selected route label and master.
- It analyses measured source peaks and current fader values.
- It proposes bounded fader changes and lets the operator approve individual actions or the batch.
- Only approved track faders are changed.

Boundary: route labels are informational. The current shared native graph is not yet the writable source of truth, so this increment does not change group buses, native inserts, external hardware inserts, plugin parameters or physical routing. Those require the shared native audio graph.

## 7. Native hardware failure and clock monitoring — first telemetry increment
The C++ callback now reports:
- Existing input overflows, output underflows and callback overruns.
- Maximum callback duration.
- Maximum callback stream-time jitter.
- Callback stream-time discontinuities.
- A cumulative callback stream-time drift estimate in ppm.

The desktop panel polls the metrics once per second and shows a health warning when xrun/clock anomalies are reported.

Boundary: the drift figure is an estimate from the driver's callback stream-time sequence, not an independent hardware clock measurement. It does not prove clock synchronization between two interfaces and does not guarantee detection of every cable/device loss. Real hardware loopback, disconnect/reconnect and multi-device clock tests remain required.

## Backend and migration status
The monitor-room schema and RLS policies have been applied to the connected Supabase project. The matching SQL migration files are committed under supabase/migrations/ with the same version identifiers returned by the database. A security advisor check found no new monitor-room security warnings; the project's existing leaked-password protection warning remains unrelated to this feature.

## Validation still required
Run npm run typecheck, npm test, npm run lint and npm run build, followed by the Windows native CMake build and physical interface acceptance tests.

The CI result and physical hardware acceptance result must be checked before these features are considered production-ready.
