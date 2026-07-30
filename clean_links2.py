#!/usr/bin/env python3
"""
DB 완전 정리 - 실제 사이트 링크만 남기기
"""
import sqlite3, json

DB = "/root/.openclaw/dada-agent/workspace/zeroclaw/juso_links.db"
conn = sqlite3.connect(DB)
c = conn.cursor()

c.execute("SELECT id, url, title, category, domain FROM links")
all_links = c.fetchall()
print(f"📊 현재: {len(all_links)}개")

to_delete = []
keep = []

for lid, url, title, cat, domain in all_links:
    url_l = url.lower()
    should_delete = False
    
    # 1. jusoya.com 내부 시스템 링크
    if 'jusoya.com' in domain:
        if any(p in url_l for p in ['/css/', '/js/', '/skin/', '/thema/', '/lang/', 
                                     '/bbs/login', '/bbs/register', '/bbs/password',
                                     '/bbs/page.php', '/bbs/qalist', '/bbs/faq',
                                     '/bbs/new.php', '/bbs/current_connect',
                                     '/bbs/search', '/bbs/tag', '/bbs/login_check',
                                     '/rss/', '?device=', '/img/', '/image/']):
            should_delete = True
        elif '/bbs/board.php?bo_table=adult' in url_l and not title.strip():
            # 제목 없는 게시글 링크도 삭제 (중복)
            should_delete = True
        elif url_l in ('https://jusoya.com/', 'https://jusoya.com', 'http://jusoya.com/', 'https://jusoya.com/bbs'):
            should_delete = True
    
    # 2. jusoland1.com 내부 시스템 링크
    if 'jusoland1.com' in domain:
        if any(p in url_l for p in ['/css/', '/bbs/view']):
            should_delete = True
        elif url_l in ('https://www.jusoland1.com/', 'https://jusoland1.com'):
            should_delete = True
    
    # 3. XP廢E한글 도메인 system links
    if 'xn--' in domain:
        if any(p in url_l for p in ['/css/', '/search']):
            should_delete = True
        elif url_l in ('https://www.xn--hy1b45cbxnuvh.com/', 'https://www.xn--v52b19jh8ekzb.com/'):
            should_delete = True
        elif url_l == 'https://www.xn--v52b19jh8ekzb.com':
            should_delete = True
    
    # 4. 검색/공유/소셜 링크
    if any(p in url_l for p in ['google.co.kr/search', 'bing.com/search', 'search.zum.com',
                                 'linkedin.com/share', 'w3.org/2000/svg']):
        should_delete = True
    
    # 5. 이미 죽은 사이트들 (이미 접속불가 확인됨)
    dead_sites = ['1004wk.com', '20wiki.com', 'buska23.com', 'dodogirl7.com',
                  'pigav.ws', 'yargasm.org', 'ydhub15.net', 'dragonfly66.com',
                  'vmall.poomboom999.co', 'img.jusoland1.com', 'www.ygy01.com',
                  'ygy01.com']
    if any(ds in url_l for ds in dead_sites):
        should_delete = True
    
    # 6. blog-feeds / 검색결과 없는 페이지
    if 'blog-feed' in url_l or 'blog-feed.xml' in url_l or '?agentCode=' in url_l:
        should_delete = True
    
    # 7. just the main domain with no content
    if url_l.startswith('http://www.w3.org/'):
        should_delete = True
    
    if should_delete:
        to_delete.append((lid, url, title, domain))
    else:
        keep.append((lid, url, title, domain, cat))

print(f"\n🗑️ 삭제: {len(to_delete)}개")
print(f"✅ 유지: {len(keep)}개")

# 삭제 목록 출력
print(f"\n📋 삭제된 항목들:")
for lid, url, title, domain in to_delete:
    print(f"   ❌ [{domain}] {url[:80]}")

# DB에서 삭제
if to_delete:
    c.executemany("DELETE FROM links WHERE id=?", [(lid,) for lid, _, _, _ in to_delete])
    conn.commit()

# 최종 통계
c.execute("SELECT COUNT(*) FROM links")
total = c.fetchone()[0]
print(f"\n📊 DB 최종: {total}개 링크")

c.execute('SELECT category, COUNT(*) FROM links GROUP BY category ORDER BY COUNT(*) DESC')
for cat, cnt in c.fetchall():
    print(f"   {cat}: {cnt}개")

# 남은 링크 목록
print(f"\n📋 남은 링크들:")
c.execute('SELECT url, title, category, domain FROM links ORDER BY category, domain')
for url, title, cat, domain in c.fetchall():
    t = title[:30] if title else '(제목없음)'
    print(f"   [{cat}] {domain}: {url[:60]}")

# JSON 업데이트
c.execute('SELECT category, COUNT(*) FROM links GROUP BY category ORDER BY COUNT(*) DESC')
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
             FROM links WHERE url NOT LIKE '%jusoya%' AND url NOT LIKE '%jusoland1%'
             ORDER BY id DESC LIMIT 40''')
recent = [{'url': r[0], 'title': r[1][:60], 'domain': r[2], 'category': r[3]} for r in c.fetchall()]

data = {'total': total, 'domains': domains, 'categories': categories, 'recent': recent}
with open('/opt/missav/db_data.json', 'w') as f:
    json.dump(data, f, ensure_ascii=False)
print(f"\n✅ Clone 사이트 JSON 업데이트 완료 (최신링크 {len(recent)}개)")
conn.close()
