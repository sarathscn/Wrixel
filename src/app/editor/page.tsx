"use client"

import { useEffect, useState, useCallback, useRef, Suspense } from "react"
import { Download, Loader2, RefreshCw, ArrowLeft, Settings2, Eye, Sliders, Image as ImageIcon, X, AlignLeft, AlignCenter, AlignRight } from "lucide-react"
import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { PosterCanvas } from "@/components/poster-canvas"
import type { ScrapedData, ProcessedData, AspectRatio, LayoutMode, PosterConfig, TextOverrides, ElementVisibility } from "@/types/poster"
import { DEFAULT_VISIBILITY } from "@/types/poster"

const DEFAULT_CONFIG: PosterConfig = {
    aspectRatio: "9:16",
    layoutMode: "image-dominant",
    theme: "dark",
    showWatermark: false,
    showSourceAttribution: false,
    visibility: { ...DEFAULT_VISIBILITY },
    styles: {},
}

const ASPECT_DIMS: Record<AspectRatio, { w: number; h: number }> = {
    "1:1": { w: 600, h: 600 },
    "9:16": { w: 450, h: 800 },
    "16:9": { w: 800, h: 450 },
}

/* ── Toggle ──────────────────────────────────────────────────────── */

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
    return (
        <label className="flex items-center justify-between gap-3 cursor-pointer py-1.5 hover:bg-muted/50 rounded px-2 -mx-2 transition-colors">
            <span className="text-sm select-none font-medium text-muted-foreground">{label}</span>
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                onClick={onChange}
                className={`relative inline-flex h-4 w-7 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${checked ? "bg-primary" : "bg-muted-foreground/30"}`}
            >
                <span className={`pointer-events-none inline-block h-3 w-3 rounded-full bg-background shadow-lg ring-0 transition duration-200 ease-in-out ${checked ? "translate-x-3" : "translate-x-0"}`} />
            </button>
        </label>
    )
}

/* ── Visibility config ───────────────────────────────────────────── */

const VIS_LABELS: { key: keyof ElementVisibility; label: string }[] = [
    { key: "headline", label: "Headline" },
    { key: "category", label: "Category" },
    { key: "image", label: "Image" },
    { key: "hook", label: "Hook" },
    { key: "shortSummary", label: "Short Summary" },
    { key: "mediumSummary", label: "Medium Summary" },
    { key: "hashtags", label: "Hashtags" },
    { key: "keywords", label: "Keywords" },
    { key: "author", label: "Author" },
    { key: "source", label: "Source URL" },
    { key: "watermark", label: "Watermark" },
    { key: "date", label: "Date" },
]

type MobileTab = "settings" | "preview" | "customize"

/* ── Settings Panel Content ──────────────────────────────────────── */
function SettingsPanel({
    config, setConfig, scrapedData, isProcessing, processData
}: {
    config: PosterConfig
    setConfig: React.Dispatch<React.SetStateAction<PosterConfig>>
    scrapedData: ScrapedData | null
    isProcessing: boolean
    processData: (data: ScrapedData) => Promise<void>
}) {
    return (
        <div className="space-y-6 p-4">
            <div className="space-y-4">
                <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-muted-foreground uppercase">Aspect Ratio</Label>
                    <Select value={config.aspectRatio} onValueChange={(v) => setConfig(c => ({ ...c, aspectRatio: v as AspectRatio }))}>
                        <SelectTrigger className="w-full h-9"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="9:16">9:16 — Story / Reel</SelectItem>
                            <SelectItem value="1:1">1:1 — Square Post</SelectItem>
                            <SelectItem value="16:9">16:9 — Landscape</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-muted-foreground uppercase">Layout Style</Label>
                    <Select value={config.layoutMode} onValueChange={(v) => setConfig(c => ({ ...c, layoutMode: v as LayoutMode }))}>
                        <SelectTrigger className="w-full h-9"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="image-dominant">Image Dominant</SelectItem>
                            <SelectItem value="text-dominant">Text Dominant</SelectItem>
                            <SelectItem value="bold-headline">Bold Headline</SelectItem>
                            <SelectItem value="minimalist">Minimalist</SelectItem>
                            <SelectItem value="editorial">Editorial</SelectItem>
                            <SelectItem value="magazine">Magazine Cover</SelectItem>
                            <SelectItem value="neon">Neon Cyberpunk</SelectItem>
                            <SelectItem value="gradient-card">Gradient Card</SelectItem>
                            <SelectItem value="newspaper">Newspaper Front</SelectItem>
                            <SelectItem value="social-story">Social Story</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-muted-foreground uppercase">Theme</Label>
                    <Select value={config.theme} onValueChange={(v) => setConfig(c => ({ ...c, theme: v as "dark" | "light" }))}>
                        <SelectTrigger className="w-full h-9"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="dark">Dark Mode</SelectItem>
                            <SelectItem value="light">Light Mode</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="border-t pt-4">
                {scrapedData && !isProcessing && (
                    <Button variant="secondary" className="w-full gap-2 h-9" onClick={() => processData(scrapedData)}>
                        <RefreshCw className="h-3.5 w-3.5" /> Regenerate AI Content
                    </Button>
                )}
            </div>

            {scrapedData && (
                <div className="border-t pt-4 space-y-2">
                    <Label className="text-xs font-semibold text-muted-foreground uppercase">Source</Label>
                    <div className="bg-muted/50 p-2 rounded text-xs space-y-1">
                        <p className="font-medium line-clamp-1">{scrapedData.title}</p>
                        <p className="text-muted-foreground truncate">{new URL(scrapedData.url).hostname}</p>
                    </div>
                </div>
            )}
        </div>
    )
}

