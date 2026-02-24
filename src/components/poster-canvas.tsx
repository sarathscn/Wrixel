"use client"

import type { ScrapedData, ProcessedData, PosterConfig, LayoutMode, TextOverrides, ElementVisibility } from "@/types/poster"
import React, { useCallback } from "react"

/* ── helpers ─────────────────────────────────────────────────────── */

function proxyUrl(src: string | null): string | null {
    if (!src) return null
    if (src.startsWith('data:')) return src
    return `/api/image-proxy?url=${encodeURIComponent(src)}`
}

function getEffectiveImage(config: PosterConfig, scraped: ScrapedData): string | null {
    return config.customImage || scraped.image
}

interface PosterCanvasProps {
    scrapedData: ScrapedData | null
    processedData: ProcessedData | null
    config: PosterConfig
    width: number
    height: number
    onOverride?: (field: keyof TextOverrides, value: string) => void
}

const TOPIC_GRADIENTS: Record<string, string[]> = {
    Gaming: ["#0f0c29", "#302b63", "#24243e"],
    Tech: ["#0f2027", "#203a43", "#2c5364"],
    News: ["#1a1a2e", "#16213e", "#0f3460"],
    Sports: ["#0b4619", "#1a7a34", "#0b4619"],
    "Social Story": ["#C13584", "#405DE6", "#5851DB", "#F56040"],
    default: ["#0f0c29", "#302b63", "#24243e"],
}

function getGradient(category: string): string[] {
    return TOPIC_GRADIENTS[category] ?? TOPIC_GRADIENTS.default
}

function getAppliedStyle(key: string, baseStyle: React.CSSProperties, config: PosterConfig): React.CSSProperties {
    const override = config.styles?.[key]
    if (!override) return baseStyle

    const style: React.CSSProperties = { ...baseStyle }

    if (override.fontSize !== undefined) {
        const baseSize = typeof baseStyle.fontSize === 'number' ? baseStyle.fontSize : 16
        style.fontSize = baseSize * override.fontSize
    }
    if (override.opacity !== undefined) style.opacity = override.opacity
    if (override.color) style.color = override.color
    if (override.textAlign) style.textAlign = override.textAlign
    if (override.fontFamily) style.fontFamily = override.fontFamily
    if (override.fontWeight) style.fontWeight = override.fontWeight
    if (override.letterSpacing) style.letterSpacing = override.letterSpacing
    if (override.lineHeight) style.lineHeight = override.lineHeight
    if (override.textTransform) style.textTransform = override.textTransform

    // Positioning
    const x = override.xOffset ?? 0
    const y = override.yOffset ?? 0
    if (x !== 0 || y !== 0) {
        style.transform = `${baseStyle.transform || ''} translate(${x}px, ${y}px)`.trim()
    }

    return style
}

/* ── EditableText ────────────────────────────────────────────────── */

interface EditableTextProps {
    value: string
    field: keyof TextOverrides
    onOverride?: (field: keyof TextOverrides, value: string) => void
    className?: string
    style?: React.CSSProperties
    tag?: "h1" | "p" | "span" | "div"
}

function EditableText({ value, field, onOverride, className, style, tag: Tag = "span" }: EditableTextProps) {
    const handleBlur = useCallback(
        (e: React.FocusEvent<HTMLElement>) => {
            const text = e.currentTarget.textContent ?? ""
            if (text !== value && onOverride) {
                onOverride(field, text)
            }
        },
        [value, field, onOverride]
    )

    return (
        <Tag
            className={className}
            style={{ ...style, outline: "none", cursor: "text" }}
            contentEditable
            suppressContentEditableWarning
            onBlur={handleBlur}
            spellCheck={false}
        >
            {value}
        </Tag>
    )
}

/* ── merged data helper ──────────────────────────────────────────── */

function merged(processed: ProcessedData, overrides?: TextOverrides): ProcessedData {
    if (!overrides) return processed
    return {
        ...processed,
        suggestedHeadline: overrides.suggestedHeadline ?? processed.suggestedHeadline,
        hook: overrides.hook ?? processed.hook,
        shortSummary: overrides.shortSummary ?? processed.shortSummary,
        mediumSummary: overrides.mediumSummary ?? processed.mediumSummary,
        category: overrides.category ?? processed.category,
        hashtags: overrides.hashtags ?? processed.hashtags,
        date: overrides.date ?? processed.date,
    }
}

/* ── Layouts ─────────────────────────────────────────────────────── */

interface LayoutProps {
    scraped: ScrapedData
    processed: ProcessedData
    config: PosterConfig
    vis: ElementVisibility
    width: number
    height: number
    onOverride?: (field: keyof TextOverrides, value: string) => void
}

