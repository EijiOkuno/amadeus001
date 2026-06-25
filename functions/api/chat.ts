interface Env {
    GEMINI_API_KEY: string
}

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
          contents: [{ parts: [{ text: message }] }],
        }),
      },
    )
    
    if (!res.ok) {
      return Response.json({ error: await res.text() }, { status: res.status })
    }

    const json = await res.json<{
      candidates?: { content?: { parts?: { text?: string }[] } }[]
    }>()
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '（応答なし）'
    
    return Response.json({ text })
}