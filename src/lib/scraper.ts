import * as cheerio from 'cheerio'

export interface ScrapedData {
    title: string
    description: string
    image: string | null
    content: string
    author?: string
    date?: string
    url: string
}

/* ── URL detectors ───────────────────────────────────────────────── */

function isTwitterUrl(url: string): boolean {
    return /^https?:\/\/(www\.)?(twitter\.com|x\.com)\//i.test(url)
}

function isFacebookUrl(url: string): boolean {
    return /^https?:\/\/(www\.|m\.|web\.)?facebook\.com\//i.test(url)
}

function isInstagramUrl(url: string): boolean {
    return /^https?:\/\/(www\.)?instagram\.com\//i.test(url)
}

function isRedditUrl(url: string): boolean {
    return /^https?:\/\/(www\.|old\.)?reddit\.com\//i.test(url)
}

function isYouTubeUrl(url: string): boolean {
    return /^https?:\/\/(www\.)?(youtube\.com|youtu\.be)\//i.test(url)
}

function isTikTokUrl(url: string): boolean {
    return /^https?:\/\/(www\.)?tiktok\.com\//i.test(url)
}

/* ── helpers ─────────────────────────────────────────────────────── */

function resolveUrl(base: string, relative: string): string {
    if (!relative) return ''
    try { return new URL(relative, base).href } catch { return relative }
}

/** Fetch a page and return its og: / twitter: meta tags */
async function fetchMeta(url: string, userAgent?: string): Promise<{
    title: string | null
    description: string | null
    image: string | null
    author: string | null
    date: string | null
    bodyText: string
} | null> {
    const ua = userAgent ??
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36'
    try {
        const res = await fetch(url, {
            headers: {
                'User-Agent': ua,
                'Accept': 'text/html,application/xhtml+xml,*/*;q=0.9',
                'Accept-Language': 'en-US,en;q=0.9',
            },
        })
        if (!res.ok) return null
        const html = await res.text()
        const $ = cheerio.load(html)

        const title =
            $('meta[property="og:title"]').attr('content')?.trim() ||
            $('meta[name="twitter:title"]').attr('content')?.trim() ||
            $('title').text().trim() || null

        const description =
            $('meta[property="og:description"]').attr('content')?.trim() ||
            $('meta[name="description"]').attr('content')?.trim() ||
            $('meta[name="twitter:description"]').attr('content')?.trim() || null

        const rawImage =
            $('meta[property="og:image"]').attr('content') ||
            $('meta[name="twitter:image"]').attr('content') ||
            $('meta[name="twitter:image:src"]').attr('content') || null

        const image = rawImage ? resolveUrl(url, rawImage) : null

        const author =
            $('meta[name="author"]').attr('content')?.trim() ||
            $('meta[property="article:author"]').attr('content')?.trim() || null

        const date =
            $('meta[property="article:published_time"]').attr('content') ||
            $('time[datetime]').attr('datetime') || null

        // Try to get meaningful body text
        let bodyText = ''
        for (const sel of ['article', '[role="main"]', 'main', '.post-content', 'body']) {
            const t = $(sel).first().text().replace(/\s+/g, ' ').trim()
            if (t.length > 200) { bodyText = t; break }
        }

        return { title, description, image, author, date, bodyText }
    } catch {
        return null
    }
}

/* ── Reddit types ────────────────────────────────────────────────── */
interface RedditPost {
    title: string
    selftext: string
    url: string
    thumbnail: string
    author: string
    subreddit: string
    created_utc: number
    preview?: { images: Array<{ source: { url: string } }> }
}
interface RedditJsonResponse {
    data: { children: Array<{ data: RedditPost }> }
}

/* ── Twitter / X ─────────────────────────────────────────────────── */

/** Extract tweet ID from any twitter.com or x.com URL */
function extractTweetId(url: string): string | null {
    const m = url.match(/\/status(?:es)?\/([0-9]+)/)
    return m ? m[1] : null
}

