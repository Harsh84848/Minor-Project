"""Website scraping with SPA rendering and light multi-page crawl."""

from __future__ import annotations

import logging
import re
from urllib.parse import urljoin, urlparse, urlunparse, parse_qs, urlencode

import requests
from bs4 import BeautifulSoup

logger = logging.getLogger(__name__)

USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 SupportrootAI/1.0"
)

# Common support / policy paths to try on SPA sites
PRIORITY_PATHS = [
    "/",
    "/help",
    "/support",
    "/faq",
    "/faqs",
    "/help-center",
    "/policies",
    "/policies?tab=cancellation",
    "/policies?tab=shipping",
    "/policies?tab=terms",
    "/policies?tab=privacy",
    "/refund",
    "/refunds",
    "/cancellation",
    "/shipping",
    "/delivery",
    "/about",
    "/contact",
    "/how-it-works",
    "/how-blinko-works",
    "/terms",
    "/privacy",
]

PRIORITY_KEYWORDS = (
    "help",
    "faq",
    "support",
    "policy",
    "policies",
    "refund",
    "cancel",
    "shipping",
    "delivery",
    "about",
    "contact",
    "terms",
    "privacy",
    "how",
)


def normalize_url(url: str) -> str:
    clean = (url or "").strip()
    if not clean:
        return ""
    if not clean.startswith(("http://", "https://")):
        clean = f"https://{clean}"
    parsed = urlparse(clean)
    # Drop fragments; keep query (needed for ?tab=)
    return urlunparse((parsed.scheme, parsed.netloc, parsed.path or "/", parsed.params, parsed.query, ""))


def same_origin(a: str, b: str) -> bool:
    pa, pb = urlparse(a), urlparse(b)
    return pa.scheme == pb.scheme and pa.netloc.lower() == pb.netloc.lower()


def _looks_like_spa_shell(html: str, text_len: int) -> bool:
    lower = html.lower()
    has_root = 'id="root"' in lower or "id='root'" in lower or 'id="app"' in lower
    return text_len < 400 or (has_root and text_len < 1200)


def extract_text_from_html(html: str, page_url: str = "") -> dict:
    soup = BeautifulSoup(html, "html.parser")

    for tag in soup(["script", "style", "noscript", "svg", "iframe", "canvas"]):
        tag.decompose()

    page_title = ""
    if soup.title and soup.title.string:
        page_title = soup.title.string.strip()
    elif soup.find("h1"):
        page_title = soup.find("h1").get_text(strip=True)
    if not page_title and page_url:
        page_title = urlparse(page_url).path.strip("/") or urlparse(page_url).netloc

    meta_desc = ""
    desc_tag = soup.find("meta", attrs={"name": re.compile(r"description", re.I)})
    if desc_tag and desc_tag.get("content"):
        meta_desc = desc_tag.get("content").strip()

    chunks: list[str] = []
    if meta_desc:
        chunks.append(f"Overview: {meta_desc}")

    main_content = soup.find("main") or soup.find("article") or soup.body or soup
    for element in main_content.find_all(["h1", "h2", "h3", "h4", "h5", "p", "li", "td", "th", "label", "span"]):
        text = element.get_text(separator=" ", strip=True)
        if len(text) < 15:
            continue
        # Skip pure nav crumbs / tiny labels
        if element.name == "span" and len(text) < 40:
            continue
        chunks.append(text)

    extracted = "\n\n".join(dict.fromkeys(chunks))  # de-dupe preserve order

    if len(extracted) < 120:
        extracted = soup.get_text(separator=" ", strip=True)
        extracted = re.sub(r"\s+", " ", extracted)

    return {
        "title": (page_title or page_url or "Website")[:250],
        "content": extracted,
        "links": _collect_links(soup, page_url),
    }


def _collect_links(soup: BeautifulSoup, base_url: str) -> list[str]:
    if not base_url:
        return []
    found: list[str] = []
    for a in soup.find_all("a", href=True):
        href = a["href"].strip()
        if not href or href.startswith(("#", "mailto:", "tel:", "javascript:")):
            continue
        absolute = normalize_url(urljoin(base_url, href))
        if absolute and same_origin(base_url, absolute):
            found.append(absolute)
    return list(dict.fromkeys(found))


