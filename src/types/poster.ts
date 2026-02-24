export interface ScrapedData {
    title: string
    description: string
    image: string | null
    content: string
    author?: string
    date?: string
    url: string
}

export interface ProcessedData {
    hook: string
    shortSummary: string
    mediumSummary: string
    keywords: string[]
    category: string
    tone: string
    suggestedHeadline: string
    hashtags: string[]
    date?: string       // New field for formatted date
}

export type AspectRatio = '1:1' | '9:16' | '16:9'
export type LayoutMode =
    | 'image-dominant'
    | 'text-dominant'
    | 'split'
    | 'minimalist'
    | 'bold-headline'
    | 'editorial'
    | 'magazine'
    | 'neon'
    | 'gradient-card'
    | 'newspaper'
    | 'social-story'

export interface TextOverrides {
    suggestedHeadline?: string
    hook?: string
    shortSummary?: string
    mediumSummary?: string
    category?: string
    hashtags?: string[]
    date?: string
}

export interface ElementVisibility {
    headline: boolean
    hook: boolean
    shortSummary: boolean
    mediumSummary: boolean
    category: boolean
    hashtags: boolean
    keywords: boolean
    image: boolean
    source: boolean
    watermark: boolean
    author: boolean
    date: boolean
}

export const DEFAULT_VISIBILITY: ElementVisibility = {
    headline: true,
    hook: true,
    shortSummary: true,
    mediumSummary: true,
    category: true,
    hashtags: true,
    keywords: true,
    image: true,
    source: false,
    watermark: false,
    author: true,
    date: true,
}

export interface ElementStyle {
    fontSize?: number      // multiplier, e.g. 1.0
    opacity?: number       // 0 to 1
    yOffset?: number       // relative offset in pixels or percentage
    xOffset?: number
    color?: string         // hex override
    textAlign?: 'left' | 'center' | 'right'
    fontFamily?: string    // font family override
    fontWeight?: number | string
    letterSpacing?: string
    lineHeight?: number
    textTransform?: 'none' | 'capitalize' | 'uppercase' | 'lowercase'
}

export interface PosterConfig {
    aspectRatio: AspectRatio
    layoutMode: LayoutMode
    theme: 'dark' | 'light'
    showWatermark: boolean
    showSourceAttribution: boolean
    overrides?: TextOverrides
    visibility: ElementVisibility
    customImage?: string // base64 data URL
    customImageUrl?: string // original object URL for preview (optional)
    styles: Record<string, ElementStyle>
}

export interface PosterState {
    scrapedData: ScrapedData | null
    processedData: ProcessedData | null
    config: PosterConfig
}
