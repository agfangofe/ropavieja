// La ficha de la app para quien llega con una invitación en el iPhone. Allí la app instalada no comparte nada con Safari,
// así que el código va en la dirección con la que se abre: /?i=codigo (lo lee src/lib/invitacion.js).
// Sin invitación se usa public/manifest.webmanifest: si cambia una, cambia la otra.
export default function handler(req, res) {
  const codigo = String(req.query.g || '').toLowerCase()
  const icono = (n, mas) => ({ src: `/icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', ...mas })
  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8')
  res.setHeader('Cache-Control', 'public, max-age=3600')
  res.status(200).send(JSON.stringify({
    id: '/',
    name: 'Barrio',
    short_name: 'Barrio',
    start_url: /^[0-9a-z]{8,64}$/.test(codigo) ? `/?i=${codigo}` : '/',
    scope: '/',
    display: 'standalone',
    background_color: '#1A1916',
    theme_color: '#1A1916',
    lang: 'es',
    icons: [icono(192), icono(512), icono(512, { purpose: 'maskable' })],
  }))
}
