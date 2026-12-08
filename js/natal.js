const natalFragmentKey = new URLSearchParams(location.hash.slice(1)).get('chave');
let natalSavedKey = '';
try { natalSavedKey = localStorage.getItem('natal-access') || sessionStorage.getItem('natal-access') || ''; if (natalFragmentKey) localStorage.setItem('natal-access', natalFragmentKey); } catch (_) { /* O QR continua funcionando sem armazenamento local. */ }
const natalKey = natalFragmentKey || natalSavedKey;
let natalGuest = null;
try { const saved = JSON.parse(localStorage.getItem('natal-guest')); if (saved && typeof saved.name === 'string' && saved.name.trim().length >= 2 && saved.name.length <= 60 && /^[a-f0-9-]{36}$/.test(saved.id)) natalGuest = saved; } catch (_) { /* Pergunta o nome quando não há dados salvos. */ }
// Remove a chave da barra de endereço depois de abri-la pelo convite.
history.replaceState(null, '', location.pathname + location.search);
const natalInput = document.getElementById('fotos');
const natalSend = document.getElementById('enviar');
const natalStatus = document.getElementById('status');
const natalAlbumStatus = document.getElementById('album-status');
const natalGallery = document.getElementById('galeria');
let natalNext = 0;
let natalLoading = false;
let natalSending = false;
let natalFiles = [];
const natalSeen = new Set();
async function natalApi(options = {}, offset = 0) {
  const response = await fetch(`/api/natal?offset=${offset}`, { ...options, headers: { Authorization: `Bearer ${natalKey}`, 'Content-Type': 'application/json' }, cache: 'no-store' });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Não foi possível acessar o álbum.');
  return data;
}
function natalSelection() {
  const list = document.getElementById('arquivos-selecionados');
  list.replaceChildren(); list.hidden = !natalFiles.length;
  const total = natalFiles.reduce((sum, file) => sum + file.size, 0);
  document.getElementById('selecao').textContent = natalFiles.length ? `${natalFiles.length} ${natalFiles.length === 1 ? 'arquivo escolhido' : 'arquivos escolhidos'} · ${(total / 1024 / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB` : 'Selecione suas fotos e vídeos para publicar.';
  document.getElementById('picker-title').textContent = natalFiles.length ? 'Escolher outros arquivos' : 'Adicionar fotos e vídeos';
  document.getElementById('picker-help').textContent = natalFiles.length ? 'Toque para trocar a seleção' : 'Toque aqui para escolher na sua galeria';
  for (const [index, file] of natalFiles.entries()) {
    const row = document.createElement('li');
    const info = document.createElement('div'); info.className = 'selected-file-info';
    const name = document.createElement('strong'); name.textContent = file.name;
    const size = document.createElement('span'); size.textContent = `${/^(video\/)|\.(mp4|mov|m4v|webm)$/i.test(file.type + file.name) ? 'Vídeo' : 'Foto'} · ${(file.size / 1024 / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`;
    const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'remove-file'; remove.textContent = '×'; remove.disabled = natalSending; remove.setAttribute('aria-label', `Remover ${file.name}`);
    remove.addEventListener('click', () => { natalFiles.splice(index, 1); natalSelection(); const remaining = list.querySelectorAll('button'); if (remaining.length) remaining[Math.min(index, remaining.length - 1)].focus(); else natalInput.focus(); });
    info.append(name, size); row.append(info, remove); list.append(row);
  }
  natalSend.disabled = !natalFiles.length || natalSending;
}
natalInput.addEventListener('change', () => {
  // Cancelar o seletor mantém a seleção anterior; os objetos File são enviados intactos.
  if (!natalInput.files.length) return;
  natalFiles = Array.from(natalInput.files); natalInput.value = ''; natalSelection();
});
document.getElementById('envio').addEventListener('submit', async event => {
  event.preventDefault();
  if (natalSending || !natalKey || !natalGuest || !natalFiles.length) return;
  natalSending = true;
  natalSelection(); natalSend.textContent = 'Publicando fotos e vídeos…';
  document.getElementById('envio').setAttribute('aria-busy', 'true');
  natalInput.disabled = true;
  const files = natalFiles.slice();
  const failed = [];
  let uploaded = 0;
  for (const [index, file] of files.entries()) {
    natalStatus.textContent = `Enviando ${index + 1} de ${files.length}: ${file.name}… Mantenha esta página aberta.`;
    try {
      const extensions = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', heif: 'image/heif', mp4: 'video/mp4', mov: 'video/quicktime', m4v: 'video/x-m4v', webm: 'video/webm' };
      const type = file.type || extensions[file.name.split('.').pop().toLowerCase()];
      const data = await natalApi({ method: 'POST', body: JSON.stringify({ type, size: file.size }) });
      const response = await fetch(data.url, { method: 'PUT', headers: { 'Content-Type': type }, body: file });
      if (!response.ok) throw new Error('Falha no envio.');
      uploaded++;
    } catch (error) { failed.push(`${file.name}: ${error.message}`); }
  }
  natalStatus.textContent = `${uploaded} arquivo(s) enviado(s). ${failed.length ? 'Não enviados: ' + failed.join(' • ') + ' Selecione apenas esses arquivos para tentar novamente.' : 'Obrigado por compartilhar! ❤️'}`;
  natalInput.value = '';
  natalFiles = [];
  natalInput.disabled = false;
  natalSending = false;
  natalSelection(); natalSend.textContent = 'Publicar fotos e vídeos'; document.getElementById('envio').setAttribute('aria-busy', 'false');
  await natalLoad(true);
});
async function natalLoad(reset = false) {
  if (natalLoading) return;
  natalLoading = true;
  document.getElementById('atualizar').disabled = true;
  document.getElementById('mais').disabled = true;
  natalAlbumStatus.textContent = 'Carregando fotos e vídeos…';
  try {
    const data = await natalApi({}, reset ? 0 : natalNext);
    if (reset) { natalGallery.replaceChildren(); natalSeen.clear(); }
    for (const photo of data.photos) {
      if (natalSeen.has(photo.name)) continue;
      natalSeen.add(photo.name);
      const article = document.createElement('article'); article.className = 'photo';
      const isVideo = photo.kind === 'video' || /\.(mp4|mov|m4v|webm)$/i.test(photo.name);
      const img = document.createElement(isVideo ? 'video' : 'img'); img.src = photo.url;
      if (isVideo) { img.controls = true; img.preload = 'metadata'; img.playsInline = true; img.setAttribute('aria-label', 'Vídeo compartilhado da festa'); }
      else { img.alt = 'Foto compartilhada da nossa festa de Natal'; img.loading = 'lazy'; }
      img.addEventListener('error', () => { img.remove(); label.textContent = 'Prévia indisponível neste navegador. Baixe o original para abrir o arquivo.'; });
      const info = document.createElement('div'); info.className = 'info';
      const label = document.createElement('p'); label.textContent = `Arquivo original · ${(photo.size / 1024 / 1024).toFixed(1)} MB`;
      const link = document.createElement('a'); link.className = 'download'; link.href = photo.download; link.textContent = 'Baixar original'; link.setAttribute('download', '');
      const conversation = document.createElement('details'); conversation.className = 'photo-comments';
      const summary = document.createElement('summary'); summary.textContent = 'Comentários'; conversation.append(summary);
      const thread = document.createElement('div'); conversation.append(thread);
      let initialized = false;
      conversation.addEventListener('toggle', () => { if (conversation.open && !initialized) { initialized = true; natalThread(thread, photo.name); } });
      info.append(label, link, conversation); article.append(img, info); natalGallery.append(article);
    }
    natalNext = data.next;
    document.getElementById('mais').hidden = data.next === null;
    natalAlbumStatus.textContent = natalSeen.size ? `${natalSeen.size} arquivo(s) para ver e baixar.` : 'Ainda não há publicações. Seja a primeira pessoa a compartilhar uma foto ou vídeo!';
  } catch (error) { natalAlbumStatus.textContent = error.message; }
  finally { natalLoading = false; document.getElementById('atualizar').disabled = false; document.getElementById('mais').disabled = false; }
}
document.getElementById('atualizar').addEventListener('click', () => natalLoad(true));
document.getElementById('mais').addEventListener('click', () => { if (natalNext !== null) natalLoad(); });
function natalShowGuest() {
  document.getElementById('identificacao').hidden = true;
  document.getElementById('conteudo').hidden = false;
  document.getElementById('boas-vindas').textContent = `Que bom ter você aqui, ${natalGuest.name}!`;
}
document.getElementById('identidade-form').addEventListener('submit', event => {
  event.preventDefault();
  const name = document.getElementById('nome').value.trim();
  if (name.length < 2 || name.length > 60) { document.getElementById('identidade-status').textContent = 'Informe um nome com 2 a 60 caracteres.'; return; }
  natalGuest = { name, id: natalGuest?.id || crypto.randomUUID() };
  try { localStorage.setItem('natal-guest', JSON.stringify(natalGuest)); } catch (_) { /* A pessoa ainda pode usar o álbum nesta visita. */ }
  natalShowGuest();
  natalLoad(true);
});
document.getElementById('trocar-nome').addEventListener('click', () => {
  document.getElementById('conteudo').hidden = true; document.getElementById('identificacao').hidden = false;
  document.getElementById('nome').value = natalGuest.name; document.getElementById('nome').focus();
});
document.getElementById('sair').addEventListener('click', () => {
  try { localStorage.removeItem('natal-guest'); localStorage.removeItem('natal-access'); sessionStorage.removeItem('natal-access'); } catch (_) { /* Mesmo sem armazenamento, recarregar limpa a sessão atual. */ }
  location.replace(location.pathname);
});
let natalMuralLoaded = false;
for (const tab of ['album', 'recados']) document.getElementById(`aba-${tab}`).addEventListener('click', () => {
  document.getElementById('album-view').hidden = tab !== 'album'; document.getElementById('recados-view').hidden = tab !== 'recados';
  for (const item of ['album', 'recados']) document.getElementById(`aba-${item}`).setAttribute('aria-pressed', String(tab === item));
  if (tab === 'recados' && !natalMuralLoaded) { natalMuralLoaded = true; natalThread(document.getElementById('mural'), 'mural'); }
});