/* 1. Image Dominant */
function ImageDominantLayout({ scraped, processed, config, vis, width, onOverride }: LayoutProps) {
    const isDark = config.theme === "dark"
    const colors = getGradient(processed.category)
    const effectiveImage = getEffectiveImage(config, scraped)
    const img = vis.image ? proxyUrl(effectiveImage) : null
    const overlayGrad = isDark
        ? `linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.4) 50%, rgba(0,0,0,0.1) 100%)`
        : `linear-gradient(to top, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.5) 45%, rgba(255,255,255,0.05) 100%)`
    const textColor = isDark ? "text-white" : "text-gray-900"
    const subColor = isDark ? "text-white/70" : "text-gray-600"
    const tagBg = isDark ? "bg-white/20" : "bg-black/10"

    const getStyle = (key: string, base: React.CSSProperties) => getAppliedStyle(key, base, config)

    return (
        <div className="relative w-full h-full overflow-hidden" style={{ fontFamily: "system-ui, sans-serif" }}>
            {img ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={img} alt="" className="absolute inset-0 w-full h-full object-cover"
                    style={getStyle('image', {})} />
            ) : (
                <div className="absolute inset-0" style={{ background: `linear-gradient(135deg, ${colors.join(", ")})` }} />
            )}
            <div className="absolute inset-0" style={{ background: overlayGrad }} />
            <div className={`absolute inset-0 flex flex-col justify-end p-5 ${textColor}`}>
                {vis.category && (
                    <div className="mb-3">
                        <EditableText value={processed.category} field="category" onOverride={onOverride}
                            className={`inline-block text-xs font-bold uppercase tracking-widest px-2 py-1 rounded ${tagBg} backdrop-blur-sm`} tag="span"
                            style={getStyle('category', {})} />
                    </div>
                )}
                {vis.hook && (
                    <EditableText value={processed.hook} field="hook" onOverride={onOverride}
                        className={`text-xs font-semibold ${subColor} uppercase tracking-wide mb-1`} tag="p"
                        style={getStyle('hook', {})} />
                )}
                {vis.headline && (
                    <EditableText value={processed.suggestedHeadline} field="suggestedHeadline" onOverride={onOverride}
                        className="font-extrabold leading-tight mb-3"
                        style={getStyle('headline', { fontSize: Math.max(14, Math.min(24, width / 16)) })} tag="h1" />
                )}
                {vis.shortSummary && (
                    <EditableText value={processed.shortSummary} field="shortSummary" onOverride={onOverride}
                        className={`text-xs ${subColor} leading-relaxed line-clamp-3`} tag="p"
                        style={getStyle('shortSummary', {})} />
                )}
                <div className="flex items-center justify-between mt-4">
                    {vis.date && (
                        <EditableText value={processed.date || ""} field="date" onOverride={onOverride}
                            className={`text-[10px] font-bold uppercase tracking-wider ${subColor}`} tag="span"
                            style={getStyle('date', {})} />
                    )}
                    {vis.source && (
                        <div className={`pt-3 flex items-center justify-between`}>
                            <span style={getStyle('source', { fontSize: 10 })} className={`${isDark ? "text-white/50" : "text-gray-500"} truncate max-w-[150px]`}>{scraped.url}</span>
                        </div>
                    )}
                </div>
                {vis.watermark && (
                    <div className="mt-2 text-right">
                        <span style={getStyle('watermark', { fontSize: 10, fontWeight: 'bold' })} className={`${isDark ? "text-white/60" : "text-gray-500"}`}>Wrixel</span>
                    </div>
                )}
            </div>
            {vis.hashtags && (
                <div className="absolute top-4 right-4 flex flex-col gap-1 items-end" style={getStyle('hashtags', {})}>
                    {processed.hashtags.slice(0, 3).map((tag) => (
                        <span key={tag} className={`text-[9px] ${isDark ? "text-white/60" : "text-gray-600"}`}>#{tag}</span>
                    ))}
                </div>
            )}
        </div>
    )
}

