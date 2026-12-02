/* Registro de Visitantes · Casa de la Identidad Regional · Trujillo */
(() => {
'use strict';

/* ---------- Constantes ---------- */
const KEY = 'cir_visitantes_v1';
const SEEDED = 'cir_demo_cargado';
const MOTIVOS = ['Turismo', 'Estudios', 'Cultura', 'Investigación', 'Recreación', 'Otro'];
const NIVELES = ['Inicial', 'Primaria', 'Secundaria', 'Superior técnico', 'Universitario', 'Posgrado', 'Mixto / Otro'];
const OCUPACIONES = ['Estudiante', 'Docente', 'Profesional', 'Comerciante', 'Investigador', 'Artista', 'Jubilado', 'Ama de casa', 'Turista', 'Otro'];
const LUGARES = ['Trujillo', 'La Esperanza', 'El Porvenir', 'Florencia de Mora', 'Víctor Larco Herrera', 'Huanchaco', 'Laredo', 'Moche', 'Salaverry', 'Chepén', 'Pacasmayo', 'Otuzco', 'Ascope', 'Virú', 'Santiago de Chuco', 'La Libertad', 'Lambayeque', 'Chiclayo', 'Piura', 'Cajamarca', 'Áncash', 'Lima', 'Arequipa', 'Cusco', 'Chile', 'Argentina', 'Colombia', 'Ecuador', 'España', 'Estados Unidos', 'Francia', 'Alemania'];
const COLORS = ['#b5472f', '#1f6f6b', '#e3a72f', '#2a4f7a', '#7a1f2b'];

/* ---------- Utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => iso(new Date());
const parse = s => new Date(s + 'T00:00:00');
const fmtDate = s => { if (!s) return ''; const [y, m, d] = s.split('-'); return `${d}/${m}/${y}`; };
const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'];
const personas = r => r.tipo === 'grupal' ? Number(r.cantidad) || 0 : 1;
const sum = a => a.reduce((x, y) => x + y, 0);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const fmtN = n => n.toLocaleString('es-PE');
const SMALL = ['de', 'del', 'la', 'los', 'las', 'y'];
const title = s => s.trim().replace(/\s+/g, ' ').toLowerCase().split(' ').map((w, i) => i && SMALL.includes(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
const sentence = s => { s = s.trim().replace(/\s+/g, ' '); return s.charAt(0).toUpperCase() + s.slice(1); };

const ICON = {
  eye: '<svg viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  del: '<svg viewBox="0 0 24 24"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/></svg>',
  user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
  group: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><circle cx="17" cy="9" r="2.8"/><path d="M2 20a7 7 0 0 1 14 0M16 14.5a5.5 5.5 0 0 1 6 5.5"/></svg>',
  warn: '<svg viewBox="0 0 24 24"><path d="M12 3 2 21h20zM12 10v5M12 18h.01"/></svg>'
};

/* ---------- Datos ---------- */
let data = load();
function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } }
function save() { localStorage.setItem(KEY, JSON.stringify(data)); }

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function demoData() {
  const r = rng(1972), pick = a => a[Math.floor(r() * a.length)];
  const nombres = ['Luis', 'María', 'Carlos', 'Rosa', 'José', 'Ana', 'Miguel', 'Lucía', 'Pedro', 'Carmen', 'Jorge', 'Elena', 'Diego', 'Sofía', 'Andrés', 'Valeria', 'Hugo', 'Camila', 'Fernando', 'Isabel', 'Marco', 'Paola', 'Julio', 'Gabriela'];
  const apes = ['Quispe', 'Rojas', 'Vásquez', 'Alvarado', 'Mendoza', 'Castillo', 'Zavaleta', 'Chávez', 'Torres', 'Paredes', 'Sánchez', 'Gutiérrez', 'Rodríguez', 'Cabrera', 'Ruiz', 'Vargas', 'Salazar', 'Ganoza', 'Cruz', 'Flores'];
  const insts = [['I.E. César Vallejo', 'Secundaria'], ['I.E. Santa Rosa', 'Primaria'], ['I.E. Pedro M. Ureña', 'Secundaria'], ['Universidad Nacional de Trujillo', 'Universitario'], ['Universidad Privada Antenor Orrego', 'Universitario'], ['Colegio San Juan', 'Secundaria'], ['I.E.I. Los Pequeños Exploradores', 'Inicial'], ['IST Trujillo', 'Superior técnico'], ['Universidad César Vallejo', 'Universitario'], ['I.E. Antonio Raimondi', 'Primaria']];
  const docs = ['Prof. Elena Cruz', 'Prof. Marco Díaz', 'Lic. Rosa Paredes', 'Prof. Julio Vega', 'Mg. Carmen Rojas', 'Prof. Ana Salazar'];
  const lugAdultos = ['Trujillo', 'Trujillo', 'Trujillo', 'La Esperanza', 'Víctor Larco Herrera', 'Huanchaco', 'Chepén', 'Lima', 'Lima', 'Cajamarca', 'Chiclayo', 'Arequipa', 'Cusco', 'Piura', 'Chile', 'Argentina', 'España', 'Estados Unidos', 'Alemania', 'Colombia'];
  const lugGrupos = ['Trujillo', 'Trujillo', 'Trujillo', 'La Esperanza', 'El Porvenir', 'Moche', 'Laredo', 'Otuzco', 'Pacasmayo'];
  const out = [];
  const dia = n => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d); };
  for (let i = 0; i < 90; i++) {
    const joven = r() < .45;
    const edad = joven ? 12 + Math.floor(r() * 12) : 25 + Math.floor(r() * 50);
    const ocu = joven ? 'Estudiante' : pick(OCUPACIONES.slice(1));
    const ext = r() < .2;
    out.push({ id: uid(), tipo: 'individual', nombre: `${pick(nombres)} ${pick(apes)} ${pick(apes)}`, edad, procedencia: pick(lugAdultos), ocupacion: ocu,
      motivo: ocu === 'Estudiante' ? pick(['Estudios', 'Estudios', 'Cultura', 'Investigación']) : pick(['Turismo', 'Turismo', 'Turismo', 'Cultura', 'Recreación', 'Investigación', 'Otro']),
      fecha: dia(Math.floor(Math.pow(r(), 1.4) * 170)), creado: Date.now() - i });
    if (ext && out.at(-1).procedencia === 'Trujillo') out.at(-1).procedencia = 'Lima';
  }
  for (let i = 0; i < 26; i++) {
    const [inst, nivel] = pick(insts);
    out.push({ id: uid(), tipo: 'grupal', institucion: inst, responsable: pick(docs), cantidad: 12 + Math.floor(r() * 38), nivel, procedencia: pick(lugGrupos),
      motivo: pick(['Estudios', 'Estudios', 'Cultura', 'Cultura', 'Investigación', 'Turismo']), fecha: dia(Math.floor(Math.pow(r(), 1.3) * 170)), creado: Date.now() - i });
  }
  return out;
}

