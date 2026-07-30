#!/usr/bin/env python3
"""
기타/최신링크 정리 - 실제 사이트 아닌 URL/죽은 링크 제거
"""
import sqlite3, json

DB = "/root/.openclaw/dada-agent/workspace/zeroclaw/juso_links.db"
conn = sqlite3.connect(DB)
c = conn.cursor()

# 1. 기타 카테고리 중 시스템/CDN/리소스 URL 삭제
system_patterns = [
    'parastorage.com', 'wixstatic.com', 'wixpress.com', 'sentry-cdn.com',
    'googletagmanager.com', 'schema.org', 'cdnfor.me', 'data.cdnfor.me',
    'img.cdnfor.me', 'img.jusoland1.com', 'siteassets.', 'static.',
    'fonts.googleapis', 'browser.', 'wix.com', 'facebook.com',
    'instagram.com', 'youtube.com', 'twitter.com', 'x.com',
    'tiktok.com', 'google-analytics', 'googleadservices',
    'localhost', 'naver.com', 'daum.net',
]

c.execute("SELECT id, url, category FROM links")
all_links = c.fetchall()

to_delete = []
keep = []

for lid, url, cat in all_links:
    url_lower = url.lower()
    
    # 삭제 조건
    should_delete = False
    
    # 시스템/CDN URL
    if any(p in url_lower for p in system_patterns):
        should_delete = True
    
    # 기타 카테고리이면서 실제 사이트 링크가 아닌 것들
    if cat == '기타':
        # 확장자가 이미지/CSS/JS인 것
        ext = url_lower.split('.')[-1] if '.' in url_lower else ''
        if ext in ('png','jpg','jpeg','gif','svg','webp','ico','css','js','json','xml','woff','woff2','mp4','pdf','eot','ttf'):
            should_delete = True
        # 긴 CDN URL 경로 (이미지 데이터)
        if 'cdnfor.me' in url_lower or 'data.cdnfor' in url_lower:
            should_delete = True
        # 물음표 파라미터만 있는 단축 URL (토토/광고)
        if '?code=' in url_lower or '?btag=' in url_lower:
            should_delete = True
        # 카테고리 이동 내부 링크
        if '/bbs/board.php' in url_lower:
            should_delete = True
        # 아핀/광고 계열
        if 'alphex' in url_lower or 'affiliate' in url_lower:
            should_delete = True
    
    if should_delete:
        to_delete.append(lid)
    else:
        keep.append((lid, url, cat))

print(f"📊 전체: {len(all_links)}개")
print(f"🗑️ 삭제 대상: {len(to_delete)}개 (시스템/CDN/리소스 URL)")
print(f"✅ 유지: {len(keep)}개")

# DB에서 삭제
if to_delete:
    c.executemany("DELETE FROM links WHERE id=?", [(lid,) for lid in to_delete])
    conn.commit()

# 최종 통계
c.execute("SELECT COUNT(*) FROM links")
total = c.fetchone()[0]
print(f"\n📊 DB 최종: {total}개 링크")

c.execute('SELECT category, COUNT(*) FROM links GROUP BY category ORDER BY COUNT(*) DESC')
cats = c.fetchall()
for cat, cnt in cats:
    print(f"   {cat}: {cnt}개")

# 남은 실제 사이트 링크 출력
print(f"\n📋 남은 실제 사이트 링크들:")
c.execute('''SELECT url, COALESCE(NULLIF(title,''),'') as title, domain, category 
             FROM links WHERE category != '기타' OR 
             (category = '기타' AND domain NOT LIKE '%jusoya%' AND domain NOT LIKE '%jusoland1%')
             ORDER BY category, domain LIMIT 60''')
for url, title, domain, cat in c.fetchall():
    print(f"   [{cat}] {url}")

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

# 실제 사이트 링크만 최신순
c.execute('''SELECT url, COALESCE(NULLIF(title,''),'') as title, domain, category 
             FROM links 
             WHERE url NOT LIKE '%jusoya%' AND url NOT LIKE '%jusoland1%'
             AND url NOT LIKE '%cdnfor%' AND url NOT LIKE '%parastorage%'
             AND category != '기타'
             ORDER BY id DESC LIMIT 40''')
recent = [{'url': r[0], 'title': r[1][:60], 'domain': r[2], 'category': r[3]} for r in c.fetchall()]

data = {
    'total': total, 
    'domains': domains, 
    'categories': categories, 
    'recent': recent,
    'note': '실제 접속 가능한 사이트 링크만 표시'
}

with open('/opt/missav/db_data.json', 'w') as f:
    json.dump(data, f, ensure_ascii=False)
print(f"\n✅ clone 사이트 JSON 업데이트 완료! (최신링크 {len(recent)}개)")

conn.close()
