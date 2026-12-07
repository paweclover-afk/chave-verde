// Verificação temporária de publicação: removida depois do teste.
const { createClient } = require('@supabase/supabase-js');
const { createHash, timingSafeEqual } = require('crypto');
const config = require('../config/natal-event.json');
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const token = (req.headers.authorization || '').replace(/^Bearer /, '');
  const hash = createHash('sha256').update(token).digest();
  if (!timingSafeEqual(hash, Buffer.from(config.accessKeySha256, 'hex'))) return res.status(401).json({ error: 'Não autorizado' });
  if (req.method !== 'POST') return res.status(405).end();
  const storage = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY).storage.from('fotos-natal');
  let path;
  let uploaded = false;
  let equal = false;
  let removed = false;
  let failure;
  try {
    const bytes = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64');
    const signed = await fetch('https://chave-verde.vercel.app/api/natal', { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'image/png', size: bytes.length }) });
    const data = await signed.json();
    if (!signed.ok) throw new Error('Falha ao gerar URL: ' + signed.status);
    path = decodeURIComponent(new URL(data.url).pathname.split('/fotos-natal/')[1]);
    if (!/^festa\/\d+-[a-f0-9-]+\.png$/.test(path)) throw new Error('Caminho inesperado');
    const put = await fetch(data.url, { method: 'PUT', headers: { 'Content-Type': 'image/png' }, body: bytes });
    if (!put.ok) throw new Error('Falha no PUT: ' + put.status + ' ' + await put.text());
    uploaded = true;
    const download = await storage.createSignedUrl(path, 60, { download: 'teste.png' });
    if (download.error) throw download.error;
    const received = await fetch(download.data.signedUrl);
    if (!received.ok) throw new Error('Falha no download');
    const result = Buffer.from(await received.arrayBuffer());
    equal = bytes.equals(result);
    if (!equal) throw new Error('Os bytes baixados diferem do arquivo enviado');
  } catch (error) { failure = error.message; }
  finally {
    if (path) { const result = await storage.remove([path]); removed = !result.error; }
  }
  res.status(failure || !removed ? 500 : 200).json({ uploaded, originalBytesPreserved: equal, testFileRemoved: removed, error: failure });
};
