# UAE (Unlimited AI Endpoint) — Business Blueprint

> 계획일: 2026-07-30
> 실행 서버: ontvkorea (192.255.201.97)

---

## 1. 핵심 컨셉

**UAE = OpenClaw as a Service**

유저가 OpenCode를 구독하면, 우리 서버(97)의 OpenClaw 게이트웨이를 통해 **에이전틱 AI 서비스**를 제공.

```
유저 ($10 OpenCode)
    ↓
97서버 OpenClaw Gateway ← K8s 멀티테넌트
    ↓
에이전트 서비스 (도구/스킬/메모리/채널)
    ↓
Telegram / Discord / Web / API
```

**차별점:** Poe, ChatGPT 팀플랜과 달리 OpenClaw의 **풀스펙트럼 기능** 제공:
- 도구 실행 (브라우저, 코드 실행, 파일读写)
- 스킬/메모리 (맞춤형 에이전트)
- 멀티채널 (Telegram, Discord, WhatsApp)
- 완전한 프라이버시 (서버는 유저 소유)

---

## 2. 기술 아키텍처

### Phase 1 — MVP (1-2주)

```
[97 서버 — 단일 노드]
├── Nginx/Caddy (리버스 프록시)
├── Docker Compose
│   ├── OpenClaw Gateway × N users
│   │   (process isolation via systemd services)
│   ├── Redis (세션/메모리)
│   └── PostgreSQL (설정/사용자 DB)
└── 모델 라우터 (OpenCode / Claude / 로컬)
```

### Phase 2 — 확장 (1-2개월)

```
[Kubernetes Cluster — 97 + 추가 노드]
├── namespace/user-xxx (per-user isolation)
│   ├── OpenClaw agent pod
│   └── sidecar: 로깅, 미터링, 프록시
├── Ingress Controller (auth + rate limit)
├── Helm Chart (one-click deploy user)
└── Prometheus + Grafana (모니터링)
```

### Phase 3 — 프로덕션

```
멀티 리전 / 멀티 서버
├── Control Plane (admin portal)
├── Data Plane (사용자 agent 실행)
├── Billing (Stripe 연동)
└── API Gateway (Cloudflare / Kong)
```

---

## 3. 핵심 구현 항목

### 3.1 멀티테넌트 게이트웨이

OpenClaw는 현재 싱글 유저 중심. 멀티테넌트로 만들려면:

```
Gateway Layer
├── User Auth (JWT / API Key)
├── Session Router → user-specific OpenClaw 인스턴스
├── Rate Limiter (user별 TPM 제한)
└── Model Key Manager

각 OpenClaw 인스턴스:
├── 자체 메모리 (MEMORY.md 분리)
├── 자체 스킬/도구 세트
└── 자체 채널 연동 (Telegram bot per user)
```

**방법 A: 프로세스 격리 (쉬움)**
- 유저 1명당 하나의 `openclaw` 프로세스
- 각자 config + workspace 디렉토리
- 최대: 서버 사양에 따라 20-50명

**방법 B: K8s Pod 격리 (확장성)**
- 각 유저 = 별도 Pod
- 공유 Redis/DB는 공통
- 오토스케일링 가능

### 3.2 모델 라우터

```
User Message
    ↓
Model Router
├── Simple Q&A → OpenCode (가장 저렴)
├── Coding → OpenCode Pro / Claude
├── Korean → Qwen/Ko-GPT (로컬)
└── Complex reasoning → GPT-4o / Claude Sonnet
    ↓
Cost optimization (유저당 평균 $0.5-2/월)
```

### 3.3 사용자 온보딩

```
1. 유저 → UAE 가입 (웹/텔레그램)
2. UAE → OpenCode 구독 확인 (또는 유저가 직접 구독)
3. UAE → 전용 API Key + 텔레그램 봇 생성
4. 유저 → 즉시 사용 가능
```

**OpenCode ToS 리스크:** 
- 리셀링/서비스 임베드 금지 확인 필수
- 우회: 유저가 직접 OpenCode 계정 보유 → 우리가 프록시 역할
- 또는: OpenCode 대신 다양한 API(GPT, Claude, Gemini) 자체 구독해서 판매

