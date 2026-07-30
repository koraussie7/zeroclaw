# ZeroP2P Design System

> Binance P2P-inspired currency exchange platform for overseas Koreans in Myanmar, Vietnam, and Thailand.

---

## 1. Brand Identity

### Logo & Wordmark
- **Logotype**: "ZeroP2P" — monospace-inspired sans-serif, bold weight
- **Sub-brand**: "Zero" in blue (#3874ff), "P2P" in dark (#1e2329)
- **Symbol**: Two arrows in opposite directions (↔︎), blue-green gradient

### Tagline
"교민을 위한 안전한 P2P 환전" — Safe P2P Exchange for Overseas Koreans

---

## 2. Color Palette

### Brand Colors
| Token         | Hex       | Usage                    |
|---------------|-----------|--------------------------|
| `--blue-500`  | `#3874ff` | Primary buttons, links   |
| `--blue-600`  | `#2b5fcc` | Button hover             |
| `--blue-50`   | `#eef3ff` | Alert/info backgrounds   |
| `--nav-bg`    | `#1e2329` | Navbar background        |

### Status Colors
| Token            | Hex       | Usage                    |
|------------------|-----------|--------------------------|
| `--green-500`    | `#0ecb81` | BUY, success, confirm    |
| `--green-600`    | `#0ab574` | BUY hover                |
| `--red-500`      | `#f6465d` | SELL, danger, error      |
| `--red-600`      | `#d9394e` | SELL hover               |
| `--yellow-500`   | `#f0b90b` | Warning, pending         |
| `--purple-500`   | `#7c3aed` | Admin, dispute resolution|

### Neutral Colors
| Token           | Hex       | Usage                    |
|-----------------|-----------|--------------------------|
| `--text-primary`| `#1e2329` | Body text                |
| `--text-secondary`| `#707a8a`| Secondary text           |
| `--text-muted`  | `#9ca3af` | Placeholder, disabled    |
| `--bg-primary`  | `#f5f5f5` | Page background          |
| `--bg-card`     | `#ffffff` | Card background          |
| `--border`      | `#eaecef` | Borders, dividers        |
| `--nav-text`    | `#b7bdc6` | Navbar link text         |
| `--nav-text-hover`| `#ffffff`| Navbar hover             |

---

## 3. Typography

### Font Stack
```css
font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 
             Roboto, 'Noto Sans KR', sans-serif;
```

### Type Scale
| Token        | Size   | Weight | Usage              |
|-------------|--------|--------|--------------------|
| `display`   | 30px   | 700    | Hero headings      |
| `h1`        | 24px   | 700    | Page titles        |
| `h2`        | 18px   | 600    | Section headers    |
| `h3`        | 15px   | 600    | Card titles        |
| `body`      | 14px   | 400    | Body text          |
| `body-sm`   | 13px   | 400    | Secondary text     |
| `caption`   | 12px   | 400    | Labels, timestamps |
| `tag`       | 11px   | 600    | Status tags        |
| `tiny`      | 10px   | 500    | Overlays, badges   |

### Line Height
- Body: 1.5
- Headings: 1.3
- Captions: 1.4

---

## 4. Spacing Grid

| Token   | Pixels | Usage                    |
|---------|--------|--------------------------|
| `space-1`| 4px   | Inner padding (tiny)     |
| `space-2`| 8px   | Gap between elements     |
| `space-3`| 12px  | Card inner padding       |
| `space-4`| 16px  | Standard padding         |
| `space-5`| 20px  | Card content padding     |
| `space-6`| 24px  | Section spacing          |
| `space-8`| 32px  | Page margins             |

### Layout Widths
- **Content max**: 1200px (`max-w-6xl`)
- **Default padding**: 16px (`px-4`)
- **Narrow card**: 480px (login/register forms)

---

## 5. Border Radius

| Token        | PX | Usage                        |
|-------------|-----|------------------------------|
| `radius-sm` | 6px | Inputs, small tags           |
| `radius-md` | 8px | Buttons, standard cards      |
| `radius-lg` | 10px| Toast notifications          |
| `radius-xl` | 12px| Main cards, modals           |
| `radius-2xl`| 16px| Hero cards, featured elements|
| `radius-full`| 50%| Avatars, badges              |

---

## 6. Shadows

| Token          | Value                                      | Usage            |
|----------------|--------------------------------------------|------------------|
| `shadow-card`  | `0 1px 2px rgba(0,0,0,0.04)`              | Default card     |
| `shadow-hover` | `0 2px 8px rgba(0,0,0,0.06)`              | Card hover       |
| `shadow-toast` | `0 4px 12px rgba(0,0,0,0.15)`            | Toast popup      |
| `shadow-modal` | `0 8px 32px rgba(0,0,0,0.2)`             | Modal overlay    |

---

## 7. Components

### 7.1 Navigation Bar
```yaml
background: "#1e2329" (dark)
height: 56px (h-14)
sticky: true
z-index: 50

links:
  text-color: "#b7bdc6"
  text-color-hover: "#ffffff"
  font-size: 14px
  font-weight: 500
  active-indicator: 2px solid #3874ff (bottom border)

user-avatar:
  size: 32px
  border-radius: 50%
  background: linear gradient blue-500
```

### 7.2 Buttons
```yaml
base:
  display: inline-flex
  align-items: center
  gap: 6px
  padding: 8px 20px
  border-radius: 8px
  font-size: 14px
  font-weight: 500
  transition: all 0.15s

variants:
  primary:
    background: "#3874ff"
    color: white
    hover: "#2b5fcc"
  success:
    background: "#0ecb81"
    color: white
    hover: "#0ab574"
  danger:
    background: "#f6465d"
    color: white
    hover: "#d9394e"
  ghost:
    background: transparent
    border: 1px solid "#eaecef"
    color: "#707a8a"
    hover-background: "#f5f5f5"
    hover-color: "#1e2329"
```

### 7.3 Cards
```yaml
background: white
border: 1px solid "#eaecef"
border-radius: 12px (xl) or 16px (2xl)
transition: box-shadow 0.15s

states:
  default: no shadow
  hover: "0 2px 8px rgba(0,0,0,0.04)"

inner-padding: 20px (p-5)
```

### 7.4 Inputs
```yaml
padding: 10px 14px
border: 1px solid "#eaecef"
border-radius: 8px
font-size: 14px
background: white

states:
  default: border "#eaecef"
  focus: border "#3874ff", ring 3px rgba(56,116,255,0.1)
  disabled: background "#f5f5f5"
  readonly: background "#f9fafb"
```

### 7.5 Status Tags
```yaml
display: inline-flex
align-items: center
padding: 2px 10px
border-radius: 20px
font-size: 11px
font-weight: 600

variants:
  success:
    background: rgba(14,203,129,0.1)
    color: "#0ecb81"
    label: "인증됨", "완료"
  danger:
    background: rgba(246,70,93,0.1)
    color: "#f6465d"
    label: "분쟁", "오류"
  warning:
    background: rgba(240,185,11,0.1)
    color: "#d4a000"
    label: "대기중"
  info:
    background: rgba(56,116,255,0.1)
    color: "#3874ff"
    label: "⭐ 인기", "정보"
```

### 7.6 Toast Notifications
```yaml
position: fixed top-right
z-index: 9999
padding: 12px 20px
border-radius: 10px
font-size: 14px
color: white
box-shadow: "0 4px 12px rgba(0,0,0,0.15)"
animation: slideIn 0.3s ease-out
max-width: 380px
duration: 4 seconds auto-dismiss

variants:
  success: background "#0ecb81"
  error: background "#f6465d"
  info: background "#3874ff"
```

### 7.7 Skeleton Loader
```yaml
background: "linear-gradient(90deg, #f0f0f0 25%, #e8e8e8 50%, #f0f0f0 75%)"
background-size: "200% 100%"
animation: shimmer 1.5s infinite
border-radius: 8px
```

---

## 8. Animations

```css
/* Page content entry */
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
}

/* Card list entry */
@keyframes slideUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

/* Toast entry */
@keyframes slideIn {
  from { transform: translateX(100%); opacity: 0; }
  to { transform: translateX(0); opacity: 1; }
}

/* Skeleton loading */
@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}
```

### Duration & Timing
- fadeIn: 0.2s ease-out
- slideUp: 0.3s ease-out (cards staggered by 50ms)
- slideIn: 0.3s ease-out
- shimmer: 1.5s infinite

---

## 9. Page Layouts

### 9.1 Home / Exchange Board
```
┌─────────────────────────────────────────┐
│            Hero Section                 │
│   "P2P 거래소 · 안전한 송금"             │
├─────────────────────────────────────────┤
│  [🟢 구매] [🔴 판매]  [🇲🇲MMK🇻🇳VND🇹🇭THB] │
├─────────────────────────────────────────┤
│ ┌───────────────────────────────────┐    │
│ │ 💎 Ad Card                        │    │
│ │   🟢 1,234 MMK/KRW  [🏅인증됨]    │    │
│ │   한도: 10,000 ~ 500,000 KRW      │    │
│ │   👤 User · 거래 42회 · 98%       │    │
│ │                         [매도]    │    │
│ └───────────────────────────────────┘    │
│ ┌───────────────────────────────────┐    │
│ │ 💎 Ad Card (expanded with form)   │    │
│ │ ...                                │    │
│ │ 📊 요약: 100,000 KRW → 123,400 MMK│    │
│ │ [📩 거래 요청하기]                 │    │
│ └───────────────────────────────────┘    │
└─────────────────────────────────────────┘
```

### 9.2 Orders / Chat
```
┌──────────────────────┬────────────────────┐
│ 📋 주문 내역          │ 💬 채팅            │
│                      │                    │
│ ┌────────────────┐   │ ┌────────────────┐ │
│ │ 주문 #1        │   │ │ 메시지         │ │
│ │ 🔐 ZP-XXXX-12  │   │ │ 메시지         │ │
│ │ 💳 증빙 확인중 │   │ │ 📎 이미지      │ │
│ │ 100,000 KRW    │   │ │ ...            │ │
│ │ [증빙업로드]   │   │ │                │ │
│ └────────────────┘   │ │ [📎] [입력...] │ │
│ ┌────────────────┐   │ └────────────────┘ │
│ │ 주문 #2        │   │                    │
│ │ ⚠️ 분쟁        │   │                    │
│ └────────────────┘   │                    │
└──────────────────────┴────────────────────┘
```

### 9.3 Admin Panel
```
┌─────────────────────────────────────────┐
│ 👑 관리자 페이지                        │
│ [🆔 KYC] [📋 주문] [⚠️ 분쟁] [📊 통계]│
├─────────────────────────────────────────┤
│                                         │
│ (Tab content based on selection)        │
│                                         │
│ KYC Tab: User docs + OCR data + action  │
│ Orders Tab: All orders with status      │
│ Disputes Tab: ⚠️ Dispute cards + resolve│
│ Stats Tab: 📊 Dashboard cards            │
└─────────────────────────────────────────┘
```

---

## 10. Responsive Breakpoints

| Breakpoint | Width    | Behavior                   |
|-----------|----------|----------------------------|
| mobile    | < 768px  | Single column, full-width  |
| tablet    | 768-1024px| 2-column cards             |
| desktop   | > 1024px  | 2-column layout, side panel|
| wide      | > 1280px  | Max-width 1200px centered  |

### Mobile Adaptations
- Navbar: hide text labels, show icons
- Filter bar: wrap to 2 rows
- Cards: 0 border-radius, no side borders
- Orders page: stack vertically (list on top, chat below)

---

## 11. Design Tokens (CSS Custom Properties)

```css
:root {
  /* Brand */
  --blue-500: #3874ff;
  --blue-600: #2b5fcc;
  --blue-50: #eef3ff;
  --nav-bg: #1e2329;

  /* Status */
  --green-500: #0ecb81;
  --green-600: #0ab574;
  --red-500: #f6465d;
  --red-600: #d9394e;
  --yellow-500: #f0b90b;
  --purple-500: #7c3aed;

  /* Neutral */
  --text-primary: #1e2329;
  --text-secondary: #707a8a;
  --bg-primary: #f5f5f5;
  --bg-card: #ffffff;
  --border: #eaecef;
  --nav-text: #b7bdc6;
  --nav-text-hover: #ffffff;

  /* Typography */
  --font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI',
                 Roboto, 'Noto Sans KR', sans-serif;

  /* Radius */
  --radius-sm: 6px;
  --radius-md: 8px;
  --radius-lg: 10px;
  --radius-xl: 12px;
  --radius-2xl: 16px;
}
```

---

## 12. Iconography

### Status Icons
| Icon | Usage                    |
|------|--------------------------|
| 🟢   | BUY tab, active, online  |
| 🔴   | SELL tab, danger         |
| ✅   | Completed, verified      |
| ❌   | Cancelled, rejected      |
| ⚠️   | Dispute, warning         |
| ⚖️   | Admin resolution         |
| 🔐   | Escrow code              |
| 💳   | Payment proof            |
| 💬   | Chat                     |
| ⭐   | Rating, popular seller   |
| 🏅   | KYC verified, trusted    |
| 👤   | User avatar placeholder  |

### Navigation Icons
| Icon | Label    |
|------|----------|
| 🏠   | Home     |
| 📋   | Orders   |
| 🆔   | KYC      |
| 📝   | Ads      |
| ⚙️   | Admin    |

---

*This DESIGN.md is a living document. Update as the platform evolves.*
