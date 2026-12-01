'use strict';
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const COR = { estavel: 'ok', atencao: 'at', prioridade: 'pr' };
const NOME = { estavel: 'ESTÁVEL', atencao: 'ATENÇÃO', prioridade: 'PRIORIDADE' };
const SIT = { recebida: 'Recebida', em_analise: 'Em análise', encaminhada: 'Equipe acionada', resolvida: 'Resolvida', descartada: 'Descartada' };
const TELAS = ['Início', 'Entrar', 'Mapa preventivo', 'Detalhe do local', 'Pulso do Recife', 'Comunicar problema', 'Quero evitar', 'Visão geral (servidor)'];
const S = { token: localStorage.getItem('vr_token') || sessionStorage.getItem('vr_token'), user: JSON.parse(localStorage.getItem('vr_user') || sessionStorage.getItem('vr_user') || 'null'), cur: null, all: [], loc: [], cats: [], perfis: [], cat: 'iluminacao', perfil: 'sozinho', pos: null, foto: null, ord: null, reg: false, role: 'cidadao', modo: 'foot', sel: null, watch: null, follow: false, manual: false, escolhendo: false, rp: null, planNome: null };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hh = (h) => String(h).padStart(2, '0') + 'h';
const faixa = (a) => (a.inicio === a.fim ? 'Por volta das ' + hh(a.inicio) : `Entre ${hh(a.inicio)} e ${hh(a.fim)}`);
const hoje = () => new Date().toLocaleDateString('en-CA');
const ago = (iso) => { const m = Math.max(0, Math.round((Date.now() - new Date(iso)) / 60000)); return m < 1 ? 'Agora' : m < 60 ? `Há ${m} min` : m < 1440 ? `Há ${Math.round(m / 60)} h` : `Há ${Math.round(m / 1440)} d`; };
const dataLonga = () => new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase();

function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 3200); }
async function api(path, { method = 'GET', body } = {}) {
  const h = { 'Content-Type': 'application/json' };
  if (S.token) h.Authorization = 'Bearer ' + S.token;
  let r;
  try { r = await fetch('/api' + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined }); }
  catch { throw new Error('Não foi possível conectar à API. O servidor está rodando?'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { if (r.status === 401 && S.token) sair(false); throw new Error(d.erro || 'Erro ao falar com o servidor'); }
  return d;
}
function sessao(token, user, lembrar = true) {
  S.token = token; S.user = user;
  ['vr_token', 'vr_user'].forEach((k) => { localStorage.removeItem(k); sessionStorage.removeItem(k); });
  if (token) { const st = lembrar ? localStorage : sessionStorage; st.setItem('vr_token', token); st.setItem('vr_user', JSON.stringify(user)); }
  side();
}
function sair(ir = true) { sessao(null, null); if (ir) go('s2'); }
const falha = (e) => toast(e.message || 'Algo deu errado');

/* ---------- navegação ---------- */
const CARGA = { s3: loadHome, s4: loadDetail, s5: loadPulso, s6: loadReport, s7: loadPlan, s8: loadPanel };
async function go(id) {
  if (id === 's8' && S.user?.perfil !== 'servidor') { toast('Entre como servidor público para acessar o painel.'); S.role = 'servidor'; abaLogin(); id = 's2'; }
  if (id !== 's3') { pararTempoReal(); pararGPS(); }
  $$('.scr').forEach((e) => e.classList.remove('on'));
  $('#' + id).classList.add('on'); scrollTo(0, 0);
  $$('#fm button').forEach((b, i) => b.classList.toggle('cur', 's' + (i + 1) === id));
  $('#fm').classList.remove('on');
  try { await CARGA[id]?.(); } catch (e) { falha(e); }
}
document.addEventListener('click', (e) => {
  const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); go(g.dataset.go); }
  if (e.target.closest('.usr')) sair();
});

/* menu flutuante arrastável */
$('#fm').innerHTML = TELAS.map((n, i) => `<button data-go="s${i + 1}">${i + 1}. ${n}</button>`).join('');
const fl = $('#fl'), fb = fl.firstElementChild; let drag = null, moved = false;
fb.addEventListener('pointerdown', (e) => { const r = fl.getBoundingClientRect(); drag = { x: e.clientX - r.left, y: e.clientY - r.top }; moved = false; fb.setPointerCapture(e.pointerId); });
fb.addEventListener('pointermove', (e) => { if (!drag) return; moved = true; fl.style.left = Math.max(0, Math.min(innerWidth - 130, e.clientX - drag.x)) + 'px'; fl.style.top = Math.max(0, Math.min(innerHeight - 50, e.clientY - drag.y)) + 'px'; fl.style.right = 'auto'; });
fb.addEventListener('pointerup', () => { drag = null; if (moved) return; const m = $('#fm'), r = fl.getBoundingClientRect(); m.classList.toggle('on'); m.style.right = r.left > innerWidth / 2 ? '0' : 'auto'; m.style.left = r.left > innerWidth / 2 ? 'auto' : '0'; m.style.top = r.top > innerHeight / 2 ? 'auto' : '56px'; m.style.bottom = r.top > innerHeight / 2 ? '56px' : 'auto'; });

