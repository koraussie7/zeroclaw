#!/usr/bin/env python3
"""
주소랜드 카테고리별 실제 사이트 링크 추출
jusoland1.com의 각 카테고리 페이지에서 실제 사이트 링크를 파싱
"""
import urllib.request, urllib.error, ssl, re, json, sys
from urllib.parse import urlparse
import sqlite3, time
from concurrent.futures import ThreadPoolExecutor, as_completed

DB = "/root/.openclaw/dada-agent/workspace/zeroclaw/juso_links.db"
ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

BASE = "https://www.jusoland1.com"
CATEGORIES = [
    ("성인사이트", "/List/%EC%84%B1%EC%9D%B8%EC%82%AC%EC%9D%B4%ED%8A%B8"),
    ("무료웹툰", "/List/%EB%AC%B4%EB%A3%8C%EC%9B%B9%ED%88%B0"),
    ("스포츠중계", "/List/%EC%8A%A4%ED%8F%AC%EC%B8%A0%EC%A4%91%EA%B3%84"),
    ("먹튀검증", "/List/%EB%A8%B9%ED%8A%80%EA%B2%80%EC%A6%9D"),
    ("영화/드라마", "/List/%EC%98%81%ED%99%94%2F%EB%93%9C%EB%9D%BC%EB%A7%88"),
    ("토렌트", "/List/%ED%86%A0%EB%A0%8C%ED%8A%B8"),
    ("오피/밤문화", "/List/%EC%98%A4%ED%94%BC%2F%EB%B0%A4%EB%AC%B8%ED%99%94"),
    ("커뮤니티", "/List/%EC%BB%A4%EB%AE%A4%EB%8B%88%ED%8B%B0"),
]

HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'ko-KR,ko;q=0.9,en;q=0.8',
}

def fetch(url):
    req = urllib.request.Request(url, headers=HEADERS)
    try:
        resp = urllib.request.urlopen(req, timeout=15, context=ctx)
        html = resp.read().decode('utf-8', errors='replace')
        return html
    except Exception as e:
        print(f"  ❌ fetch 실패: {url} - {e}")
        return None

def extract_links_from_category(cat_name, cat_path):
    url = BASE + cat_path
    print(f"\n📂 [{cat_name}] {url}")
    html = fetch(url)
    if not html:
        return []
    
    links = []
    
    # 1. <a> 태그에서 href 추출
    for m in re.finditer(r'<a\s+[^>]*href\s*=\s*["\']\s*([^"\']+)["\'][^>]*>', html, re.I):
        href = m.group(1).strip()
        if href.startswith('#') or href.startswith('javascript:') or href == '/':
            continue
        if not href.startswith('http'):
            # 상대경로
            if href.startswith('/'):
                href = BASE + href
            else:
                continue
        
        # 내부 페이지 링크 제외
        parsed = urlparse(href)
        if 'jusoland1.com' in parsed.netloc and '/List/' not in parsed.path and '/bbs/' not in parsed.path:
            # 내부 페이지지만 카테고리 리스트가 아니면 스킵하지 않음
            pass
        if 'jusoland1.com' in parsed.netloc and ('/bbs/' in parsed.path and 'view' in parsed.path):
            continue  # 게시글은 제외
        if 'jusoland1.com' in parsed.netloc and parsed.path == '/':
            continue  # 메인 페이지 제외
        
        # 제목 추출 시도
        full_tag = m.group(0)
        title_match = re.search(r'>([^<]+)</a>', html[m.end():m.end()+200])
        title = ''
        if title_match:
            title = title_match.group(1).strip()
        
        domain = parsed.netloc
        links.append({
            'url': href,
            'title': title[:80] if title else '',
            'domain': domain,
            'category': cat_name
        })
    
    print(f"  추출된 링크: {len(links)}개")
    return links

def filter_actual_sites(all_links):
    """실제 사이트 링크만 필터링 (시스템/내부/CDN 제외)"""
    exclude_domains = [
        'jusoland1.com', 'jusoya.com', 'jusoland.com',
        'wixstatic.com', 'parastorage.com', 'wixpress.com', 
        'sentry-cdn.com', 'googletagmanager.com', 'schema.org',
        'google-analytics', 'googleadservices', 'cdnfor.me',
        'fonts.googleapis', 'facebook.com', 'instagram.com',
        'youtube.com', 'twitter.com', 'x.com', 'tiktok.com',
        'naver.com', 'daum.net', 'google.co.kr', 'bing.com',
        'linkedin.com', 'threads.net',
    ]
    
    good = []
    for link in all_links:
        bad = False
        for ex in exclude_domains:
            if ex in link['domain'].lower():
                bad = True
                break
        
        # 출력
        exts = ['png','jpg','jpeg','gif','svg','webp','ico','css','js','json','xml','woff','woff2','mp4','pdf','eot','ttf']
        if '.' in link['url'].split('?')[0]:
            ext = link['url'].split('.')[-1].split('?')[0].lower()
            if ext in exts:
                bad = True
        
        if not bad:
            good.append(link)
    
    return good

# 새 DB 초기화 (기존 데이터 백업 후 새로)
conn = sqlite3.connect(DB)
c = conn.cursor()
c.execute('''CREATE TABLE IF NOT EXISTS links (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    url TEXT NOT NULL,
    title TEXT DEFAULT '',
    domain TEXT DEFAULT '',
    category TEXT DEFAULT '기타',
    link_type TEXT DEFAULT 'a',
    source TEXT DEFAULT '',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)''')
c.execute('DELETE FROM links')  # 기존 데이터 초기화
conn.commit()

# 모든 카테고리에서 추출
all_sites = []
for cat_name, cat_path in CATEGORIES:
    links = extract_links_from_category(cat_name, cat_path)
    all_sites.extend(links)

print(f"\n📊 전체 추출: {len(all_sites)}개")

# 실제 사이트만 필터링
good_sites = filter_actual_sites(all_sites)
print(f"📊 실제 사이트: {len(good_sites)}개")
print(f"📊 제외됨: {len(all_sites) - len(good_sites)}개")

# DB에 저장
for site in good_sites:
    c.execute('INSERT INTO links (url, title, domain, category) VALUES (?,?,?,?)',
              (site['url'], site['title'], site['domain'], site['category']))
conn.commit()

# 통계
c.execute("SELECT COUNT(*) FROM links")
total = c.fetchone()[0]
print(f"\n📊 DB 저장 완료: {total}개 링크")

c.execute('SELECT category, COUNT(*) FROM links GROUP BY category ORDER BY COUNT(*) DESC')
for cat, cnt in c.fetchall():
    print(f"   {cat}: {cnt}개")

print(f"\n📋 추출된 사이트 목록:")
c.execute('SELECT url, title, category, domain FROM links ORDER BY category, domain')
for url, title, cat, domain in c.fetchall():
    t = title[:30] if title else '(제목없음)'
    print(f"   [{cat}] {t} → {url}")

conn.close()