/* ---------- Toasts / Modal ---------- */
function toast(msg, kind = 'ok') {
  const t = document.createElement('div'); t.className = 'toast ' + kind; t.textContent = msg;
  $('#toasts').append(t); setTimeout(() => { t.style.transition = '.3s'; t.style.opacity = 0; setTimeout(() => t.remove(), 300); }, 3200);
}
const modal = $('#modal'), modalBox = $('#modalBox');
function openModal(html) {
  modalBox.innerHTML = html; if (!modal.open) modal.showModal();
  $$('[data-close]', modalBox).forEach(b => b.onclick = closeModal);
}
function closeModal() { modal.close(); }
modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });

/* ---------- Navegación ---------- */
const views = ['inicio', 'registro', 'lista', 'reportes'];
function route() {
  let v = location.hash.replace('#', '') || 'inicio'; if (!views.includes(v)) v = 'inicio';
  $$('.view').forEach(s => s.classList.toggle('active', s.id === 'view-' + v));
  $$('.nav a').forEach(a => a.classList.toggle('active', a.dataset.view === v));
  document.title = `${$('#view-' + v).dataset.title} · Casa de la Identidad Regional`;
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  if (v === 'inicio') renderHero();
  if (v === 'lista') renderList(true);
  if (v === 'reportes') renderReports();
  if (v === 'registro') { $('#successBox').classList.add('hidden'); showForm(currentTab); }
}
window.addEventListener('hashchange', route);
document.addEventListener('click', e => {
  const a = e.target.closest('[data-go]');
  if (a) { currentTab = a.dataset.go; if (location.hash === '#registro') showForm(currentTab); }
});