/* ---------- barra lateral ---------- */
function side() {
  const u = S.user || { nome: 'Visitante', perfil: 'visitante' };
  const ini = u.nome.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  const papel = u.perfil === 'servidor' ? `${u.cargo || 'Servidor'}${u.orgao ? ' • ' + u.orgao : ''}` : u.perfil === 'cidadao' ? 'Cidadão' : 'Visitante';
  $$('[data-side]').forEach((n) => {
    const srv = n.dataset.side === 's', id = n.closest('.scr').id;
    const it = srv ? [['Visão geral', 's8', '⌂'], ['Mapa estratégico', 's8', '▦'], ['Análise de dados', 's8', '▥'], ['Áreas prioritárias', 's8', '△'], ['Relatórios', 's8', '▤']]
      : [['Início', 's3', '⌂'], ['Mapa preventivo', 's3', '▦'], ['Quero evitar', 's7', '✦'], ['Comunicar problema', 's6', '＋']];
    const on = srv ? 0 : { s3: 0, s4: 1, s5: 1, s7: 2, s6: 3 }[id];
    n.innerHTML = `<div class="logo"><i>🛡</i>Vigia Recife</div><small>${srv ? 'GESTÃO MUNICIPAL' : 'EXPLORAR'}</small>`
      + it.map((x, i) => `<button class="nv ${i === on ? 'on' : ''}" data-go="${x[1]}" ${srv && i ? `data-t="${x[0]}"` : ''}>${x[2]} ${x[0]}</button>`).join('')
      + `<div class="sp"></div><div class="usr" title="Sair"><div class="av">${esc(ini)}</div><div><b>${esc(u.nome)}</b><span>${esc(papel)}</span></div></div>`
      + `<button class="alt" data-go="${srv ? 's3' : 's8'}">${srv ? 'Acessar como cidadão' : 'Área do servidor'}</button>`;
  });
  $$('[data-t]').forEach((b) => b.addEventListener('click', () => toast(b.dataset.t + ': disponível na próxima etapa (AV2)')));
}

/* ---------- mapa (Leaflet + OpenStreetMap) ---------- */
const REC = { lat: -8.0578, lng: -34.8829 };            // centro do Recife
const BOX = { w: -35.06, n: -7.90, e: -34.80, s: -8.20 }; // limites da busca (Recife e entorno)
const PERF = { foot: ['routed-foot', 'A pé', '🚶'], bike: ['routed-bike', 'Bicicleta', '🚲'], car: ['routed-car', 'Carro', '🚗'] };
const mapas = {};
const kmTxt = (km) => (km < 1 ? Math.round(km * 1000) + ' m' : km.toFixed(1).replace('.', ',') + ' km');
const minTxt = (s) => { const m = Math.max(1, Math.round(s / 60)); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60 ? (m % 60) + ' min' : ''); };
const mapa1 = () => mapas.m1 && mapas.m1.map;

function desenharMapa(id, lista, clicavel) {
  const el = $('#' + id);
  if (!window.L) { el.innerHTML = '<p style="padding:20px">Não foi possível carregar o mapa. Verifique a conexão com a internet.</p>'; return; }
  let m = mapas[id];
  if (!m) {
    m = mapas[id] = { map: L.map(el, { scrollWheelZoom: id === 'm1' }).setView([REC.lat, REC.lng], 12), camada: L.layerGroup(), fit: false };
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m.map);
    m.camada.addTo(m.map);
    if (id === 'm1') prepararMapa(m.map);
  }
  m.camada.clearLayers();
  const pts = lista.filter((p) => p.nota != null);
  pts.forEach((p) => L.marker([+p.latitude, +p.longitude], { icon: L.divIcon({ className: '', iconSize: [0, 0], html: `<div class="vp"><i class="${COR[p.status_codigo]}"></i><b>${p.nota}</b></div>` }) })
    .on('click', () => (clicavel ? abrirLocal(p) : (S.cur = p, toast(`${p.nome} • índice ${p.nota}`)))).addTo(m.camada));
  m.map.invalidateSize();
  if (!m.fit && pts.length && !(id === 'm1' && S.pos)) { m.map.fitBounds(pts.map((p) => [+p.latitude, +p.longitude]), { padding: [40, 40], maxZoom: 14 }); m.fit = true; }
}

/* ---------- Início / Mapa preventivo ao vivo ---------- */
const dist = (a, b) => { const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lng - a.lng) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
const pt = (p) => ({ lat: +p.latitude, lng: +p.longitude });

async function loadHome() {
  $('#dt').textContent = dataLonga();
  $('#hi').textContent = S.user && S.user.perfil !== 'visitante' ? `Olá, ${S.user.nome.split(' ')[0]}. Como está o seu caminho?` : 'Olá! Como está o seu caminho?';
  await carregarLocais().catch(falha);
  if (S.pos) desenharEu();
  iniciarTempoReal(); iniciarGPS(false);
}
async function carregarLocais() {
  try {
    S.loc = await api('/locais' + (S.ord ? '?ordem=' + S.ord : '')); S.all = S.loc; S.upd = Date.now(); S.off = false;
  } catch (e) { S.off = true; tick(); throw e; }
  desenharMapa('m1', S.loc, true); lista(); tick();
  if (S.sel && S.sel.local) { const n = S.loc.find((p) => p.id == S.sel.local.id); if (n && n.nota !== S.sel.local.nota) { S.sel.local = n; sheet(); } }
}
function lista() {
  let r = S.loc.map((p) => ({ ...p, d: S.pos ? dist(S.pos, pt(p)) : null }));
  if (S.pos && !S.ord) r.sort((a, b) => a.d - b.d);
  r = r.slice(0, 4);
  $('#cnt').textContent = S.pos ? `${S.loc.length} lugares monitorados` : `${S.loc.length} ${S.loc.length === 1 ? 'lugar monitorado' : 'lugares monitorados'}`;
  $('#nl').innerHTML = r.map((p) => `<button class="row" data-id="${p.id}"><div class="ring ${COR[p.status_codigo] || ''}">${p.nota ?? '–'}</div><div><span class="tag">${NOME[p.status_codigo] || 'SEM DADOS'}</span><b style="display:block">${esc(p.nome)}</b><small>${esc(p.regiao)}</small></div><small>${p.d != null ? kmTxt(p.d) + ' ' : ''}›</small></button>`).join('')
    || '<p style="padding:14px;color:var(--m)">Nenhum local monitorado.</p>';
}
$('#nl').onclick = (e) => { const b = e.target.closest('.row'); if (b) { const p = S.loc.find((x) => x.id == b.dataset.id); if (p) abrirLocal(p); } };
$('#flt').onclick = () => { S.ord = S.ord ? null : 'prioridade'; $('#flt').classList.toggle('on', !!S.ord); toast(S.ord ? 'Lista ordenada por prioridade: menores índices primeiro' : 'Lista ordenada por proximidade'); carregarLocais().catch(falha); };