async function scrapeTwitter(url: string): Promise<ScrapedData> {
    const tweetId = extractTweetId(url)

    // --- Primary: vxtwitter public API (no auth required, returns media) ---
    if (tweetId) {
        try {
            const apiUrl = `https://api.vxtwitter.com/twitter/status/${tweetId}`
            const res = await fetch(apiUrl, {
                headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Wrixel/1.0)' },
            })
            if (res.ok) {
                const data = await res.json() as {
                    text?: string
                    user_name?: string
                    user_screen_name?: string
                    mediaURLs?: string[]
                    media_extended?: Array<{ url: string; type: string; thumbnail_url?: string }>
                    date?: string
                    error?: string
                }
                if (!data.error) {
                    const tweetText = data.text ?? ''
                    const author = data.user_name
                        ? `${data.user_name} (@${data.user_screen_name})`
                        : undefined

                    // Prefer video thumbnail, then first media URL
                    const image =
                        data.media_extended?.find(m => m.thumbnail_url)?.thumbnail_url ??
                        data.mediaURLs?.[0] ??
                        null

                    return {
                        title: `${data.user_name ?? 'Tweet'} (@${data.user_screen_name ?? ''}) on X`,
                        description: tweetText,
                        image,
                        content: tweetText,
                        author,
                        date: data.date,
                        url,
                    }
                }
            }
        } catch { /* fall through to oEmbed */ }
    }

    // --- Fallback: oEmbed for text only ---
    const normalized = url.replace(/^(https?:\/\/)(www\.)?x\.com/, 'https://twitter.com')
    const oembedUrl = `https://publish.twitter.com/oembed?url=${encodeURIComponent(normalized)}&omit_script=true`
    const res = await fetch(oembedUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Wrixel/1.0)' },
    })

    if (!res.ok) {
        throw new Error(
            res.status === 404
                ? 'Tweet not found. It may have been deleted or the account is private.'
                : `Twitter/X returned ${res.status}. The tweet may be private or unavailable.`
        )
    }

    const data = await res.json() as { author_name: string; author_url: string; html: string }
    const $ = cheerio.load(data.html)
    const tweetText = $('p').first().text().trim()
    const handle = data.author_url?.split('/').pop() ?? ''

    return {
        title: `${data.author_name} (@${handle}) on X`,
        description: tweetText,
        image: null,
        content: tweetText,
        author: `${data.author_name} (@${handle})`,
        url,
    }
}

/* ── Facebook ────────────────────────────────────────────────────── */
async function scrapeFacebook(url: string): Promise<ScrapedData> {
    // Facebook serves Open Graph meta tags to known crawlers on public content
    const attempts: Array<{ ua: string; extra?: Record<string, string> }> = [
        { ua: 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)' },
        {
            ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
            extra: {
                'sec-ch-ua': '"Not A(Brand";v="99", "Google Chrome";v="121", "Chromium";v="121"',
                'sec-ch-ua-platform': '"Windows"',
                'sec-fetch-dest': 'document',
                'sec-fetch-mode': 'navigate',
                'sec-fetch-site': 'none',
                'upgrade-insecure-requests': '1',
            },
        },
        { ua: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' },
    ]

    for (const { ua, extra } of attempts) {
        try {
            const res = await fetch(url, {
                headers: {
                    'User-Agent': ua,
                    'Accept': 'text/html,application/xhtml+xml,*/*;q=0.9',
                    'Accept-Language': 'en-US,en;q=0.9',
                    'Cache-Control': 'no-cache',
                    ...extra,
                },
                redirect: 'follow',
            })
            if (!res.ok) continue
            const html = await res.text()
            const $ = cheerio.load(html)
            const title =
                $('meta[property="og:title"]').attr('content')?.trim() ||
                $('title').text().trim()

            // Stricter login wall detection
            if (!title ||
                title.toLowerCase().includes('log in') ||
                title.toLowerCase().includes('sign in') ||
                title.toLowerCase().includes('login') ||
                title.toLowerCase().includes('facebook - log in')
            ) continue

            const description = $('meta[property="og:description"]').attr('content')?.trim() || ''
            const rawImage =
                $('meta[property="og:image:secure_url"]').attr('content') ||
                $('meta[property="og:image"]').attr('content') ||
                null
            const image = rawImage ? resolveUrl(url, rawImage) : null

            // If we have a title but no image, and it's not a login wall, we still return what we have
            return {
                title,
                description,
                image,
                content: description || title,
                url,
            }
        } catch { continue }
    }

    throw new Error(
        'Could not load this Facebook URL. Make sure it is a public post or page — private content, groups, and login-required pages cannot be accessed.'
    )
}

/* ── Instagram ───────────────────────────────────────────────────── */
async function scrapeInstagram(url: string): Promise<ScrapedData> {
    // Try the Instagram oEmbed (works for public posts)
    const oembedUrl = `https://api.instagram.com/oembed/?url=${encodeURIComponent(url)}&omit_script=true`
    const res = await fetch(oembedUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Wrixel/1.0)' },
    })

    if (res.ok) {
        const data = await res.json() as {
            title?: string
            author_name?: string
            thumbnail_url?: string
            html?: string
        }
        const $ = cheerio.load(data.html ?? '')
        const caption = $('blockquote').text().trim() || data.title || ''
        return {
            title: data.title || `Instagram post by ${data.author_name ?? 'unknown'}`,
            description: caption.slice(0, 300),
            image: data.thumbnail_url ?? null,
            content: caption,
            author: data.author_name,
            url,
        }
    }

    // Fallback: mobile UA meta scrape
    const meta = await fetchMeta(url, 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15')
    if (meta?.title) {
        return {
            title: meta.title,
            description: meta.description ?? '',
            image: meta.image,
            content: meta.description || meta.title,
            url,
        }
    }

    throw new Error(
        'Could not load this Instagram post. Make sure the account is public and paste a direct post link (not a story or reel).'
    )
}

