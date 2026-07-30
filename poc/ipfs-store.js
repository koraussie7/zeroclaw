// ipfs-store.js — connects to local Kubo RPC API (127.0.0.1:5001)
// No Pinata needed — self-hosted IPFS node

const fs = require('fs');
const path = require('path');

class IpfsStore {
  constructor(options = {}) {
    this.apiUrl = options.apiUrl || process.env.IPFS_API_URL || 'http://127.0.0.1:5001';
    this.gatewayUrl = options.gatewayUrl || process.env.IPFS_GATEWAY_URL || 'https://ontvkorea.com/ipfs';
    this.storeDir = options.storeDir || path.join(__dirname, '.ipfs-store');
    this.timeout = options.timeout || 15000;
    this.entries = new Map();

    if (!fs.existsSync(this.storeDir)) {
      fs.mkdirSync(this.storeDir, { recursive: true });
    }
    this._loadIndex();
  }

  _indexPath() { return path.join(this.storeDir, 'index.json'); }

  _loadIndex() {
    try {
      const parsed = JSON.parse(fs.readFileSync(this._indexPath(), 'utf8'));
      for (const [cid, entry] of Object.entries(parsed)) this.entries.set(cid, entry);
    } catch { }
  }

  _saveIndex() {
    const obj = {};
    for (const [cid, entry] of this.entries) obj[cid] = entry;
    fs.writeFileSync(this._indexPath(), JSON.stringify(obj, null, 2));
  }

  // ---- Kubo RPC calls ----

  async _kuboAdd(bytes, filename = 'data.json') {
    const form = new FormData();
    form.append('file', new Blob([bytes]), filename);
    const res = await fetch(`${this.apiUrl}/api/v0/add`, {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(this.timeout),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`IPFS add: HTTP ${res.status} ${errText.slice(0,200)}`);
    }
    const data = await res.json();
    return data.Hash;
  }

  async _kuboPin(cid) {
    await fetch(`${this.apiUrl}/api/v0/pin/add?arg=${cid}`, {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
    });
  }

  async _kuboCat(cid) {
    const res = await fetch(`${this.apiUrl}/api/v0/cat?arg=${cid}`, {
      signal: AbortSignal.timeout(this.timeout),
    });
    if (!res.ok) throw new Error(`IPFS cat: HTTP ${res.status}`);
    return res.text();
  }

  // ---- Public API ----

  async save(url, meta = {}) {
    const data = {
      version: 'zerolink-v1',
      target: url,
      title: meta.title || '',
      description: meta.description || '',
      created: new Date().toISOString(),
    };
    const jsonBytes = new TextEncoder().encode(JSON.stringify(data, null, 2));

    // add to IPFS via Kubo RPC
    const cid = await this._kuboAdd(jsonBytes);
    // pin it
    await this._kuboPin(cid);

    // local index for quick lookup
    this.entries.set(cid, { cid, ...data });
    this._saveIndex();

    return {
      cid,
      target: url,
      gateway: `${this.gatewayUrl}/${cid}`,
      mode: 'kubo',
    };
  }

  /** List all registered links, newest first */
  list() {
    const arr = [];
    for (const [cid, entry] of this.entries) {
      arr.push({ cid, ...entry });
    }
    arr.sort((a, b) => new Date(b.created || 0) - new Date(a.created || 0));
    return arr;
  }

  async resolve(cid) {
    // try local index first
    const local = this.entries.get(cid);
    if (local) return local;

    // try Kubo cat
    try {
      const raw = await this._kuboCat(cid);
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  gatewayURLs(cid) {
    return [
      `${this.gatewayUrl}/${cid}`,
      `https://ipfs.io/ipfs/${cid}`,
      `https://cloudflare-ipfs.com/ipfs/${cid}`,
      `https://gateway.pinata.cloud/ipfs/${cid}`,
      `https://dweb.link/ipfs/${cid}`,
    ];
  }

  /** Check if the Kubo node is reachable */
  async health() {
    try {
      const res = await fetch(`${this.apiUrl}/api/v0/id`, {
        method: 'POST',
        signal: AbortSignal.timeout(3000),
      });
      if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
      const id = await res.json();
      return { ok: true, id: id.ID, agent: id.AgentVersion };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }
}

module.exports = IpfsStore;