/* tempo real: atualiza os índices a cada 15 s enquanto o mapa está aberto */
function iniciarTempoReal() {
  pararTempoReal();
  S.tmP = setInterval(() => { if (!document.hidden) carregarLocais().catch(() => {}); }, 15000);
  S.tmT = setInterval(tick, 1000); tick();
}
function pararTempoReal() { clearInterval(S.tmP); clearInterval(S.tmT); }
function pararGPS() { if (S.watch != null) { navigator.geolocation.clearWatch(S.watch); S.watch = null; } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && $('#s3').classList.contains('on')) carregarLocais().catch(() => {}); });
function tick() {
  const el = $('#live'); if (!el) return;
  const s = S.upd ? Math.round((Date.now() - S.upd) / 1000) : null;
  el.classList.toggle('off', !!S.off);
  el.textContent = S.off ? '● Sem conexão · tentando de novo…' : `● Ao vivo · atualizado ${s == null || s < 3 ? 'agora' : 'há ' + s + ' s'}${S.pos && !S.manual ? ' · GPS ativo' : S.manual ? ' · local marcado por você' : ''}`;
}

/* ---------- localização do usuário (GPS em tempo real) ---------- */
function iniciarGPS(forcar) {
  if (!navigator.geolocation) return toast('Seu navegador não tem localização. Toque em 📌 e marque onde você está.');
  if (!window.isSecureContext) return toast('A localização só funciona em https ou em localhost. Toque em 📌 para marcar onde você está.');
  if (forcar) { S.manual = false; navigator.geolocation.getCurrentPosition((p) => onPos(p, true), onErroPos, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }); }
  if (S.watch == null) S.watch = navigator.geolocation.watchPosition((p) => onPos(p, false), onErroPos, { enableHighAccuracy: true, maximumAge: 4000, timeout: 20000 });
}
function onPos(p, centro) {
  if (S.manual) return;
  const primeira = !S.pos;
  S.pos = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy };
  desenharEu(); lista(); tick(); distSheet();
  if (primeira || centro) centralizar(centro);
  else if (S.follow && mapa1()) mapa1().panTo([S.pos.lat, S.pos.lng], { animate: true });
  if (S.rotaOn && Date.now() - S.rotaT > 20000 && dist(S.rotaOrig, S.pos) > 0.04) tracarRota(true);
}
function onErroPos(e) {
  if (Date.now() - (S.errT || 0) < 8000) return; S.errT = Date.now();
  if (e.code === 1) { pararGPS(); toast('Permissão de localização negada. Libere no cadeado do navegador ou toque em 📌 para marcar onde você está.'); }
  else toast('Sem sinal de GPS no momento. Toque em 📌 para marcar onde você está.');
}
function centralizar(forcar) {
  const m = mapa1(); if (!m || !S.pos) return;
  if (!forcar && dist(S.pos, REC) > 60) return toast('Você parece estar fora do Recife. Mantive o mapa na cidade.');
  m.flyTo([S.pos.lat, S.pos.lng], Math.max(m.getZoom(), 16), { duration: .8 });
}
function desenharEu() {
  const m = mapa1(); if (!m || !S.pos) return;
  const ll = [S.pos.lat, S.pos.lng];
  if (!S.eu) { S.eu = L.marker(ll, { zIndexOffset: 1000, icon: L.divIcon({ className: '', iconSize: [22, 22], iconAnchor: [11, 11], html: '<div class="me"><i></i></div>' }) }).addTo(m); S.eu.bindTooltip('Você está aqui'); }
  else S.eu.setLatLng(ll);
  S.eu.getElement()?.firstElementChild.classList.toggle('man', !!S.manual);
  const r = Math.min(S.pos.acc || 0, 800);
  if (r > 15) { if (!S.accC) S.accC = L.circle(ll, { radius: r, color: '#2f7df6', weight: 1, fillOpacity: .1, interactive: false }).addTo(m); else S.accC.setLatLng(ll).setRadius(r); }
  else if (S.accC) { S.accC.remove(); S.accC = null; }
}
function definirPosManual(ll) {
  S.manual = true; S.pos = { lat: ll.lat, lng: ll.lng, acc: 0 };
  desenharEu(); lista(); tick(); distSheet();
  toast('Sua localização foi marcada no mapa. Toque em ◎ para voltar ao GPS.');
}
$('#fgps').onclick = () => { if (S.pos && !S.manual) centralizar(true); iniciarGPS(true); };
$('#ffol').onclick = () => {
  if (!S.pos) { iniciarGPS(true); toast('Procurando sua localização…'); }
  S.follow = !S.follow; $('#ffol').classList.toggle('on', S.follow);
  if (S.follow && S.pos) centralizar(true);
  toast(S.follow ? 'Seguindo sua posição em tempo real' : 'Parou de seguir sua posição');
};
$('#fman').onclick = () => { S.escolhendo = !S.escolhendo; $('#fman').classList.toggle('on', S.escolhendo); mapa1()?.getContainer().classList.toggle('pick', S.escolhendo); if (S.escolhendo) toast('Toque no mapa no ponto onde você está'); };

