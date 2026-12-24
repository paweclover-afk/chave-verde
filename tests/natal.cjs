const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const root = path.resolve(__dirname, '..');
const { JSDOM } = require(path.resolve(root, '../tmp/natal-test/node_modules/jsdom'));
const key = 'test-guest-access-key-123456789012345';
const config = { accessKeySha256: crypto.createHash('sha256').update(key).digest('hex'), allowNameAccess: true };
const objects = new Map();
let bucketUpdates = 0;
let bucketExists = false;
const mediaName = '1796680000000-11111111-1111-4111-8111-111111111111.jpg';
const storage = {
  async upload(name, bytes) { objects.set(name, Buffer.from(bytes)); return {}; },
  async download(name) { return { data: { text: async () => objects.get(name).toString() } }; },
  async list(folder, { limit, offset }) {
    const data = [...objects.keys()].filter(name => name.startsWith(folder + '/')).sort().reverse().slice(offset, offset + limit).map(name => ({ id: name, name: name.slice(folder.length + 1) }));
    return { data };
  },
  async createSignedUploadUrl(name) { return { data: { signedUrl: 'https://storage.test/' + name } }; }
};
const client = { storage: {
  from: () => storage,
  async getBucket(name) { return name === 'memorias-comentarios' && !bucketExists ? { error: { statusCode: '404', message: 'Bucket not found' } } : { data: { public: false, allowed_mime_types: ['image/jpeg'] } }; },
  async createBucket(name, opts) { assert.equal(opts.public, false); bucketExists = true; return {}; },
  async updateBucket(name, opts) { assert.equal(opts.public, false); assert.ok(opts.allowedMimeTypes.includes('video/mp4')); bucketUpdates++; return {}; }
} };
function handler(file) {
  const context = { module: { exports: {} }, Buffer, console, process: { env: { SUPABASE_URL: 'https://test', SUPABASE_SERVICE_ROLE_KEY: 'test-server-key' } }, require(name) { return name === 'crypto' ? crypto : name.includes('natal-access') ? require('../lib/natal-access.cjs') : name.includes('natal-event') ? config : { createClient: () => client }; } };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'api', file), 'utf8'), context);
  return context.module.exports;
}
const social = handler('natal-comentarios.js');
const media = handler('natal.js');
async function request(fn, method, body, query = {}, token = key) {
  const res = { setHeader() {}, status(code) { this.code = code; return this; }, json(data) { this.data = data; return this; } };
  await fn({ method, body, query, headers: { authorization: 'Bearer ' + token } }, res);
  return res;
}
const tick = () => new Promise(resolve => setImmediate(resolve));
async function settle() { for (let i = 0; i < 6; i++) await tick(); }
async function uiTests() {
  const threads = new Map([[mediaName, [{ id: 'existing', author: 'Vitinho', text: 'Comentário já publicado', createdAt: new Date().toISOString() }]]]);
  let uploaded;
  const postBodies = [];
  function page(saved, direct = false) {
    const dom = new JSDOM(fs.readFileSync(path.join(root, 'natal.html'), 'utf8'), { url: 'https://album.test/memorias' + (saved || direct ? '' : '#chave=' + key), runScripts: 'outside-only' });
    const w = dom.window;
    if (saved) for (const [k,v] of Object.entries(saved)) w.localStorage.setItem(k,v);
    w.fetch = async (url, opts = {}) => {
      if (url === 'https://storage.test/upload') { uploaded = opts.body; return { ok: true }; }
      if (url.startsWith('/api/natal-comentarios')) {
        const target = new URL(url, 'https://album.test').searchParams.get('target');
        const list = threads.get(target) || [];
        if (opts.method === 'POST') { const body = JSON.parse(opts.body); postBodies.push(body); const comment = { id: crypto.randomUUID(), author: body.author, text: body.text, createdAt: new Date().toISOString() }; threads.set(target, [comment, ...list]); return { ok: true, json: async () => ({ comment }) }; }
        return { ok: true, json: async () => ({ comments: list, next: null }) };
      }
      if (opts.method === 'POST') { const body = JSON.parse(opts.body); assert.equal(body.type, 'video/mp4'); return { ok: true, json: async () => ({ url: 'https://storage.test/upload' }) }; }
      return { ok: true, json: async () => ({ photos: [{ name: mediaName, size: 12, kind: 'image', url: 'https://storage.test/photo', download: 'https://storage.test/original' }, { name: mediaName.replace('.jpg', '.mp4'), size: 25, kind: 'video', url: 'https://storage.test/video', download: 'https://storage.test/original-video' }], next: null }) };
    };
    w.eval(fs.readFileSync(path.join(root, 'js/natal.js'), 'utf8'));
    return dom;
  }
  const dom = page(); const w = dom.window; const d = w.document;
  assert.equal(d.getElementById('conteudo').hidden, true);
  d.getElementById('nome').value = 'Cíntia';
  d.getElementById('identidade-form').dispatchEvent(new w.Event('submit', { cancelable: true })); await settle();
  assert.equal(d.getElementById('conteudo').hidden, false);
  assert.ok(d.getElementById('boas-vindas').textContent.includes('Cíntia'));
  assert.equal(JSON.parse(w.localStorage.getItem('natal-guest')).name, 'Cíntia');
  assert.equal(w.localStorage.getItem('natal-access'), key);
  assert.equal(w.location.hash, '');
  assert.equal(d.querySelectorAll('video').length, 1);
  assert.equal(d.querySelector('video').controls, true);
  assert.equal(d.querySelector('video').preload, 'metadata');
  const comments = d.querySelector('.photo-comments');
  assert.equal(d.querySelector('details'), null);
  assert.equal(comments.querySelector('.comment p').textContent, 'Comentário já publicado');
  assert.equal(comments.querySelector('h3').textContent, 'Comentários');
  const form = comments.querySelector('form'); form.querySelector('textarea').value = '<img src=x onerror=alert(1)> Feliz Natal!';
  form.dispatchEvent(new w.Event('submit', { cancelable: true })); await settle();
  assert.ok(comments.querySelector('.comment p').textContent.startsWith('<img'));
  assert.equal(comments.querySelectorAll('.comment img').length, 0);
  d.getElementById('aba-recados').click(); await settle();
  assert.equal(d.getElementById('recados-view').hidden, false);
  assert.equal(d.getElementById('album-view').hidden, true);
  const mural = d.querySelector('#mural form'); mural.querySelector('textarea').value = 'Que noite boa!';
  mural.dispatchEvent(new w.Event('submit', { cancelable: true })); await settle();
  assert.equal(d.querySelector('#mural .comment p').textContent, 'Que noite boa!');
  assert.equal(postBodies[0].target, mediaName); assert.equal(postBodies[1].target, 'mural');
  d.getElementById('trocar-nome').click(); d.getElementById('nome').value = 'Karina'; d.getElementById('identidade-form').dispatchEvent(new w.Event('submit', { cancelable: true })); await settle();
  assert.equal(JSON.parse(w.localStorage.getItem('natal-guest')).name, 'Karina');
  const original = { name: 'festa.mp4', type: 'video/mp4', size: 25 };
  Object.defineProperty(d.getElementById('fotos'), 'files', { value: [original] });
  d.getElementById('fotos').dispatchEvent(new w.Event('change'));
  assert.equal(d.querySelectorAll('#arquivos-selecionados li').length, 1);
  assert.ok(d.getElementById('selecao').textContent.includes('1 arquivo escolhido'));
  assert.equal(d.querySelector('#arquivos-selecionados strong').textContent, 'festa.mp4');
  d.querySelector('#arquivos-selecionados button').click();
  assert.equal(d.getElementById('enviar').disabled, true);
  assert.equal(d.getElementById('arquivos-selecionados').hidden, true);
  d.getElementById('fotos').dispatchEvent(new w.Event('change'));
  d.getElementById('envio').dispatchEvent(new w.Event('submit', { cancelable: true })); await settle();
  assert.strictEqual(uploaded, original);
  assert.equal(d.getElementById('arquivos-selecionados').hidden, true);
  const saved = Object.fromEntries(Object.keys(w.localStorage).map(k => [k, w.localStorage.getItem(k)]));
  const reopened = page(saved); await settle();
  assert.equal(reopened.window.document.getElementById('identificacao').hidden, true);
  assert.ok(reopened.window.document.getElementById('boas-vindas').textContent.includes('Karina'));
  assert.ok(!d.body.textContent.includes('Envie os arquivos originais, sem compressão.'));
  const direct = page(null, true); const directDoc = direct.window.document;
  assert.equal(directDoc.getElementById('identidade-form').hidden, false);
  assert.equal(directDoc.getElementById('conteudo').hidden, true);
  directDoc.getElementById('nome').value = 'Cíntia';
  directDoc.getElementById('identidade-form').dispatchEvent(new direct.window.Event('submit', { cancelable: true })); await settle();
  assert.equal(directDoc.getElementById('conteudo').hidden, false);
  assert.equal(directDoc.querySelectorAll('.photo').length, 2);
  const headers = direct.window.eval('natalRequestHeaders()');
  assert.equal(headers['X-Natal-Name'], encodeURIComponent('Cíntia'));
  assert.equal(headers.Authorization, undefined);
  dom.window.close(); reopened.window.close(); direct.window.close();
}
(async () => {
  assert.equal((await request(social, 'GET', null, { target: 'mural' }, 'wrong')).code, 401);
  assert.equal((await request(social, 'GET', null, { target: '../secret' })).code, 400);
  const body = { target: 'mural', author: 'Nare', text: '¡Feliz Navidad!', guestId: crypto.randomUUID() };
  for (const change of [{ author: '' }, { text: 'x'.repeat(1001) }, { guestId: 'bad' }]) assert.equal((await request(social, 'POST', { ...body, ...change })).code, 400);
  const posts = await Promise.all([request(social, 'POST', body), request(social, 'POST', { ...body, text: 'Outro recado' })]);
  assert.ok(posts.every(res => res.code === 201)); assert.equal(objects.size, 2);
  assert.equal((await request(social, 'GET', null, { target: 'mural' })).data.comments.length, 2);
  assert.equal((await request(social, 'GET', null, { target: mediaName })).data.comments.length, 0);
  assert.equal((await request(social, 'POST', { ...body, target: mediaName })).code, 201);
  assert.equal((await request(social, 'GET', null, { target: mediaName })).data.comments.length, 1);
  for (const type of ['video/mp4','video/quicktime','video/webm','video/x-m4v']) assert.equal((await request(media, 'POST', { type, size: 52428800 })).code, 200);
  assert.ok(bucketUpdates > 0);
  assert.equal((await request(media, 'POST', { type: 'video/mp4', size: 52428801 })).code, 400);
  assert.equal((await request(media, 'POST', { type: 'image/svg+xml', size: 10 })).code, 400);
  const access = require('../lib/natal-access.cjs');
  assert.equal(access({ headers: { 'x-natal-name': encodeURIComponent('Cíntia'), 'x-natal-guest': crypto.randomUUID() } }, config), true);
  assert.equal(access({ headers: {} }, config), false);
  assert.equal(access({ headers: { 'x-natal-name': '%ZZ', 'x-natal-guest': crypto.randomUUID() } }, config), false);
  assert.equal(access({ headers: { 'x-natal-name': 'Visitante', 'x-natal-guest': crypto.randomUUID() } }, { ...config, allowNameAccess: false }), false);
  await uiTests();
  console.log('OK: identificação persistente, nome, XSS, comentários por registro, mural, abas, vídeo original, tamanho e autorização.');
})().catch(error => { console.error(error); process.exitCode = 1; });
