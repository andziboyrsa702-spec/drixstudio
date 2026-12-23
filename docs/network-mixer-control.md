# DRIX STUDIO network mixer control

## Scope
This increment adds a desktop-local network mixer bridge and the first adapter for the Behringer X AIR / Midas M AIR family. It supports XR12, XR16, XR18, X18, MR12 and MR18 using the manufacturer's OSC-compatible protocol on UDP port 10024.

The adapter supports identity requests, /xremote state subscriptions, channel name/fader/mute reads and fader/mute writes. The panel appears in Audio Studio's Recording workspace alongside Native Hardware I/O.

## Security
- Mixer control is initiated only by Electron main; renderer receives a narrow API through trusted preload IPC.
- Only literal private IPv4 targets in RFC1918 or IPv4 link-local ranges are accepted. Public IPs, hostnames, IPv6 and loopback are rejected.
- Incoming packets are accepted only from the configured mixer IP and expected UDP port.
- The socket binds an ephemeral local port; the app does not expose a UDP listener on the LAN.
- Do not forward mixer control ports to the public internet.
- This control adapter does not transmit audio. Multichannel audio requires a separate supported USB or network-audio transport.

## Adapter architecture
The network mixer bridge owns transport, OSC encoding/decoding, address validation and model profiles. Future manufacturer families must implement the same connection/state/control contract with their own protocol, model limits and validation. Do not assume all digital mixers share OSC paths or discovery behaviour.

## Implemented
- X AIR / M AIR model profiles.
- Manual IPv4 connection and identity handshake.
- Keepalive subscription.
- Channel name, fader and mute synchronisation.
- Fader and mute controls in Audio Studio.
- Disconnect and refresh actions.
- Unit tests for OSC primitives and network target validation.

## Not yet implemented
- Automatic subnet discovery.
- Yamaha, Allen & Heath, Soundcraft, SSL or other vendor adapters.
- X32/M32 adapter (different protocol profile and port).
- EQ, gate, compressor, aux sends, scenes and snapshots.
- Mixer-to-DAW audio streaming, multichannel USB capture or network audio.
- Integration of remote mixer channels into the canonical native DAW routing graph.

## Hardware validation
Tests validate protocol primitives and guardrails without physical hardware. Before calling a model production-ready, test against that exact mixer and firmware: identity handshake, physical-console changes, remote-app changes, fader/mute writes, reconnect behaviour, packet loss, network changes and model channel limits.