/* ---------- Contadores animados ---------- */
function countUp(el, to) {
  const from = Number(el.dataset.count || 0); el.dataset.count = to;
  if (matchMedia('(prefers-reduced-motion:reduce)').matches || from === to) { el.textContent = fmtN(to); return; }
  const t0 = performance.now(), dur = 900;
  const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = fmtN(Math.round(from + (to - from) * e)); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function renderHero() {
  countUp($('#hsTotal'), sum(data.map(personas)));
  countUp($('#hsHoy'), sum(data.filter(r => r.fecha === today()).map(personas)));
  countUp($('#hsGrupos'), data.filter(r => r.tipo === 'grupal').length);
}

/* ---------- Formularios ---------- */
let currentTab = 'individual';
const opt = (arr, sel, ph) => (ph ? `<option value="">${ph}</option>` : '') + arr.map(x => `<option ${x === sel ? 'selected' : ''}>${esc(x)}</option>`).join('');
const field = (id, label, input, full) => `<div class="field ${full ? 'full' : ''}" data-f="${id}"><label for="${id}">${label}</label>${input}<span class="msg"></span></div>`;

function formHTML(tipo, v = {}, ns = '') {
  const id = n => ns + n;
  const lugares = `<datalist id="${id('lugares')}">${LUGARES.map(l => `<option value="${esc(l)}">`).join('')}</datalist>`;
  const fecha = field(id('fecha'), 'Fecha de visita', `<input type="date" id="${id('fecha')}" name="fecha" max="${today()}" value="${esc(v.fecha || today())}">`);
  const proc = field(id('procedencia'), 'Lugar de procedencia', `<input id="${id('procedencia')}" name="procedencia" list="${id('lugares')}" placeholder="Distrito, provincia, región o país" maxlength="60" value="${esc(v.procedencia || '')}">`);
  const motivo = field(id('motivo'), 'Motivo de visita', `<select id="${id('motivo')}" name="motivo">${opt(MOTIVOS, v.motivo, 'Selecciona…')}</select>`);
  if (tipo === 'individual') return `
    <h2>${ICON.user.replace('<svg', '<svg width="26" height="26"')}Visitante individual</h2>
    ${field(id('nombre'), 'Nombres y apellidos', `<input id="${id('nombre')}" name="nombre" placeholder="Ej. María Quispe Vásquez" maxlength="90" value="${esc(v.nombre || '')}">`, true)}
    ${field(id('edad'), 'Edad', `<input type="number" inputmode="numeric" id="${id('edad')}" name="edad" min="0" max="120" placeholder="Años" value="${esc(v.edad ?? '')}">`)}
    ${field(id('ocupacion'), 'Ocupación', `<input id="${id('ocupacion')}" name="ocupacion" list="${id('ocup')}" placeholder="Ej. Estudiante" maxlength="50" value="${esc(v.ocupacion || '')}"><datalist id="${id('ocup')}">${OCUPACIONES.map(o => `<option value="${o}">`).join('')}</datalist>`)}
    ${proc}${motivo}${fecha}${lugares}`;
  return `
    <h2>${ICON.group.replace('<svg', '<svg width="26" height="26"')}Visita grupal</h2>
    ${field(id('institucion'), 'Nombre de la institución u organización', `<input id="${id('institucion')}" name="institucion" placeholder="Ej. I.E. César Vallejo" maxlength="100" value="${esc(v.institucion || '')}">`, true)}
    ${field(id('responsable'), 'Docente o responsable del grupo', `<input id="${id('responsable')}" name="responsable" placeholder="Nombre completo" maxlength="90" value="${esc(v.responsable || '')}">`)}
    ${field(id('cantidad'), 'Cantidad de visitantes', `<input type="number" inputmode="numeric" id="${id('cantidad')}" name="cantidad" min="1" max="1000" placeholder="N.º de personas" value="${esc(v.cantidad ?? '')}">`)}
    ${field(id('nivel'), 'Nivel educativo', `<select id="${id('nivel')}" name="nivel">${opt(NIVELES, v.nivel, 'Selecciona…')}</select>`)}
    ${proc}${motivo}${fecha}${lugares}`;
}

function validate(form, tipo) {
  let ok = true, first = null;
  const fail = (name, msg) => { const f = form.querySelector(`[name="${name}"]`).closest('.field'); f.classList.add('err'); f.querySelector('.msg').textContent = msg; ok = false; first ||= f; };
  $$('.field', form).forEach(f => f.classList.remove('err'));
  const g = n => (form.elements[n]?.value ?? '').trim();
  const req = (n, m) => { if (!g(n)) { fail(n, m || 'Este campo es obligatorio'); return false; } return true; };
  if (tipo === 'individual') {
    if (req('nombre') && g('nombre').length < 3) fail('nombre', 'Escribe nombres y apellidos');
    if (req('edad')) { const e = Number(g('edad')); if (!Number.isInteger(e) || e < 0 || e > 120) fail('edad', 'Edad entre 0 y 120'); }
    req('ocupacion');
  } else {
    req('institucion'); req('responsable');
    if (req('cantidad')) { const c = Number(g('cantidad')); if (!Number.isInteger(c) || c < 1 || c > 1000) fail('cantidad', 'Entre 1 y 1000 personas'); }
    req('nivel', 'Selecciona un nivel');
  }
  req('procedencia'); req('motivo', 'Selecciona un motivo');
  if (!req('fecha')) { /* ya marcado */ } else if (g('fecha') > today()) fail('fecha', 'La fecha no puede ser futura');
  if (first) first.querySelector('input,select').focus({ preventScroll: false });
  return ok;
}

function readForm(form, tipo) {
  const g = n => form.elements[n].value.trim();
  const base = { tipo, procedencia: title(g('procedencia')), motivo: g('motivo'), fecha: g('fecha') };
  return tipo === 'individual'
    ? { ...base, nombre: title(g('nombre')), edad: Number(g('edad')), ocupacion: sentence(g('ocupacion')) }
    : { ...base, institucion: g('institucion').replace(/\s+/g, ' '), responsable: title(g('responsable')), cantidad: Number(g('cantidad')), nivel: g('nivel') };
}

const fInd = $('#formIndividual'), fGru = $('#formGrupal');
function buildForms() {
  fInd.innerHTML = formHTML('individual', {}, 'i_') + `<div class="form-actions"><button type="reset" class="btn btn-outline">Limpiar</button><button class="btn btn-primary">Guardar registro</button></div>`;
  fGru.innerHTML = formHTML('grupal', {}, 'g_') + `<div class="form-actions"><button type="reset" class="btn btn-outline">Limpiar</button><button class="btn btn-primary">Guardar registro</button></div>`;
}
function showForm(tab) {
  currentTab = tab;
  $$('.seg').forEach(b => { const on = b.dataset.tab === tab; b.classList.toggle('active', on); b.setAttribute('aria-selected', on); });
  fInd.classList.toggle('hidden', tab !== 'individual'); fGru.classList.toggle('hidden', tab !== 'grupal');
}
$$('.seg').forEach(b => b.onclick = () => { $('#successBox').classList.add('hidden'); showForm(b.dataset.tab); });
[[fInd, 'individual'], [fGru, 'grupal']].forEach(([form, tipo]) => {
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!validate(form, tipo)) { toast('Revisa los campos marcados', 'bad'); return; }
    const rec = { id: uid(), creado: Date.now(), ...readForm(form, tipo) };
    data.push(rec); save();
    form.reset(); buildForms(); form.classList.add('hidden'); fInd.classList.add('hidden'); fGru.classList.add('hidden');
    $('#successMsg').textContent = tipo === 'individual'
      ? `Se registró la visita de ${rec.nombre}.`
      : `Se registró la visita de ${rec.institucion} con ${rec.cantidad} ${rec.cantidad === 1 ? 'persona' : 'personas'}.`;
    $('#successBox').classList.remove('hidden'); window.scrollTo({ top: 0, behavior: 'smooth' });
    toast('Registro guardado correctamente');
  });
  form.addEventListener('input', e => e.target.closest('.field')?.classList.remove('err'));
});
$('#btnOtro').onclick = () => { $('#successBox').classList.add('hidden'); buildForms(); showForm(currentTab); };

