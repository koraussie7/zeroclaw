#!/usr/bin/env python3
"""
주소모음 사이트 4곳에서 모든 링크 추출 → SQLite DB 생성
"""
import urllib.request
import urllib.error
import ssl
import re
import sqlite3
import time
from urllib.parse import urljoin, urlparse
from html.parser import HTMLParser

# SSL context (accept self-signed)
ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

DB_PATH = "/root/.openclaw/dada-agent/workspace/zeroclaw/juso_links.db"

# ====== 사이트 목록 ======
SITES = [
    {
        "name": "주소랜드_성인",
        "url": "https://www.jusoland1.com/List/%EC%84%B1%EC%9D%B8%EC%82%AC%EC%9D%B4%ED%8A%B8",
        "base": "https://www.jusoland1.com"
    },
    {
        "name": "주소모음_여기여",
        "url": "https://www.xn--v52b19jh8ekzb.com",
        "base": "https://www.xn--v52b19jh8ekzb.com"
    },
    {
        "name": "주소야",
        "url": "https://jusoya.com",
        "base": "https://jusoya.com"
    },
    {
        "name": "주소랜드",
        "url": "https://www.xn--hy1b45cbxnuvh.com",
        "base": "https://www.xn--hy1b45cbxnuvh.com"
    },
]

class LinkExtractor(HTMLParser):
    """HTML 링크 추출 파서"""
    def __init__(self):
        super().__init__()
        self.links = []
        self.current_tag = None
        self.current_attrs = {}
        self.text_content = ""
        self.inside_tag = False

    def handle_starttag(self, tag, attrs):
        self.current_tag = tag
        self.current_attrs = dict(attrs)
        self.text_content = ""
        self.inside_tag = True
        
        if tag == 'a':
            href = dict(attrs).get('href', '').strip()
            if href and not href.startswith('#') and not href.startswith('javascript:'):
                text = dict(attrs).get('title', '')
                self.links.append({
                    'url': href,
                    'text': text,
                    'tag': 'a'
                })
        elif tag in ('img', 'script', 'link', 'iframe', 'source'):
            src = dict(attrs).get('src', '') or dict(attrs).get('href', '')
            if src:
                self.links.append({
                    'url': src,
                    'text': dict(attrs).get('alt', ''),
                    'tag': tag
                })

    def handle_endtag(self, tag):
        if tag == self.current_tag:
            self.inside_tag = False
            if tag == 'a' and self.current_attrs.get('href', '').strip() and not self.current_attrs.get('href', '').startswith('#'):
                self.links[-1]['text'] = self.text_content.strip() if self.links else ''

    def handle_data(self, data):
        if self.inside_tag:
            self.text_content += data

def fetch_page(url, retries=3):
    """페이지 가져오기"""
    req = urllib.request.Request(
        url,
        headers={
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7',
        }
    )
    for attempt in range(retries):
        try:
            resp = urllib.request.urlopen(req, timeout=15, context=ctx)
            raw = resp.read()
            # content-type에서 charset 찾기
            ct = resp.headers.get('Content-Type', '')
            charset = 'utf-8'
            m = re.search(r'charset[\s]*=[\s]*([\w\-]+)', ct, re.I)
            if m:
                charset = m.group(1)
            html = raw.decode(charset, errors='replace')
            return html
        except Exception as e:
            if attempt < retries - 1:
                time.sleep(2)
                continue
            print(f"  ❌ 실패: {e}")
            return None

def normalize_url(href, base_url):
    """상대경로→절대경로 변환"""
    if not href:
        return None
    # Remove fragments
    href = href.split('#')[0]
    if href.startswith('//'):
        return 'https:' + href
    if href.startswith(('http://', 'https://')):
        return href
    try:
        return urljoin(base_url, href)
    except:
        return None

def is_valid_url(url):
    """유효한 http/https URL인지 확인"""
    if not url:
        return False
    parsed = urlparse(url)
    return parsed.scheme in ('http', 'https')

def extract_all_links(html, base_url, source_url):
    """모든 링크 추출"""
    # HTML 파서로 추출
    parser = LinkExtractor()
    try:
        parser.feed(html)
    except:
        pass
    
    links = parser.links
    
    # 정규식으로도 추가 추출
    all_hrefs = set()
    for match in re.finditer(r'<a[^>]*href=["\'](.*?)["\'][^>]*>', html, re.IGNORECASE):
        href = match.group(1)
        if href and not href.startswith('#') and not href.startswith('javascript:'):
            all_hrefs.add(href)
    
    # Also find any URL-like patterns in text
    for match in re.finditer(r'(https?://[^\s"\'<>]+)', html):
        all_hrefs.add(match.group(1))
    
    results = []
    seen = set()
    
    for link in links:
        url = normalize_url(link['url'], base_url)
        if url and is_valid_url(url) and url not in seen:
            seen.add(url)
            results.append({
                'url': url,
                'text': link['text'][:200] if link['text'] else '',
                'type': link['tag']
            })
    
    for href in all_hrefs:
        url = normalize_url(href, base_url)
        if url and is_valid_url(url) and url not in seen:
            seen.add(url)
            results.append({
                'url': url,
                'text': '',
                'type': 'a'
            })
    
    return results