function prepararMapa(map) {
  map.on('click', async (e) => {
    if (S.escolhendo) { S.escolhendo = false; $('#fman').classList.remove('on'); map.getContainer().classList.remove('pick'); return definirPosManual(e.latlng); }
    fechaSug();
    const s = { lat: e.latlng.lat, lng: e.latlng.lng, nome: 'Local selecionado', end: 'Buscando endereço…' };
    selecionar(s, false);
    const r = await reverso(s.lat, s.lng);
    if (S.sel === s) { Object.assign(s, r || { end: `${s.lat.toFixed(5)}, ${s.lng.toFixed(5)}` }); sheet(); }
  });
  map.on('dragstart', () => { if (S.follow) { S.follow = false; $('#ffol').classList.remove('on'); } });
}

/* ---------- busca de qualquer lugar do Recife ---------- */
const fmtEnd = (a = {}) => [a.road && (a.road + (a.house_number ? ', ' + a.house_number : '')), a.suburb || a.neighbourhood || a.city_district, a.city || a.town || a.municipality].filter(Boolean).join(' • ');
const limpa = (s) => String(s || '').replace(/\s+/g, ' ').trim();
async function getJSON(url, sinal) { const r = await fetch(url, { signal: sinal, headers: { Accept: 'application/json' } }); if (!r.ok) throw new Error('http ' + r.status); return r.json(); }
async function reverso(lat, lng) {
  try {
    const r = await getJSON(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&accept-language=pt-BR&lat=${lat}&lon=${lng}`);
    const a = r.address || {};
    return { nome: r.name || a.road || a.suburb || 'Local selecionado', end: fmtEnd(a) || limpa(r.display_name) };
  } catch { return null; }
}
const cacheGeo = {};
async function geocodificar(txt, sinal) {
  const k = txt.toLowerCase(); if (cacheGeo[k]) return cacheGeo[k];
  let r;
  try {
    const j = await getJSON(`https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=7&countrycodes=br&accept-language=pt-BR&viewbox=${BOX.w},${BOX.n},${BOX.e},${BOX.s}&bounded=1&q=${encodeURIComponent(txt)}`, sinal);
    r = j.map((x) => ({ lat: +x.lat, lng: +x.lon, nome: limpa(x.name || (x.address && x.address.road) || x.display_name.split(',')[0]), end: fmtEnd(x.address) || limpa(x.display_name) }));
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    const j = await getJSON(`https://photon.komoot.io/api/?limit=7&lat=${REC.lat}&lon=${REC.lng}&bbox=${BOX.w},${BOX.s},${BOX.e},${BOX.n}&q=${encodeURIComponent(txt)}`, sinal);
    r = j.features.map((f) => { const p = f.properties || {}; return { lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], nome: limpa(p.name || p.street || 'Local'), end: [p.street && (p.street + (p.housenumber ? ', ' + p.housenumber : '')), p.district || p.locality, p.city].filter(Boolean).join(' • ') }; });
  }
  r = r.filter((x, i) => r.findIndex((y) => y.nome === x.nome && Math.abs(y.lat - x.lat) < 1e-4 && Math.abs(y.lng - x.lng) < 1e-4) === i);
  return (cacheGeo[k] = r);
}
let tbusca, ctl;
function fechaSug() { $('#sug').hidden = true; }
function mostraSug(txt, osm, erro) {
  const t = txt.toLowerCase();
  const mon = S.loc.filter((p) => (p.nome + ' ' + p.regiao + ' ' + p.tipo).toLowerCase().includes(t)).slice(0, 3);
  S.sugs = [...mon.map((p) => ({ mon: p })), ...(osm || []).map((o) => ({ osm: o }))];
  let h = '';
  if (mon.length) h += '<h6>LOCAIS MONITORADOS</h6>' + mon.map((p, i) => `<button data-i="${i}"><div class="ring ${COR[p.status_codigo] || ''}">${p.nota ?? '–'}</div><span><b>${esc(p.nome)}</b><small>${esc(p.regiao)} • ${esc(p.tipo)}</small></span></button>`).join('');
  h += '<h6>OUTROS LUGARES DO RECIFE</h6>';
  if (osm === null) h += '<p>Buscando lugares…</p>';
  else if (erro) h += '<p>Não consegui buscar agora. Verifique a internet e tente de novo.</p>';
  else if (!osm.length) h += '<p>Nenhum outro lugar encontrado. Tente o nome da rua ou do bairro.</p>';
  else h += osm.map((o, i) => `<button data-i="${mon.length + i}"><div class="ic">📍</div><span><b>${esc(o.nome)}</b><small>${esc(o.end)}</small></span></button>`).join('');
  const el = $('#sug'); el.innerHTML = h; el.hidden = false;
}
async function buscarLugares(txt) {
  if (ctl) ctl.abort(); ctl = new AbortController();
  try { mostraSug(txt, await geocodificar(txt, ctl.signal)); }
  catch (e) { if (e.name !== 'AbortError') mostraSug(txt, [], true); }
}
function escolherSug(i) {
  const s = S.sugs[i]; if (!s) return;
  fechaSug();
  if (s.mon) { $('#q').value = s.mon.nome; $('#qx').hidden = false; return abrirLocal(s.mon); }
  $('#q').value = s.osm.nome; $('#qx').hidden = false;
  selecionar({ ...s.osm }, true);
}
$('#q').oninput = () => {
  const v = $('#q').value.trim(); $('#qx').hidden = !v; clearTimeout(tbusca);
  if (v.length < 2) return fechaSug();
  mostraSug(v, null); tbusca = setTimeout(() => buscarLugares(v), 450);
};
$('#q').onfocus = () => { if ($('#q').value.trim().length >= 2 && S.sugs) $('#sug').hidden = false; };
$('#q').onkeydown = async (e) => {
  if (e.key === 'Escape') return fechaSug();
  if (e.key !== 'Enter') return;
  e.preventDefault(); clearTimeout(tbusca);
  const v = $('#q').value.trim(); if (v.length < 2) return;
  await buscarLugares(v); if (S.sugs && S.sugs[0]) escolherSug(0);
};
$('#qx').onclick = () => { $('#q').value = ''; $('#qx').hidden = true; fechaSug(); $('#q').focus(); };
$('#sug').onclick = (e) => { const b = e.target.closest('button[data-i]'); if (b) escolherSug(+b.dataset.i); };
document.addEventListener('click', (e) => { if (!e.target.closest('.msearch')) fechaSug(); });

