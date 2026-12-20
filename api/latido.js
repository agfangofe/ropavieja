// Visita diaria (ver "crons" en vercel.json): consulta la base de datos para que
// Supabase no pause el proyecto por inactividad. No devuelve ningún dato.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  try {
    const r = await fetch(`${process.env.VITE_SUPABASE_URL}/rest/v1/bares?select=id&limit=1`, {
      headers: { apikey: process.env.VITE_SUPABASE_ANON_KEY, 'User-Agent': 'barrio-latido' },
      signal: AbortSignal.timeout(8000),
    })
    if (!r.ok) throw new Error(`Supabase respondió ${r.status}`)
    res.status(200).json({ ok: true })
  } catch (e) {
    console.error('latido', e)
    res.status(500).json({ ok: false })
  }
}