def categorize_url(url):
    """URL 카테고리 추정"""
    url_lower = url.lower()
    path = urlparse(url).path.lower()
    
    categories = {
        '성인': ['adult', 'sex', 'porn', 'xvideos', 'xnxx', 'avsee', '19세', '성인', '야동', '한국야동', 'bj', 'jav'],
        '웹툰': ['webtoon', '웹툰', 'toon', 'comic', '만화'],
        '스포츠중계': ['sports', '중계', 'stream', '티비', 'tv', 'sport', 'nfl', 'nba', '축구', '야구'],
        '영화/드라마': ['movie', 'drama', 'film', '영화', '드라마', '다시보기', '시리즈', '넷플릭스', '티빙', '쿠팡플레이'],
        '토렌트': ['torrent', '토렌트', 'bit', 'magnet'],
        '먹튀검증': ['먹튀', 'meal', 'verification', '검증', '토토'],
        '커뮤니티': ['community', 'forum', 'talk', 'blog', '커뮤니티', '카페', '갤러리', '디시', '네이트'],
        '쇼핑': ['shopping', 'shop', 'store', 'mall', 'buy', '쇼핑', 'gmarket', 'coupang', '11번가', '옥션'],
        '뉴스': ['news', '뉴스', 'yna', 'joins', 'chosun', 'donga', 'hani', 'sedaily', 'mk'],
        '교육': ['edu', 'school', 'learn', 'academy', '교육', '학원', '인강'],
        '게임': ['game', 'gaming', 'play', '게임', 'gamedonga'],
    }
    
    for cat, keywords in categories.items():
        for kw in keywords:
            if kw in url_lower or kw in path:
                return cat
    
    return '기타'

def create_database():
    """SQLite DB 생성 및 스키마"""
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    
    c.execute('''
        CREATE TABLE IF NOT EXISTS sites (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            source_url TEXT NOT NULL,
            crawled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    c.execute('''
        CREATE TABLE IF NOT EXISTS links (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            site_id INTEGER,
            url TEXT NOT NULL UNIQUE,
            title TEXT DEFAULT '',
            link_type TEXT DEFAULT 'a',
            category TEXT DEFAULT '기타',
            domain TEXT DEFAULT '',
            found_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (site_id) REFERENCES sites(id)
        )
    ''')
    
    c.execute('''
        CREATE TABLE IF NOT EXISTS categories (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            site_id INTEGER,
            category_name TEXT NOT NULL,
            link_count INTEGER DEFAULT 0,
            FOREIGN KEY (site_id) REFERENCES sites(id)
        )
    ''')
    
    conn.commit()
    return conn

def main():
    print("=" * 60)
    print("🔗 주소모음 사이트 링크 추출기")
    print("=" * 60)
    
    conn = create_database()
    c = conn.cursor()
    
    total_all = 0
    
    for site in SITES:
        name = site['name']
        url = site['url']
        base = site['base']
        
        print(f"\n{'='*50}")
        print(f"📡 사이트: {name}")
        print(f"🌐 URL: {url}")
        print(f"{'='*50}")
        
        # DB에 사이트 등록
        c.execute("INSERT INTO sites (name, source_url) VALUES (?, ?)", (name, url))
        site_id = c.lastrowid
        
        # 페이지 가져오기
        print(f"  📥 페이지 다운로드 중...")
        html = fetch_page(url)
        if not html:
            print(f"  ⚠️ 사이트 접속 실패, 스킵")
            continue
        
        print(f"  ✅ 다운로드 완료 ({len(html)} bytes)")
        
        # 링크 추출
        print(f"  🔍 링크 추출 중...")
        links = extract_all_links(html, base, url)
        print(f"  ✅ {len(links)}개 링크 발견")
        
        # DB 저장
        inserted = 0
        category_counts = {}
        
        for link in links:
            domain = urlparse(link['url']).netloc
            cat = categorize_url(link['url'])
            if cat not in category_counts:
                category_counts[cat] = 0
            category_counts[cat] += 1
            
            try:
                c.execute(
                    "INSERT OR IGNORE INTO links (site_id, url, title, link_type, category, domain) VALUES (?, ?, ?, ?, ?, ?)",
                    (site_id, link['url'], link['text'], link['type'], cat, domain)
                )
                if c.rowcount > 0:
                    inserted += 1
            except:
                pass
        
        conn.commit()
        total_all += inserted
        
        print(f"  💾 DB 저장: {inserted}개 새 링크")
        print(f"\n  📊 카테고리 분포:")
        for cat, count in sorted(category_counts.items(), key=lambda x: -x[1]):
            print(f"     {cat}: {count}개")
    
    # 최종 통계
    print(f"\n{'='*60}")
    print(f"📊 최종 통계")
    print(f"{'='*60}")
    
    c.execute("SELECT COUNT(*) FROM links")
    total = c.fetchone()[0]
    print(f"  총 링크: {total}개")
    
    c.execute('''
        SELECT category, COUNT(*) as cnt FROM links 
        GROUP BY category ORDER BY cnt DESC
    ''')
    print(f"  카테고리별:")
    for cat, cnt in c.fetchall():
        print(f"     {cat}: {cnt}개")
    
    c.execute('''
        SELECT domain, COUNT(*) as cnt FROM links 
        GROUP BY domain ORDER BY cnt DESC LIMIT 20
    ''')
    print(f"  TOP 도메인:")
    for dom, cnt in c.fetchall():
        print(f"     {dom}: {cnt}개")
    
    conn.close()
    print(f"\n✅ DB 저장 완료: {DB_PATH}")

if __name__ == "__main__":
    main()
