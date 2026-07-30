// zerolink-poc — IPFS uncensorable link service (Kubo local node)
require('dotenv').config();
const express = require('express');
const path = require('path');
const IpfsStore = require('./ipfs-store');

const app = express();
const PORT = process.env.PORT || 3000;

const store = new IpfsStore({
  apiUrl: process.env.IPFS_API_URL || 'http://127.0.0.1:5001',
  gatewayUrl: process.env.IPFS_GATEWAY_URL || 'https://fx.kbizhub.com/ipfs',
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// ---- Health ----

app.get('/api/health', async (req, res) => {
  const health = await store.health();
  res.json(health);
});

// ---- Register ----

app.post('/api/register', async (req, res) => {
  try {
    const { url: rawUrl, title, description } = req.body;
    if (!rawUrl) return res.status(400).json({ error: 'url is required' });

    let url;
    try {
      url = new URL(rawUrl).href;  // 호스트명 소문자 정규화
    } catch {
      return res.status(400).json({ error: 'invalid URL' });
    }

    const result = await store.save(url, { title, description });

    res.json({
      cid: result.cid,
      target: url,
      link: `http://localhost:${PORT}/r/${result.cid}`,
      gateway: result.gateway,
      gateways: store.gatewayURLs(result.cid),
      mode: result.mode,
    });
  } catch (err) {
    console.error('register error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ---- Resolve ----

app.get('/api/resolve/:cid', async (req, res) => {
  try {
    const entry = await store.resolve(req.params.cid);
    if (!entry) return res.status(404).json({ error: 'not found', cid: req.params.cid });
    res.json(entry);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---- Resolver page ----

app.get('/r/:cid', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'resolve.html'));
});

// ---- Links list (for Site.missav) ----

app.get('/vpn', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'vpn.html'));
});

app.get('/api/links', async (req, res) => {
  try {
    const links = store.list();
    res.json({
      total: links.length,
      links,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---- VPN Dashboard API ----
const { execSync } = require('child_process');

const VPN_PEER_HOST = process.env.VPN_PEER_HOST || 'node1.ontvkorea.com';
const VPN_PEER_PORT = process.env.VPN_PEER_PORT || '11010';

const VPN_CONFIG = {
  instance_name: 'zerolink-user',
  dhcp: true,
  listeners: ['tcp://0.0.0.0:0'],
  exit_nodes: ['10.126.126.2/24'],
  hostname: 'zerolink-user',
  peer: [{ uri: `tcp://${VPN_PEER_HOST}:${VPN_PEER_PORT}` }],
  network_identity: {
    network_name: 'nassav',
    network_secret: 'nassav123'
  },
  flags: {
    enable_ipv4: true,
    enable_exit_node: true,
    enable_ipv6: false
  }
};

app.get('/api/vpn/config', (req, res) => {
  const toml = Object.entries(VPN_CONFIG)
    .map(([k, v]) => {
      if (Array.isArray(v)) {
        if (typeof v[0] === 'object') {
          return `[[${k}]]\n` + Object.entries(v[0]).map(([sk, sv]) => `  ${sk} = ${typeof sv === 'string' ? `"${sv}"` : sv}`).join('\n');
        }
        return `${k} = [${v.map(i => `"${i}"`).join(', ')}]`;
      }
      if (typeof v === 'object') {
        return `[${k}]\n` + Object.entries(v).map(([sk, sv]) => `${sk} = ${typeof sv === 'string' ? `"${sv}"` : sv}`).join('\n');
      }
      return `${k} = ${typeof v === 'string' ? `"${v}"` : v}`;
    }).join('\n');
  res.type('text/plain').send(toml);
});

app.get('/api/vpn/stats', async (req, res) => {
  try {
    const peers = JSON.parse(execSync('easytier-cli -o json peer').toString());
    const node = JSON.parse(execSync('easytier-cli -o json node').toString());
    const stats = JSON.parse(execSync('easytier-cli -o json stats').toString());

    // 트래픽 통계 집계
    const traffic = { rx: 0, tx: 0 };
    stats.forEach(s => {
      if (s.name === 'traffic_bytes_rx') traffic.rx = s.value;
      if (s.name === 'traffic_bytes_tx') traffic.tx = s.value;
    });

    const remotePeers = peers.filter(p => p.cost !== 'Local');

    res.json({
      uptime: Date.now() - 1785233741 * 1000,
      node: {
        name: node.hostname,
        ipv4: node.ipv4_addr,
        peerId: node.peer_id,
        listeners: node.listeners.filter(l => l.startsWith('tcp:')).map(l => l.replace('tcp://','')),
      },
      peers: remotePeers,
      allPeers: peers,
      traffic,
      totalPeers: remotePeers.length,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

// ---- Start ----

async function start() {
  // check Kubo health
  const health = await store.health();
  console.log(`\n  ⚡ Zerolink PoC — IPFS uncensorable link service\n`);
  console.log(`  🏠  http://localhost:${PORT}`);
  console.log(`  📝  Register: http://localhost:${PORT}/`);
  console.log(`  🔗  Example: http://localhost:${PORT}/r/QmTest123\n`);

  if (health.ok) {
    console.log(`  ✅  Kubo node connected`);
    console.log(`  🆔  Peer ID: ${health.id}`);
    console.log(`  🤖  ${health.agent}`);
  } else {
    console.log(`  ⚠️   Kubo node unreachable: ${health.error}`);
    console.log(`  💡  Start IPFS: ipfs daemon`);
  }
  console.log(`  🌐  Gateway: ${store.gatewayUrl}`);
  console.log();

  app.listen(PORT, () => {
    console.log(`  📡  Listening on :${PORT}\n`);
  });
}

start().catch(err => {
  console.error('failed to start:', err);
  process.exit(1);
});