def fetch_html_static(url: str, timeout: tuple = (5, 20)) -> str:
    response = requests.get(
        url,
        headers={"User-Agent": USER_AGENT},
        timeout=timeout,
        allow_redirects=True,
    )
    response.raise_for_status()
    return response.text


def fetch_html_rendered(url: str, wait_ms: int = 2500) -> str:
    """Render page with Playwright Chromium (handles React/Vite SPAs)."""
    from playwright.sync_api import sync_playwright

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        try:
            context = browser.new_context(user_agent=USER_AGENT)
            page = context.new_page()
            page.goto(url, wait_until="networkidle", timeout=45000)
            page.wait_for_timeout(wait_ms)
            # Prefer main content if present
            try:
                page.wait_for_selector("main, h1, [role='main']", timeout=5000)
            except Exception:
                pass
            html = page.content()
            context.close()
            return html
        finally:
            browser.close()


def scrape_single_page(url: str, max_chars: int = 40000, force_render: bool = False) -> dict:
    clean_url = normalize_url(url)
    if not clean_url:
        return {"success": False, "error": "No URL provided", "url": url}

    html = ""
    rendered = False
    try:
        if not force_render:
            html = fetch_html_static(clean_url)
            preview = extract_text_from_html(html, clean_url)
            if not _looks_like_spa_shell(html, len(preview.get("content", ""))):
                content = preview["content"]
                if len(content) > max_chars:
                    content = content[:max_chars] + "\n\n[Content truncated]"
                return {
                    "success": True,
                    "url": clean_url,
                    "title": preview["title"],
                    "content": content,
                    "links": preview["links"],
                    "rendered": False,
                    "size_label": f"{max(1, len(content) // 1024)} KB",
                }
    except Exception as e:
        logger.info("Static fetch failed for %s: %s — trying Playwright", clean_url, e)

    try:
        html = fetch_html_rendered(clean_url)
        rendered = True
    except Exception as e:
        logger.warning("Rendered fetch failed for %s: %s", clean_url, e)
        if html:
            # fall through with whatever static HTML we had
            pass
        else:
            return {
                "success": False,
                "error": f"Failed to fetch website: {e}",
                "url": clean_url,
                "title": clean_url,
                "content": f"Could not fetch website content from {clean_url}. Error: {e}",
                "links": [],
                "rendered": False,
                "size_label": "0 KB",
            }

    try:
        preview = extract_text_from_html(html, clean_url)
        content = preview["content"]
        if len(content) > max_chars:
            content = content[:max_chars] + "\n\n[Content truncated]"
        ok = len(content.strip()) >= 80
        return {
            "success": ok,
            "url": clean_url,
            "title": preview["title"],
            "content": content,
            "links": preview["links"],
            "rendered": rendered,
            "size_label": f"{max(1, len(content) // 1024)} KB",
            "error": None if ok else "Extracted content too short",
        }
    except Exception as e:
        logger.exception("Parse error for %s", clean_url)
        return {
            "success": False,
            "error": f"Failed to parse website: {e}",
            "url": clean_url,
            "title": clean_url,
            "content": f"Failed to parse content from {clean_url}.",
            "links": [],
            "rendered": rendered,
            "size_label": "0 KB",
        }


def scrape_website_content(url: str, max_chars: int = 25000) -> dict:
    """Backward-compatible single-page scrape (SPA-aware)."""
    return scrape_single_page(url, max_chars=max_chars)


def _priority_score(url: str) -> int:
    path = (urlparse(url).path + "?" + urlparse(url).query).lower()
    score = 0
    for i, kw in enumerate(PRIORITY_KEYWORDS):
        if kw in path:
            score += 20 - i
    if path in ("/", ""):
        score += 5
    return score


