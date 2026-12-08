const { createHash, timingSafeEqual } = require('crypto');

module.exports = function natalAccess(req, config) {
  const hash = createHash('sha256').update((req.headers.authorization || '').replace(/^Bearer /, '')).digest();
  const expected = Buffer.from(config.accessKeySha256, 'hex');
  // Mantém os bilhetes e links já entregues funcionando.
  if (hash.length === expected.length && timingSafeEqual(hash, expected)) return true;
  if (!config.allowNameAccess) return false;
  try {
    const name = decodeURIComponent(req.headers['x-natal-name'] || '').trim();
    const id = req.headers['x-natal-guest'] || '';
    return name.length >= 2 && name.length <= 60 && /^[a-f0-9-]{36}$/.test(id);
  } catch (_) { return false; }
};