/* ── Customize Panel Content ─────────────────────────────────────── */
function CustomizePanel({
    config, setConfig, toggleVisibility
}: {
    config: PosterConfig
    setConfig: React.Dispatch<React.SetStateAction<PosterConfig>>
    toggleVisibility: (key: keyof ElementVisibility) => void
}) {
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [selectedElement, setSelectedElement] = useState<string>("headline")

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        const reader = new FileReader()
        reader.onload = (event) => {
            const base64 = event.target?.result as string
            setConfig(prev => ({
                ...prev,
                customImage: base64,
                customImageUrl: URL.createObjectURL(file)
            }))
        }
        reader.readAsDataURL(file)
    }

    return (
        <div className="p-4 space-y-6">
            <div className="space-y-4">
                <Label className="text-xs font-semibold text-muted-foreground uppercase">Background Image</Label>

                <div className="space-y-3">
                    {config.customImage ? (
                        <div className="relative group rounded-lg overflow-hidden border bg-muted aspect-video">
                            <img src={config.customImage} alt="Custom" className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                <Button size="sm" variant="secondary" onClick={() => fileInputRef.current?.click()}>
                                    <RefreshCw className="h-3 w-3 mr-1" /> Change
                                </Button>
                                <Button size="sm" variant="destructive" onClick={() => setConfig(prev => ({ ...prev, customImage: undefined, customImageUrl: undefined }))}>
                                    <X className="h-3 w-3 mr-1" /> Reset
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <Button
                            variant="outline"
                            className="w-full py-8 border-dashed flex flex-col items-center gap-2"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <ImageIcon className="h-6 w-6 text-muted-foreground" />
                            <span className="text-sm">Upload Custom Image</span>
                            <span className="text-[10px] text-muted-foreground">Replace failed or generic image</span>
                        </Button>
                    )}
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        accept="image/*"
                        className="hidden"
                    />
                </div>
            </div>

            <div className="space-y-1">
                <Label className="text-xs font-semibold text-muted-foreground uppercase mb-2 block">Visibility</Label>
                <div className="grid grid-cols-2 gap-x-4">
                    {VIS_LABELS.map(({ key, label }) => (
                        <Toggle key={key} label={label} checked={config.visibility[key]} onChange={() => toggleVisibility(key)} />
                    ))}
                </div>
            </div>

            <div className="border-t pt-6 space-y-4">
                <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold text-muted-foreground uppercase">Adjust Styles</Label>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-[10px] text-muted-foreground"
                        onClick={() => setConfig(prev => ({ ...prev, styles: {} }))}
                    >
                        <RefreshCw className="h-3 w-3 mr-1" /> Reset All
                    </Button>
                </div>

                <Select value={selectedElement} onValueChange={setSelectedElement}>
                    <SelectTrigger className="w-full h-8 text-xs">
                        <SelectValue placeholder="Select element to style" />
                    </SelectTrigger>
                    <SelectContent>
                        {VIS_LABELS.map(({ key, label }) => (
                            <SelectItem key={key} value={key}>{label}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                {selectedElement && (
                    <div className="space-y-4 bg-muted/30 p-3 rounded-lg border">
                        <div className="space-y-3">
                            <span className="text-[10px] font-medium text-muted-foreground uppercase">Typography & Size</span>
                            <Select
                                value={config.styles[selectedElement]?.fontFamily || 'default'}
                                onValueChange={(val) => setConfig(prev => ({
                                    ...prev,
                                    styles: {
                                        ...prev.styles,
                                        [selectedElement]: { ...prev.styles[selectedElement], fontFamily: val === 'default' ? undefined : val }
                                    }
                                }))}
                            >
                                <SelectTrigger className="h-8 text-[11px]">
                                    <SelectValue placeholder="Default Font" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="default">Theme Default</SelectItem>
                                    <SelectItem value="system-ui, sans-serif">System UI</SelectItem>
                                    <SelectItem value="serif">Serif Base</SelectItem>
                                    <SelectItem value="'Georgia', serif">Georgia</SelectItem>
                                    <SelectItem value="'Times New Roman', serif">Times New Roman</SelectItem>
                                    <SelectItem value="monospace">Monospace Base</SelectItem>
                                    <SelectItem value="'Courier New', monospace">Courier New</SelectItem>
                                    <SelectItem value="'Arial Black', sans-serif">Arial Black</SelectItem>
                                    <SelectItem value="Impact, fantasy">Impact</SelectItem>
                                    <SelectItem value="'Comic Sans MS', cursive">Comic Sans</SelectItem>
                                    <SelectItem value="'Trebuchet MS', sans-serif">Trebuchet MS</SelectItem>
                                </SelectContent>
                            </Select>
                            <div className="flex items-center justify-between pt-1">
                                <span className="text-xs font-medium">Font Size</span>
                                <span className="text-[10px] text-muted-foreground">{config.styles[selectedElement]?.fontSize || 1}x</span>
                            </div>
                            <input
                                type="range" min="0.5" max="3" step="0.1"
                                value={config.styles[selectedElement]?.fontSize || 1}
                                onChange={(e) => setConfig(prev => ({
                                    ...prev,
                                    styles: {
                                        ...prev.styles,
                                        [selectedElement]: { ...prev.styles[selectedElement], fontSize: parseFloat(e.target.value) }
                                    }
                                }))}
                                className="w-full h-1.5 bg-muted-foreground/20 rounded-lg appearance-none cursor-pointer accent-primary"
                            />
                        </div>

                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-medium">Opacity</span>
                                <span className="text-[10px] text-muted-foreground">{Math.round((config.styles[selectedElement]?.opacity ?? 1) * 100)}%</span>
                            </div>
                            <input
                                type="range" min="0" max="1" step="0.1"
                                value={config.styles[selectedElement]?.opacity ?? 1}
                                onChange={(e) => setConfig(prev => ({
                                    ...prev,
                                    styles: {
                                        ...prev.styles,
                                        [selectedElement]: { ...prev.styles[selectedElement], opacity: parseFloat(e.target.value) }
                                    }
                                }))}
                                className="w-full h-1.5 bg-muted-foreground/20 rounded-lg appearance-none cursor-pointer accent-primary"
                            />
                        </div>

                        <div className="flex flex-col gap-4 pt-2">
                            <div className="space-y-2">
                                <span className="text-[10px] font-medium text-muted-foreground uppercase">X Offset</span>
                                <div className="flex items-center gap-2">
                                    <input
                                        type="range" min="-1000" max="1000" step="1"
                                        value={config.styles[selectedElement]?.xOffset || 0}
                                        onChange={(e) => setConfig(prev => ({
                                            ...prev,
                                            styles: {
                                                ...prev.styles,
                                                [selectedElement]: { ...prev.styles[selectedElement], xOffset: parseInt(e.target.value) }
                                            }
                                        }))}
                                        className="flex-1 h-1.5 bg-muted-foreground/20 rounded-lg appearance-none cursor-pointer accent-primary"
                                    />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <span className="text-[10px] font-medium text-muted-foreground uppercase">Y Offset</span>
                                <div className="flex items-center gap-2">
                                    <input
                                        type="range" min="-1000" max="1000" step="1"
                                        value={config.styles[selectedElement]?.yOffset || 0}
                                        onChange={(e) => setConfig(prev => ({
                                            ...prev,
                                            styles: {
                                                ...prev.styles,
                                                [selectedElement]: { ...prev.styles[selectedElement], yOffset: parseInt(e.target.value) }
                                            }
                                        }))}
                                        className="flex-1 h-1.5 bg-muted-foreground/20 rounded-lg appearance-none cursor-pointer accent-primary"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <span className="text-[10px] font-medium text-muted-foreground uppercase">Alignment & Color</span>
                            <div className="flex flex-col sm:flex-row gap-2">
                                <div className="flex border rounded overflow-hidden w-fit shrink-0">
                                    {(['left', 'center', 'right'] as const).map((align) => (
                                        <Button
                                            key={align}
                                            variant={config.styles[selectedElement]?.textAlign === align ? "secondary" : "ghost"}
                                            size="sm"
                                            className="h-8 w-8 p-0 rounded-none border-r last:border-r-0"
                                            onClick={() => setConfig(prev => ({
                                                ...prev,
                                                styles: {
                                                    ...prev.styles,
                                                    [selectedElement]: { ...prev.styles[selectedElement], textAlign: align }
                                                }
                                            }))}
                                        >
                                            {align === 'left' && <AlignLeft className="h-3 w-3" />}
                                            {align === 'center' && <AlignCenter className="h-3 w-3" />}
                                            {align === 'right' && <AlignRight className="h-3 w-3" />}
                                        </Button>
                                    ))}
                                </div>
                                <div className="flex-1 flex items-center gap-2 px-2 border rounded h-8 bg-background relative overflow-hidden">
                                    <input
                                        type="color"
                                        title="Pick a color"
                                        value={(config.styles[selectedElement]?.color && config.styles[selectedElement]?.color?.startsWith('#')) ? config.styles[selectedElement]?.color.substring(0, 7) : '#ffffff'}
                                        onChange={(e) => setConfig(prev => ({
                                            ...prev,
                                            styles: {
                                                ...prev.styles,
                                                [selectedElement]: { ...prev.styles[selectedElement], color: e.target.value }
                                            }
                                        }))}
                                        className="absolute -left-2 -top-2 w-10 h-10 opacity-0 cursor-pointer"
                                    />
                                    <div
                                        className="h-4 w-4 rounded-full border shadow-sm shrink-0 pointer-events-none"
                                        style={{ background: config.styles[selectedElement]?.color || 'currentColor' }}
                                    />
                                    <input
                                        type="text"
                                        placeholder="#000000"
                                        value={config.styles[selectedElement]?.color || ''}
                                        onChange={(e) => setConfig(prev => ({
                                            ...prev,
                                            styles: {
                                                ...prev.styles,
                                                [selectedElement]: { ...prev.styles[selectedElement], color: e.target.value }
                                            }
                                        }))}
                                        className="w-full bg-transparent border-none text-[10px] focus:ring-0 p-0"
                                    />
                                </div>
                            </div>
                        </div>


                        <div className="pt-2">
                            <Button
                                variant="outline"
                                size="sm"
                                className="w-full h-7 text-[10px]"
                                onClick={() => setConfig(prev => {
                                    const nextStyles = { ...prev.styles }
                                    delete nextStyles[selectedElement]
                                    return { ...prev, styles: nextStyles }
                                })}
                            >
                                Reset {VIS_LABELS.find(l => l.key === selectedElement)?.label} Style
                            </Button>
                        </div>
                    </div>
                )}
            </div>

            <div className="p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-100 dark:border-blue-900/50">
                <h3 className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-2">Pro Tip</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                    Click directly on any text in the poster to edit it. Changes are applied instantly.
                </p>
            </div>
        </div>
    )
}

/* ── Editor ──────────────────────────────────────────────────────── */

/* ── CanvasPanel component ───────────────────────────────────────── */

interface CanvasPanelProps {
    scrapedData: ScrapedData | null
    processedData: ProcessedData | null
    config: PosterConfig
    dims: { w: number; h: number }
    isProcessing: boolean
    onOverride: (field: keyof TextOverrides, value: string) => void
    posterRef: React.RefObject<HTMLDivElement | null>
}

function CanvasPanel({ scrapedData, processedData, config, dims, isProcessing, onOverride, posterRef }: CanvasPanelProps) {
    const containerRef = useRef<HTMLDivElement>(null)
    const [scale, setScale] = useState(1)

    useEffect(() => {
        const container = containerRef.current
        if (!container) return

        const updateScale = () => {
            const { w, h } = dims
            const padding = 32
            const availableW = container.clientWidth - padding
            const availableH = container.clientHeight - padding
            if (availableW <= 0 || availableH <= 0) return
            const scaleW = availableW / w
            const scaleH = availableH / h
            setScale(Math.min(scaleW, scaleH, 3))
        }

        updateScale()
        const ro = new ResizeObserver(updateScale)
        ro.observe(container)
        return () => ro.disconnect()
    }, [dims])

    return (
        <div ref={containerRef} className="w-full h-full flex items-center justify-center">
            <div
                style={{
                    width: dims.w,
                    height: dims.h,
                    transform: `scale(${scale})`,
                    transformOrigin: "center center",
                    transition: "transform 0.2s ease-out",
                    flexShrink: 0,
                }}
                className="relative shadow-2xl rounded-none ring-1 ring-black/5"
            >
                <div ref={posterRef} className="w-full h-full">
                    <PosterCanvas
                        scrapedData={scrapedData}
                        processedData={processedData}
                        config={config}
                        width={dims.w}
                        height={dims.h}
                        onOverride={onOverride}
                    />

                    {isProcessing && (
                        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm">
                            <Loader2 className="h-10 w-10 animate-spin text-white" />
                            <p className="mt-3 text-sm font-medium text-white/90">Generating Design...</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

/* ── Editor ──────────────────────────────────────────────────────── */

function EditorContent() {
    const router = useRouter()
    const posterRef = useRef<HTMLDivElement>(null)

    const [scrapedData, setScrapedData] = useState<ScrapedData | null>(null)
    const [processedData, setProcessedData] = useState<ProcessedData | null>(null)
    const [config, setConfig] = useState<PosterConfig>(DEFAULT_CONFIG)
    const [isProcessing, setIsProcessing] = useState(false)
    const [exportingFormat, setExportingFormat] = useState<"png" | "jpg" | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [mobileTab, setMobileTab] = useState<MobileTab>("preview")

    // Convert all img srcs to base64 data URLs so html-to-image can render them
    const inlineImages = useCallback(async (el: HTMLElement): Promise<() => void> => {
        const imgs = Array.from(el.querySelectorAll<HTMLImageElement>("img"))
        const originals = imgs.map(img => img.src)
        await Promise.all(
            imgs.map(async (img) => {
                try {
                    const res = await fetch(img.src, { cache: "force-cache" })
                    if (!res.ok) return
                    const blob = await res.blob()
                    await new Promise<void>(resolve => {
                        const reader = new FileReader()
                        reader.onload = () => {
                            img.src = reader.result as string
                            resolve()
                        }
                        reader.readAsDataURL(blob)
                    })
                } catch { /* keep original src on error */ }
            })
        )
        // Return a restore function
        return () => imgs.forEach((img, i) => { img.src = originals[i] })
    }, [])

    const processData = useCallback(async (data: ScrapedData) => {
        setIsProcessing(true)
        setError(null)
        try {
            const response = await fetch("/api/process", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ scrapedData: data }),
            })
            const result = await response.json()
            if (!response.ok) throw new Error(result.error || "AI processing failed")

            // Format fallback date
            const formattedDate = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
            const processedWithDate = {
                ...result,
                date: result.date || data.date || formattedDate
            }

            setProcessedData(processedWithDate)
            setConfig(c => ({ ...c, overrides: undefined }))
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Failed to process content")
        } finally {
            setIsProcessing(false)
        }
    }, [])

    useEffect(() => {
        try {
            const raw = sessionStorage.getItem("posterfi_scraped")
            if (!raw) { setError("No content found. Please go back and paste a URL."); return }
            const parsed = JSON.parse(raw) as ScrapedData
            setScrapedData(parsed)
            processData(parsed)
        } catch {
            setError("Failed to load content. Please go back and try again.")
        }
    }, [processData])

    const handleOverride = useCallback((field: keyof TextOverrides, value: string) => {
        setConfig(c => ({ ...c, overrides: { ...c.overrides, [field]: value } }))
    }, [])

    const toggleVisibility = useCallback((key: keyof ElementVisibility) => {
        setConfig(c => ({
            ...c,
            visibility: { ...c.visibility, [key]: !c.visibility[key] },
            ...(key === "source" ? { showSourceAttribution: !c.visibility[key] } : {}),
            ...(key === "watermark" ? { showWatermark: !c.visibility[key] } : {}),
        }))
    }, [])

    const handleExport = async (format: "png" | "jpg") => {
        if (!posterRef.current) return
        setExportingFormat(format)
        setError(null)
        let restore: (() => void) | undefined
        try {
            // Pre-convert images to base64 to avoid html-to-image CORS/fetch failures
            restore = await inlineImages(posterRef.current)

            const el = posterRef.current
            const { w, h } = ASPECT_DIMS[config.aspectRatio]

            const exportFn = format === "jpg"
                ? (await import("html-to-image")).toJpeg
                : (await import("html-to-image")).toPng

            const dataUrl = await exportFn(el, {
                width: w,
                height: h,
                pixelRatio: 3,
                quality: 0.95,
                skipFonts: false,
                cacheBust: false,
            })

            if (!dataUrl || dataUrl === "data:,") {
                throw new Error("Export produced empty image.")
            }

            const link = document.createElement("a")
            link.download = `wrixel-${Date.now()}.${format}`
            link.href = dataUrl
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
        } catch (err) {
            console.error("Export failed:", err)
            setError("Export failed. Please try PNG format or a different layout.")
        } finally {
            restore?.()
            setExportingFormat(null)
        }
    }

    const dims = ASPECT_DIMS[config.aspectRatio]

    /* ── Mobile tab bar labels ── */
    const TABS: { id: MobileTab; label: string; icon: React.ReactNode }[] = [
        { id: "settings", label: "Settings", icon: <Settings2 className="h-4 w-4" /> },
        { id: "preview", label: "Preview", icon: <Eye className="h-4 w-4" /> },
        { id: "customize", label: "Elements", icon: <Sliders className="h-4 w-4" /> },
    ]

    return (
        <>
            {/* ════════════════════════════════════════
                DESKTOP — 3-column layout (lg+)
            ════════════════════════════════════════ */}
            <div className="hidden lg:flex flex-row h-[calc(100vh-3.5rem)] overflow-hidden bg-background">

                {/* Left Sidebar */}
                <aside className="w-[280px] shrink-0 border-r bg-card flex flex-col h-full z-10">
                    <div className="p-4 border-b flex items-center justify-between shrink-0 h-14">
                        <Button variant="ghost" size="sm" className="-ml-2 gap-1 text-muted-foreground hover:text-foreground" onClick={() => router.push("/")}>
                            <ArrowLeft className="h-4 w-4" /> Back
                        </Button>
                        <h2 className="font-semibold text-sm uppercase tracking-wide">Config</h2>
                    </div>

                    <div className="overflow-y-auto flex-1">
                        <SettingsPanel
                            config={config}
                            setConfig={setConfig}
                            scrapedData={scrapedData}
                            isProcessing={isProcessing}
                            processData={processData}
                        />
                    </div>

                    <div className="p-4 border-t bg-card mt-auto space-y-2 shrink-0">
                        <Button className="w-full gap-2 shadow-lg" onClick={() => handleExport("png")} disabled={!!exportingFormat || isProcessing || !processedData}>
                            {exportingFormat === "png" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                            Export PNG
                        </Button>
                        <Button className="w-full gap-2 shadow-lg" onClick={() => handleExport("jpg")} disabled={!!exportingFormat || isProcessing || !processedData}>
                            {exportingFormat === "jpg" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                            Export JPG
                        </Button>
                    </div>
                </aside>

                {/* Canvas */}
                <main className="flex-1 relative bg-muted/20 overflow-hidden">
                    <CanvasPanel
                        scrapedData={scrapedData}
                        processedData={processedData}
                        config={config}
                        dims={dims}
                        isProcessing={isProcessing}
                        onOverride={handleOverride}
                        posterRef={posterRef}
                    />
                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-center opacity-0 hover:opacity-100 transition-opacity bg-background/80 backdrop-blur px-3 py-1 rounded-full border shadow-sm pointer-events-none">
                        <p className="text-[10px] font-medium text-muted-foreground">Click text to edit · Auto-scales to fit</p>
                    </div>
                </main>

                {/* Right Sidebar */}
                <aside className="w-[280px] shrink-0 border-l bg-card flex flex-col h-full z-10">
                    <div className="p-4 border-b shrink-0 h-14 flex items-center">
                        <h2 className="font-semibold text-sm uppercase tracking-wide">Customize Elements</h2>
                    </div>
                    <div className="overflow-y-auto flex-1">
                        <CustomizePanel config={config} setConfig={setConfig} toggleVisibility={toggleVisibility} />
                    </div>
                </aside>
            </div>

            {/* ════════════════════════════════════════
                MOBILE — Tab-based layout (<lg)
            ════════════════════════════════════════ */}
            <div className="flex lg:hidden flex-col h-[calc(100dvh-3.5rem)] overflow-hidden bg-background">

                {/* Mobile top bar */}
                <div className="flex items-center justify-between px-3 py-2 border-b bg-card shrink-0">
                    <Button variant="ghost" size="sm" className="gap-1 text-muted-foreground hover:text-foreground -ml-1 h-8 px-2" onClick={() => router.push("/")}>
                        <ArrowLeft className="h-4 w-4" />
                        <span className="text-sm">Back</span>
                    </Button>
                    <span className="font-semibold text-sm">Wrixel Editor</span>
                    <div className="flex gap-1">
                        <Button size="sm" className="h-8 px-3 gap-1 text-xs" onClick={() => handleExport("png")} disabled={!!exportingFormat || isProcessing || !processedData}>
                            {exportingFormat === "png" ? <Loader2 className="h-3 w-3 animate-spin" /> : <Download className="h-3 w-3" />}
                            PNG
                        </Button>
                        <Button size="sm" className="h-8 px-3 gap-1 text-xs" onClick={() => handleExport("jpg")} disabled={!!exportingFormat || isProcessing || !processedData}>
                            {exportingFormat === "jpg" ? <Loader2 className="h-3 w-3 animate-spin" /> : <Download className="h-3 w-3" />}
                            JPG
                        </Button>
                    </div>
                </div>

                {/* Mobile tab content */}
                <div className="flex-1 flex flex-col overflow-hidden">
                    {/* Preview Area (Always visible, full size on Preview tab, partial size on others) */}
                    <div className={`relative transition-all duration-300 ease-in-out bg-muted/20 flex-shrink-0 ${mobileTab === 'preview' ? 'flex-1' : 'h-[45vh] border-b'}`}>
                        <CanvasPanel
                            scrapedData={scrapedData}
                            processedData={processedData}
                            config={config}
                            dims={dims}
                            isProcessing={isProcessing}
                            onOverride={handleOverride}
                            posterRef={posterRef}
                        />
                    </div>

                    {/* Settings & Customize Panels (Hidden on Preview tab) */}
                    {mobileTab !== 'preview' && (
                        <div className="flex-1 overflow-y-auto relative bg-background">
                            {mobileTab === "settings" && (
                                <SettingsPanel
                                    config={config}
                                    setConfig={setConfig}
                                    scrapedData={scrapedData}
                                    isProcessing={isProcessing}
                                    processData={processData}
                                />
                            )}
                            {mobileTab === "customize" && (
                                <CustomizePanel config={config} setConfig={setConfig} toggleVisibility={toggleVisibility} />
                            )}
                        </div>
                    )}
                </div>

                {/* Mobile bottom tab bar */}
                <div className="shrink-0 border-t bg-card flex items-stretch h-[52px]">
                    {TABS.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setMobileTab(tab.id)}
                            className={`flex-1 flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors
                                ${mobileTab === tab.id
                                    ? "text-primary border-t-2 border-primary -mt-px bg-primary/5"
                                    : "text-muted-foreground hover:text-foreground"
                                }`}
                        >
                            {tab.icon}
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Error Toast (Floating) */}
            {error && !isProcessing && (
                <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 max-w-sm w-full px-4">
                    <div className="bg-destructive text-destructive-foreground px-4 py-3 rounded-lg shadow-lg text-sm font-medium flex items-center justify-between">
                        {error}
                        <button onClick={() => setError(null)} className="ml-2 opacity-80 hover:opacity-100">✕</button>
                    </div>
                </div>
            )}
        </>
    )
}

export default function EditorPage() {
    return (
        <Suspense fallback={
            <div className="flex items-center justify-center min-h-[60vh]">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        }>
            <EditorContent />
        </Suspense>
    )
}
