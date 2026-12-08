const { createClient } = require('@supabase/supabase-js');
const { timingSafeEqual, randomUUID, createHash } = require('crypto');
const natalEvent = require('../config/natal-event.json');
const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic', 'image/heif': 'heif', 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov', 'video/x-m4v': 'm4v' };
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (!['GET', 'POST'].includes(req.method)) { res.setHeader('Allow', 'GET, POST'); return res.status(405).json({ error: 'Método não permitido.' }); }
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return res.status(503).json({ error: 'O álbum ainda precisa ser configurado pelo anfitrião.' });
  const supplied = createHash('sha256').update((req.headers.authorization || '').replace(/^Bearer /, '')).digest();
  const secret = Buffer.from(natalEvent.accessKeySha256, 'hex');
  if (supplied.length !== secret.length || !timingSafeEqual(supplied, secret)) return res.status(401).json({ error: 'Abra o álbum pelo QR code do seu bilhete.' });
  const client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const storage = client.storage.from('fotos-natal');
  try {
    // O primeiro acesso autorizado prepara apenas o bucket dedicado da festa.
    const bucket = await client.storage.getBucket('fotos-natal');
    if (bucket.error) {
      if (!['404', '400'].includes(String(bucket.error.statusCode)) || !/not found/i.test(bucket.error.message)) throw bucket.error;
      const created = await client.storage.createBucket('fotos-natal', { public: false, fileSizeLimit: 52428800, allowedMimeTypes: Object.keys(TYPES) });
      if (created.error && !['409', 'Duplicate'].includes(String(created.error.statusCode)) && !/already exists/i.test(created.error.message)) throw created.error;
    } else if (bucket.data.public) {
      throw new Error('O bucket do álbum precisa ser privado.');
    } else if (!Object.keys(TYPES).every(type => (bucket.data.allowed_mime_types || []).includes(type))) {
      const updated = await client.storage.updateBucket('fotos-natal', { public: false, fileSizeLimit: 52428800, allowedMimeTypes: Object.keys(TYPES) });
      if (updated.error) throw updated.error;
    }
    if (req.method === 'POST') {
      const { type, size } = req.body || {};
      if (!Object.hasOwn(TYPES, type) || !Number.isSafeInteger(size) || size <= 0 || size > 50 * 1024 * 1024) return res.status(400).json({ error: 'Escolha uma foto ou vídeo compatível de até 50 MB. Vídeos: MP4, MOV, M4V ou WebM.' });
      const path = `festa/${Date.now()}-${randomUUID()}.${TYPES[type]}`;
      const { data, error } = await storage.createSignedUploadUrl(path);
      if (error) throw error;
      return res.status(200).json({ url: data.signedUrl });
    }
    const offset = Number(req.query?.offset || 0);
    if (!Number.isSafeInteger(offset) || offset < 0 || offset > 100000) return res.status(400).json({ error: 'Página inválida.' });
    const { data, error } = await storage.list('festa', { limit: 30, offset, sortBy: { column: 'name', order: 'desc' } });
    if (error) throw error;
    const photos = await Promise.all(data.filter(file => file.id).map(async file => {
      const path = `festa/${file.name}`;
      const [preview, download] = await Promise.all([storage.createSignedUrl(path, 3600), storage.createSignedUrl(path, 3600, { download: `Natal-${file.name}` })]);
      if (preview.error || download.error) throw preview.error || download.error;
      return { name: file.name, size: file.metadata?.size || 0, kind: /\.(mp4|mov|m4v|webm)$/i.test(file.name) ? 'video' : 'image', url: preview.data.signedUrl, download: download.data.signedUrl };
    }));
    return res.status(200).json({ photos, next: data.length === 30 ? offset + 30 : null });
  } catch (error) {
    console.error('Álbum Natal:', error.message);
    return res.status(500).json({ error: 'Não foi possível acessar as fotos. Tente novamente em instantes.' });
  }
};
