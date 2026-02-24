import { NextRequest, NextResponse } from "next/server"

// Known social CDNs and the Referer they need to serve images
const CDN_REFERERS: Array<{ pattern: RegExp; referer: string }> = [
    { pattern: /fbcdn\.net/i, referer: "https://www.facebook.com/" },
    { pattern: /instagram\.com|cdninstagram\.com/i, referer: "https://www.instagram.com/" },
    { pattern: /pbs\.twimg\.com/i, referer: "https://twitter.com/" },
    { pattern: /redd\.it|redditmedia\.com|reddituploads\.com/i, referer: "https://www.reddit.com/" },
    { pattern: /tiktokcdn\.com/i, referer: "https://www.tiktok.com/" },
]

function getRefererForUrl(imageUrl: string): string {
    for (const { pattern, referer } of CDN_REFERERS) {
        if (pattern.test(imageUrl)) return referer
    }
    // Default: use the image's own origin
    try {
        const u = new URL(imageUrl)
        return u.origin + "/"
    } catch {
        return imageUrl
    }
}

const TRANSPARENT_GIF = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64")

function gifResponse() {
    return new NextResponse(TRANSPARENT_GIF, {
        status: 200,
        headers: { "Content-Type": "image/gif", "Cache-Control": "no-store" },
    })
}

export async function GET(req: NextRequest) {
    const url = req.nextUrl.searchParams.get("url")
    if (!url) return NextResponse.json({ error: "Missing url parameter" }, { status: 400 })

    try {
        const decoded = decodeURIComponent(url)
        const referer = getRefererForUrl(decoded)

        const response = await fetch(decoded, {
            headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
                "Accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
                "Accept-Language": "en-US,en;q=0.9",
                "Referer": referer,
                "Sec-Fetch-Dest": "image",
                "Sec-Fetch-Mode": "no-cors",
                "Sec-Fetch-Site": "cross-site",
            },
        })

        if (!response.ok) return gifResponse()

        // Verify we got an actual image back (not an HTML error page)
        const contentType = response.headers.get("content-type") || ""
        if (contentType.includes("text/html")) return gifResponse()

        const buffer = await response.arrayBuffer()

        return new NextResponse(buffer, {
            status: 200,
            headers: {
                "Content-Type": contentType || "image/jpeg",
                "Cache-Control": "public, max-age=86400",
                "Access-Control-Allow-Origin": "*",
            },
        })
    } catch (err) {
        console.error("Image proxy error:", err)
        return gifResponse()
    }
}