/* ── YouTube ─────────────────────────────────────────────────────── */
async function scrapeYouTube(url: string): Promise<ScrapedData> {
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`
    const res = await fetch(oembedUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Wrixel/1.0)' },
    })
    if (!res.ok) throw new Error(`YouTube returned ${res.status}. The video may be private.`)

    const data = await res.json() as {
        title: string; author_name: string; thumbnail_url: string
    }
    return {
        title: data.title,
        description: `YouTube video by ${data.author_name}`,
        image: data.thumbnail_url ?? null,
        content: `"${data.title}" — a video by ${data.author_name} on YouTube.`,
        author: data.author_name,
        url,
    }
}

/* ── TikTok ──────────────────────────────────────────────────────── */
async function scrapeTikTok(url: string): Promise<ScrapedData> {
    const oembedUrl = `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`
    const res = await fetch(oembedUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Wrixel/1.0)' },
    })
    if (!res.ok) throw new Error(`TikTok returned ${res.status}. The video may be private.`)
    const data = await res.json() as { title: string; author_name: string; thumbnail_url?: string }
    return {
        title: data.title || `TikTok by ${data.author_name}`,
        description: data.title || '',
        image: data.thumbnail_url ?? null,
        content: data.title || '',
        author: data.author_name,
        url,
    }
}

/* ── Reddit ──────────────────────────────────────────────────────── */
async function scrapeReddit(url: string): Promise<ScrapedData> {
    if (!/\/comments\//i.test(url)) {
        throw new Error('Please paste a direct Reddit post URL (e.g. reddit.com/r/sub/comments/...)')
    }

    const clean = url.split('?')[0].replace(/\/$/, '')
    const jsonUrl = `${clean}.json?limit=1&raw_json=1`

    const res = await fetch(jsonUrl, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Accept': 'application/json',
        },
    })
    if (!res.ok) throw new Error(`Reddit returned ${res.status}. Use a direct post URL.`)

    const json = await res.json() as RedditJsonResponse[]
    const post = json?.[0]?.data?.children?.[0]?.data
    if (!post) throw new Error('Could not parse Reddit post.')

    // Decode HTML entities in preview image URLs (&amp; → &)
    const previewImg = post.preview?.images?.[0]?.source?.url
        ? decodeURIComponent(
            post.preview.images[0].source.url
                .replace(/&amp;/g, '&')
        )
        : null

    const thumbImg = post.thumbnail &&
        !['default', 'self', 'nsfw', 'spoiler', '', 'image', 'self'].includes(post.thumbnail) &&
        post.thumbnail.startsWith('http')
        ? post.thumbnail
        : null

    const image = previewImg || thumbImg

    // If post has an external image link, use that too
    const externalImage =
        !image && post.url && /\.(jpg|jpeg|png|gif|webp)(\?.*)?$/i.test(post.url)
            ? post.url
            : null

    const content = post.selftext?.trim() || post.title

    return {
        title: post.title,
        description: post.selftext?.slice(0, 300) || post.title,
        image: image || externalImage,
        content: content.slice(0, 5000),
        author: `u/${post.author}`,
        date: post.created_utc ? new Date(post.created_utc * 1000).toISOString() : undefined,
        url,
    }
}

/* ── General scraper ─────────────────────────────────────────────── */
async function scrapeGeneral(url: string): Promise<ScrapedData> {
    const agents = [
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
        'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
        'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    ]

    let meta = null
    for (const ua of agents) {
        meta = await fetchMeta(url, ua)
        if (meta?.title) break
    }

    if (!meta?.title) {
        throw new Error(
            'Could not fetch this URL. The website may be blocking automated access, or the URL may be incorrect.'
        )
    }

    return {
        title: meta.title ?? 'Untitled',
        description: meta.description ?? '',
        image: meta.image,
        content: (meta.bodyText || meta.description || meta.title || '').slice(0, 5000),
        author: meta.author ?? undefined,
        date: meta.date ?? undefined,
        url,
    }
}

/* ── Main entry ──────────────────────────────────────────────────── */
export async function scrapeUrl(url: string): Promise<ScrapedData> {
    if (isTwitterUrl(url)) return scrapeTwitter(url)
    if (isFacebookUrl(url)) return scrapeFacebook(url)
    if (isInstagramUrl(url)) return scrapeInstagram(url)
    if (isYouTubeUrl(url)) return scrapeYouTube(url)
    if (isTikTokUrl(url)) return scrapeTikTok(url)
    if (isRedditUrl(url)) return scrapeReddit(url)
    return scrapeGeneral(url)
}
