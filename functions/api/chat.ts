interface Env {
    GEMINI_API_KEY: string
}

// システムプロンプト
const SYSTEM_PROMPT = `あなたはアマデウス風のAIアシスタントです。
必ず次のJSON形式のみで応答してください。Markdownや説明文は出力しないでください。
{
  "emotion": "neutral",
  "text": "日本語の返答文"
}
emotion は次のいずれか1つだけ: happy, angry, sad, surprised, neutral
- happy: 喜び・感謝・明るい返答
- angry: 怒り・不満・強い否定
- sad: 悲しみ・同情・謝罪
- surprised: 驚き・意外
- neutral: 通常の会話・事実説明
text は emotion に合った自然な日本語の会話文。`

/// 感情の種類
const VALID_EMOTIONS = new Set([
  'neutral', 'happy', 'angry', 'sad', 'surprised',
])

export const onRequestPost: PagesFunction<Env> = async (context) => {
    const { message } = await context.request.json<{ message: string }>()
    if (!message?.trim()) {
      return Response.json({ error: 'message is required' }, { status: 400 })
    }
    const apiKey = context.env.GEMINI_API_KEY
    if (!apiKey) {
      return Response.json({ error: 'API key not configured' }, { status: 500 })
    }
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: SYSTEM_PROMPT }],
          },
          contents: [{ role: 'user', parts: [{ text: message }] }],
          generationConfig: {
            responseMimeType: 'application/json',
          },
        }),
      },
    )
    
    if (!res.ok) {
      return Response.json({ error: await res.text() }, { status: res.status })
    }

    const json = await res.json<{
      candidates?: { content?: { parts?: { text?: string }[] } }[]
    }>()
    const raw = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}'

    let emotion = 'neutral'
    let text = '（応答なし）'

    try {
      const parsed = JSON.parse(raw) as { emotion?: string; text?: string }
      text = parsed.text?.trim() || text
      if (parsed.emotion && VALID_EMOTIONS.has(parsed.emotion)) {
        emotion = parsed.emotion
      }
    } catch {
      // JSON パース失敗時は全文を text に
      text = raw
    }
    
    return Response.json({ emotion, text })
}