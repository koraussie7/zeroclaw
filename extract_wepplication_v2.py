#!/usr/bin/env python3
"""
wepplication.github.io/links - 하위 카테고리별로 세분화하여 추출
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

# 각 h2 섹션 찾기 (카테고리)
sections = re.findall(r'<h2[^>]*>([^<]+)</h2>\s*(.*?)(?=<h2|$)', html, re.S)

subcategory_links = {}  # category_name -> [links]

for h2_title, section_html in sections:
    h2_title = h2_title.strip()
    if not h2_title or len(h2_title) <= 1:
        continue

    # h3 서브카테고리 추출 (예: "이미지 관련", "개발 관련", "기타")
    sub_parts = re.findall(r'<h3[^>]*>([^<]+)</h3>\s*(.*?)(?=<h3|$)', section_html, re.S)
    
    if sub_parts:
        # h3 서브카테고리가 있는 경우
        for h3_title, sub_html in sub_parts:
            h3_title = h3_title.strip()
            cat_key = f"{h2_title} - {h3_title}"
            subcategory_links.setdefault(h2_title, [])
            
            for m in re.finditer(r'<a\s+[^>]*href\s*=\s*["\']\s*([^"\']+)["\'][^>]*>\s*([^<]+)\s*</a>', sub_html, re.I):
                href = m.group(1).strip()
                text = m.group(2).strip()
                if href.startswith('/'):
                    href = 'https://wepplication.github.io' + href
                elif not href.startswith('http'):
                    continue
                parsed = urlparse(href)
                domain = parsed.netloc.lower()
                if not domain:
                    continue
                subcategory_links[h2_title].append({
                    'url': href, 'title': text[:80], 'domain': domain,
                    'category': f"유용_{h2_title}", 'sub': h3_title
                })
    else:
        # h3 없는 일반 섹션 (예: 포털 사이트)
        subcategory_links[h2_title] = []
        for m in re.finditer(r'<a\s+[^>]*href\s*=\s*["\']\s*([^"\']+)["\'][^>]*>\s*([^<]+)\s*</a>', section_html, re.I):
            href = m.group(1).strip()
            text = m.group(2).strip()
            if href.startswith('/'):
                href = 'https://wepplication.github.io' + href
            elif not href.startswith('http'):
                continue
            parsed = urlparse(href)
            domain = parsed.netloc.lower()
            if not domain:
                continue
            subcategory_links[h2_title].append({
                'url': href, 'title': text[:80], 'domain': domain,
                'category': f"유용_{h2_title}", 'sub': ''
            })

# DB 업데이트
DB = "/root/.openclaw/dada-agent/workspace/zeroclaw/juso_links.db"
conn = sqlite3.connect(DB)
c = conn.cursor()

# 기존 유용한사이트 카테고리들 삭제 (이전에 추가된 것)
c.execute("DELETE FROM links WHERE category LIKE '유용%'")
conn.commit()

total_added = 0
for main_cat, links in subcategory_links.items():
    cat_name = f"유용_{main_cat}"
    count = 0
    for link in links:
        try:
            c.execute("INSERT OR IGNORE INTO links (url, title, domain, category) VALUES (?,?,?,?)",
                      (link['url'], link['title'], link['domain'], cat_name))
            if c.rowcount > 0:
                count += 1
        except:
            pass
    conn.commit()
    total_added += count
    print(f"  📂 {cat_name}: {count}개")

print(f"\n✅ 총 {total_added}개 추가 완료")

# 전체 통계
c.execute("SELECT category, COUNT(*) FROM links GROUP BY category ORDER BY COUNT(*) DESC")
print(f"\n📊 전체 DB:")
all_total = 0
for cat, cnt in c.fetchall():
    print(f"   {cat}: {cnt}개")
    all_total += cnt
print(f"   ─────────────")
print(f"   총 {all_total}개")

# JSON 업데이트
c.execute("SELECT category, COUNT(*) FROM links GROUP BY category ORDER BY COUNT(*) DESC")
categories = {}
for cat_row in c.fetchall():
    cat_name = cat_row[0]
    cat_cnt = cat_row[1]
    limit = 60 if cat_cnt > 60 else cat_cnt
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

print(f"\n✅ JSON 업데이트 완료! (카테고리 {len(categories)}개)")
conn.close()