/* 2. Text Dominant */
function TextDominantLayout({ scraped, processed, config, vis, width, onOverride }: LayoutProps) {
    const isDark = config.theme === "dark"
    const colors = getGradient(processed.category)
    const sub = isDark ? "rgba(255,255,255,0.65)" : "rgba(0,0,0,0.55)"

    const getStyle = (key: string, base: React.CSSProperties) => getAppliedStyle(key, base, config)

    return (
        <div className="relative w-full h-full flex flex-col justify-between p-6"
            style={{ background: isDark ? `linear-gradient(135deg, ${colors.join(",")})` : "#f9f9f9", fontFamily: "system-ui, sans-serif" }}>

            <div className="flex items-center justify-between">
                {vis.category && (
                    <EditableText value={processed.category} field="category" onOverride={onOverride}
                        className="text-xs font-bold uppercase tracking-widest px-2 py-1 rounded"
                        style={getStyle('category', { background: "rgba(255,255,255,0.15)", color: isDark ? "#fff" : "#333" })} tag="span" />
                )}
                {vis.watermark && <span className="text-[10px] font-bold" style={getStyle('watermark', { color: sub })}>Wrixel</span>}
            </div>

            <div className="flex-1 flex flex-col justify-center gap-4">
                {vis.hook && (
                    <EditableText value={processed.hook} field="hook" onOverride={onOverride}
                        className="text-xs font-semibold uppercase tracking-wide" style={getStyle('hook', { color: sub })} tag="p" />
                )}
                {vis.headline && (
                    <EditableText value={processed.suggestedHeadline} field="suggestedHeadline" onOverride={onOverride}
                        className="font-extrabold leading-tight"
                        style={getStyle('headline', { fontSize: Math.max(16, Math.min(28, width / 14)), color: isDark ? "#fff" : "#111" })} tag="h1" />
                )}
                {vis.mediumSummary && (
                    <EditableText value={processed.mediumSummary} field="mediumSummary" onOverride={onOverride}
                        className="text-sm leading-relaxed line-clamp-4" style={getStyle('mediumSummary', { color: sub })} tag="p" />
                )}
                {vis.keywords && (
                    <div className="flex flex-wrap gap-1 mt-2" style={getStyle('keywords', {})}>
                        {processed.keywords.slice(0, 5).map((kw) => (
                            <span key={kw} className="text-[10px] px-2 py-0.5 rounded-full"
                                style={{ background: "rgba(255,255,255,0.1)", color: isDark ? "#fff" : "#555" }}>{kw}</span>
                        ))}
                    </div>
                )}
            </div>

            <div className="flex justify-between items-end mt-4">
                {vis.date && (
                    <EditableText value={processed.date || ""} field="date" onOverride={onOverride}
                        className="text-[10px] font-bold uppercase tracking-widest"
                        style={getStyle('date', { color: sub })} tag="span" />
                )}
                {vis.source && <p className="text-[10px] truncate max-w-[150px]" style={getStyle('source', { color: sub })}>{scraped.url}</p>}
            </div>
        </div>
    )
}