/* ---------- Lista ---------- */
const F = { q: '', desde: '', hasta: '', tipo: '', proc: '', orden: 'fecha-desc' };
let shown = 15;
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function filtered() {
  const q = norm(F.q);
  let rows = data.filter(r =>
    (!q || [r.nombre, r.institucion, r.responsable].some(x => norm(x).includes(q))) &&
    (!F.desde || r.fecha >= F.desde) && (!F.hasta || r.fecha <= F.hasta) &&
    (!F.tipo || r.tipo === F.tipo) && (!F.proc || r.procedencia === F.proc));
  const name = r => norm(r.tipo === 'grupal' ? r.institucion : r.nombre);
  const sorters = { 'fecha-desc': (a, b) => b.fecha.localeCompare(a.fecha) || b.creado - a.creado, 'fecha-asc': (a, b) => a.fecha.localeCompare(b.fecha) || a.creado - b.creado, nombre: (a, b) => name(a).localeCompare(name(b)), personas: (a, b) => personas(b) - personas(a) };
  return rows.sort(sorters[F.orden]);
}

function fillProcSelect() {
  const sel = $('#fProc'), cur = F.proc;
  const vals = [...new Set(data.map(r => r.procedencia))].sort((a, b) => a.localeCompare(b, 'es'));
  sel.innerHTML = '<option value="">Todas</option>' + vals.map(v => `<option ${v === cur ? 'selected' : ''}>${esc(v)}</option>`).join('');
}

