// Cloudflare Worker for the family tree: member codes + suggestions waiting for approval.
// Needs: a KV namespace bound as FAMILY, and a secret named ADMIN_KEY.
// Optional: a variable ALLOWED_ORIGIN, e.g. https://yourname.github.io

const FIELDS = { id: 60, name: 120, gender: 1, born: 20, died: 20, place: 160, notes: 2000, father: 60, mother: 60, spouse: 60 };

function clean(p) {
  const o = {};
  for (const k in FIELDS) o[k] = String((p && p[k]) || '').trim().slice(0, FIELDS[k]);
  if (o.gender !== 'M' && o.gender !== 'F') o.gender = 'M';
  return o;
}

function newCode() {
  const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const b = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(b, (x) => A[x % A.length]).join('');
}

export default {
  async fetch(req, env) {
    const cors = {
      'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '*',
      'Access-Control-Allow-Headers': 'Content-Type,X-Admin-Key,X-Member-Code',
      'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
    };
    const out = (o, s = 200) =>
      new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', ...cors } });
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

    try {
      const path = new URL(req.url).pathname.replace(/\/+$/, '');
      const m = req.method;
      const admin = !!env.ADMIN_KEY && req.headers.get('X-Admin-Key') === env.ADMIN_KEY;
      const code = (req.headers.get('X-Member-Code') || '').trim().toUpperCase();
      const member = code ? await env.FAMILY.get('code:' + code) : null;

      const listSug = async () => {
        const l = await env.FAMILY.list({ prefix: 'sug:' });
        const all = await Promise.all(l.keys.map(async (k) => JSON.parse((await env.FAMILY.get(k.name)) || 'null')));
        return all.filter(Boolean).sort((a, b) => a.at - b.at);
      };

      if (m === 'POST' && path === '/verify') {
        return member ? out({ name: member }) : out({ error: 'That code is not valid.' }, 401);
      }

      if (m === 'POST' && path === '/suggest') {
        if (!member) return out({ error: 'Please sign in with your member code.' }, 401);
        const body = await req.json();
        const person = clean(body.person);
        if (!person.id || !person.name) return out({ error: 'A name is required.' }, 400);
        const mine = (await listSug()).filter((s) => s.code === code);
        if (mine.length >= 50) return out({ error: 'You have too many suggestions waiting. Please wait for the admin.' }, 429);
        const id = crypto.randomUUID();
        const s = { id, code, by: member, at: Date.now(), kind: body.kind === 'edit' ? 'edit' : 'add', person };
        await env.FAMILY.put('sug:' + id, JSON.stringify(s));
        return out({ ok: true });
      }

      if (m === 'GET' && path === '/mine') {
        if (!member) return out({ error: 'Please sign in with your member code.' }, 401);
        const l = (await listSug()).filter((s) => s.code === code).map(({ code: _c, ...r }) => r);
        return out(l);
      }

      if (m === 'GET' && path === '/suggestions') {
        if (!admin) return out({ error: 'Admin only.' }, 403);
        return out((await listSug()).map(({ code: _c, ...r }) => r));
      }

      if (m === 'DELETE' && path.startsWith('/suggestions/')) {
        const id = path.split('/')[2];
        const s = JSON.parse((await env.FAMILY.get('sug:' + id)) || 'null');
        if (!s) return out({ ok: true });
        if (!admin && !(member && s.code === code)) return out({ error: 'Not allowed.' }, 403);
        await env.FAMILY.delete('sug:' + id);
        return out({ ok: true });
      }

      if (path === '/codes') {
        if (!admin) return out({ error: 'Admin only.' }, 403);
        if (m === 'GET') {
          const l = await env.FAMILY.list({ prefix: 'code:' });
          const r = await Promise.all(l.keys.map(async (k) => ({ code: k.name.slice(5), name: await env.FAMILY.get(k.name) })));
          return out(r);
        }
        if (m === 'POST') {
          const name = String((await req.json()).name || '').trim().slice(0, 80);
          if (!name) return out({ error: 'Enter a name.' }, 400);
          const c = newCode();
          await env.FAMILY.put('code:' + c, name);
          return out({ code: c, name });
        }
      }

      if (m === 'DELETE' && path.startsWith('/codes/')) {
        if (!admin) return out({ error: 'Admin only.' }, 403);
        await env.FAMILY.delete('code:' + path.split('/')[2].toUpperCase());
        return out({ ok: true });
      }

      return out({ error: 'Not found.' }, 404);
    } catch (e) {
      return out({ error: 'Something went wrong.' }, 500);
    }
  },
};
