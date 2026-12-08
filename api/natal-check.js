// Diagnóstico temporário protegido, removido após verificar a publicação.
const { createClient } = require('@supabase/supabase-js');
const { createHash, timingSafeEqual, randomUUID } = require('crypto');
const config = require('../config/natal-event.json');
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const token = (req.headers.authorization || '').replace(/^Bearer /, '');
  const hash = createHash('sha256').update(token).digest();
  if (!timingSafeEqual(hash, Buffer.from(config.accessKeySha256, 'hex'))) return res.status(401).json({ error: 'Não autorizado' });
  if (req.method !== 'POST') return res.status(405).end();
  const client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  const cleanup = [];
  const checks = {};
  let failure;
  async function api(endpoint, options = {}) {
    const response = await fetch('https://chave-verde.vercel.app' + endpoint, { ...options, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'HTTP ' + response.status);
    return data;
  }
  try {
    // Testa armazenamento original de vídeo usando um pequeno conteúdo MP4 de teste.
    const bytes = Buffer.from('00000018667479706d703432000000006d70343269736f6d000000086d646174', 'hex');
    const signed = await api('/api/natal', { method: 'POST', body: JSON.stringify({ type: 'video/mp4', size: bytes.length }) });
    const path = decodeURIComponent(new URL(signed.url).pathname.split('/fotos-natal/')[1]);
    if (!/^festa\/\d+-[a-f0-9-]+\.mp4$/.test(path)) throw new Error('Caminho inesperado');
    cleanup.push(['fotos-natal', path]);
    const put = await fetch(signed.url, { method: 'PUT', headers: { 'Content-Type': 'video/mp4' }, body: bytes });
    if (!put.ok) throw new Error('Upload de vídeo falhou: ' + put.status);
    const download = await client.storage.from('fotos-natal').createSignedUrl(path, 60, { download: 'teste.mp4' });
    if (download.error) throw download.error;
    const received = await fetch(download.data.signedUrl);
    checks.videoOriginal = received.ok && bytes.equals(Buffer.from(await received.arrayBuffer()));
    const mediaName = path.split('/')[1];
    const album = await api('/api/natal');
    checks.videoListed = album.photos.some(file => file.name === mediaName && file.kind === 'video');
    for (const target of ['mural', mediaName]) {
      const text = 'Verificação automática temporária ' + randomUUID();
      const result = await api('/api/natal-comentarios', { method: 'POST', body: JSON.stringify({ target, author: 'Teste automático', guestId: randomUUID(), text }) });
      const folder = target === 'mural' ? 'mural' : `registros/${target}`;
      cleanup.push(['memorias-comentarios', `${folder}/${result.comment.id}`]);
      const listed = await api('/api/natal-comentarios?target=' + encodeURIComponent(target));
      checks[target === 'mural' ? 'mural' : 'mediaComments'] = listed.comments.some(comment => comment.id === result.comment.id && comment.text === text);
    }
  } catch (error) { failure = error.message; }
  finally {
    checks.cleaned = true;
    for (const [bucket, path] of cleanup) { const result = await client.storage.from(bucket).remove([path]); if (result.error) checks.cleaned = false; }
  }
  res.status(failure || Object.values(checks).some(value => !value) ? 500 : 200).json({ checks, error: failure });
};