function renderList(reset) {
  if (reset) shown = 15;
  fillProcSelect();
  const rows = filtered(), total = rows.length, vis = rows.slice(0, shown);
  const ppl = sum(rows.map(personas));
  $('#resultCount').textContent = `${fmtN(total)} ${total === 1 ? 'registro' : 'registros'} · ${fmtN(ppl)} ${ppl === 1 ? 'persona' : 'personas'}`;
  const chips = [];
  if (F.q) chips.push(`“${F.q}”`); if (F.tipo) chips.push(F.tipo === 'individual' ? 'Individual' : 'Grupal');
  if (F.proc) chips.push(F.proc); if (F.desde) chips.push('Desde ' + fmtDate(F.desde)); if (F.hasta) chips.push('Hasta ' + fmtDate(F.hasta));
  $('#resultChips').innerHTML = chips.map(c => `<span class="chip">${esc(c)}</span>`).join('');
  $('#filterDot').classList.toggle('hidden', !(F.desde || F.hasta || F.tipo || F.proc));
  $('#emptyList').classList.toggle('hidden', total > 0);
  $('#tabla').classList.toggle('hidden', total === 0);
  $('#btnMas').classList.toggle('hidden', total <= shown);
  $('#btnMas').textContent = `Mostrar más registros (${total - shown > 0 ? total - shown : 0} restantes)`;
  $('#tbody').innerHTML = vis.map((r, i) => {
    const g = r.tipo === 'grupal';
    return `<tr style="animation-delay:${Math.min(i, 15) * 25}ms">
      <td data-label="Fecha">${fmtDate(r.fecha)}</td>
      <td data-label="Tipo"><span class="badge ${r.tipo}">${g ? ICON.group.replace('<svg', '<svg width="14" height="14"') + 'Grupal' : ICON.user.replace('<svg', '<svg width="14" height="14"') + 'Individual'}</span></td>
      <td class="main who"><b>${esc(g ? r.institucion : r.nombre)}</b><small>${g ? 'Resp.: ' + esc(r.responsable) + ' · ' + esc(r.nivel) : esc(r.ocupacion) + ' · ' + r.edad + ' años'}</small></td>
      <td data-label="Procedencia">${esc(r.procedencia)}</td>
      <td data-label="Motivo">${esc(r.motivo)}</td>
      <td class="num" data-label="Personas"><span class="pcount">${personas(r)}</span></td>
      <td class="acts"><div class="actions">
        <button class="ibtn" data-act="ver" data-id="${r.id}" aria-label="Ver registro" title="Ver">${ICON.eye}</button>
        <button class="ibtn" data-act="edit" data-id="${r.id}" aria-label="Editar registro" title="Editar">${ICON.edit}</button>
        <button class="ibtn del" data-act="del" data-id="${r.id}" aria-label="Eliminar registro" title="Eliminar">${ICON.del}</button>
      </div></td></tr>`;
  }).join('');
}

let tq; $('#q').addEventListener('input', e => { clearTimeout(tq); tq = setTimeout(() => { F.q = e.target.value; renderList(true); }, 150); });
[['fDesde', 'desde'], ['fHasta', 'hasta'], ['fTipo', 'tipo'], ['fProc', 'proc'], ['fOrden', 'orden']].forEach(([id, k]) => $('#' + id).addEventListener('change', e => { F[k] = e.target.value; renderList(true); }));
$('#btnLimpiar').onclick = () => { Object.assign(F, { q: '', desde: '', hasta: '', tipo: '', proc: '', orden: 'fecha-desc' }); ['q', 'fDesde', 'fHasta', 'fTipo', 'fProc'].forEach(i => $('#' + i).value = ''); $('#fOrden').value = 'fecha-desc'; renderList(true); };
$('#filterToggle').onclick = e => { const o = $('#filters').classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', o); };
$('#btnMas').onclick = () => { shown += 15; renderList(); };
$('#tbody').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const r = data.find(x => x.id === b.dataset.id); if (!r) return;
  ({ ver: () => viewRecord(r), edit: () => editRecord(r), del: () => delRecord(r) })[b.dataset.act]();
});

function viewRecord(r) {
  const g = r.tipo === 'grupal';
  const item = (k, v, full) => `<div class="${full ? 'full' : ''}"><small>${k}</small><b>${esc(v)}</b></div>`;
  openModal(`<div class="m-head"><div><small>${g ? 'Visita grupal' : 'Visita individual'}</small><h2 id="modalTitle">${esc(g ? r.institucion : r.nombre)}</h2></div><button class="m-x" data-close aria-label="Cerrar">×</button></div>
  <div class="m-body"><div class="dl">
    ${g ? item('Institución u organización', r.institucion, true) + item('Docente o responsable', r.responsable) + item('Cantidad de visitantes', r.cantidad) + item('Nivel educativo', r.nivel)
      : item('Nombres y apellidos', r.nombre, true) + item('Edad', r.edad + ' años') + item('Ocupación', r.ocupacion)}
    ${item('Lugar de procedencia', r.procedencia)}${item('Motivo de visita', r.motivo)}${item('Fecha de visita', fmtDate(r.fecha))}
  </div></div>
  <div class="m-foot"><button class="btn btn-outline" data-close>Cerrar</button><button class="btn btn-primary" id="mEdit">Editar información</button></div>`);
  $('#mEdit').onclick = () => editRecord(r);
}

function editRecord(r) {
  openModal(`<div class="m-head"><div><small>Edición de información</small><h2 id="modalTitle">Corregir registro</h2></div><button class="m-x" data-close aria-label="Cerrar">×</button></div>
  <div class="m-body"><form class="form" id="formEdit" novalidate autocomplete="off">${formHTML(r.tipo, r, 'e_')}</form></div>
  <div class="m-foot"><button class="btn btn-outline" data-close>Cancelar</button><button class="btn btn-primary" id="mSave">Guardar cambios</button></div>`);
  const form = $('#formEdit');
  const submit = () => {
    if (!validate(form, r.tipo)) { toast('Revisa los campos marcados', 'bad'); return; }
    Object.assign(r, readForm(form, r.tipo)); save(); closeModal(); renderList(); toast('Registro actualizado');
  };
  form.addEventListener('submit', e => { e.preventDefault(); submit(); });
  form.addEventListener('input', e => e.target.closest('.field')?.classList.remove('err'));
  $('#mSave').onclick = submit;
}

