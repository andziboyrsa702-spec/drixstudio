# DRIX STUDIO — Network Digital Mixer Integration

## 1. Supported Models (Implemented Protocol Adapter)

| Vendor | Family | Model | Control Protocol | Channels | Audio Transport (Separate from Control!) | Hardware Status |
| --- | --- | --- | --- | --- | --- | --- |
| Behringer | X AIR | XR12 | OSC over UDP (10024) | 12 | 2-ch USB flash drive only (no USB multitrack) | Simulated / hardware validation pending |
| Behringer | X AIR | XR16 | OSC over UDP (10024) | 16 | 2-ch USB flash drive only (no USB multitrack) | Simulated / hardware validation pending |
| Behringer | X AIR | XR18 | OSC over UDP (10024) | 18 | 18×18 USB Audio (ASIO Windows / Core Audio macOS) | Simulated / hardware validation pending |
| Behringer | X AIR | X18 | OSC over UDP (10024) | 18 | 18×18 USB Audio (ASIO Windows / Core Audio macOS) | Simulated / hardware validation pending |
| Midas | M AIR | MR12 | OSC over UDP (10024) | 12 | 2-ch USB flash drive only (no USB multitrack) | Simulated / hardware validation pending |
| Midas | M AIR | MR18 | OSC over UDP (10024) | 18 | 18×18 USB Audio (ASIO Windows / Core Audio macOS) | Simulated / hardware validation pending |

**Not yet implemented (roadmap only):** Behringer X32, Midas M32, Yamaha (TF/DM/CL/QL), Allen & Heath (QU/SQ/dLive).

## 2. Critical Distinction: Control vs Audio Transport

Connecting over Wi-Fi or Ethernet transfers **OSC control messages only** (faders, mutes, pan, HPF, EQ, dyn, snapshots, meters). It does **not** stream 18 channels of uncompressed audio over Wi-Fi.
- For **multitrack recording** on `XR18`, `X18`, or `MR18`, connect via **USB** and select the console's ASIO/Core Audio input device in DRIX Studio.
- `XR12`, `XR16`, and `MR12` do **not** provide USB multitrack computer audio interfaces.

## 3. Desktop Security Architecture

- Raw UDP sockets (`node:dgram`) live **exclusively inside the Electron main process** (`desktop/network-mixer-bridge.js`).
- The renderer only invokes curated `handleTrustedIpc` channels (`drix:mixer-*`) validated by `isTrustedIpcFrame`.
- Public internet IPv4 addresses are rejected; only RFC1918 private LAN (`10.x`, `172.16–31.x`, `192.168.x`), link-local (`169.254.x`), and loopback (`127.x` for testing) are permitted.
- Incoming UDP packets are strictly size-capped (`<= 65507` bytes) and parsed safely by `desktop/osc-codec.js` without throwing on malformed datagrams.
- All sockets and keepalive intervals are closed cleanly on disconnect and `app.on("before-quit")`.

## 4. Verification Status

- **Automated simulation tests passed:** `desktop/network-mixer.test.js` (loopback UDP mock X AIR server verifying `/xinfo` identity, fader/mute/pan writes, physical-to-app sync, malformed packets, public-IP blocking, snapshot recall, and socket cleanup) and `src/lib/__tests__/network-mixer-engine.test.ts`.
- **Physical hardware validation:** **Pending** — connect a physical XR12/XR16/XR18/X18/MR12/MR18 on a local LAN inside DRIX Studio Desktop to verify real-world firmware timing, meter scaling, and USB audio sync before marking hardware compatibility complete.

## 5. Adding Future Manufacturer Adapters

Implement a new adapter module under `desktop/` (exposing `connect`, `disconnect`, `discover`, `setChannelParam`, `setMasterParam`, `recallSnapshot`, `getState`) and register its verified capability profile inside `src/lib/network-mixer-engine.ts`.
