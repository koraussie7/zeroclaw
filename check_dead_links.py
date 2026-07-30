#!/usr/bin/env python3
"""
빠른 URL 접속 테스트 (멀티스레드) → 죽은 주소 DB 삭제
"""
import sqlite3, urllib.request, urllib.error, ssl, time, json
from urllib.parse import urlparse
from concurrent.futures import ThreadPoolExecutor, as_completed

DB = "/root/.openclaw/dada-agent/workspace/zeroclaw/juso_links.db"
MAX_WORKERS = 20  # 20개 동시 체크
TIMEOUT = 6       # 초 per URL

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

# 건너뛸 시스템/도메인 
SKIP_DOMAINS = [
    'googletagmanager.com', 'parastorage.com', 'wixstatic.com',
    'wixpress.com', 'sentry-cdn.com', 'schema.org', 'facebook.com',
    'instagram.com', 'youtube.com', 'twitter.com', 'x.com',
    'jusoya.com', 'jusoland1.com', 'jusogo.markets',
    'browser.sentry-cdn.com',
]
SKIP_EXTS = {'png','jpg','jpeg','gif','svg','webp','ico','css','js','json','xml','woff','woff2','mp4','pdf'}

def check_url(lid, url):
    """단일 URL 접속 테스트"""
    parsed = urlparse(url)
    domain = parsed.netloc.lower()
    path = parsed.path.lower()
    
    # 시스템 도메인 스킵
    if any(sd in domain for sd in SKIP_DOMAINS):
        return (lid, 'skip')
    
    # 리소스 파일 스킵
    ext = path.split('.')[-1] if '.' in path else ''
    if ext in SKIP_EXTS:
        return (lid, 'skip')
    
    if parsed.scheme not in ('http', 'https'):
        return (lid, 'skip')
    
    req = urllib.request.Request(
        url, method='HEAD',
        headers={
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Accept': '*/*',
            'Connection': 'close',
        }
    )
    try:
        resp = urllib.request.urlopen(req, timeout=TIMEOUT, context=ctx)
        status = resp.status
        if status < 400:
            return (lid, 'alive', url, status)
        else:
            return (lid, 'dead', url, status)
    except urllib.error.HTTPError as e:
        return (lid, 'dead', url, e.code)
    except:
        return (lid, 'dead', url, 0)

# DB 연결
conn = sqlite3.connect(DB)
c = conn.cursor()
c.execute("SELECT id, url FROM links ORDER BY id")
all_links = c.fetchall()
print(f"📊 전체 링크: {len(all_links)}개")

# 체크할 URL 필터링 (시스템/리소스 스킵)
to_check = []
for lid, url in all_links:
    parsed = urlparse(url)
    domain = parsed.netloc.lower()
    ext = parsed.path.lower().split('.')[-1] if '.' in parsed.path else ''
    if any(sd in domain for sd in SKIP_DOMAINS):
        continue
    if ext in SKIP_EXTS:
        continue
    to_check.append((lid, url))

print(f"🔄 실제 테스트할 URL: {len(to_check)}개 (나머지는 시스템/리소스 URL)")
print(f"   동시 {MAX_WORKERS}개 체크, 타임아웃 {TIMEOUT}초")
print(f"   예상 소요: 약 {len(to_check) * TIMEOUT / MAX_WORKERS / 60:.1f}분\n")

# 멀티스레드 체크
dead_ids = []
alive_ids = []
skipped = []
checked = 0
start = time.time()

with ThreadPoolExecutor(max_workers=MAX_WORKERS) as executor:
    futures = {executor.submit(check_url, lid, url): (lid, url) for lid, url in to_check}
    for i, future in enumerate(as_completed(futures)):
        checked += 1
        lid, url = futures[future]
        try:
            result = future.result()
            if result[1] == 'alive':
                alive_ids.append(lid)
            elif result[1] == 'dead':
                dead_ids.append(lid)
                _, _, url, status = result
            else:
                skipped.append(lid)
        except:
            dead_ids.append(lid)
        
        if checked % 100 == 0:
            elapsed = time.time() - start
            print(f"  ⏱️ {checked}/{len(to_check)} 완료 ({elapsed:.0f}초) - 죽은주소: {len(dead_ids)}")

elapsed = time.time() - start
print(f"\n⏱️ 총 소요: {elapsed:.0f}초 ({elapsed/60:.1f}분)")

# DB 업데이트
print(f"\n📊 결과:")
print(f"   테스트: {checked}개")
print(f"   살아있음: {len(alive_ids)}개")
print(f"   🗑️ 죽은주소: {len(dead_ids)}개")
print(f"   건너뜀: {len(skipped)}개")

if dead_ids:
    # 죽은 주소 URL 목록 출력 (일부)
    c.execute(f"SELECT id, url FROM links WHERE id IN ({','.join('?'*len(dead_ids))})", dead_ids)
    dead_urls = c.fetchall()
    print(f"\n📋 죽은 주소 목록 ({len(dead_urls)}개 중 처음 50개):")
    for lid, url in dead_urls[:50]:
        print(f"   ❌ {url}")
    if len(dead_urls) > 50:
        print(f"   ... 외 {len(dead_urls)-50}개")
    
    # DB에서 삭제
    c.executemany("DELETE FROM links WHERE id=?", [(lid,) for lid in dead_ids])
    conn.commit()
    print(f"\n✅ {len(dead_ids)}개 죽은 주소 DB에서 삭제 완료!")
else:
    print(f"\n✅ 죽은 주소 없음!")

# 최종 통계
c.execute("SELECT COUNT(*) FROM links")
total = c.fetchone()[0]
print(f"\n📊 DB 최종: {total}개 링크")

c.execute('SELECT category, COUNT(*) FROM links GROUP BY category ORDER BY COUNT(*) DESC')
for cat, cnt in c.fetchall():
    print(f"   {cat}: {cnt}개")

# JSON 업데이트 (clone 사이트용)
c.execute('SELECT category, COUNT(*) FROM links WHERE category != "기타" GROUP BY category ORDER BY COUNT(*) DESC')
cats = c.fetchall()
categories = {}
for cat, cnt in cats:
    c.execute('''SELECT url, COALESCE(NULLIF(title,''),'') as title, domain 
                 FROM links WHERE category=? ORDER BY domain ASC LIMIT 40''', (cat,))
    links = [{'url': r[0], 'title': r[1][:80], 'domain': r[2]} for r in c.fetchall()]
    categories[cat] = {'count': cnt, 'links': links}

c.execute('SELECT COUNT(*) FROM links')
total = c.fetchone()[0]
c.execute('SELECT COUNT(DISTINCT domain) FROM links')
domains = c.fetchone()[0]

c.execute('''SELECT url, COALESCE(NULLIF(title,''),'') as title, domain, category 
             FROM links WHERE link_type='a' AND url NOT LIKE '%jusoland1%' AND url NOT LIKE '%jusoya%'
             ORDER BY id DESC LIMIT 40''')
recent = [{'url': r[0], 'title': r[1][:60], 'domain': r[2], 'category': r[3]} for r in c.fetchall()]

data = {'total': total, 'domains': domains, 'categories': categories, 'recent': recent}

with open('/opt/missav/db_data.json', 'w') as f:
    json.dump(data, f, ensure_ascii=False)
print(f"\n✅ clone 사이트 JSON 업데이트 완료!")

conn.close()
