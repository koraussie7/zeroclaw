module.exports = {
  apps: [{
    name: 'zerolink',
    script: 'server.js',
    cwd: '/root/.openclaw/dada-agent/workspace/zeroclaw/poc',
    env: {
      NODE_ENV: 'production',
      PORT: 3001,
      IPFS_API_URL: 'http://127.0.0.1:5001',
      IPFS_GATEWAY_URL: 'https://ontvkorea.com/ipfs',
    },
    max_memory_restart: '200M',
    error_file: '/var/log/zerolink-error.log',
    out_file: '/var/log/zerolink.log',
    merge_logs: true,
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
  }]
};
