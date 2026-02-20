import { NextResponse } from 'next/server';
import { z } from 'zod';
import { scrapeUrl } from '@/lib/scraper';

const schema = z.object({
    url: z.string().url(),
});

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const result = schema.safeParse(body);

        if (!result.success) {
            return NextResponse.json({ error: 'Invalid URL — please enter a full URL starting with http:// or https://' }, { status: 400 });
        }

        const { url } = result.data;
        const data = await scrapeUrl(url);

        return NextResponse.json(data);
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to process URL'
        console.error('Scraping error:', message)
        return NextResponse.json(
            { error: message },
            { status: 500 }
        );
    }
}