---

## 4. 비즈니스 모델

### 4.1 가격

| 티어 | 가격 | 모델 | 기능 |
|------|------|------|------|
| **Free** | $0 | 제한적 | 하루 20회, 기본 모델 |
| **Starter** | $10/월 | OpenCode + 기본 | Agentic, 무제한 기본 |
| **Pro** | $25/월 | OpenCode + Claude | 고급 추론, 긴 컨텍스트 |
| **Enterprise** | $100/월 | 전모델 + 전용서버 | 97서버 직접 사용 |

**마진 계산 (Starter 기준):**
- OpenCode: $10/월 (유저 부담)
- UAE 수익: $0 (Starter), $15 (Pro), $90 (Enterprise)
- 97서버 비용: ~$30/월 (VPS)
→ 손익분기: 2명의 Pro or 1명 Enterprise

**더 나은 구조 (OpenCode 안 쓸 경우):**
- UAE가 자체 API 키 (GPT-4o-mini: $0.15/1M input)
- 10명 × $10 = $100/월
- API 비용: ~$10-20/월
→ 마진: $80-90/월

### 4.2 타겟 고객

1. **한국 프리랜서/1인창업** — 비서 AI, 문서 자동화
2. **해외 교민** — 한국어 AI 서비스
3. **텔레그램 파워유저** — 멀티에이전트, 자동화
4. **스타트업** — AI 인프라 대행

### 4.3 Go-to-Market

- **텔레그램 채널** — 사용자님 채널/그룹 활용
- **"한국어 AI 비서"** 포지셔닝
- **레퍼럴 시스템** — 친구 초대 시 무료 1주
- **커뮤니티** — 오픈소스/에이전트 커뮤니티 타겟

---

## 5. 90일 로드맵

| 주차 | 마일스톤 | 작업 |
|------|----------|------|
| **1-2** | MVP | 97서버에 멀티테넌트 PoC (2-3명 수용) |
| **1-2** | 시스템 | 모델 라우터 + 간단한 API 엔드포인트 |
| **1-2** | 온보딩 | Telegram Bot 자동 생성 |
| **3-4** | 알파 | 지인 5명 테스트, 피드백 |
| **3-4** | 결제 | Stripe or 토스 결제 연동 |
| **5-8** | 베타 | 20명 수용, K8s 전환 준비 |
| **5-8** | 기능 | 관리자 대시보드, 사용량 차트 |
| **9-12** | 런칭 | 공식 서비스 오픈, 마케팅 |
| **9-12** | 확장 | 추가 서버/GPU 노드 확보 |

---

## 6. 리스크 & 대응

| 리스크 | 심각도 | 대응 |
|--------|--------|------|
| OpenCode ToS 위반 | 🔴 | 자체 API 모델 우선 / ToS 확인 |
| 서버 부하 | 🟡 | Rate limit + K8s 오토스케일 |
| 보안/데이터 격리 | 🟡 | 프로세스/K8s 네임스페이스 격리 |
| 고객 지원 | 🟡 | Telegram 그룹 + FAQ |
| DDoS/악용 | 🟡 | Cloudflare + Rate limit |
| 법률 (개인정보) | 🟡 | 한국/싱가포르 법률 확인 |

---

## 7. 97서버 현재 자원

```
CPU: ? (확인 필요)
RAM: ? (확인 필요)
Disk: ~80% 사용 중
GPU: 없음
네트워크: 1Gbps
```

**MVP 기준 예상 수용:** 10-15명 (경량 사용 기준)
**보틀넥:** 메모리 / 디스크

---

## 8. 다음 단계

1. **OpenCode ToS 확인** (리셀링 금지 조항 유무)
2. **97서버 스펙 체크** (실제 수용 가능 인원 산정)
3. **멀티테넌트 PoC** — 유저 1명 격리 테스트
4. **모델 라우터 PoC** — 여러 모델 연결

---

의견이나 수정할 부분 있으신가요? 특정 부분부터 상세히 파고들까요?