async function natalCommentApi(target, options = {}, offset = 0) {
  const response = await fetch(`/api/natal-comentarios?target=${encodeURIComponent(target)}&offset=${offset}`, { ...options, headers: { Authorization: `Bearer ${natalKey}`, 'Content-Type': 'application/json' }, cache: 'no-store' });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Não foi possível acessar os comentários.');
  return data;
}
function natalThread(container, target) {
  const form = document.createElement('form'); form.className = 'comment-form';
  const input = document.createElement('textarea'); input.maxLength = 1000; input.required = true; input.rows = 3;
  input.placeholder = target === 'mural' ? 'Deixe um recado para a turma…' : 'Comente esta foto ou vídeo…';
  const label = document.createElement('label'); label.textContent = target === 'mural' ? 'Seu recado' : 'Seu comentário'; label.append(input);
  const submit = document.createElement('button'); submit.type = 'submit'; submit.textContent = 'Publicar';
  const status = document.createElement('p'); status.className = 'comment-status'; status.setAttribute('role', 'status');
  const refresh = document.createElement('button'); refresh.type = 'button'; refresh.className = 'text-button'; refresh.textContent = 'Atualizar comentários';
  const list = document.createElement('div'); list.className = 'comment-list';
  const more = document.createElement('button'); more.type = 'button'; more.className = 'secondary'; more.textContent = 'Ver comentários anteriores'; more.hidden = true;
  form.append(label, submit); container.append(form, status, refresh, list, more);
  let next = 0; let loading = false; let refreshQueued = false; const seen = new Set();
  async function load(reset = false) {
    if (loading) { if (reset) refreshQueued = true; return; }
    loading = true; refresh.disabled = true; more.disabled = true;
    status.textContent = 'Carregando comentários…';
    try {
      const result = await natalCommentApi(target, {}, reset ? 0 : next);
      if (reset) { list.replaceChildren(); seen.clear(); }
      for (const item of result.comments) {
        if (seen.has(item.id)) continue; seen.add(item.id);
        const comment = document.createElement('article'); comment.className = 'comment';
        const author = document.createElement('strong'); author.textContent = item.author;
        const date = document.createElement('time'); const parsedDate = new Date(item.createdAt);
        if (!Number.isNaN(parsedDate.getTime())) { date.dateTime = parsedDate.toISOString(); date.textContent = parsedDate.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }); }
        const text = document.createElement('p'); text.textContent = item.text;
        comment.append(author, date, text); list.append(comment);
      }
      next = result.next; more.hidden = next === null;
      status.textContent = seen.size ? '' : 'Seja a primeira pessoa a deixar um recado. ❤️';
    } catch (error) { status.textContent = error.message; }
    finally { loading = false; refresh.disabled = false; more.disabled = false; if (refreshQueued) { refreshQueued = false; await load(true); } }
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled || !natalGuest || !input.value.trim()) return;
    submit.disabled = true; input.disabled = true; status.textContent = 'Publicando…';
    try {
      await natalCommentApi(target, { method: 'POST', body: JSON.stringify({ target, author: natalGuest.name, guestId: natalGuest.id, text: input.value.trim() }) });
      input.value = ''; await load(true);
    } catch (error) { status.textContent = error.message; }
    finally { submit.disabled = false; input.disabled = false; }
  });
  refresh.addEventListener('click', () => load(true)); more.addEventListener('click', () => { if (next !== null) load(); });
  load(true);
}
if (!natalKey) {
  document.getElementById('identidade-status').textContent = 'Para compartilhar fotos e vídeos, escaneie o QR code do seu bilhete.';
  document.getElementById('identidade-form').hidden = true;
} else if (natalGuest) { natalShowGuest(); natalLoad(true); }