function delRecord(r) {
  openModal(`<div class="m-body"><div class="confirm"><div class="warn">${ICON.warn}</div><h2>¿Eliminar este registro?</h2>
  <p class="muted" style="margin-top:.4rem">${esc(r.tipo === 'grupal' ? r.institucion : r.nombre)} · ${fmtDate(r.fecha)}<br>Esta acción no se puede deshacer.</p></div></div>
  <div class="m-foot" style="justify-content:center"><button class="btn btn-outline" data-close>Cancelar</button><button class="btn btn-danger" id="mDel">Sí, eliminar</button></div>`);
  $('#mDel').onclick = () => { data = data.filter(x => x.id !== r.id); save(); closeModal(); renderList(); toast('Registro eliminado'); };
}

/* ---------- Reportes ---------- */
const R = { desde: '', hasta: '', gran: 'mes' };
const repRows = () => data.filter(r => (!R.desde || r.fecha >= R.desde) && (!R.hasta || r.fecha <= R.hasta));

function groupBy(rows, keyFn) {
  const m = new Map();
  rows.forEach(r => { const k = keyFn(r); if (k == null) return; m.set(k, (m.get(k) || 0) + personas(r)); });
  return [...m].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}
const EDADES = [['0–12 · Niñez', 0, 12], ['13–17 · Adolescencia', 13, 17], ['18–29 · Jóvenes', 18, 29], ['30–44 · Adultos', 30, 44], ['45–59 · Adultos mayores', 45, 59], ['60+ · Tercera edad', 60, 200]];
const edadData = rows => EDADES.map(([label, a, b]) => ({ label, value: rows.filter(r => r.tipo === 'individual' && r.edad >= a && r.edad <= b).length }));
function timeBuckets(rows, g) {
  const keyOf = { dia: f => f, semana: f => { const d = parse(f); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return iso(d); }, mes: f => f.slice(0, 7), anio: f => f.slice(0, 4) }[g];
  const labOf = { dia: k => { const [, m, d] = k.split('-'); return `${d} ${MESES[m - 1]}`; }, semana: k => { const [, m, d] = k.split('-'); return `Sem ${d} ${MESES[m - 1]}`; }, mes: k => { const [y, m] = k.split('-'); return `${MESES[m - 1]} ${y.slice(2)}`; }, anio: k => k }[g];
  const m = new Map(); rows.forEach(r => { const k = keyOf(r.fecha); m.set(k, (m.get(k) || 0) + personas(r)); });
  return [...m].sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => ({ key: k, label: labOf(k), value: v }));
}

function computeStats(rows) {
  const ind = rows.filter(r => r.tipo === 'individual'), gru = rows.filter(r => r.tipo === 'grupal');
  const pInd = ind.length, pGru = sum(gru.map(personas));
  return { rows, ind, gru, pInd, pGru, total: pInd + pGru,
    proc: groupBy(rows, r => r.procedencia), motivo: groupBy(rows, r => r.motivo), edad: edadData(rows),
    inst: (() => { const m = new Map(); gru.forEach(r => { const o = m.get(r.institucion) || { label: r.institucion, visitas: 0, value: 0 }; o.visitas++; o.value += personas(r); m.set(r.institucion, o); }); return [...m.values()].sort((a, b) => b.value - a.value); })() };
}

