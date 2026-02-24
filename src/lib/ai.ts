import type { ScrapedData, ProcessedData } from '@/types/poster'

export async function processContent(data: ScrapedData): Promise<ProcessedData> {
    const apiKey = process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY

    if (!apiKey) {
        // Return mock data if no API key is configured
        return getMockProcessedData(data)
    }

    const prompt = buildPrompt(data)

    try {
        // OpenAI-compatible call (works with OpenAI, Gemini, DeepSeek etc.)
        const response = await fetch(
            process.env.AI_BASE_URL || 'https://api.openai.com/v1/chat/completions',
            {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    model: process.env.AI_MODEL || 'gpt-4o-mini',
                    messages: [{ role: 'user', content: prompt }],
                    response_format: { type: 'json_object' },
                }),
            }
        )

        const result = await response.json()
        const content = result.choices?.[0]?.message?.content

        if (!content) throw new Error('Empty AI response')

        return JSON.parse(content) as ProcessedData
    } catch (err) {
        console.error('AI call failed, using mock data:', err)
        return getMockProcessedData(data)
    }
}

function buildPrompt(data: ScrapedData): string {
    return `
You are a content enhancement AI. Analyze this article and return a JSON object with these exact fields:
- hook: string (1 catchy line, max 10 words)
- shortSummary: string (2-3 sentences)
- mediumSummary: string (4-6 sentences)
- keywords: string[] (5-8 keywords)
- category: string (e.g. "Gaming", "Tech", "News", "Sports")
- tone: string (e.g. "informative", "exciting", "critical")
- suggestedHeadline: string (optimized for engagement)
- hashtags: string[] (5-8 hashtags without #)

Article title: ${data.title}
Article URL: ${data.url}
Article content: ${data.content.slice(0, 2000)}

Return ONLY valid JSON, no markdown.
`
}

function getMockProcessedData(data: ScrapedData): ProcessedData {
    return {
        hook: `Breaking: ${data.title.slice(0, 50)}`,
        shortSummary: data.description || data.content.slice(0, 200),
        mediumSummary: data.content.slice(0, 400),
        keywords: ['trending', 'news', 'update', 'latest', 'breaking'],
        category: 'News',
        tone: 'informative',
        suggestedHeadline: data.title,
        hashtags: ['trending', 'news', 'viral', 'update', 'breaking'],
    }
}
