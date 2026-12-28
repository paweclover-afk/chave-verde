// Temporary endpoint for the owner's explicitly requested event-content deletion.
const { createClient } = require('@supabase/supabase-js');
const { createHash, timingSafeEqual } = require('crypto');
const expectedHash = '9d799bdac6205eef2fd6947a572c4c94c2923a9350734d1041093a59e7c62f34';
const BUCKETS = ['fotos-natal', 'memorias-comentarios'];
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).end(); }
  const hash = createHash('sha256').update((req.headers.authorization || '').replace(/^Bearer /, '')).digest();
  const expected = Buffer.from(expectedHash, 'hex');
  if (hash.length !== expected.length || !timingSafeEqual(hash, expected)) return res.status(401).json({ error: 'Unauthorized' });
  if (req.body?.action !== 'delete-christmas-content') return res.status(400).json({ error: 'Invalid action' });
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return res.status(503).json({ error: 'Storage configuration unavailable' });
  const storage = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } }).storage;
  const deleted = [];
  try {
    for (const bucket of BUCKETS) {
      const current = await storage.getBucket(bucket);
      if (current.error) {
        if (/not found/i.test(current.error.message)) { deleted.push({ bucket, absent: true }); continue; }
        throw current.error;
      }
      const empty = await storage.emptyBucket(bucket);
      if (empty.error) throw empty.error;
      const removed = await storage.deleteBucket(bucket);
      if (removed.error) throw removed.error;
      const verify = await storage.getBucket(bucket);
      if (!verify.error || !/not found/i.test(verify.error.message)) throw new Error('Deletion could not be verified: ' + bucket);
      deleted.push({ bucket, deleted: true });
    }
    return res.status(200).json({ deleted });
  } catch (error) {
    console.error('Event content cleanup:', error.message);
    return res.status(500).json({ error: error.message, deleted });
  }
};