function renderReports() {
  $('#rDesde').value = R.desde; $('#rHasta').value = R.hasta;
  const s = computeStats(repRows());
  $('#kpis').innerHTML = [
    ['Total de visitantes', s.total, 'personas registradas'],
    ['Visitas registradas', s.rows.length, `${s.ind.length} individuales · ${s.gru.length} grupales`],
    ['Visitantes individuales', s.pInd, s.total ? Math.round(s.pInd / s.total * 100) + '% del total' : '—'],
    ['En grupos', s.pGru, s.total ? Math.round(s.pGru / s.total * 100) + '% del total' : '—']
  ].map(([t, v, sub]) => `<div class="kpi"><small>${t}</small><b data-count="0">0</b><span>${sub}</span></div>`).join('');
  $$('#kpis b').forEach((b, i) => countUp(b, [s.total, s.rows.length, s.pInd, s.pGru][i]));

  // Donut
  const parts = [{ label: 'Individuales', value: s.pInd, color: '#b5472f' }, { label: 'En grupos', value: s.pGru, color: '#1f6f6b' }];
  const C = 2 * Math.PI * 78; let off = 0;
  $('#chTipo').innerHTML = s.total ? `<div class="donut"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="78" stroke="#f3e8cd"/>${parts.map((p, i) => { const len = p.value / s.total * C; const el = `<circle cx="100" cy="100" r="78" stroke="${p.color}" stroke-dasharray="0 ${C}" data-len="${len}" stroke-dashoffset="${-off}"/>`; off += len; return el; }).join('')}</svg><div class="c"><b>${fmtN(s.total)}</b><span>personas</span></div></div>
    <div class="legend">${parts.map(p => `<div><i style="background:${p.color}"></i>${p.label}<b>${fmtN(p.value)}</b><em>${Math.round(p.value / s.total * 100)}%</em></div>`).join('')}</div>` : '<div class="nodata">Sin datos en este periodo</div>';
  requestAnimationFrame(() => requestAnimationFrame(() => $$('#chTipo circle[data-len]').forEach(c => c.setAttribute('stroke-dasharray', `${Math.max(0, c.dataset.len - 3)} ${C}`))));

  hbars('#chProc', s.proc.slice(0, 8), '');
  hbars('#chMotivo', s.motivo.slice(0, 8), 'teal');
  columns('#chEdad', s.edad, s.ind.length ? '' : 'Sin visitantes individuales en este periodo');
  $('#chInst').innerHTML = s.inst.length ? s.inst.slice(0, 6).map(i => `<div class="rank"><div class="n"><b title="${esc(i.label)}">${esc(i.label)}</b><small>${i.visitas} ${i.visitas === 1 ? 'visita' : 'visitas'}</small></div><div class="v">${fmtN(i.value)}<small>personas</small></div></div>`).join('') : '<div class="nodata">Sin visitas grupales en este periodo</div>';
  renderTime(s.rows);
}

function hbars(sel, items, cls) {
  const el = $(sel); el.className = 'hbars ' + cls;
  if (!items.length) { el.innerHTML = '<div class="nodata">Sin datos en este periodo</div>'; return; }
  const max = items[0].value, tot = sum(items.map(i => i.value));
  el.innerHTML = items.map(i => `<div class="hbar"><div class="top"><span title="${esc(i.label)}">${esc(i.label)}</span><b>${fmtN(i.value)} <small style="color:var(--muted);font-weight:500">· ${Math.round(i.value / tot * 100)}%</small></b></div><div class="track"><div class="fill" data-w="${i.value / max * 100}"></div></div></div>`).join('');
  requestAnimationFrame(() => requestAnimationFrame(() => $$('.fill', el).forEach(f => f.style.width = f.dataset.w + '%')));
}
function columns(sel, items, emptyMsg) {
  const el = $(sel);
  const max = Math.max(...items.map(i => i.value), 0);
  if (!max) { el.innerHTML = `<div class="nodata" style="width:100%;align-self:center">${emptyMsg || 'Sin datos en este periodo'}</div>`; return; }
  el.innerHTML = items.map(i => `<div class="col"><div class="bar" data-h="${i.value / max * 100}" title="${esc(i.label)}: ${i.value}"><em>${fmtN(i.value)}</em></div><div class="lab">${esc(i.label).replace(' · ', '<br>')}</div></div>`).join('');
  requestAnimationFrame(() => requestAnimationFrame(() => $$('.bar', el).forEach(b => b.style.height = `calc((100% - 2.6rem) * ${b.dataset.h / 100})`)));
}
function renderTime(rows) {
  $$('#gran button').forEach(b => b.classList.toggle('on', b.dataset.g === R.gran));
  const all = timeBuckets(rows, R.gran), lim = { dia: 14, semana: 12, mes: 12, anio: 10 }[R.gran], b = all.slice(-lim);
  $('#timeSub').textContent = all.length > lim ? `Últimos ${lim} periodos` : 'Personas por ' + { dia: 'día', semana: 'semana', mes: 'mes', anio: 'año' }[R.gran];
  columns('#chFecha', b, '');
}
$('#gran').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; R.gran = b.dataset.g; renderTime(repRows()); });
$('#rDesde').onchange = e => { R.desde = e.target.value; markPreset(); renderReports(); };
$('#rHasta').onchange = e => { R.hasta = e.target.value; markPreset(); renderReports(); };
function markPreset(p) { $$('.presets button').forEach(b => b.classList.toggle('on', b.dataset.preset === p)); }
$('.presets').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const p = b.dataset.preset;
  if (p === 'all') { R.desde = ''; R.hasta = ''; } else { const d = new Date(); d.setDate(d.getDate() - (Number(p) - 1)); R.desde = iso(d); R.hasta = today(); }
  markPreset(p); renderReports();
});

/* ---------- Exportación a Excel ---------- */
const HEAD = ['Fecha', 'Tipo de visita', 'Nombres y apellidos', 'Edad', 'Ocupación', 'Institución u organización', 'Docente o responsable', 'Nivel educativo', 'Cantidad de visitantes', 'Lugar de procedencia', 'Motivo de visita'];
const toRow = r => [fmtDate(r.fecha), r.tipo === 'grupal' ? 'Grupal' : 'Individual', r.nombre || '', r.edad ?? '', r.ocupacion || '', r.institucion || '', r.responsable || '', r.nivel || '', personas(r), r.procedencia, r.motivo];

