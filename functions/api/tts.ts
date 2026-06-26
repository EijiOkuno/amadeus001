interface Env {
    ELEVENLABS_API_KEY: string
    ELEVENLABS_VOICE_ID: string
  }

  const DEFAULT_SPEED = 0.88

  function clampSpeed(value: unknown): number {
    const speed = typeof value === 'number' ? value : DEFAULT_SPEED
    return Math.min(1.2, Math.max(0.7, speed))
  }
  
  export const onRequestPost: PagesFunction<Env> = async (context) => {
    const { text, speed } = await context.request.json<{
      text: string
      speed?: number
    }>()
  
    if (!text?.trim()) {
      return Response.json({ error: 'text is required' }, { status: 400 })
    }
  
    const apiKey = context.env.ELEVENLABS_API_KEY
    const voiceId = context.env.ELEVENLABS_VOICE_ID
  
    if (!apiKey || !voiceId) {
      return Response.json({ error: 'TTS not configured' }, { status: 500 })
    }
  
    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'xi-api-key': apiKey,
          Accept: 'audio/mpeg',
        },
        body: JSON.stringify({
          text,
          model_id: 'eleven_multilingual_v2',
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75,
            speed: clampSpeed(speed),
          },
        }),
      },
    )
  
    if (!res.ok) {
      return Response.json({ error: await res.text() }, { status: res.status })
    }
  
    const audio = await res.arrayBuffer()
  
    return new Response(audio, {
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'no-store',
      },
    })
  }