/* ---------- lugar selecionado, rota e ações ---------- */
function abrirLocal(p) { S.cur = p; selecionar({ ...pt(p), nome: p.nome, end: `${p.regiao} • ${p.tipo}`, local: p }, true); }
function selecionar(s, centro) {
  const m = mapa1(); if (!m) return;
  limparRota(); S.sel = s;
  if (S.dest) S.dest.remove();
  if (!s.local) S.dest = L.marker([s.lat, s.lng], { icon: L.divIcon({ className: '', iconSize: [0, 0], html: '<div class="dest"><i></i></div>' }) }).addTo(m); else S.dest = null;
  if (centro) m.flyTo([s.lat, s.lng], Math.max(m.getZoom(), 16), { duration: .7 });
  sheet();
}
function proximoMonitorado(s) {
  let b = null; S.loc.forEach((p) => { if (p.nota == null) return; const d = dist(s, pt(p)); if (!b || d < b.d) b = { p, d }; });
  return b && b.d <= 2.5 ? b : null;
}
function sheet() {
  const s = S.sel, el = $('#sheet'); if (!s) { el.hidden = true; return; }
  const l = s.local, near = l ? null : proximoMonitorado(s);
  el.innerHTML = `<button class="x" id="sx" aria-label="Fechar">✕</button><div class="eb">${l ? 'LOCAL MONITORADO' : 'LUGAR SELECIONADO'}</div>`
    + `<b class="sf" style="font-size:19px;display:block;padding-right:28px">${esc(s.nome)}</b><small>${esc(s.end || '')}</small>`
    + `<div class="chips"><span id="sdist" ${S.pos ? '' : 'hidden'}></span>${l ? `<span class="tag ${COR[l.status_codigo] || ''}" style="padding:4px 10px;font-size:11px">${NOME[l.status_codigo] || 'SEM DADOS'} · índice ${l.nota ?? '–'}</span>` : ''}</div>`
    + (near ? `<button class="near" data-near="${near.p.id}"><div class="ring ${COR[near.p.status_codigo] || ''}">${near.p.nota}</div><div><small>Área monitorada mais próxima · ${kmTxt(near.d)}</small><b>${esc(near.p.nome)}</b></div><span>›</span></button>` : '')
    + `<div class="modos">${Object.entries(PERF).map(([k, v]) => `<button data-m="${k}" class="${k === S.modo ? 'on' : ''}">${v[2]} ${v[1]}</button>`).join('')}</div>`
    + `<div class="rota" id="rota">${esc(S.rotaTxt || '')}</div>`
    + `<div class="acts"><button class="btn" id="brota">Traçar rota →</button>${l ? '<button class="card" id="bdet">Ver detalhes e Pulso</button><button class="card" id="bplan">Melhor horário</button>' : ''}<button class="card" id="brep">Comunicar problema aqui</button></div>`;
  el.hidden = false; distSheet();
}
function distSheet() {
  const e = $('#sdist'); if (!e || !S.sel) return;
  if (!S.pos) { e.hidden = true; return; }
  e.hidden = false; e.textContent = '📍 ' + kmTxt(dist(S.pos, S.sel)) + ' de você';
}
$('#sheet').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'sx') { limparRota(); S.sel = null; if (S.dest) { S.dest.remove(); S.dest = null; } return sheet(); }
  if (b.dataset.near) return abrirLocal(S.loc.find((p) => p.id == b.dataset.near));
  if (b.dataset.m) { S.modo = b.dataset.m; $$('.modos button').forEach((x) => x.classList.toggle('on', x === b)); if (S.rotaOn) tracarRota(); return; }
  if (b.id === 'brota') return tracarRota();
  if (b.id === 'bdet') { S.cur = S.sel.local; return go('s4'); }
  if (b.id === 'bplan') { S.planNome = S.sel.nome; return go('s7'); }
  if (b.id === 'brep') { S.rp = { lat: S.sel.lat, lng: S.sel.lng, rotulo: S.sel.local ? S.sel.nome : (S.sel.nome + (S.sel.end && S.sel.end !== 'Buscando endereço…' ? ' – ' + S.sel.end : '')) }; return go('s6'); }
};
function limparRota() { if (S.rota) { S.rota.remove(); S.rota = null; } S.rotaOn = false; S.rotaTxt = ''; const r = $('#rota'); if (r) r.textContent = ''; }
async function tracarRota(silencioso) {
  const s = S.sel, m = mapa1(); if (!s || !m) return;
  if (!S.pos) { toast('Para traçar a rota, ative sua localização (◎) ou marque onde você está (📌).'); iniciarGPS(true); return; }
  const lado = $('#rota'); if (!silencioso && lado) lado.textContent = 'Calculando rota…';
  if (S.rota) { S.rota.remove(); S.rota = null; }
  S.rotaOn = true; S.rotaT = Date.now(); S.rotaOrig = { lat: S.pos.lat, lng: S.pos.lng };
  const md = PERF[S.modo || 'foot'];
  try {
    const j = await getJSON(`https://routing.openstreetmap.de/${md[0]}/route/v1/driving/${S.pos.lng},${S.pos.lat};${s.lng},${s.lat}?overview=full&geometries=geojson`);
    const rt = j.routes && j.routes[0]; if (!rt) throw new Error('sem rota');
    if (S.sel !== s) return;
    S.rota = L.geoJSON(rt.geometry, { style: { color: '#12303a', weight: 6, opacity: .85 } }).addTo(m);
    S.rotaTxt = `${md[2]} ${minTxt(rt.duration)} · ${kmTxt(rt.distance / 1000)}`;
  } catch {
    if (S.sel !== s) return;
    S.rota = L.polyline([[S.pos.lat, S.pos.lng], [s.lat, s.lng]], { color: '#12303a', weight: 4, dashArray: '8 8' }).addTo(m);
    S.rotaTxt = `Rota aproximada em linha reta · ${kmTxt(dist(S.pos, s))}`;
  }
  const r = $('#rota'); if (r) r.textContent = S.rotaTxt;
  if (!silencioso) m.fitBounds(S.rota.getBounds(), { padding: [60, 60], maxZoom: 17 });
}

