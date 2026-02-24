import { NextResponse } from 'next/server'
import { z } from 'zod'
import { processContent } from '@/lib/ai'
import type { ScrapedData } from '@/types/poster'

const schema = z.object({
    scrapedData: z.object({
        title: z.string(),
        description: z.string(),
        content: z.string(),
        url: z.string(),
        image: z.string().nullable().optional(),
        author: z.string().optional(),
        date: z.string().optional(),
    }),
})

export async function POST(req: Request) {
    try {
        const body = await req.json()
        const result = schema.safeParse(body)

        if (!result.success) {
            return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
        }

        const { scrapedData } = result.data
        const processed = await processContent(scrapedData as ScrapedData)

        return NextResponse.json(processed)
    } catch (error) {
        console.error('AI processing error:', error)
        return NextResponse.json({ error: 'Failed to process content' }, { status: 500 })
    }
}
