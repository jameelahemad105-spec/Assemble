// Small replacement for the Supabase client, backed by Cloudflare
const api = async (path, method = 'GET', body) => {
  const res = await fetch('/api/' + path, { method, body, headers: { Authorization: 'Bearer ' + localStorage.getItem('adminToken') } });
  return res.ok ? { data: await res.json(), error: null } : { data: null, error: { message: await res.text() } };
};
const db = {
  auth: {
    async signInWithPassword({ password }) {
      const r = await api('login', 'POST', JSON.stringify({ password }));
      if (r.data) localStorage.setItem('adminToken', r.data.token);
      return r;
    },
    async getUser() { const r = await api('me'); return { data: { user: r.error ? null : { id: 'admin' } } }; },
    async signOut() { localStorage.removeItem('adminToken'); }
  },
  from: () => ({
    select: () => ({
      order: async () => { const r = await api('products'); r.data?.reverse(); return r; },
      eq: (_, id) => ({ single: async () => { const r = await api('products'); return { ...r, data: r.data?.find(p => String(p.id) === String(id)) }; } })
    }),
    insert: p => api('products', 'POST', JSON.stringify(p)),
    update: p => ({ eq: (_, id) => api('products/' + id, 'PUT', JSON.stringify(p)) }),
    delete: () => ({ eq: (_, id) => api('products/' + id, 'DELETE') })
  })
};
