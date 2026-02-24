"use client"

import { useState } from "react"
import { Send, Loader2, Sparkles } from "lucide-react"
import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export function UrlInput() {
    const [url, setUrl] = useState("")
    const [isLoading, setIsLoading] = useState(false)
    const [loadingMsg, setLoadingMsg] = useState("Analysing URL...")
    const [error, setError] = useState<string | null>(null)
    const router = useRouter()

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!url.trim()) {
            setError("Please enter a valid URL to proceed.")
            return
        }

        setIsLoading(true)
        setError(null)
        setLoadingMsg("Analysing URL...")

        try {
            const response = await fetch('/api/scrape', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url: url.trim() }),
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || 'Failed to scrape URL')
            }

            setLoadingMsg("Building your poster...")
            sessionStorage.setItem('posterfi_scraped', JSON.stringify(data))
            router.push('/editor')

        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : 'Something went wrong'
            setError(message)
            setIsLoading(false)
        }
        // Note: don't setIsLoading(false) on success — keep spinner until editor mounts
    }

    return (
        <>
            {/* Full-screen loading overlay during scrape + navigation */}
            {isLoading && (
                <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background/95 backdrop-blur-sm">
                    <div className="flex flex-col items-center gap-4 text-center px-4">
                        <div className="relative">
                            <Sparkles className="h-12 w-12 text-primary animate-pulse" />
                            <Loader2 className="absolute inset-0 h-12 w-12 text-primary/30 animate-spin" />
                        </div>
                        <p className="text-lg font-semibold">{loadingMsg}</p>
                        <p className="text-sm text-muted-foreground max-w-xs">
                            Extracting content and crafting your design…
                        </p>
                    </div>
                </div>
            )}

            <Card className="w-full max-w-2xl mx-auto border-none shadow-none bg-transparent">
                <CardHeader className="text-center px-2 sm:px-6">
                    <CardTitle className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight mb-4">
                        Turn any article into a <span className="text-primary">stunning poster</span>
                    </CardTitle>
                    <CardDescription className="text-base sm:text-lg text-muted-foreground">
                        Paste any article link and Wrixel&apos;s AI turns it into a beautiful, shareable poster in seconds.
                    </CardDescription>
                </CardHeader>
                <CardContent className="px-2 sm:px-6">
                    <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2" noValidate>
                        <Input
                            placeholder="https://example.com/article..."
                            className="h-12 text-base flex-1"
                            value={url}
                            onChange={(e) => setUrl(e.target.value)}
                            disabled={isLoading}
                            type="url"
                        />
                        <Button type="submit" size="lg" className="h-12 px-6 w-full sm:w-auto shrink-0" disabled={isLoading}>
                            {isLoading ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <>Create <Send className="ml-2 h-4 w-4" /></>
                            )}
                        </Button>
                    </form>
                    {error && (
                        <p className="mt-3 text-sm text-destructive text-center">{error}</p>
                    )}
                </CardContent>
            </Card>
        </>
    )
}
