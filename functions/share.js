const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const p = await env.DB.prepare('SELECT * FROM products WHERE id=?').bind(url.searchParams.get('id')).first();
  if (!p) return new Response('Product not found', { status: 404 });
  const images = JSON.parse(p.image_urls || '[]');
  const image = new URL(images[Number(url.searchParams.get('photo')) || 0] || p.image_url, url).href;
  return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(p.name)}</title>
<meta property="og:title" content="${esc(p.name)} - Rs ${esc(p.price)}"><meta property="og:description" content="${esc(p.description)}"><meta property="og:image" content="${esc(image)}">
<body style="font-family:sans-serif;text-align:center;padding:16px"><img src="${esc(image)}" style="max-width:100%"><h2>${esc(p.name)}</h2><p>Rs ${esc(p.price)}</p><p>${esc(p.description)}</p><a href="/">Visit shop</a>`, { headers: { 'Content-Type': 'text/html;charset=utf-8' } });
}
