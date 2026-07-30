<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <title>개선안 1: 바이낸스 클론 스타일</title>
  <style>
    /* Design tokens - Binance exact dark */
    :root {
      --bg: #181A20;
      --surface: #0B0E11;
      --surface-2: #202630;
      --surface-3: #29313D;
      --fg: #EAECEF;
      --fg-muted: #707A8A;
      --fg-dim: #929AA5;
      --border: #2B3139;
      --border-light: #333B47;
      --accent: #F0B90B;
      --accent-hover: #FCD535;
      --buy: #2EBD85;
      --buy-bg: rgba(46,189,133,0.12);
      --sell: #F6465D;
      --sell-bg: rgba(246,70,93,0.12);
      --tag: #434C5A;
      --font: 'BinanceNova', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
      --radius: 8px;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      font-family: var(--font);
      background: var(--bg);
      color: var(--fg);
      line-height: 1.5;
      -webkit-font-smoothing: antialiased;
    }

    /* Header */
    .header {
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      padding: 0 24px;
      height: 64px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      position: sticky;
      top: 0;
      z-index: 100;
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 40px;
    }

    .logo {
      font-size: 22px;
      font-weight: 700;
      color: var(--accent);
      text-decoration: none;
      letter-spacing: -0.5px;
    }

    .nav {
      display: flex;
      gap: 32px;
    }

    .nav a {
      color: var(--fg);
      text-decoration: none;
      font-size: 14px;
      font-weight: 500;
      transition: color 0.15s;
    }

    .nav a:hover,
    .nav a.active {
      color: var(--accent);
    }

    .header-right {
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 0 20px;
      height: 36px;
      border-radius: var(--radius);
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      border: none;
      transition: all 0.15s;
    }

    .btn-primary {
      background: var(--accent);
      color: #0B0E11;
    }

    .btn-primary:hover {
      background: var(--accent-hover);
    }

    .btn-secondary {
      background: var(--surface-3);
      color: var(--fg);
      border: 1px solid var(--border);
    }

    .btn-secondary:hover {
      background: var(--border);
    }

    /* Tabs */
    .tabs {
      display: flex;
      background: var(--surface-3);
      border-radius: var(--radius);
      padding: 3px;
      gap: 2px;
    }

    .tab {
      padding: 8px 16px;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      background: transparent;
      color: var(--fg-muted);
      border: none;
      transition: all 0.15s;
    }

    .tab:hover {
      color: var(--fg);
    }

    .tab.active {
      background: var(--surface-2);
      color: var(--fg);
    }

    /* Main container */
    .container {
      max-width: 1360px;
      margin: 0 auto;
      padding: 24px;
    }

    /* Buy/Sell + Currency header */
    .trade-header {
      display: flex;
      align-items: center;
      gap: 24px;
      margin-bottom: 20px;
      flex-wrap: wrap;
    }

    .buy-sell-toggle {
      display: flex;
      background: var(--surface-3);
      border-radius: var(--radius);
      padding: 3px;
    }

    .buy-sell-btn {
      padding: 10px 24px;
      border-radius: 6px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      border: none;
      background: transparent;
      transition: all 0.15s;
    }

    .buy-sell-btn.buy {
      color: var(--fg-muted);
    }

    .buy-sell-btn.buy.active {
      background: var(--buy);
      color: #fff;
    }

    .buy-sell-btn.sell {
      color: var(--fg-muted);
    }

    .buy-sell-btn.sell.active {
      background: var(--sell);
      color: #fff;
    }

    /* Amount input */
    .amount-input-wrap {
      position: relative;
      flex: 1;
      min-width: 200px;
      max-width: 280px;
    }

    .amount-input {
      width: 100%;
      padding: 10px 12px;
      padding-right: 40px;
      background: var(--surface-3);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      color: var(--fg);
      font-size: 14px;
      outline: none;
      transition: border-color 0.15s;
    }

    .amount-input:focus {
      border-color: var(--accent);
    }

    .amount-input::placeholder {
      color: var(--fg-muted);
    }

    .amount-currency {
      position: absolute;
      right: 12px;
      top: 50%;
      transform: translateY(-50%);
      color: var(--fg-muted);
      font-size: 13px;
      font-weight: 500;
    }

    /* Currency pills */
    .currency-pills {
      display: flex;
      gap: 8px;
    }

    .currency-pill {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 8px 16px;
      border-radius: var(--radius);
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      background: var(--surface-3);
      color: var(--fg-muted);
      border: 1px solid transparent;
      transition: all 0.15s;
    }

    .currency-pill:hover {
      color: var(--fg);
      background: var(--surface-2);
    }

    .currency-pill.active {
      background: rgba(240,185,11,0.1);
      color: var(--accent);
      border-color: rgba(240,185,11,0.3);
    }

    .currency-pill .flag {
      font-size: 18px;
    }

    /* Payment filters */
    .payment-filters {
      display: flex;
      gap: 8px;
      margin-bottom: 16px;
      flex-wrap: wrap;
    }

    .filter-chip {
      padding: 6px 12px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      background: var(--surface-3);
      color: var(--fg-dim);
      border: 1px solid var(--border);
      transition: all 0.15s;
    }

    .filter-chip:hover {
      color: var(--fg);
      border-color: var(--fg-muted);
    }

    .filter-chip.active {
      background: var(--accent);
      color: #0B0E11;
      border-color: var(--accent);
    }

    /* Merchant list table */
    .merchant-table {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      overflow: hidden;
    }

    .table-header {
      display: grid;
      grid-template-columns: 1fr 140px 180px 160px 100px;
      padding: 12px 20px;
      background: var(--surface-2);
      border-bottom: 1px solid var(--border);
      font-size: 12px;
      color: var(--fg-muted);
      font-weight: 500;
    }

    .table-row {
      display: grid;
      grid-template-columns: 1fr 140px 180px 160px 100px;
      padding: 16px 20px;
      border-bottom: 1px solid var(--border);
      align-items: center;
      transition: background 0.1s;
    }

    .table-row:last-child {
      border-bottom: none;
    }

    .table-row:hover {
      background: rgba(255,255,255,0.02);
    }

    /* Merchant info cell */
    .merchant-info {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .merchant-name {
      font-size: 14px;
      font-weight: 500;
      color: var(--fg);
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .verified-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 16px;
      height: 16px;
      background: var(--accent);
      border-radius: 50%;
      font-size: 10px;
      color: #0B0E11;
    }

    .merchant-stats {
      display: flex;
      gap: 12px;
      font-size: 12px;
      color: var(--fg-muted);
    }

    .merchant-stats span {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    /* Price cell */
    .price-cell {
      font-size: 16px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }

    .price-cell.buy-price {
      color: var(--buy);
    }

    .price-cell.sell-price {
      color: var(--sell);
    }

    .price-unit {
      font-size: 12px;
      color: var(--fg-muted);
      font-weight: 400;
    }

    /* Limit cell */
    .limit-cell {
      font-size: 13px;
      color: var(--fg);
      font-variant-numeric: tabular-nums;
    }

    .limit-label {
      font-size: 11px;
      color: var(--fg-muted);
      margin-top: 2px;
    }

    /* Payment cell */
    .payment-methods {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .payment-tag {
      padding: 4px 10px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 500;
      background: var(--surface-3);
      color: var(--fg-dim);
    }

    /* Action cell */
    .action-btn {
      width: 100%;
      padding: 10px 0;
      border-radius: var(--radius);
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      border: none;
      transition: all 0.15s;
    }

    .action-btn.buy {
      background: var(--buy);
      color: #fff;
    }

    .action-btn.buy:hover {
      background: #3cc493;
    }

    .action-btn.sell {
      background: var(--sell);
      color: #fff;
    }

    .action-btn.sell:hover {
      background: #ff5a6e;
    }

    /* Stats bar */
    .stats-bar {
      display: flex;
      gap: 24px;
      padding: 16px 20px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      margin-bottom: 20px;
    }

    .stat-item {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .stat-label {
      font-size: 12px;
      color: var(--fg-muted);
    }

    .stat-value {
      font-size: 18px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }

    .stat-value.green { color: var(--buy); }
    .stat-value.yellow { color: var(--accent); }
  </style>
</head>
<body>
  <header class="header">
    <div class="header-left">
      <a href="#" class="logo">ZeroP2P</a>
      <nav class="nav">
        <a href="#" class="active">P2P 거래</a>
        <a href="#">원express</a>
        <a href="#">내 자산</a>
        <a href="#">주문 내역</a>
      </nav>
    </div>
    <div class="header-right">
      <div class="tabs">
        <button class="tab">🇰🇷 KR</button>
        <button class="tab active">English</button>
      </div>
      <button class="btn btn-secondary">로그인</button>
      <button class="btn btn-primary">회원가입</button>
    </div>
  </header>

  <main class="container">
    <div class="stats-bar">
      <div class="stat-item">
        <span class="stat-label">실시간 시세</span>
        <span class="stat-value yellow">1 KRW = 1.85 MMK</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">24h 거래량</span>
        <span class="stat-value">$2.4M</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">활성 광고</span>
        <span class="stat-value green">342</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">평균 입금 시간</span>
        <span class="stat-value">~3분</span>
      </div>
    </div>

    <div class="trade-header">
      <div class="buy-sell-toggle">
        <button class="buy-sell-btn buy active">🟢 구매</button>
        <button class="buy-sell-btn sell">🔴 판매</button>
      </div>

      <div class="amount-input-wrap">
        <input type="text" class="amount-input" placeholder="금액 입력"/>
        <span class="amount-currency">KRW</span>
      </div>

      <div class="currency-pills">
        <button class="currency-pill active"><span class="flag">🇲🇲</span> MMK</button>
        <button class="currency-pill"><span class="flag">🇻🇳</span> VND</button>
        <button class="currency-pill"><span class="flag">🇹🇭</span> THB</button>
      </div>
    </div>

    <div class="payment-filters">
      <span class="filter-chip active">전체</span>
      <span class="filter-chip">계좌이체</span>
      <span class="filter-chip">카카오페이</span>
      <span class="filter-chip">토스</span>
      <span class="filter-chip">네이버페이</span>
      <span class="filter-chip">삼성페이</span>
    </div>

    <div class="merchant-table">
      <div class="table-header">
        <span>판매자</span>
        <span>가격</span>
        <span>거래 한도</span>
        <span>결제 수단</span>
        <span>거래</span>
      </div>

      <div class="table-row">
        <div class="merchant-info">
          <div class="merchant-name">
            GoldenBridge_FX
            <span class="verified-badge">✓</span>
          </div>
          <div class="merchant-stats">
            <span>⭐ 4.9</span>
            <span>1,247건 완료</span>
            <span>99.8% 성공률</span>
          </div>
        </div>
        <div class="price-cell buy-price">
          1.8520 <span class="price-unit">MMK/KRW</span>
        </div>
        <div class="limit-cell">
          ₩50,000 ~ ₩5,000,000
          <div class="limit-label">잔여 수량: 12,450,000 MMK</div>
        </div>
        <div class="payment-methods">
          <span class="payment-tag">계좌이체</span>
          <span class="payment-tag">카카오페이</span>
        </div>
        <button class="action-btn buy">구매</button>
      </div>

      <div class="table-row">
        <div class="merchant-info">
          <div class="merchant-name">
            AsiaPay_Pro
            <span class="verified-badge">✓</span>
          </div>
          <div class="merchant-stats">
            <span>⭐ 4.8</span>
            <span>892건 완료</span>
            <span>99.6% 성공률</span>
          </div>
        </div>
        <div class="price-cell buy-price">
          1.8535 <span class="price-unit">MMK/KRW</span>
        </div>
        <div class="limit-cell">
          ₩100,000 ~ ₩3,000,000
          <div class="limit-label">잔여 수량: 8,230,000 MMK</div>
        </div>
        <div class="payment-methods">
          <span class="payment-tag">계좌이체</span>
          <span class="payment-tag">토스</span>
        </div>
        <button class="action-btn buy">구매</button>
      </div>

      <div class="table-row">
        <div class="merchant-info">
          <div class="merchant-name">
            QuickRemit_KR
          </div>
          <div class="merchant-stats">
            <span>⭐ 4.7</span>
            <span>567건 완료</span>
            <span>99.4% 성공률</span>
          </div>
        </div>
        <div class="price-cell buy-price">
          1.8540 <span class="price-unit">MMK/KRW</span>
        </div>
        <div class="limit-cell">
          ₩200,000 ~ ₩10,000,000
          <div class="limit-label">잔여 수량: 25,000,000 MMK</div>
        </div>
        <div class="payment-methods">
          <span class="payment-tag">계좌이체</span>
          <span class="payment-tag">네이버페이</span>
          <span class="payment-tag">삼성페이</span>
        </div>
        <button class="action-btn buy">구매</button>
      </div>

      <div class="table-row">
        <div class="merchant-info">
          <div class="merchant-name">
            SafeTransfer_MM
            <span class="verified-badge">✓</span>
          </div>
          <div class="merchant-stats">
            <span>⭐ 5.0</span>
            <span>2,103건 완료</span>
            <span>99.9% 성공률</span>
          </div>
        </div>
        <div class="price-cell buy-price">
          1.8550 <span class="price-unit">MMK/KRW</span>
        </div>
        <div class="limit-cell">
          ₩10,000 ~ ₩1,000,000
          <div class="limit-label">잔여 수량: 3,450,000 MMK</div>
        </div>
        <div class="payment-methods">
          <span class="payment-tag">카카오페이</span>
        </div>
        <button class="action-btn buy">구매</button>
      </div>

      <div class="table-row">
        <div class="merchant-info">
          <div class="merchant-name">
            VNDirect_VN
          </div>
          <div class="merchant-stats">
            <span>⭐ 4.6</span>
            <span>345건 완료</span>
            <span>99.1% 성공률</span>
          </div>
        </div>
        <div class="price-cell buy-price">
          1.8560 <span class="price-unit">MMK/KRW</span>
        </div>
        <div class="limit-cell">
          ₩300,000 ~ ₩2,000,000
          <div class="limit-label">잔여 수량: 5,670,000 MMK</div>
        </div>
        <div class="payment-methods">
          <span class="payment-tag">계좌이체</span>
          <span class="payment-tag">토스</span>
        </div>
        <button class="action-btn buy">구매</button>
      </div>
    </div>
  </main>

  <script>
    // Buy/Sell toggle
    document.querySelectorAll('.buy-sell-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.buy-sell-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        const isBuy = btn.classList.contains('buy');
        document.querySelectorAll('.action-btn').forEach(b => {
          b.classList.remove('buy', 'sell');
          b.classList.add(isBuy ? 'buy' : 'sell');
          b.textContent = isBuy ? '구매' : '판매';
        });
      });
    });

    // Currency pill toggle
    document.querySelectorAll('.currency-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        document.querySelectorAll('.currency-pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
      });
    });

    // Filter chip toggle
    document.querySelectorAll('.filter-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
      });
    });
  </script>
</body>
</html>
