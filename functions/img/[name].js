export async function onRequestGet({ params, env }) {
  const file = await env.PHOTOS.get(params.name, 'stream');
  if (!file) return new Response('Not found', { status: 404 });
  return new Response(file, { headers: { 'Content-Type': params.name.endsWith('.png') ? 'image/png' : params.name.endsWith('.webp') ? 'image/webp' : 'image/jpeg', 'Cache-Control': 'public, max-age=31536000' } });
}