/* ---------- Detalhe do local ---------- */
async function loadDetail() {
  if (!S.cur) return go('s3');
  const d = await api('/locais/' + S.cur.id), c = COR[d.status_codigo] || '';
  S.cur = d;
  $('#dn').textContent = d.nome; $('#db').textContent = `${d.regiao} • ${d.tipo}`;
  $('#dtg').textContent = d.status_codigo ? 'SITUAÇÃO ' + NOME[d.status_codigo] : 'SEM DADOS';
  $('#dr').textContent = d.nota ?? '–'; $('#dr').className = 'ring ' + c; $('#dm').textContent = d.mensagem;
  $('#du').textContent = d.referencia_em ? `Última atualização às ${new Date(d.referencia_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.` : '';
  $('#ind').innerHTML = d.fatores.map((f) => `<div class="card"><small>${esc(f.fator)}</small><b>${esc(f.rotulo)}</b><span style="display:flex;gap:3px">${[1, 2, 3].map((k) => `<i style="height:3px;width:22px;border-radius:2px;background:${k <= f.nivel ? 'var(--ok)' : '#ddd'}"></i>`).join('')}</span></div>`).join('');
  const p = await api(`/locais/${d.id}/pulso`).catch(() => null);
  $('#mini').innerHTML = p ? p.pontos.slice(-3).map((x) => `<div>${hh(x.hora)}<br><i class="${COR[x.status_codigo]}" style="display:inline-block;width:9px;height:9px;border-radius:50%;margin-top:10px"></i></div>`).join('') : '';
  $('#mt').innerHTML = p?.atencao.length ? `Recomendamos atenção: <b>${faixa(p.atencao[0])}</b>.` : 'Sem horário de atenção previsto para hoje.';
}

/* ---------- Pulso do Recife ---------- */
async function loadPulso() {
  if (!S.cur) return go('s3');
  const p = await api(`/locais/${S.cur.id}/pulso`);
  $('#pn').textContent = $('#pn2').textContent = S.cur.nome;
  $('#bars').innerHTML = p.pontos.map((x) => `<div class="${COR[x.status_codigo]}" style="height:${x.nota * 2.4}px"><b>${x.nota}</b></div>`).join('');
  $('#hrs').innerHTML = p.pontos.map((x) => `<span>${hh(x.hora)}</span>`).join('');
  $('#bw').textContent = faixa(p.melhor_janela); $('#mj').textContent = $('#bw').textContent.replace('Entre ', '').replace(' e ', ' às ');
  $('#aj').textContent = p.atencao.length ? faixa(p.atencao[0]) : 'Sem alertas hoje';
}

/* ---------- Comunicar problema ---------- */
function ops() { $('#ops').innerHTML = S.cats.map((c) => `<button type="button" class="op ${c.codigo === S.cat ? 'sel' : ''}" data-c="${c.codigo}"><div style="font-size:20px">${esc(c.icone || '')}</div>${esc(c.nome)}</button>`).join(''); }
$('#ops').onclick = (e) => { const b = e.target.closest('.op'); if (b) { S.cat = b.dataset.c; ops(); } };
async function loadReport() { ops(); $('#ll').innerHTML = S.all.map((p) => `<option value="${esc(p.nome)}">`).join(''); if (S.rp) $('#rl').value = S.rp.rotulo; }
$('#geo').onclick = () => {
  if (!navigator.geolocation) return toast('Seu navegador não permite localização.');
  navigator.geolocation.getCurrentPosition(async (p) => {
    S.pos = { lat: p.coords.latitude, lng: p.coords.longitude };
    try { const n = await api(`/locais/proximo?lat=${S.pos.lat}&lng=${S.pos.lng}&limite=3000`); $('#rl').value = n.nome; S.rp = null; toast(`Local mais próximo: ${n.nome} (${n.distancia_m} m)`); }
    catch (e) { falha(e); }
  }, () => toast('Não foi possível obter sua localização. Escolha o local na lista.'), { timeout: 8000 });
};
$('#rp').onchange = (e) => {
  const f = e.target.files[0]; if (!f) return;
  if (f.size > 4e6) { toast('A foto deve ter até 4 MB.'); e.target.value = ''; return; }
  const r = new FileReader(); r.onload = () => { S.foto = r.result; $('#rpt').textContent = '✓ ' + f.name; }; r.readAsDataURL(f);
};
$('#rf').onsubmit = async (e) => {
  e.preventDefault();
  const v = $('#rl').value.trim(), l = S.all.find((p) => p.nome.toLowerCase() === v.toLowerCase());
  const body = { categoria: S.cat, descricao: $('#rd').value, foto: S.foto };
  if (l) body.local_id = l.id;
  if (S.rp && S.rp.rotulo === v) { body.latitude = S.rp.lat; body.longitude = S.rp.lng; }
  if (!body.local_id && body.latitude == null) return toast('Escolha um local da lista, use sua localização ou marque o ponto no mapa.');
  try {
    const o = await api('/ocorrencias', { method: 'POST', body });
    e.target.reset(); S.foto = null; S.rp = null; $('#rpt').textContent = '+ Adicionar foto';
    toast(`Ocorrência enviada! Protocolo ${o.protocolo}`);
  } catch (er) { falha(er); }
};

