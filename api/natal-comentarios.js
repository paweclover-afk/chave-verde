const { createClient } = require('@supabase/supabase-js');
const { timingSafeEqual, randomUUID, createHash } = require('crypto');
const config = require('../config/natal-event.json');
const BUCKET = 'memorias-comentarios';
const MEDIA = /^\d{13}-[a-f0-9-]{36}\.(jpg|png|webp|heic|heif|mp4|mov|m4v|webm)$/;
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  if (!['GET', 'POST'].includes(req.method)) { res.setHeader('Allow', 'GET, POST'); return res.status(405).json({ error: 'Método não permitido.' }); }
  const hash = createHash('sha256').update((req.headers.authorization || '').replace(/^Bearer /, '')).digest();
  const expected = Buffer.from(config.accessKeySha256, 'hex');
  if (hash.length !== expected.length || !timingSafeEqual(hash, expected)) return res.status(401).json({ error: 'Abra as memórias pelo QR code do seu bilhete.' });
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return res.status(503).json({ error: 'Os comentários ainda não estão disponíveis.' });
  const target = req.method === 'POST' ? req.body?.target : req.query?.target;
  if (typeof target !== 'string' || (target !== 'mural' && !MEDIA.test(target))) return res.status(400).json({ error: 'Conversa inválida.' });
  const offset = Number(req.query?.offset || 0);
  if (!Number.isSafeInteger(offset) || offset < 0 || offset > 100000) return res.status(400).json({ error: 'Página inválida.' });
  const body = req.body || {};
  const author = typeof body.author === 'string' ? body.author.trim() : '';
  const text = typeof body.text === 'string' ? body.text.trim() : '';
  const guestId = body.guestId;
  if (req.method === 'POST' && (author.length < 2 || author.length > 60 || !text || text.length > 1000 || typeof guestId !== 'string' || !/^[a-f0-9-]{36}$/.test(guestId))) return res.status(400).json({ error: 'Informe seu nome e escreva um comentário de até 1.000 caracteres.' });
  const client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const storage = client.storage.from(BUCKET);
  const folder = target === 'mural' ? 'mural' : `registros/${target}`;
  try {
    const bucket = await client.storage.getBucket(BUCKET);
    if (bucket.error) {
      if (!['400', '404'].includes(String(bucket.error.statusCode)) || !/not found/i.test(bucket.error.message)) throw bucket.error;
      const result = await client.storage.createBucket(BUCKET, { public: false, fileSizeLimit: 16384, allowedMimeTypes: ['application/json'] });
      if (result.error && !/already exists|duplicate/i.test(result.error.message)) throw result.error;
    } else if (bucket.data.public) throw new Error('O armazenamento dos comentários deve ser privado.');
    if (req.method === 'POST') {
      // Um objeto por comentário evita que publicações simultâneas se sobrescrevam.
      const id = `${Date.now()}-${randomUUID()}.json`;
      const comment = { id, author, text, guestId, createdAt: new Date().toISOString() };
      const result = await storage.upload(`${folder}/${id}`, Buffer.from(JSON.stringify(comment)), { contentType: 'application/json', upsert: false });
      if (result.error) throw result.error;
      return res.status(201).json({ comment });
    }
    const result = await storage.list(folder, { limit: 20, offset, sortBy: { column: 'name', order: 'desc' } });
    if (result.error) throw result.error;
    const comments = await Promise.all(result.data.filter(file => file.id && /^\d{13}-[a-f0-9-]{36}\.json$/.test(file.name)).map(async file => {
      const download = await storage.download(`${folder}/${file.name}`);
      if (download.error) throw download.error;
      const data = JSON.parse(await download.data.text());
      return { id: file.name, author: String(data.author || '').slice(0, 60), text: String(data.text || '').slice(0, 1000), createdAt: data.createdAt };
    }));
    return res.status(200).json({ comments, next: result.data.length === 20 ? offset + 20 : null });
  } catch (error) {
    console.error('Comentários Natal:', error.message);
    return res.status(500).json({ error: 'Não foi possível acessar os recados. Tente novamente.' });
  }
};