function download(sheets, name) {
  if (window.XLSX) {
    const wb = XLSX.utils.book_new();
    sheets.forEach(sh => {
      const ws = XLSX.utils.aoa_to_sheet([sh.head, ...sh.rows]);
      ws['!cols'] = sh.head.map((h, i) => ({ wch: Math.min(48, Math.max(String(h).length, ...sh.rows.map(r => String(r[i] ?? '').length)) + 3) }));
      XLSX.utils.book_append_sheet(wb, ws, sh.name.slice(0, 31));
    });
    XLSX.writeFile(wb, name + '.xlsx');
  } else { // respaldo sin conexión: HTML que Excel abre como hoja de cálculo
    const html = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body>${sheets.map(sh => `<h3>${esc(sh.name)}</h3><table border="1"><tr>${sh.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>${sh.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table><br>`).join('')}</body></html>`;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿', html], { type: 'application/vnd.ms-excel' })); a.download = name + '.xls'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  toast('Archivo de Excel generado');
}
$('#btnExportLista').onclick = () => {
  const rows = filtered(); if (!rows.length) return toast('No hay registros para exportar', 'bad');
  download([{ name: 'Registros', head: HEAD, rows: rows.map(toRow) }], `visitantes_${today()}`);
};
$('#btnExportRep').onclick = () => {
  const s = computeStats(repRows()); if (!s.rows.length) return toast('No hay datos para exportar', 'bad');
  const pct = v => s.total ? Math.round(v / s.total * 1000) / 10 + '%' : '0%';
  const lbl = `${R.desde ? fmtDate(R.desde) : 'Inicio'} – ${R.hasta ? fmtDate(R.hasta) : 'Hoy'}`;
  download([
    { name: 'Resumen', head: ['Indicador', 'Valor'], rows: [['Periodo', lbl], ['Total de visitantes', s.total], ['Visitas registradas', s.rows.length], ['Visitantes individuales', s.pInd], ['Personas en visitas grupales', s.pGru], ['Visitas grupales', s.gru.length]] },
    { name: 'Registros', head: HEAD, rows: s.rows.sort((a, b) => b.fecha.localeCompare(a.fecha)).map(toRow) },
    { name: 'Procedencia', head: ['Lugar de procedencia', 'Visitantes', '%'], rows: s.proc.map(p => [p.label, p.value, pct(p.value)]) },
    { name: 'Motivos', head: ['Motivo de visita', 'Visitantes', '%'], rows: s.motivo.map(p => [p.label, p.value, pct(p.value)]) },
    { name: 'Edades', head: ['Rango de edad', 'Visitantes individuales'], rows: s.edad.map(e => [e.label, e.value]) },
    { name: 'Instituciones', head: ['Institución u organización', 'Visitas', 'Personas'], rows: s.inst.map(i => [i.label, i.visitas, i.value]) },
    { name: 'Por día', head: ['Día', 'Visitantes'], rows: timeBuckets(s.rows, 'dia').map(b => [fmtDate(b.key), b.value]) },
    { name: 'Por semana', head: ['Semana (inicia lunes)', 'Visitantes'], rows: timeBuckets(s.rows, 'semana').map(b => [fmtDate(b.key), b.value]) },
    { name: 'Por mes', head: ['Mes', 'Visitantes'], rows: timeBuckets(s.rows, 'mes').map(b => [b.key, b.value]) },
    { name: 'Por año', head: ['Año', 'Visitantes'], rows: timeBuckets(s.rows, 'anio').map(b => [b.key, b.value]) }
  ], `reporte_visitantes_${today()}`);
};

/* ---------- Datos de ejemplo / borrar ---------- */
$('#btnDemo').onclick = () => {
  data = data.concat(demoData()); save(); localStorage.setItem(SEEDED, '1'); route(); toast(`Se cargaron 116 registros de ejemplo`);
};
$('#btnBorrar').onclick = () => {
  openModal(`<div class="m-body"><div class="confirm"><div class="warn">${ICON.warn}</div><h2>¿Borrar todos los registros?</h2><p class="muted" style="margin-top:.4rem">Se eliminarán los ${data.length} registros guardados en este navegador.<br>Esta acción no se puede deshacer.</p></div></div>
  <div class="m-foot" style="justify-content:center"><button class="btn btn-outline" data-close>Cancelar</button><button class="btn btn-danger" id="mAll">Sí, borrar todo</button></div>`);
  $('#mAll').onclick = () => { data = []; save(); closeModal(); route(); toast('Todos los registros fueron borrados'); };
};

/* ---------- Inicio ---------- */
if (!localStorage.getItem(SEEDED) && !data.length) { data = demoData(); save(); localStorage.setItem(SEEDED, '1'); }
buildForms();
route();
})();
