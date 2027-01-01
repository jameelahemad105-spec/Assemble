const COLS = ['name','price','category','audience','description','discount_percent','on_sale','image_url','image_urls'];
const row = r => ({ ...r, on_sale: !!r.on_sale, image_urls: JSON.parse(r.image_urls || '[]') });

async function token(env) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.ADMIN_PASSWORD), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const day = String(Math.floor(Date.now() / 86400000));
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(day));
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function onRequest({ request, env }) {
  const [what, id] = new URL(request.url).pathname.split('/').slice(2);
  const method = request.method;
  if (!env.ADMIN_PASSWORD) return new Response('ADMIN_PASSWORD is not set', { status: 500 });

  if (what === 'login' && method === 'POST') {
    const { password } = await request.json();
    if (password !== env.ADMIN_PASSWORD) return new Response('Wrong password', { status: 401 });
    return Response.json({ token: await token(env) });
  }

  if (what === 'products' && method === 'GET') {
    const { results } = await env.DB.prepare('SELECT * FROM products ORDER BY created_at, id').all();
    return Response.json(results.map(row));
  }

  // Everything below is admin only
  if (request.headers.get('authorization') !== 'Bearer ' + await token(env)) return new Response('Please log in again', { status: 401 });
  if (what === 'me') return Response.json({});

  if (what === 'import' && method === 'POST') {
    const rows = await request.json();
    await env.DB.batch(rows.map(r => env.DB.prepare('INSERT OR IGNORE INTO products ' + r)));
    return Response.json({});
  }

  if (what === 'upload' && method === 'POST') {
    const name = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.jpg`;
    await env.PHOTOS.put(name, await request.arrayBuffer());
    return Response.json({ url: '/img/' + name });
  }

  if (what === 'products') {
    if (method === 'DELETE') {
      await env.DB.prepare('DELETE FROM products WHERE id=?').bind(id).run();
    } else {
      const body = await request.json();
      const cols = COLS.filter(c => c in body);
      const vals = cols.map(c => c === 'image_urls' ? JSON.stringify(body[c]) : c === 'on_sale' ? Number(body[c]) : body[c]);
      const sql = method === 'PUT'
        ? `UPDATE products SET ${cols.map(c => c + '=?').join(',')} WHERE id=?`
        : `INSERT INTO products (${cols}) VALUES (${cols.map(() => '?')})`;
      await env.DB.prepare(sql).bind(...vals, ...(method === 'PUT' ? [id] : [])).run();
    }
    return Response.json({});
  }
  return new Response('Not found', { status: 404 });
}