def crawl_website(url: str, max_pages: int = 10, max_chars_per_page: int = 35000) -> dict:
    """
    Crawl a site starting at `url`, rendering SPA pages when needed.
    Returns {success, pages: [{title, content, url, size_label}], ...}
    """
    start = normalize_url(url)
    if not start:
        return {"success": False, "error": "No URL provided", "pages": []}

    parsed = urlparse(start)
    origin = f"{parsed.scheme}://{parsed.netloc}"

    queue: list[str] = [start]
    for path in PRIORITY_PATHS:
        candidate = normalize_url(urljoin(origin, path))
        if candidate and candidate not in queue:
            queue.append(candidate)

    visited: set[str] = set()
    pages: list[dict] = []
    discovered: list[str] = []

    # First pass: always render the seed URL (likely SPA)
    while queue and len(pages) < max_pages:
        # Prefer high-priority URLs
        queue.sort(key=_priority_score, reverse=True)
        current = queue.pop(0)
        # Dedupe by path+query ignoring trailing slash differences
        key = current.rstrip("/")
        if key in visited:
            continue
        visited.add(key)

        force_render = len(pages) == 0 or any(k in current.lower() for k in PRIORITY_KEYWORDS)
        result = scrape_single_page(
            current,
            max_chars=max_chars_per_page,
            force_render=force_render,
        )

        for link in result.get("links") or []:
            if same_origin(origin, link) and normalize_url(link).rstrip("/") not in visited:
                discovered.append(link)

        if not result.get("success"):
            continue

        content = (result.get("content") or "").strip()
        if len(content) < 100:
            continue

        # Skip near-duplicate pages (same first 400 chars)
        fingerprint = content[:400]
        if any((p.get("content") or "")[:400] == fingerprint for p in pages):
            continue

        title = result.get("title") or current
        # Prefer on-page H1/H2-style first lines for SPA document titles
        for line in content.split("\n"):
            line = line.strip()
            if 18 < len(line) < 140 and not line.lower().startswith("overview:"):
                # Prefer policy / help headings
                low = line.lower()
                if any(
                    k in low
                    for k in (
                        "policy",
                        "refund",
                        "cancel",
                        "shipping",
                        "delivery",
                        "help",
                        "faq",
                        "about",
                        "terms",
                        "privacy",
                        "blinko",
                    )
                ):
                    title = line
                    break
        if title.lower() in ("blinko", "vite", "react app") or len(title) < 3:
            first_line = content.split("\n")[0].strip()
            if 10 < len(first_line) < 120:
                title = first_line

        # Disambiguate policy tabs
        q = urlparse(current).query.lower()
        if "tab=cancellation" in q and "cancel" not in title.lower():
            title = "Cancellation & Refund Policy"
        elif "tab=shipping" in q and "ship" not in title.lower():
            title = "Shipping & Delivery Policy"
        elif "tab=terms" in q and "term" not in title.lower():
            title = "Terms & Conditions"
        elif "tab=privacy" in q and "privacy" not in title.lower():
            title = "Privacy Policy"

        pages.append(
            {
                "title": title[:250],
                "content": content,
                "url": result.get("url") or current,
                "size_label": result.get("size_label", f"{max(1, len(content) // 1024)} KB"),
                "rendered": result.get("rendered", False),
            }
        )

        # Enqueue discovered priority links
        for link in discovered:
            n = normalize_url(link)
            if n.rstrip("/") not in visited and n not in queue:
                if _priority_score(n) >= 5 or len(queue) < 8:
                    queue.append(n)

    if not pages:
        # Last resort: single static attempt for error message
        fallback = scrape_single_page(start, force_render=True)
        return {
            "success": False,
            "error": fallback.get("error") or "No usable page content extracted",
            "pages": [],
            "title": fallback.get("title", start),
            "content": fallback.get("content", ""),
            "size_label": "0 KB",
        }

    combined = "\n\n---\n\n".join(
        f"# {p['title']}\nSource: {p['url']}\n\n{p['content']}" for p in pages
    )
    return {
        "success": True,
        "pages": pages,
        "title": pages[0]["title"],
        "content": combined[:80000],
        "size_label": f"{max(1, len(combined) // 1024)} KB",
        "page_count": len(pages),
    }