/* 3. Minimalist */
function MinimalistLayout({ scraped, processed, config, vis, onOverride }: LayoutProps) {
    const isDark = config.theme === "dark"
    const bg = isDark ? "#0a0a0a" : "#fafafa"
    const text = isDark ? "#fff" : "#000"
    const accent = "#6366f1"

    const getStyle = (key: string, base: React.CSSProperties) => getAppliedStyle(key, base, config)

    return (
        <div className="relative w-full h-full flex flex-col justify-center p-8"
            style={{ background: bg, fontFamily: "'Georgia', serif" }}>
            <div className="w-10 h-1 rounded mb-6" style={getStyle('category', { background: accent })} />
            {vis.category && (
                <p className="text-xs uppercase tracking-[0.3em] mb-4" style={getStyle('category', { color: accent })}>
                    <EditableText value={processed.category} field="category" onOverride={onOverride} tag="span" /> · {processed.tone}
                </p>
            )}
            {vis.headline && (
                <EditableText value={processed.suggestedHeadline} field="suggestedHeadline" onOverride={onOverride}
                    className="text-2xl font-bold leading-tight mb-4" style={getStyle('headline', { color: text })} tag="h1" />
            )}
            {vis.shortSummary && (
                <EditableText value={processed.shortSummary} field="shortSummary" onOverride={onOverride}
                    className="text-sm leading-relaxed line-clamp-5"
                    style={getStyle('shortSummary', { color: isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.6)" })} tag="p" />
            )}
            <div className="mt-auto pt-6 border-t border-current flex flex-col gap-2" style={getStyle('footer', { borderColor: accent })}>
                <div className="flex justify-between items-end">
                    {vis.date && (
                        <EditableText value={processed.date || ""} field="date" onOverride={onOverride}
                            className="text-[10px] italic font-serif" style={getStyle('date', { color: isDark ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.4)" })} tag="span" />
                    )}
                    {vis.watermark && <p className="text-[10px] font-bold" style={getStyle('watermark', { color: accent })}>Wrixel</p>}
                </div>
                {vis.source && (
                    <p className="text-[9px] truncate opacity-30" style={getStyle('source', { color: isDark ? "#fff" : "#000" })}>{scraped.url}</p>
                )}
            </div>
        </div>
    )
}

/* 4. Bold Headline */
function BoldHeadlineLayout({ scraped, processed, config, vis, onOverride }: LayoutProps) {
    const isDark = config.theme === "dark"
    const colors = getGradient(processed.category)
    const effectiveImage = getEffectiveImage(config, scraped)
    const img = vis.image ? proxyUrl(effectiveImage) : null
    const bg = isDark
        ? `linear-gradient(135deg, ${colors.join(",")})`
        : "#f0f0f0"
    const textColor = isDark ? "text-white" : "text-gray-900"
    const subColor = isDark ? "text-white/60" : "text-gray-500"
    const bodyColor = isDark ? "text-white/75" : "text-gray-600"

    const getStyle = (key: string, base: React.CSSProperties) => getAppliedStyle(key, base, config)

    return (
        <div className="relative w-full h-full flex flex-col"
            style={{ background: bg, fontFamily: "system-ui, sans-serif" }}>
            {img && (
                <div className="h-2/5 overflow-hidden relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img} alt="" className="w-full h-full object-cover" style={getStyle('image', {})} />
                    <div className="absolute inset-0" style={{ background: isDark ? "linear-gradient(to bottom, transparent 60%, rgba(0,0,0,0.7))" : "linear-gradient(to bottom, transparent 60%, rgba(240,240,240,0.9))" }} />
                </div>
            )}
            <div className={`flex-1 flex flex-col justify-center p-5 ${textColor}`}>
                {vis.category && (
                    <EditableText value={processed.category} field="category" onOverride={onOverride}
                        className={`text-xs uppercase tracking-widest ${subColor} mb-2`} tag="span"
                        style={getStyle('category', {})} />
                )}
                {vis.headline && (
                    <EditableText value={processed.suggestedHeadline} field="suggestedHeadline" onOverride={onOverride}
                        className="font-black leading-tight mb-3 text-3xl drop-shadow-lg" tag="h1"
                        style={getStyle('headline', {})} />
                )}
                {vis.shortSummary && (
                    <EditableText value={processed.shortSummary} field="shortSummary" onOverride={onOverride}
                        className={`text-xs ${bodyColor} line-clamp-3`} tag="p"
                        style={getStyle('shortSummary', {})} />
                )}
            </div>
            <div className="px-5 pb-5 flex items-center justify-between">
                {vis.date && (
                    <EditableText value={processed.date || ""} field="date" onOverride={onOverride}
                        className={`text-[10px] font-black uppercase tracking-tighter ${subColor}`} tag="span"
                        style={getStyle('date', {})} />
                )}
                {vis.watermark && <p className={`text-[10px] font-bold ${isDark ? "text-white/40" : "text-gray-400"}`} style={getStyle('watermark', {})}>Wrixel</p>}
            </div>
        </div>
    )
}

/* 5. Editorial */
function EditorialLayout({ scraped, processed, config, vis, width, onOverride }: LayoutProps) {
    const isDark = config.theme === "dark"
    const bg = isDark ? "#111" : "#fff"
    const text = isDark ? "#fff" : "#111"
    const effectiveImage = getEffectiveImage(config, scraped)
    const img = vis.image ? proxyUrl(effectiveImage) : null

    const getStyle = (key: string, base: React.CSSProperties) => getAppliedStyle(key, base, config)

    return (
        <div className="relative w-full h-full flex flex-col p-5"
            style={{ background: bg, fontFamily: "'Georgia', serif" }}>
            <div className="border-b-2 border-current pb-2 mb-4" style={getStyle('category', { color: text })}>
                <div className="flex justify-between items-center">
                    {vis.category && (
                        <EditableText value={processed.category} field="category" onOverride={onOverride}
                            className="text-xs uppercase tracking-widest font-bold" style={getStyle('category', { color: text })} tag="span" />
                    )}
                    <div className="flex items-center gap-3">
                        {vis.date && (
                            <EditableText value={processed.date || ""} field="date" onOverride={onOverride}
                                className="text-[10px] font-medium italic" style={getStyle('date', { color: isDark ? "#888" : "#666" })} tag="span" />
                        )}
                        {vis.watermark && <span className="text-[10px] font-bold" style={getStyle('watermark', { color: text })}>Wrixel</span>}
                    </div>
                </div>
            </div>
            {vis.headline && (
                <EditableText value={processed.suggestedHeadline} field="suggestedHeadline" onOverride={onOverride}
                    className="font-bold leading-tight mb-3"
                    style={getStyle('headline', { fontSize: Math.max(16, Math.min(26, width / 15)), color: text })} tag="h1" />
            )}
            {vis.author && scraped.author && (
                <p className="text-xs mb-3" style={getStyle('author', { color: isDark ? "#888" : "#666" })}>By {scraped.author}</p>
            )}
            {img && (
                <div className="w-full h-28 mb-3 overflow-hidden rounded">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img} alt="" className="w-full h-full object-cover" style={getStyle('image', {})} />
                </div>
            )}
            {vis.mediumSummary && (
                <EditableText value={processed.mediumSummary} field="mediumSummary" onOverride={onOverride}
                    className="text-xs leading-relaxed line-clamp-6" style={getStyle('mediumSummary', { color: isDark ? "#bbb" : "#444" })} tag="p" />
            )}
            {vis.source && (
                <p className="mt-auto pt-3 text-[9px] truncate" style={getStyle('source', { color: isDark ? "#555" : "#aaa" })}>{scraped.url}</p>
            )}
        </div>
    )
}

/* 6. Magazine */
function MagazineLayout({ scraped, processed, config, vis, onOverride }: LayoutProps) {
    const effectiveImage = getEffectiveImage(config, scraped)
    const img = vis.image ? proxyUrl(effectiveImage) : null
    const bg = config.theme === "dark" ? "#000" : "#fff"
    const text = config.theme === "dark" ? "#fff" : "#000"

    const getStyle = (key: string, base: React.CSSProperties) => getAppliedStyle(key, base, config)

    return (
        <div className="relative w-full h-full flex flex-col items-center justify-between p-6 overflow-hidden"
            style={{ fontFamily: "'Helvetica Neue', sans-serif", background: bg, color: text }}>

            {/* Big rotated text background */}
            <div className="absolute inset-0 flex items-center justify-center opacity-5 pointer-events-none select-none" style={getStyle('category', {})}>
                <span className="text-[120px] font-black -rotate-90 whitespace-nowrap">{processed.category}</span>
            </div>

            <div className="relative z-10 w-full text-center">
                {vis.category && (
                    <EditableText value={processed.category} field="category" onOverride={onOverride}
                        className="inline-block text-[10px] font-bold tracking-[0.4em] uppercase mb-4 border-b pb-1 border-current" tag="span"
                        style={getStyle('category', {})} />
                )}
                {vis.headline && (
                    <EditableText value={processed.suggestedHeadline} field="suggestedHeadline" onOverride={onOverride}
                        className="font-serif italic text-3xl leading-none mb-4 block" tag="h1"
                        style={getStyle('headline', {})} />
                )}
            </div>

            {img && (
                <div className="relative z-10 w-full aspect-[4/3] my-4 overflow-hidden shadow-xl rotate-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img} alt="" className="w-full h-full object-cover scale-110" style={getStyle('image', {})} />
                </div>
            )}

            <div className="relative z-10 w-full text-center">
                {vis.mediumSummary && (
                    <EditableText value={processed.mediumSummary} field="mediumSummary" onOverride={onOverride}
                        className="text-xs font-light leading-relaxed max-w-[80%] mx-auto opacity-80" tag="p"
                        style={getStyle('mediumSummary', {})} />
                )}
                <div className="mt-4 flex flex-col items-center gap-2">
                    {vis.date && (
                        <EditableText value={processed.date || ""} field="date" onOverride={onOverride}
                            className="text-[10px] font-bold uppercase tracking-[0.2em]" style={getStyle('date', {})} tag="span" />
                    )}
                    {vis.source && (
                        <p className="text-[9px] opacity-40 uppercase tracking-widest" style={getStyle('source', {})}>{scraped.url}</p>
                    )}
                    {vis.watermark && (
                        <p className="text-[10px] font-bold mt-2" style={getStyle('watermark', {})}>Wrixel</p>
                    )}
                </div>
            </div>
        </div>
    )
}

/* 7. Neon */
function NeonLayout({ scraped, processed, config, vis, onOverride }: LayoutProps) {
    const isDark = config.theme === "dark"
    const effectiveImage = getEffectiveImage(config, scraped)
    const img = vis.image ? proxyUrl(effectiveImage) : null
    const neonColor = isDark ? "#0ff" : "#7c3aed"
    const bgColor = isDark ? "#000" : "#f5f3ff"
    const textColor = isDark ? "text-white" : "text-gray-900"
    const cardBg = isDark ? "bg-black/50" : "bg-white/80"
    const glowStyle = isDark
        ? { boxShadow: "0 0 15px rgba(0,255,255,0.3)" }
        : { boxShadow: "0 0 15px rgba(124,58,237,0.2)" }
    const overlayGrad = isDark
        ? "bg-gradient-to-t from-black via-black/80 to-transparent"
        : "bg-gradient-to-t from-[#f5f3ff] via-[#f5f3ff]/70 to-transparent"

    const getStyle = (key: string, base: React.CSSProperties) => getAppliedStyle(key, base, config)

    return (
        <div className={`relative w-full h-full flex flex-col justify-end p-6 ${textColor} overflow-hidden`}
            style={{ fontFamily: "'Courier New', monospace", background: bgColor }}>
            {img && (
                <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img} alt="" className={`absolute inset-0 w-full h-full object-cover opacity-60 ${isDark ? "grayscale" : "opacity-30"}`}
                        style={getStyle('image', {})} />
                    <div className={`absolute inset-0 ${overlayGrad}`} />
                </>
            )}

            <div className={`relative z-10 border p-4 ${cardBg} backdrop-blur-md`}
                style={getStyle('styles-container', { borderColor: neonColor, ...glowStyle })}>
                {vis.category && (
                    <EditableText value={processed.category} field="category" onOverride={onOverride}
                        className="text-[10px] uppercase tracking-widest mb-2 block" style={getStyle('category', { color: neonColor })} tag="span" />
                )}
                {vis.headline && (
                    <EditableText value={processed.suggestedHeadline} field="suggestedHeadline" onOverride={onOverride}
                        className="text-xl font-bold uppercase leading-tight mb-3 block" tag="h1"
                        style={getStyle('headline', {})} />
                )}
                {vis.shortSummary && (
                    <EditableText value={processed.shortSummary} field="shortSummary" onOverride={onOverride}
                        className="text-xs opacity-80 leading-relaxed" tag="p"
                        style={getStyle('shortSummary', {})} />
                )}
                {(vis.date || vis.watermark) && (
                    <div className="mt-4 pt-3 border-t border-current opacity-50 flex justify-between items-center gap-2">
                        {vis.date && <EditableText value={processed.date || ""} field="date" onOverride={onOverride}
                            className="text-[10px] uppercase tracking-widest" style={getStyle('date', {})} tag="span" />}
                        {vis.watermark && <span className="text-[10px] font-bold" style={getStyle('watermark', {})}>Wrixel</span>}
                    </div>
                )}
            </div>
        </div>
    )
}

/* 8. Gradient Card */
function GradientCardLayout({ scraped, processed, config, vis, onOverride }: LayoutProps) {
    const effectiveImage = getEffectiveImage(config, scraped)
    const img = vis.image ? proxyUrl(effectiveImage) : null

    const getStyle = (key: string, base: React.CSSProperties) => getAppliedStyle(key, base, config)

    return (
        <div className="relative w-full h-full flex flex-col p-6 bg-[#f0f0f0] items-center justify-center"
            style={{ fontFamily: "system-ui, sans-serif" }}>

            <div className="w-full bg-white rounded-2xl shadow-xl overflow-hidden flex flex-col" style={getStyle('styles-container', { height: "90%" })}>
                {img ? (
                    <div className="h-1/2 relative">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={img} alt="" className="absolute inset-0 w-full h-full object-cover" style={getStyle('image', {})} />
                        <div className="absolute inset-0 bg-gradient-to-tr from-purple-500/40 to-orange-500/40 mix-blend-overlay" />
                    </div>
                ) : (
                    <div className="h-1/2 bg-gradient-to-br from-violet-500 to-fuchsia-500" />
                )}

                <div className="flex-1 p-5 flex flex-col justify-between bg-white text-gray-900">
                    <div>
                        {vis.category && (
                            <EditableText value={processed.category} field="category" onOverride={onOverride}
                                className="inline-block px-2 py-0.5 rounded-md bg-gray-100 text-[10px] font-bold uppercase text-gray-500 mb-3" tag="span"
                                style={getStyle('category', {})} />
                        )}
                        {vis.headline && (
                            <EditableText value={processed.suggestedHeadline} field="suggestedHeadline" onOverride={onOverride}
                                className="text-xl font-bold leading-tight text-transparent bg-clip-text bg-gradient-to-r from-violet-600 to-indigo-600" tag="h1"
                                style={getStyle('headline', {})} />
                        )}
                    </div>

                    {vis.shortSummary && (
                        <EditableText value={processed.shortSummary} field="shortSummary" onOverride={onOverride}
                            className="text-xs text-gray-500 leading-relaxed mt-2" tag="p"
                            style={getStyle('shortSummary', {})} />
                    )}

                    <div className="flex flex-col gap-2 mt-3 pt-3 border-t border-gray-100">
                        <div className="flex justify-between items-center">
                            {vis.date && (
                                <EditableText value={processed.date || ""} field="date" onOverride={onOverride}
                                    className="text-[9px] font-bold text-gray-400" style={getStyle('date', {})} tag="span" />
                            )}
                            {vis.watermark && <span className="text-[9px] font-bold text-violet-500" style={getStyle('watermark', {})}>Wrixel</span>}
                        </div>
                        {vis.source && <span className="text-[9px] text-gray-300 truncate" style={getStyle('source', {})}>{scraped.url}</span>}
                    </div>
                </div>
            </div>
        </div>
    )
}

/* 9. Newspaper */
function NewspaperLayout({ scraped, processed, config, vis, onOverride }: LayoutProps) {
    const isDark = config.theme === "dark"
    const effectiveImage = getEffectiveImage(config, scraped)
    const img = vis.image ? proxyUrl(effectiveImage) : null
    const bg = isDark ? "#1a1a1a" : "#f4f1ea"
    const text = isDark ? "#e8e8d8" : "#2a2a2a"
    const borderColor = isDark ? "#e8e8d8" : "#000"
    const imgBg = isDark ? "bg-gray-700" : "bg-gray-300"
    const imgFilter = isDark ? "grayscale brightness-50" : "grayscale contrast-125"
    const blendMode = isDark ? "mix-blend-luminosity" : "mix-blend-multiply"

    const getStyle = (key: string, base: React.CSSProperties) => getAppliedStyle(key, base, config)

    return (
        <div className="relative w-full h-full flex flex-col p-4"
            style={{ background: bg, color: text, fontFamily: "'Times New Roman', serif" }}>

            <div className="border-b-[3px] pb-1 mb-1 text-center" style={getStyle('watermark', { borderColor })}>
                {vis.watermark && <span className="text-[10px] uppercase font-black tracking-[0.5em] block">THE WRIXEL</span>}
                {!vis.watermark && <span className="text-[10px] uppercase font-black tracking-[0.5em] block">DAILY NEWS</span>}
            </div>
            <div className="border-b mb-4 flex justify-between px-1" style={getStyle('category', { borderColor })}>
                {vis.category && (
                    <EditableText value={processed.category} field="category" onOverride={onOverride}
                        className="text-[9px] uppercase font-bold" tag="span" style={getStyle('category', {})} />
                )}
                {vis.date && (
                    <EditableText value={processed.date || ""} field="date" onOverride={onOverride}
                        className="text-[9px] font-bold" tag="span" style={getStyle('date', {})} />
                )}
            </div>

            {vis.headline && (
                <EditableText value={processed.suggestedHeadline} field="suggestedHeadline" onOverride={onOverride}
                    className="text-3xl font-black leading-[0.9] mb-3 text-center uppercase" tag="h1"
                    style={getStyle('headline', {})} />
            )}

            <div className="grid grid-cols-2 gap-3 flex-1 overflow-hidden">
                <div className={`col-span-2 h-32 ${imgBg} relative overflow-hidden ${imgFilter}`} style={getStyle('image', {})}>
                    {img && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={img} alt="" className={`absolute inset-0 w-full h-full object-cover ${blendMode}`} />
                    )}
                </div>
                <div className="col-span-2 flex flex-col gap-2">
                    {vis.hook && (
                        <EditableText value={processed.hook} field="hook" onOverride={onOverride}
                            className="font-bold text-xs italic pl-2" style={getStyle('hook', { borderLeft: `2px solid ${borderColor}` })} tag="p" />
                    )}
                    {vis.mediumSummary && (
                        <EditableText value={processed.mediumSummary} field="mediumSummary" onOverride={onOverride}
                            className="text-[10px] leading-tight text-justify" tag="p"
                            style={getStyle('mediumSummary', {})} />
                    )}
                </div>
            </div>

            {vis.source && (
                <p className="mt-auto text-[9px] pt-1 text-center font-bold" style={getStyle('source', { borderTop: `1px solid ${borderColor}` })}>{scraped.url}</p>
            )}
        </div>
    )
}

/* 10. Social Story */
function SocialStoryLayout({ scraped, processed, config, vis, onOverride }: LayoutProps) {
    const isDark = config.theme === "dark"
    const effectiveImage = getEffectiveImage(config, scraped)
    const img = vis.image ? proxyUrl(effectiveImage) : null
    const baseBg = isDark ? "#0f0f0f" : "#ffffff"
    const cardBg = isDark ? "bg-black/70" : "bg-white/80"
    const headlineColor = isDark ? "text-white" : "text-gray-900"
    const bodyColor = isDark ? "text-gray-300" : "text-gray-600"
    const accentColor = isDark ? "text-pink-400" : "text-pink-500"
    const borderColor = isDark ? "border-white/20" : "border-white"
    const readMoreBg = isDark ? "bg-white/20 text-white" : "bg-black/80 text-white"

    const getStyle = (key: string, base: React.CSSProperties) => getAppliedStyle(key, base, config)

    return (
        <div className="relative w-full h-full flex flex-col overflow-hidden font-sans" style={{ background: baseBg }}>
            {img ? (
                <div className="absolute inset-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img} alt="" className={`w-full h-full object-cover blur-xl scale-125 ${isDark ? "opacity-20" : "opacity-30"}`}
                        style={getStyle('image-bg', {})} />
                </div>
            ) : (
                <div className={`absolute inset-0 bg-gradient-to-br ${isDark ? "from-pink-900 to-orange-900 opacity-40" : "from-pink-500 to-orange-400 opacity-20"}`} />
            )}

            <div className="relative z-10 flex-1 flex flex-col p-6 items-center text-center justify-center">
                {img && (
                    <div className={`w-48 h-48 rounded-full overflow-hidden border-4 ${borderColor} shadow-lg mb-6 shrink-0`} style={getStyle('image', {})}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={img} alt="" className="w-full h-full object-cover" />
                    </div>
                )}

                <div className={`${cardBg} backdrop-blur-md p-6 rounded-2xl shadow-sm`} style={getStyle('styles-container', {})}>
                    {vis.category && (
                        <EditableText value={processed.category} field="category" onOverride={onOverride}
                            className={`inline-block text-[10px] font-bold uppercase tracking-wider ${accentColor} mb-2`} tag="span"
                            style={getStyle('category', {})} />
                    )}
                    {vis.headline && (
                        <EditableText value={processed.suggestedHeadline} field="suggestedHeadline" onOverride={onOverride}
                            className={`text-xl font-bold leading-snug ${headlineColor} mb-2`} tag="h1"
                            style={getStyle('headline', {})} />
                    )}
                    {vis.shortSummary && (
                        <EditableText value={processed.shortSummary} field="shortSummary" onOverride={onOverride}
                            className={`text-xs ${bodyColor}`} tag="p"
                            style={getStyle('shortSummary', {})} />
                    )}
                    {vis.date && (
                        <div className="mt-4 pt-3 border-t border-current opacity-30">
                            <EditableText value={processed.date || ""} field="date" onOverride={onOverride}
                                className={`text-[10px] font-medium ${headlineColor}`} tag="span"
                                style={getStyle('date', {})} />
                        </div>
                    )}
                </div>
            </div>

            {vis.source && (
                <div className="relative z-10 p-4 text-center pb-2">
                    <div className={`inline-flex items-center gap-2 ${readMoreBg} px-4 py-2 rounded-full text-xs font-medium`} style={getStyle('source', {})}>
                        <span>Read more at {new URL(scraped.url).hostname}</span>
                    </div>
                </div>
            )}
            {vis.watermark && (
                <div className="relative z-10 p-2 text-center">
                    <span className={`text-[10px] font-bold ${isDark ? "text-white/50" : "text-black/50"}`} style={getStyle('watermark', {})}>Wrixel</span>
                </div>
            )}
        </div>
    )
}

/* ── Layout map & export ─────────────────────────────────────────── */

const LAYOUT_MAP: Record<LayoutMode, React.ComponentType<LayoutProps>> = {
    "image-dominant": ImageDominantLayout,
    "text-dominant": TextDominantLayout,
    "split": BoldHeadlineLayout,
    "minimalist": MinimalistLayout,
    "bold-headline": BoldHeadlineLayout,
    "editorial": EditorialLayout,
    "magazine": MagazineLayout,
    "neon": NeonLayout,
    "gradient-card": GradientCardLayout,
    "newspaper": NewspaperLayout,
    "social-story": SocialStoryLayout,
}

export function PosterCanvas({ scrapedData, processedData, config, width, height, onOverride }: PosterCanvasProps) {
    if (!scrapedData || !processedData) {
        const colors = ["#0f0c29", "#302b63"]
        return (
            <div className="w-full h-full flex items-center justify-center"
                style={{ background: `linear-gradient(135deg, ${colors.join(",")})` }}>
                <div className="text-center text-white/50 p-6">
                    <p className="text-sm">Paste a URL to get started</p>
                </div>
            </div>
        )
    }

    const data = merged(processedData, config.overrides)
    const vis = config.visibility
    const Layout = LAYOUT_MAP[config.layoutMode]

    return (
        <Layout scraped={scrapedData} processed={data} config={config} vis={vis} width={width} height={height} onOverride={onOverride} />
    )
}
