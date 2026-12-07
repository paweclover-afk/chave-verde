const natalFragmentKey = new URLSearchParams(location.hash.slice(1)).get('chave');
let natalSavedKey = '';
try { natalSavedKey = sessionStorage.getItem('natal-access') || ''; if (natalFragmentKey) sessionStorage.setItem('natal-access', natalFragmentKey); } catch (_) { /* O QR continua funcionando sem armazenamento local. */ }
const natalKey = natalFragmentKey || natalSavedKey;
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
const natalSeen = new Set();
async function natalApi(options = {}, offset = 0) {
  const response = await fetch(`/api/natal?offset=${offset}`, { ...options, headers: { Authorization: `Bearer ${natalKey}`, 'Content-Type': 'application/json' }, cache: 'no-store' });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Não foi possível acessar o álbum.');
  return data;
}
natalInput.addEventListener('change', () => {
  document.getElementById('selecao').textContent = `${natalInput.files.length} foto(s) selecionada(s).`;
  natalSend.disabled = !natalInput.files.length || natalSending;
});
document.getElementById('envio').addEventListener('submit', async event => {
  event.preventDefault();
  if (natalSending || !natalKey || !natalInput.files.length) return;
  natalSending = true;
  natalSend.disabled = true;
  natalInput.disabled = true;
  const files = Array.from(natalInput.files);
  const failed = [];
  let uploaded = 0;
  for (const [index, file] of files.entries()) {
    natalStatus.textContent = `Enviando ${index + 1} de ${files.length}: ${file.name}… Mantenha esta página aberta.`;
    try {
      const extensions = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', heif: 'image/heif' };
      const type = file.type || extensions[file.name.split('.').pop().toLowerCase()];
      const data = await natalApi({ method: 'POST', body: JSON.stringify({ type, size: file.size }) });
      const response = await fetch(data.url, { method: 'PUT', headers: { 'Content-Type': type }, body: file });
      if (!response.ok) throw new Error('Falha no envio.');
      uploaded++;
    } catch (error) { failed.push(`${file.name}: ${error.message}`); }
  }
  natalStatus.textContent = `${uploaded} foto(s) enviada(s). ${failed.length ? 'Não enviadas: ' + failed.join(' • ') + ' Selecione apenas essas fotos para tentar novamente.' : 'Obrigado por compartilhar! ❤️'}`;
  natalInput.value = '';
  document.getElementById('selecao').textContent = 'Você pode escolher mais fotos.';
  natalInput.disabled = false;
  natalSending = false;
  await natalLoad(true);
});
async function natalLoad(reset = false) {
  if (natalLoading) return;
  natalLoading = true;
  document.getElementById('atualizar').disabled = true;
  document.getElementById('mais').disabled = true;
  natalAlbumStatus.textContent = 'Buscando lembranças…';
  try {
    const data = await natalApi({}, reset ? 0 : natalNext);
    if (reset) { natalGallery.replaceChildren(); natalSeen.clear(); }
    for (const photo of data.photos) {
      if (natalSeen.has(photo.name)) continue;
      natalSeen.add(photo.name);
      const article = document.createElement('article'); article.className = 'photo';
      const img = document.createElement('img'); img.src = photo.url; img.alt = 'Foto compartilhada da nossa festa de Natal'; img.loading = 'lazy';
      img.addEventListener('error', () => { img.remove(); label.textContent = 'Prévia indisponível neste navegador. Baixe o original para ver a foto.'; });
      const info = document.createElement('div'); info.className = 'info';
      const label = document.createElement('p'); label.textContent = `Arquivo original · ${(photo.size / 1024 / 1024).toFixed(1)} MB`;
      const link = document.createElement('a'); link.className = 'download'; link.href = photo.download; link.textContent = 'Baixar original'; link.setAttribute('download', '');
      info.append(label, link); article.append(img, info); natalGallery.append(article);
    }
    natalNext = data.next;
    document.getElementById('mais').hidden = data.next === null;
    natalAlbumStatus.textContent = natalSeen.size ? `${natalSeen.size} foto(s) no álbum. Downloads preservam a qualidade do arquivo enviado.` : 'O álbum está esperando a primeira foto. Que tal começar?';
  } catch (error) { natalAlbumStatus.textContent = error.message; }
  finally { natalLoading = false; document.getElementById('atualizar').disabled = false; document.getElementById('mais').disabled = false; }
}
document.getElementById('atualizar').addEventListener('click', () => natalLoad(true));
document.getElementById('mais').addEventListener('click', () => { if (natalNext !== null) natalLoad(); });
if (natalKey) natalLoad(true);
else { natalAlbumStatus.textContent = 'Para entrar no álbum, escaneie o QR code do seu bilhete.'; natalInput.disabled = true; }
