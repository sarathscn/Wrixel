import { UrlInput } from "@/components/url-input"

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] gap-8 px-4">
      <UrlInput />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-3xl text-center">
        <div className="p-4 rounded-lg bg-muted/50">
          <h3 className="font-semibold mb-2">1. Paste Article</h3>
          <p className="text-sm text-muted-foreground">Any article, blog post, or news link</p>
        </div>
        <div className="p-4 rounded-lg bg-muted/50">
          <h3 className="font-semibold mb-2">2. AI Designs It</h3>
          <p className="text-sm text-muted-foreground">Extracts key content &amp; crafts a visual</p>
        </div>
        <div className="p-4 rounded-lg bg-muted/50">
          <h3 className="font-semibold mb-2">3. Export &amp; Share</h3>
          <p className="text-sm text-muted-foreground">Download as story, post, or landscape</p>
        </div>
      </div>
    </div>
  )
}
