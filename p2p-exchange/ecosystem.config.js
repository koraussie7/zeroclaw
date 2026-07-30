module.exports = {
  apps: [{
    name: 'zerop2p',
    script: 'npm',
    args: 'start',
    cwd: '/root/.openclaw/dada-agent/workspace/zeroclaw/p2p-exchange',
    env: {
      NODE_ENV: 'production',
      PORT: 3000,
      UAE_API_URL: 'http://100.116.169.93:8643/v1',
      UAE_API_KEY: 'uae-key',
      UAE_OCR_MODEL: 'qwen3.6-plus',
      TELEGRAM_BOT_TOKEN: '8514705815:AAHCYIVsqVZmvOEUmRn4WIhNAu9uj7QJnH0',
      TELEGRAM_ADMIN_CHAT_ID: '655998421'
    },
    max_memory_restart: '500M',
    error_file: '/var/log/zerop2p-error.log',
    out_file: '/var/log/zerop2p.log',
    merge_logs: true,
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z'
  }]
}