/* ---------- Quero evitar ---------- */
function pfs() { $('#pf').innerHTML = S.perfis.map((p) => `<button type="button" class="op ${p.codigo === S.perfil ? 'sel' : ''}" data-p="${p.codigo}">${esc(p.nome)}</button>`).join(''); }
$('#pf').onclick = (e) => { const b = e.target.closest('.op'); if (b) { S.perfil = b.dataset.p; pfs(); } };
async function loadPlan() { pfs(); $('#pl').innerHTML = S.all.map((p) => `<option value="${esc(p.nome)}">`).join(''); if (!$('#qd').value) $('#qd').value = hoje(); if (S.planNome) { $('#qp').value = S.planNome; S.planNome = null; } }
$('#qf').onsubmit = async (e) => {
  e.preventDefault();
  const t = $('#qp').value.trim().toLowerCase();
  const l = S.all.find((p) => p.nome.toLowerCase() === t) || S.all.find((p) => (p.nome + ' ' + p.regiao).toLowerCase().includes(t));
  if (!t || !l) return toast('Escolha um local monitorado da lista.');
  try {
    const r = await api('/recomendacao', { method: 'POST', body: { local_id: l.id, data: $('#qd').value, horario: $('#qh').value || '21:00', perfil: S.perfil } });
    const c = COR[r.status_codigo];
    $('#rs').innerHTML = `<div style="text-align:left;width:100%"><div class="eb">SUA LEITURA PREVENTIVA</div><div style="display:flex;gap:14px;align-items:center"><div class="ring ${c}" style="width:70px;height:70px;font-size:26px">${r.nota}</div><div><b class="sf" style="font-size:20px">${esc(r.local)}</b><br><span class="tag">${NOME[r.status_codigo]}</span> <small>às ${esc(r.horario)}</small></div></div><p style="margin:18px 0 8px">${esc(r.resumo)}</p><p style="color:var(--m)">${esc(r.conselho)}</p>${r.melhor_janela ? `<p style="margin-top:12px"><b>Melhor janela:</b> ${hh(r.melhor_janela.inicio)} às ${hh(r.melhor_janela.fim)}</p>` : ''}</div>`;
  } catch (er) { falha(er); }
};

/* ---------- Painel do servidor ---------- */
async function loadPanel() {
  $('#sdt').textContent = dataLonga() + ' • ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const [r, pr, oc, locais] = await Promise.all([api('/painel/resumo'), api('/painel/prioridades'), api('/ocorrencias?limite=8'), api('/locais')]);
  const tot = r.regioes_prioridade + r.regioes_atencao + r.regioes_estaveis || 1;
  $('#k1').textContent = r.indice_geral ?? '–'; $('#k1s').textContent = `${r.alertas_abertos} alertas abertos`;
  $('#k2').textContent = r.regioes_prioridade; $('#k2s').textContent = `${r.ocorrencias_pendentes} ocorrências pendentes`;
  $('#k3').textContent = r.regioes_atencao; $('#k3s').textContent = `${r.acoes_em_andamento} ações em andamento`;
  $('#k4').textContent = r.regioes_estaveis; $('#k4s').textContent = `${Math.round(r.regioes_estaveis * 100 / tot)}% das regiões`;
  S.all = locais; desenharMapa('m2', locais, false);
  $('#pa').innerHTML = pr.map((p, i) => `<button class="row" data-id="${p.id}" data-n="${esc(p.nome)}"><small class="sf">0${i + 1}</small><div><b>${esc(p.nome)}</b><small>${esc(p.regiao)} • ${p.ocorrencias_pendentes} relatos • ${p.alertas_abertos} alertas</small></div><div class="ring ${COR[p.status_codigo]}" style="flex:none;width:40px;height:40px;font-size:13px">${p.nota}</div></button>`).join('') || '<p style="padding:14px;color:var(--m)">Nenhuma área prioritária.</p>';
  $('#oc').innerHTML = oc.map((o) => `<div class="row"><b style="width:130px">${esc(o.categoria)}</b><div>${esc(o.local)}<small>${esc(o.protocolo)}</small></div><small>${ago(o.criado_em)}</small><select class="sl" data-id="${o.id}" aria-label="Situação">${Object.entries(SIT).map(([k, v]) => `<option value="${k}" ${k === o.situacao ? 'selected' : ''}>${v}</option>`).join('')}</select></div>`).join('') || '<p style="padding:14px;color:var(--m)">Nenhuma ocorrência registrada.</p>';
}
$('#pa').onclick = async (e) => {
  const b = e.target.closest('.row'); if (!b) return;
  try { await api('/painel/acoes', { method: 'POST', body: { local_id: +b.dataset.id, titulo: 'Ação preventiva em ' + b.dataset.n, categoria: 'outro', prioridade: 1 } }); toast('Equipe preventiva acionada para ' + b.dataset.n); loadPanel(); } catch (er) { falha(er); }
};
$('#oc').onchange = async (e) => {
  const s = e.target.closest('select'); if (!s) return;
  try { await api(`/ocorrencias/${s.dataset.id}/situacao`, { method: 'PATCH', body: { situacao: s.value } }); toast('Situação atualizada: ' + SIT[s.value]); loadPanel(); } catch (er) { falha(er); }
};

