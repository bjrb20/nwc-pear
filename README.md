
# NWC over Pear (Hyperswarm/HyperDHT) - Minimal JS Example

A tiny, **JavaScript-only** demo showing how a **Nostr Wallet Connect (NWC)** client can talk **peer-to-peer** to a wallet using the **Pear stack** (Hyperswarm + HyperDHT), **without a Nostr relay**.

- **Wallet** = server (announces on a topic)  
- **Client** = client (looks up the same topic and dials)  
- **Topic** = `BLAKE2b-256("nwc:" || NWC_PUBKEY_HEX)`  

This proves that NWC request/response can run **directly over P2P** networking, removing the single-relay dependency.

---

## What this demonstrates

- **P2P transport** for NWC using **Hyperswarm** (topic-based discovery) on top of **HyperDHT**.
- **Complementary roles** (wallet = server, client = client), following Pear best practices.
- **No Nostr relay** required; discovery + connection are handled by the DHT/swarm.
- A minimal request/response flow (`get_balance`, `pay_invoice`) over one stream.

---

## Quick Start

```bash
git clone <this repo>
cd nwc-pear-minimal-js
npm i
```

> Requires **Node 18+** (Node 20 LTS recommended).

---

### Option A — Use public bootstraps (simplest)

**Terminal A (wallet / server):**
```bash
NWC_PUBKEY_HEX=02aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa npm run wallet
```

**Terminal B (client / client):**
```bash
NWC_PUBKEY_HEX=02aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa npm run client
```

Expected:
- Wallet: `discovery flushed (server)` → `joined topic, waiting for peers…`
- Client: `discovery flushed (client)` → **`[CLIENT] connected`** → prints two results.

---

### Option B — Use a local bootstrap (optional)

**Terminal C (local DHT bootstrap):**
```bash
npm run bootstrap-local
# [BOOTSTRAP] hyperdht bootstrap listening on 127.0.0.1:49737
```

Then run wallet and client with the same bootstrap:

```bash
HYPERSWARM_BOOTSTRAP=127.0.0.1:49737 NWC_PUBKEY_HEX=02aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa npm run wallet

HYPERSWARM_BOOTSTRAP=127.0.0.1:49737 NWC_PUBKEY_HEX=02aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa npm run client
```

---

## Files

| File | Description |
|------|-------------|
| `wallet.js` | Announces on the topic; handles requests; replies with JSON. |
| `client.js` | Looks up the same topic; sends two demo RPCs. |
| `common.js` | Tiny helpers (topic derivation, newline framing, bootstrap parsing). |
| `bootstrap-local.js` | Runs a local HyperDHT bootstrap node (optional). |
| `package.json` | Scripts: `wallet`, `client`, `bootstrap-local`. |

---

## How it works (brief)

1. **Derive topic**: `topic = blake2b("nwc:" || NWC_PUBKEY_HEX)`.
2. **Create DHT**, optionally with `HYPERSWARM_BOOTSTRAP` (comma-sep `host:port` list).
3. **Create Hyperswarm** with `{ dht }`.
4. **Wallet**: `swarm.join(topic, { server: true, client: false })`.
5. **Client**: `swarm.join(topic, { server: false, client: true })`.
6. On `'connection'`, exchange newline-delimited JSON.

---


## Proposal

**Goal:** Standardize a **P2P transport for NWC** that uses the Pear stack (Hyperswarm/HyperDHT) instead of a Nostr relay.

**Why:**
- Removes single-relay dependency; avoids “relay offline” failure mode.
- Improves privacy (only peers know about the connection).
- Keeps NWC semantics (methods, caps) intact; only the transport changes.

**How (high-level):**
- **Topic derivation:** Deterministic from **wallet’s NWC pubkey** (as in this demo).
- **Roles:** Wallet announces (server), client dials (client).
- **Framing:** Newline-delimited JSON over a single stream (simple and compatible).
- **Security:** (next phase) Add NIP-47 auth/encryption at the message layer, or use a Noise-based stream wrapper if the wallet wants transport-level secrecy.
- **Interoperability:** Keep the NWC method/caps exactly as today; only the connection URI gains a `pear:` or `hs:` scheme indicating discovery method and (optionally) bootstrap hints.

**Roadmap:**
1. Publish the minimal reference (this repo).
2. Define a **URI format** for P2P NWC (topic, optional bootstrap list).
3. Implement in existing wallet/client as an opt-in transport.
4. Add **fallback**: If Pear fails, client can fall back to Nostr relay (and vice versa).
5. Hardening: Integrate noise/TLS-like handshake, add replay protection, and caps checks.

---

## Environment variables

| Variable | Description |
|----------|-------------|
| `NWC_PUBKEY_HEX` | 33-byte **compressed** secp256k1 pubkey in hex (used to derive the topic). |
| `HYPERSWARM_BOOTSTRAP` | Optional comma-separated list of `host:port` bootstrap nodes (e.g. `1.2.3.4:49737,1.2.3.4:49738`). 

