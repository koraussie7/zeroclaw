#!/usr/bin/env python3
"""
wepplication.github.io/links 에서 유용한 사이트 링크 추출 → DB 추가
"""
import urllib.request, ssl, re, sqlite3, json
from urllib.parse import urlparse

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

URL = "https://wepplication.github.io/links/"
HEADERS = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'}

req = urllib.request.Request(URL, headers=HEADERS)
resp = urllib.request.urlopen(req, timeout=15, context=ctx)
html = resp.read().decode('utf-8', errors='replace')

# 카테고리 섹션 추출
sections = re.findall(r'<h([23])[^>]*>([^<]+)</h[23]>\s*(.*?)(?=<h[23]|$)', html, re.S)

links = []
section_order = []

for level, title, content in sections:
    title = title.strip()
    if not title or len(title) <= 1:
        continue
    
    # 링크 추출
    for m in re.finditer(r'<a\s+[^>]*href\s*=\s*["\']\s*([^"\']+)["\'][^>]*>\s*([^<]+)\s*</a>', content, re.I):
        href = m.group(1).strip()
        text = m.group(2).strip()
        
        if not href.startswith('http'):
            if href.startswith('/'):
                href = 'https://wepplication.github.io' + href
            elif href.startswith('//'):
                href = 'https:' + href
            else:
                continue
        
        parsed = urlparse(href)
        domain = parsed.netloc.lower()
        
        if not domain:
            continue
        
        links.append({
            'url': href,
            'title': text[:80] if text else '',
            'domain': domain,
            'category': '유용한사이트'
        })
        if title not in section_order:
            section_order.append(title)

print(f"📊 추출된 링크: {len(links)}개")
print(f"📂 하위 카테고리: {len(section_order)}개")

# DB 연결
DB = "/root/.openclaw/dada-agent/workspace/zeroclaw/juso_links.db"
conn = sqlite3.connect(DB)
c = conn.cursor()

# 기존 유용한사이트 데이터는 삭제하고 새로 추가
c.execute("DELETE FROM links WHERE category='유용한사이트'")
conn.commit()

# 새 데이터 추가
added = 0
for link in links:
    try:
        c.execute("INSERT OR IGNORE INTO links (url, title, domain, category) VALUES (?,?,?,?)",
                  (link['url'], link['title'], link['domain'], '유용한사이트'))
        if c.rowcount > 0:
            added += 1
    except:
        pass

conn.commit()

print(f"✅ DB 추가: {added}개")

# 전체 통계
c.execute("SELECT category, COUNT(*) FROM links GROUP BY category ORDER BY COUNT(*) DESC")
print(f"\n📊 전체 DB 현황:")
total = 0
for cat, cnt in c.fetchall():
    print(f"   {cat}: {cnt}개")
    total += cnt
print(f"   ─────────────")
print(f"   총 {total}개")

# JSON 업데이트 (site.missav.site용)
c.execute("SELECT category, COUNT(*) FROM links GROUP BY category ORDER BY COUNT(*) DESC")
categories = {}
for cat_row in c.fetchall():
    cat_name = cat_row[0]
    cat_cnt = cat_row[1]
    limit = 50 if cat_cnt > 50 else cat_cnt
    c.execute("SELECT url, COALESCE(NULLIF(title,''),'') as title, domain FROM links WHERE category=? ORDER BY id LIMIT ?", (cat_name, limit))
    cat_links = [{'url': r[0], 'title': r[1][:80], 'domain': r[2]} for r in c.fetchall()]
    categories[cat_name] = {'count': cat_cnt, 'links': cat_links}

c.execute("SELECT COUNT(*) FROM links")
total = c.fetchone()[0]
c.execute("SELECT COUNT(DISTINCT domain) FROM links")
domains = c.fetchone()[0]
c.execute("SELECT url, COALESCE(NULLIF(title,''),'') as title, domain, category FROM links ORDER BY id DESC LIMIT 60")
recent = [{'url': r[0], 'title': r[1][:60], 'domain': r[2], 'category': r[3]} for r in c.fetchall()]

data = {'total': total, 'domains': domains, 'categories': categories, 'recent': recent}
with open('/opt/missav/db_data.json', 'w') as f:
    json.dump(data, f, ensure_ascii=False)

print(f"\n✅ JSON 업데이트 완료! (카테고리 {len(categories)}개, 최신 {len(recent)}개)")
conn.close()