/* ---------- Login e cadastro ---------- */
function erro(msg, campo) {
  const e = $('#er2'); e.textContent = msg || ''; e.hidden = !msg;
  $$('#lf .in').forEach((i) => i.classList.remove('bad'));
  if (campo) { const c = $(campo); c.classList.add('bad'); c.focus(); }
}
function abaLogin() {
  const srv = S.role === 'servidor'; if (srv) S.reg = false;
  const reg = S.reg;
  $$('#tr button').forEach((b) => b.classList.toggle('on', b.dataset.role === S.role));
  $$('#md button').forEach((b) => { b.classList.toggle('on', (b.dataset.mode === 'cadastro') === reg); b.disabled = srv && b.dataset.mode === 'cadastro'; b.title = b.disabled ? 'Contas de servidor são criadas pelo órgão responsável' : ''; });
  ['fn', 'ftel', 'fc', 'aceite'].forEach((id) => { $('#' + id).hidden = !reg; });
  $('#forca').hidden = !reg; $('#ro').hidden = reg;
  $('#t2').textContent = reg ? 'Crie sua conta' : 'Bom ter você por aqui.';
  $('#p2').textContent = reg ? 'Leva menos de um minuto. Com a conta você personaliza alertas e acompanha seus relatos.' : srv ? 'Acesso restrito a servidores cadastrados pelo órgão responsável.' : 'Entre para personalizar alertas e recomendações.';
  $('#lb').textContent = reg ? 'Criar conta →' : 'Entrar →';
  $('#ls').autocomplete = reg ? 'new-password' : 'current-password'; $('#ls').placeholder = reg ? 'Mínimo de 6 caracteres' : 'Sua senha';
  $('#cp').innerHTML = srv ? 'Contas de servidor são criadas pelo órgão responsável.' : reg ? 'Já tem conta? <b data-mode="entrar" style="cursor:pointer">Entrar</b>' : 'Ainda não tem conta? <b data-mode="cadastro" style="cursor:pointer">Criar conta gratuita</b>';
  erro('');
}
$$('#tr button').forEach((b) => { b.onclick = () => { S.role = b.dataset.role; abaLogin(); }; });
$$('#md button').forEach((b) => { b.onclick = () => { S.reg = b.dataset.mode === 'cadastro'; abaLogin(); }; });
$('#cp').onclick = (e) => { const b = e.target.closest('b[data-mode]'); if (b) { S.reg = b.dataset.mode === 'cadastro'; abaLogin(); } };
$('#eye').onclick = () => { const i = $('#ls'), v = i.type === 'password'; i.type = v ? 'text' : 'password'; $('#lc').type = i.type; $('#eye').style.opacity = v ? 1 : .65; };
$('#ls').oninput = () => {
  const s = $('#ls').value; let n = 0;
  if (s.length >= 6) n++; if (s.length >= 9 && /[a-z]/i.test(s) && /\d/.test(s)) n++; if (s.length >= 10 && /[^a-z0-9]/i.test(s) && /[A-Z]/.test(s)) n++;
  $('#forca').className = 'forca' + (s ? ' f' + Math.max(n, 1) : ''); $('#forca span').textContent = s ? ['Fraca', 'Média', 'Forte'][Math.max(n, 1) - 1] : '';
};
$('#lf').onsubmit = async (e) => {
  e.preventDefault(); erro('');
  const reg = S.reg && S.role === 'cidadao', nome = $('#rn').value.trim(), email = $('#le').value.trim(), senha = $('#ls').value;
  if (reg && nome.length < 3) return erro('Digite seu nome completo.', '#rn');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return erro('Digite um e-mail válido.', '#le');
  if (!senha) return erro('Digite sua senha.', '#ls');
  if (reg) {
    if (senha.length < 6) return erro('A senha precisa ter no mínimo 6 caracteres.', '#ls');
    if (senha !== $('#lc').value) return erro('As senhas não conferem.', '#lc');
    if (!$('#ac').checked) return erro('Para criar a conta, aceite o uso dos dados.');
  }
  const btn = $('#lb'), txt = btn.textContent; btn.disabled = true; btn.textContent = reg ? 'Criando conta…' : 'Entrando…';
  try {
    if (reg) await api('/auth/registrar', { method: 'POST', body: { nome, email, senha, telefone: $('#lt').value.trim() || undefined } });
    const r = await api('/auth/login', { method: 'POST', body: { email, senha, perfil: S.role } });
    sessao(r.token, r.usuario, reg || $('#lem').checked);
    toast(reg ? `Conta criada! Bem-vindo(a), ${r.usuario.nome.split(' ')[0]}.` : `Olá, ${r.usuario.nome.split(' ')[0]}!`);
    S.reg = false; e.target.reset(); abaLogin();
    go(r.usuario.perfil === 'servidor' ? 's8' : 's3');
  } catch (er) {
    erro(er.message, er.message.includes('E-mail já') ? '#le' : null);
    if (er.message.includes('E-mail já')) $('#er2').innerHTML += ' <b style="cursor:pointer;text-decoration:underline" id="irlogin">Entrar</b>';
  } finally { btn.disabled = false; abaLogin2(); }
};
function abaLogin2() { $('#lb').textContent = S.reg && S.role === 'cidadao' ? 'Criar conta →' : 'Entrar →'; }
document.addEventListener('click', (e) => { if (e.target.id === 'irlogin') { S.reg = false; abaLogin(); } });
$('#vis').onclick = async () => { try { const r = await api('/auth/visitante', { method: 'POST' }); sessao(r.token, r.usuario, false); go('s3'); } catch (er) { erro(er.message); } };
$('#fg').onclick = (e) => { e.preventDefault(); toast('Recuperação de senha: disponível na próxima etapa (AV2).'); };

/* ---------- início ---------- */
(async function boot() {
  side(); abaLogin();
  try {
    const c = await api('/catalogos'); S.cats = c.categorias; S.perfis = c.perfis; S.perfil = c.perfis[0]?.codigo || 'sozinho'; S.cat = c.categorias[1]?.codigo || c.categorias[0]?.codigo;
    S.all = await api('/locais');
  } catch (e) { falha(e); }
  go('s1');
})();
