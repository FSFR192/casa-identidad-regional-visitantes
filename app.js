/* Registro de Visitantes · Casa de la Identidad Regional · Trujillo */
(() => {
'use strict';
const Seg = window.CIRSeg;

/* Modo nube (Supabase) cuando hay configuración; si no, modo local de demostración */
const CFG = window.CIR_CONFIG || {};
const REMOTE = !!(CFG.url && CFG.key && window.supabase);
const sb = REMOTE ? window.supabase.createClient(CFG.url, CFG.key, { auth: { storage: window.sessionStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } }) : null;
if (REMOTE) document.body.classList.add('remote');

/* =====================================================================
   Constantes
   ===================================================================== */
const KEY = 'cir_visitantes_v2', USERS_KEY = 'cir_usuarios_v1', LOG_KEY = 'cir_bitacora_v1', SESS_KEY = 'cir_sesion', FAIL_KEY = 'cir_intentos', SEEDED = 'cir_demo_v2';
const IDLE_MS = 15 * 60 * 1000;
const MOTIVOS = ['Turismo', 'Estudios', 'Cultura', 'Investigación', 'Recreación', 'Otro'];
const NIVELES = ['Inicial', 'Primaria', 'Secundaria', 'Superior técnico', 'Universitario', 'Posgrado', 'Mixto / Otro'];
const OCUPACIONES = ['Estudiante', 'Docente', 'Profesional', 'Comerciante', 'Investigador', 'Artista', 'Jubilado', 'Ama de casa', 'Turista', 'Otro'];
const LUGARES = ['Trujillo', 'La Esperanza', 'El Porvenir', 'Florencia de Mora', 'Víctor Larco Herrera', 'Huanchaco', 'Laredo', 'Moche', 'Salaverry', 'Chepén', 'Pacasmayo', 'Otuzco', 'Ascope', 'Virú', 'Santiago de Chuco', 'La Libertad', 'Lambayeque', 'Chiclayo', 'Piura', 'Cajamarca', 'Áncash', 'Lima', 'Arequipa', 'Cusco', 'Chile', 'Argentina', 'Colombia', 'Ecuador', 'España', 'Estados Unidos', 'Francia', 'Alemania'];
const CODE_ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/* Usuarios iniciales: solo se guardan sal y huella (hash); la clave inicial se entrega al responsable y se cambia en el primer acceso */
const DEFAULT_USERS = [
  { usuario: 'asesora', nombre: 'Asesora (Administración)', rol: 'admin', turno: null, salt: 'eturlokbld94', hash: 'a36656958bceda5c4f957f2df6bc6901289ee6139335df8d165cb12fdaf3b3de', cambiar: true, activo: true },
  { usuario: 'guardia.manana', nombre: 'Guardia · turno mañana', rol: 'guardia', turno: 'Mañana', salt: 'stuz7x9up171', hash: '7a2d85a202f5835131a7fb4a4b087025dc87d7967f368d36397bdcdaed0665a4', cambiar: true, activo: true },
  { usuario: 'guardia.tarde', nombre: 'Guardia · turno tarde', rol: 'guardia', turno: 'Tarde', salt: 'kgb3qnptwbq2', hash: '25146925855b763f77216a053fa6210a6589d8db85ff9d1856fbe381351deaa1', cambiar: true, activo: true }
];

/* =====================================================================
   Utilidades
   ===================================================================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => iso(new Date());
const parse = s => new Date(s + 'T00:00:00');
const fmtDate = s => { if (!s) return ''; const [y, m, d] = s.split('-'); return `${d}/${m}/${y}`; };
const isoOf = ts => iso(new Date(ts));
const hhmm = ts => { const d = new Date(ts); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const stamp = ts => `${fmtDate(isoOf(ts))} ${hhmm(ts)}`;
const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'];
const personas = r => r.tipo === 'grupal' ? Number(r.cantidad) || 0 : 1;
const sum = a => a.reduce((x, y) => x + y, 0);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const fmtN = n => n.toLocaleString('es-PE');
const SMALL = ['de', 'del', 'la', 'los', 'las', 'y'];
const title = s => s.trim().replace(/\s+/g, ' ').toLowerCase().split(' ').map((w, i) => i && SMALL.includes(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
const sentence = s => { s = s.trim().replace(/\s+/g, ' '); return s.charAt(0).toUpperCase() + s.slice(1); };
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const nameOf = r => r.tipo === 'grupal' ? r.institucion : r.nombre;
const pwOk = p => p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p);

const ICON = {
  eye: '<svg viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  del: '<svg viewBox="0 0 24 24"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/></svg>',
  user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
  group: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><circle cx="17" cy="9" r="2.8"/><path d="M2 20a7 7 0 0 1 14 0M16 14.5a5.5 5.5 0 0 1 6 5.5"/></svg>',
  warn: '<svg viewBox="0 0 24 24"><path d="M12 3 2 21h20zM12 10v5M12 18h.01"/></svg>',
  shield: '<svg viewBox="0 0 24 24"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  key: '<svg viewBox="0 0 24 24"><circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M16 7l3 3"/></svg>',
  home: '<svg viewBox="0 0 24 24"><path d="M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  list: '<svg viewBox="0 0 24 24"><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/></svg>',
  chart: '<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  cog: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>'
};
const small = (svg, n = 14) => svg.replace('<svg', `<svg width="${n}" height="${n}"`);

/* =====================================================================
   Almacenamiento
   ===================================================================== */
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
let data = REMOTE ? [] : read(KEY, []);
let users = REMOTE ? [] : read(USERS_KEY, null);
let S = null; // sesión activa
const save = () => { if (!REMOTE) localStorage.setItem(KEY, JSON.stringify(data)); };
const saveUsers = () => { if (!REMOTE) localStorage.setItem(USERS_KEY, JSON.stringify(users)); };
function log(accion, detalle = '') {
  if (REMOTE) { if (S) sb.rpc('registrar_bitacora', { p_accion: accion, p_detalle: String(detalle) }).then(() => { }, () => { }); return; }
  const l = read(LOG_KEY, []);
  l.push({ t: Date.now(), u: S?.usuario || 'público', a: accion, d: detalle });
  localStorage.setItem(LOG_KEY, JSON.stringify(l.slice(-400)));
}
function ensureUsers() { if (!users || !users.length) { users = DEFAULT_USERS.map(u => ({ ...u })); saveUsers(); } }
function loadSession() { try { const s = JSON.parse(sessionStorage.getItem(SESS_KEY)); if (s && users.some(u => u.usuario === s.usuario && u.activo)) return s; } catch { } return null; }

/* ---- Capa de nube ---- */
const mapRow = r => ({ id: r.id || r.codigo, codigo: r.codigo, tipo: r.tipo, nombre: r.nombre, edad: r.edad, ocupacion: r.ocupacion, institucion: r.institucion, responsable: r.responsable, cantidad: r.cantidad, nivel: r.nivel, procedencia: r.procedencia, motivo: r.motivo, fecha: r.fecha, creado: r.creado_at ? Date.parse(r.creado_at) : 0, ingreso: r.ingreso_at ? { at: Date.parse(r.ingreso_at), turno: r.ingreso_turno, por: r.ingreso_por } : null });
const netErr = e => { console.error(e); toast(/JWT|expired|not authenticated|no_autorizado/i.test(e?.message || '') ? 'Tu sesión venció. Inicia sesión de nuevo.' : 'No se pudo conectar con el servidor. Revisa tu internet.', 'bad'); };
async function rpc(name, args) { const { data: d, error } = await sb.rpc(name, args); if (error) throw error; return d; }
async function loadAll() {
  if (!REMOTE) return;
  let all = [], from = 0;
  for (;;) {
    const { data: rows, error } = await sb.from('visitas').select('*').order('fecha', { ascending: false }).range(from, from + 999);
    if (error) throw error; all = all.concat(rows); if (rows.length < 1000) break; from += 1000;
  }
  data = all.map(mapRow);
}
let ctlData = { mios: [], pend: [] };
async function refreshGuard() {
  if (!REMOTE || !S || S.rol !== 'guardia') return;
  try { const j = await rpc('lista_guardia'); ctlData = { mios: (j.mios || []).map(mapRow), pend: (j.pendientes || []).map(mapRow) }; renderControl(); } catch (e) { netErr(e); }
}
setInterval(() => { if (REMOTE && S?.rol === 'guardia' && !document.hidden && $('#view-control').classList.contains('active')) refreshGuard(); }, 12000);

function newCode() {
  let c; do { c = 'CIR-' + Seg.randomString(5, CODE_ALPHA); } while (data.some(r => r.codigo === c));
  return c;
}

/* =====================================================================
   Datos de ejemplo (para la demostración)
   ===================================================================== */
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function demoData() {
  const r = rng(1972), pick = a => a[Math.floor(r() * a.length)], used = new Set();
  const code = () => { let c; do { c = 'CIR-' + Seg.randomString(5, CODE_ALPHA); } while (used.has(c)); used.add(c); return c; };
  const nombres = ['Luis', 'María', 'Carlos', 'Rosa', 'José', 'Ana', 'Miguel', 'Lucía', 'Pedro', 'Carmen', 'Jorge', 'Elena', 'Diego', 'Sofía', 'Andrés', 'Valeria', 'Hugo', 'Camila', 'Fernando', 'Isabel', 'Marco', 'Paola', 'Julio', 'Gabriela'];
  const apes = ['Quispe', 'Rojas', 'Vásquez', 'Alvarado', 'Mendoza', 'Castillo', 'Zavaleta', 'Chávez', 'Torres', 'Paredes', 'Sánchez', 'Gutiérrez', 'Rodríguez', 'Cabrera', 'Ruiz', 'Vargas', 'Salazar', 'Ganoza', 'Cruz', 'Flores'];
  const insts = [['I.E. César Vallejo', 'Secundaria'], ['I.E. Santa Rosa', 'Primaria'], ['I.E. Pedro M. Ureña', 'Secundaria'], ['Universidad Nacional de Trujillo', 'Universitario'], ['Universidad Privada Antenor Orrego', 'Universitario'], ['Colegio San Juan', 'Secundaria'], ['I.E.I. Los Pequeños Exploradores', 'Inicial'], ['IST Trujillo', 'Superior técnico'], ['Universidad César Vallejo', 'Universitario'], ['I.E. Antonio Raimondi', 'Primaria']];
  const docs = ['Prof. Elena Cruz', 'Prof. Marco Díaz', 'Lic. Rosa Paredes', 'Prof. Julio Vega', 'Mg. Carmen Rojas', 'Prof. Ana Salazar'];
  const lugAdultos = ['Trujillo', 'Trujillo', 'Trujillo', 'La Esperanza', 'Víctor Larco Herrera', 'Huanchaco', 'Chepén', 'Lima', 'Lima', 'Cajamarca', 'Chiclayo', 'Arequipa', 'Cusco', 'Piura', 'Chile', 'Argentina', 'España', 'Estados Unidos', 'Alemania', 'Colombia'];
  const lugGrupos = ['Trujillo', 'Trujillo', 'Trujillo', 'La Esperanza', 'El Porvenir', 'Moche', 'Laredo', 'Otuzco', 'Pacasmayo'];
  const dia = n => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d); };
  const ingreso = (fecha, turno) => {
    turno = turno || (r() < .55 ? 'Mañana' : 'Tarde');
    const h = turno === 'Mañana' ? 9 + Math.floor(r() * 4) : 14 + Math.floor(r() * 4);
    return { at: new Date(`${fecha}T${pad(h)}:${pad(Math.floor(r() * 60))}:00`).getTime(), turno, por: turno === 'Mañana' ? 'guardia.manana' : 'guardia.tarde' };
  };
  const out = []; let k = 0;
  const ind = (fecha, ing) => {
    const joven = r() < .45, edad = joven ? 12 + Math.floor(r() * 12) : 25 + Math.floor(r() * 50), ocu = joven ? 'Estudiante' : pick(OCUPACIONES.slice(1));
    out.push({ id: uid(), codigo: code(), demo: true, tipo: 'individual', nombre: `${pick(nombres)} ${pick(apes)} ${pick(apes)}`, edad, procedencia: pick(lugAdultos), ocupacion: ocu,
      motivo: ocu === 'Estudiante' ? pick(['Estudios', 'Estudios', 'Cultura', 'Investigación']) : pick(['Turismo', 'Turismo', 'Turismo', 'Cultura', 'Recreación', 'Investigación', 'Otro']),
      fecha, creado: Date.now() - (k++), consent: { at: Date.now() }, ingreso: ing === undefined ? (r() < .9 ? ingreso(fecha) : null) : ing });
  };
  const gru = (fecha, ing) => {
    const [inst, nivel] = pick(insts);
    out.push({ id: uid(), codigo: code(), demo: true, tipo: 'grupal', institucion: inst, responsable: pick(docs), cantidad: 12 + Math.floor(r() * 38), nivel, procedencia: pick(lugGrupos),
      motivo: pick(['Estudios', 'Estudios', 'Cultura', 'Cultura', 'Investigación', 'Turismo']), fecha, creado: Date.now() - (k++), consent: { at: Date.now() }, ingreso: ing === undefined ? (r() < .9 ? ingreso(fecha) : null) : ing });
  };
  for (let i = 0; i < 90; i++) ind(dia(1 + Math.floor(Math.pow(r(), 1.4) * 170)));
  for (let i = 0; i < 26; i++) gru(dia(1 + Math.floor(Math.pow(r(), 1.3) * 170)));
  const hoy = today();   // registros de hoy: unos ya ingresaron (mañana / tarde) y otros siguen pendientes
  ind(hoy, ingreso(hoy, 'Mañana')); ind(hoy, ingreso(hoy, 'Mañana')); gru(hoy, ingreso(hoy, 'Mañana'));
  ind(hoy, ingreso(hoy, 'Tarde')); ind(hoy, null); ind(hoy, null); gru(hoy, null); gru(hoy, null);
  return out;
}

/* =====================================================================
   Toasts y modal
   ===================================================================== */
function toast(msg, kind = 'ok') {
  const t = document.createElement('div'); t.className = 'toast ' + kind; t.textContent = msg;
  $('#toasts').append(t); setTimeout(() => { t.style.transition = '.3s'; t.style.opacity = 0; setTimeout(() => t.remove(), 300); }, 3600);
}
const modal = $('#modal'), modalBox = $('#modalBox');
function openModal(html, { lock = false } = {}) {
  modalBox.innerHTML = html; modal.dataset.lock = lock ? '1' : '';
  if (!modal.open) modal.showModal();
  $$('[data-close]', modalBox).forEach(b => b.onclick = closeModal);
  $$('[data-privacy]', modalBox).forEach(a => a.onclick = e => { e.preventDefault(); privacy(); });
}
function closeModal() { modal.dataset.lock = ''; if (modal.open) modal.close(); }
modal.addEventListener('cancel', e => { if (modal.dataset.lock) e.preventDefault(); });
modal.addEventListener('click', e => { if (e.target === modal && !modal.dataset.lock) closeModal(); });
const mHead = (small_, h, closable = true) => `<div class="m-head"><div><small>${small_}</small><h2 id="modalTitle">${h}</h2></div>${closable ? '<button class="m-x" data-close aria-label="Cerrar">×</button>' : ''}</div>`;

function privacy() {
  openModal(`${mHead('Protección de datos personales', 'Aviso de privacidad')}
  <div class="m-body prose">
    <p>La <strong>Casa de la Identidad Regional</strong> trata tus datos personales conforme a la <strong>Ley N.° 29733, Ley de Protección de Datos Personales</strong>, y su reglamento.</p>
    <h4>¿Para qué usamos tus datos?</h4>
    <p>Para controlar el ingreso de visitantes y elaborar reportes y estadísticas institucionales (cantidad de visitantes, procedencia, motivos, etc.).</p>
    <h4>¿Qué datos recogemos?</h4>
    <p>Solo los del formulario: nombres, edad, ocupación, lugar de procedencia, motivo y fecha de visita; o, en visitas grupales, institución, responsable, cantidad y nivel educativo.</p>
    <h4>¿Quién puede verlos?</h4>
    <ul><li>El personal de seguridad, únicamente los registros del día para verificar el ingreso.</li><li>La asesoría o administración, para reportes y correcciones.</li></ul>
    <p>Cada acceso o modificación queda registrado en una bitácora. No vendemos ni cedemos tus datos a terceros.</p>
    <h4>Tus derechos</h4>
    <p>Puedes solicitar a la administración que accedas, rectifiques, canceles u te opongas al tratamiento de tus datos.</p>
    <h4>Menores de edad</h4>
    <p>Los menores de 18 años deben ser registrados por su padre, madre, tutor o docente responsable.</p>
  </div><div class="m-foot"><button class="btn btn-primary" data-close>Entendido</button></div>`);
}
document.addEventListener('click', e => { const a = e.target.closest('[data-privacy]'); if (a && !a.closest('dialog')) { e.preventDefault(); privacy(); } });

/* =====================================================================
   Autenticación y sesión
   ===================================================================== */
const role = () => S ? S.rol : 'publico';
const ALLOWED = { publico: ['inicio', 'registro', 'login'], guardia: ['inicio', 'registro', 'control'], admin: ['inicio', 'registro', 'lista', 'reportes', 'admin'] };
const HOME = { admin: 'reportes', guardia: 'control', publico: 'inicio' };
const NAVS = {
  publico: [['inicio', 'Inicio', 'home'], ['registro', 'Registrar', 'plus'], ['login', 'Personal', 'lock']],
  guardia: [['inicio', 'Inicio', 'home'], ['control', 'Ingreso', 'shield'], ['registro', 'Registrar', 'plus']],
  admin: [['inicio', 'Inicio', 'home'], ['registro', 'Registrar', 'plus'], ['lista', 'Visitantes', 'list'], ['reportes', 'Reportes', 'chart'], ['admin', 'Admin', 'cog']]
};
let pendingView = null, lastAct = Date.now();

function tryLogin(usuario, clave) {
  const f = read(FAIL_KEY, { n: 0, until: 0 });
  if (f.until > Date.now()) return { err: `Demasiados intentos fallidos. Espera ${Math.ceil((f.until - Date.now()) / 1000)} segundos.` };
  const u = users.find(x => x.usuario === usuario.trim().toLowerCase());
  const ok = u && u.activo && Seg.hashPw(clave, u.salt) === u.hash;
  if (!ok) {
    f.n++; if (f.n >= 5) { f.until = Date.now() + 60000; f.n = 0; }
    localStorage.setItem(FAIL_KEY, JSON.stringify(f)); log('Intento de acceso fallido', usuario.slice(0, 30));
    return { err: u && !u.activo ? 'Esta cuenta está desactivada. Consulta con la administración.' : 'Usuario o contraseña incorrectos.' };
  }
  localStorage.removeItem(FAIL_KEY);
  S = { usuario: u.usuario, nombre: u.nombre, rol: u.rol, turno: u.turno };
  sessionStorage.setItem(SESS_KEY, JSON.stringify(S)); lastAct = Date.now();
  log('Inicio de sesión', u.rol === 'guardia' ? `Turno ${u.turno}` : 'Administración');
  return { user: u };
}
async function perfilDe(userId) {
  const { data: pf } = await sb.from('perfiles').select('usuario,nombre,rol,turno,activo').eq('id', userId).maybeSingle();
  return pf && pf.activo ? { usuario: pf.usuario, nombre: pf.nombre, rol: pf.rol, turno: pf.turno } : null;
}
async function tryLoginRemote(usuario, clave) {
  const f = read(FAIL_KEY, { n: 0, until: 0 });
  if (f.until > Date.now()) return { err: `Demasiados intentos fallidos. Espera ${Math.ceil((f.until - Date.now()) / 1000)} segundos.` };
  const u = usuario.trim().toLowerCase(), email = u.includes('@') ? u : `${u}@${CFG.dominio || 'cir.pe'}`;
  try {
    const { data: d, error } = await sb.auth.signInWithPassword({ email, password: clave });
    if (error || !d?.user) {
      f.n++; if (f.n >= 5) { f.until = Date.now() + 60000; f.n = 0; } localStorage.setItem(FAIL_KEY, JSON.stringify(f));
      return { err: /network|fetch/i.test(error?.message || '') ? 'Sin conexión con el servidor.' : 'Usuario o contraseña incorrectos.' };
    }
    const pf = await perfilDe(d.user.id);
    if (!pf) { await sb.auth.signOut(); return { err: 'Esta cuenta no tiene permisos o está desactivada. Consulta con la administración.' }; }
    localStorage.removeItem(FAIL_KEY); S = pf; sessionStorage.setItem(SESS_KEY, JSON.stringify(S)); lastAct = Date.now();
    log('Inicio de sesión', pf.rol === 'guardia' ? `Turno ${pf.turno}` : 'Administración');
    return { user: { cambiar: false } };
  } catch (e) { return { err: 'Sin conexión con el servidor. Intenta de nuevo.' }; }
}
function logout(msg) {
  if (S) log('Cierre de sesión', msg ? 'por inactividad' : '');
  if (REMOTE) { setTimeout(() => sb.auth.signOut().catch(() => { }), 400); data = []; ctlData = { mios: [], pend: [] }; users = []; }
  S = null; sessionStorage.removeItem(SESS_KEY); clearPII(); applyRole();
  if (location.hash === '#inicio' || !location.hash) route(); else location.hash = '#inicio';
  toast(msg || 'Sesión cerrada');
}
function clearPII() { ['#tbody', '#tbodyCtl', '#verifyResult', '#tbodyLog', '#userList', '#kpis'].forEach(s => { const el = $(s); if (el) el.innerHTML = ''; }); closeModal(); }
['click', 'keydown', 'touchstart', 'scroll'].forEach(ev => addEventListener(ev, () => { lastAct = Date.now(); }, { passive: true }));
setInterval(() => { if (S && Date.now() - lastAct > IDLE_MS) logout('Sesión cerrada por inactividad'); }, 20000);

function applyRole() {
  const r = role(); document.body.dataset.role = r;
  $('#nav').innerHTML = NAVS[r].map(([v, l, i]) => `<a href="#${v}" data-view="${v}">${ICON[i]}<span>${l}</span></a>`).join('');
  $$('[data-only]').forEach(el => el.classList.toggle('hidden', !el.dataset.only.split(' ').includes(r)));
  $('#sessionChip').classList.toggle('hidden', !S);
  $('#footLogin').classList.toggle('hidden', !!S); $('#footLogin').previousElementSibling.classList.toggle('hidden', !!S);
  if (S) { $('#sessName').textContent = S.nombre; $('#sessRole').textContent = S.rol === 'admin' ? 'Administración' : `Seguridad · turno ${S.turno.toLowerCase()}`; $('#sessAvatar').textContent = S.nombre.trim().charAt(0).toUpperCase(); }
}
$('#btnLogout').onclick = () => logout();

/* Login */
const fLogin = $('#formLogin');
$('#pwEye').onclick = () => { const i = $('#lp'); i.type = i.type === 'password' ? 'text' : 'password'; };
fLogin.addEventListener('submit', async e => {
  e.preventDefault();
  $$('.field', fLogin).forEach(f => f.classList.remove('err'));
  const u = $('#lu').value.trim(), p = $('#lp').value;
  const bad = (id, m) => { const f = $('#' + id).closest('.field'); f.classList.add('err'); f.querySelector('.msg').textContent = m; };
  if (!u) return bad('lu', 'Ingresa tu usuario');
  if (!p) return bad('lp', 'Ingresa tu contraseña');
  const btn = fLogin.querySelector('button.btn'); btn.disabled = true; btn.textContent = 'Verificando…';
  const res = REMOTE ? await tryLoginRemote(u, p) : tryLogin(u, p);
  btn.disabled = false; btn.textContent = 'Ingresar';
  if (res.err) { bad('lp', res.err); return; }
  fLogin.reset(); applyRole();
  if (res.user.cambiar) { forcePw(res.user); return; }
  goAfterLogin(); toast(`Bienvenido/a, ${S.nombre}`);
});
function goAfterLogin() { const to = pendingView && ALLOWED[role()].includes(pendingView) ? pendingView : HOME[role()]; pendingView = null; location.hash = '#' + to; }

function pwForm(id, withCurrent) {
  return `<form id="${id}" class="pw-form" novalidate autocomplete="off">
    ${withCurrent ? `<div class="field" data-f="pc"><label>Contraseña actual</label><input type="password" name="pc" autocomplete="current-password"><span class="msg"></span></div>` : ''}
    <div class="field" data-f="p1"><label>Nueva contraseña</label><input type="password" name="p1" autocomplete="new-password" placeholder="Mínimo 8 caracteres, con letras y números"><span class="msg"></span></div>
    <div class="field" data-f="p2"><label>Repite la nueva contraseña</label><input type="password" name="p2" autocomplete="new-password"><span class="msg"></span></div>
  </form>`;
}
function readPw(form, u) {
  $$('.field', form).forEach(f => f.classList.remove('err'));
  const bad = (n, m) => { const f = form.elements[n].closest('.field'); f.classList.add('err'); f.querySelector('.msg').textContent = m; return null; };
  if (form.elements.pc && u && Seg.hashPw(form.elements.pc.value, u.salt) !== u.hash) return bad('pc', 'La contraseña actual no es correcta');
  const p1 = form.elements.p1.value, p2 = form.elements.p2.value;
  if (!pwOk(p1)) return bad('p1', 'Mínimo 8 caracteres, con letras y números');
  if (p1 === 'Asesora#2026' || p1 === 'Manana#2026' || p1 === 'Tarde#2026') return bad('p1', 'Elige una contraseña distinta a la inicial');
  if (p1 !== p2) return bad('p2', 'Las contraseñas no coinciden');
  return p1;
}
function setPw(u, pw, cambiar) { u.salt = Seg.randomString(12, 'abcdefghijklmnopqrstuvwxyz0123456789'); u.hash = Seg.hashPw(pw, u.salt); u.cambiar = cambiar; saveUsers(); }

function forcePw(user) {
  const u = users.find(x => x.usuario === user.usuario);
  openModal(`${mHead('Primer ingreso', 'Crea tu contraseña', false)}<div class="m-body"><p class="muted" style="margin-bottom:1rem">Por seguridad, debes reemplazar la contraseña inicial antes de continuar.</p>${pwForm('formForce', false)}</div>
  <div class="m-foot"><button class="btn btn-outline" id="mCancelForce">Cancelar</button><button class="btn btn-primary" id="mSavePw">Guardar y continuar</button></div>`, { lock: true });
  const go = () => { const p = readPw($('#formForce'), u); if (!p) return; setPw(u, p, false); log('Cambio de contraseña', 'primer ingreso'); closeModal(); goAfterLogin(); toast(`Contraseña actualizada. Bienvenido/a, ${S.nombre}`); };
  $('#mSavePw').onclick = go; $('#formForce').addEventListener('submit', e => { e.preventDefault(); go(); });
  $('#mCancelForce').onclick = () => { closeModal(); logout(); };
}

/* =====================================================================
   Navegación
   ===================================================================== */
const VIEWS = ['inicio', 'registro', 'lista', 'reportes', 'login', 'control', 'admin'];
let currentTab = 'individual';
function route() {
  let v = location.hash.replace('#', '') || 'inicio'; if (!VIEWS.includes(v)) v = 'inicio';
  if (!ALLOWED[role()].includes(v)) {
    if (!S && ['control', 'lista', 'reportes', 'admin'].includes(v)) { pendingView = v; location.replace('#login'); toast('Inicia sesión para continuar', 'bad'); return; }
    location.replace('#' + (S ? HOME[role()] : 'inicio')); return;
  }
  if (v === 'login' && S) { location.replace('#' + HOME[role()]); return; }
  $$('.view').forEach(s => s.classList.toggle('active', s.id === 'view-' + v));
  $$('.nav a').forEach(a => a.classList.toggle('active', a.dataset.view === v));
  document.title = `${$('#view-' + v).dataset.title} · Casa de la Identidad Regional`;
  window.scrollTo(0, 0);
  if (v === 'inicio') renderHero();
  const fresh = fn => REMOTE ? loadAll().then(() => { if (location.hash === '#' + v) fn(); }).catch(netErr) : fn();
  if (v === 'lista') fresh(() => renderList(true));
  if (v === 'reportes') fresh(() => renderReports());
  if (v === 'control') { renderControl(); refreshGuard(); }
  if (v === 'admin') fresh(() => renderAdmin());
  if (v === 'registro') { $('#successBox').classList.add('hidden'); showForm(currentTab); }
  if (v === 'login') setTimeout(() => $('#lu').focus({ preventScroll: true }), 50);
}
window.addEventListener('hashchange', route);
document.addEventListener('click', e => { const a = e.target.closest('[data-go]'); if (a) { currentTab = a.dataset.go; if (location.hash === '#registro') showForm(currentTab); } });

/* =====================================================================
   Inicio: contadores, galería
   ===================================================================== */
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
const car = $('#carousel'); let carPause = false;
const carStep = () => (car.querySelector('figure')?.getBoundingClientRect().width || 300) + 16;
$('#carNext').onclick = () => car.scrollBy({ left: carStep(), behavior: 'smooth' });
$('#carPrev').onclick = () => car.scrollBy({ left: -carStep(), behavior: 'smooth' });
['mouseenter', 'focusin', 'touchstart', 'pointerdown'].forEach(e => car.addEventListener(e, () => carPause = true, { passive: true }));
['mouseleave', 'focusout'].forEach(e => car.addEventListener(e, () => carPause = false));
setInterval(() => {
  if (carPause || document.hidden || !$('#view-inicio').classList.contains('active') || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  if (car.scrollLeft + car.clientWidth >= car.scrollWidth - 8) car.scrollTo({ left: 0, behavior: 'smooth' }); else car.scrollBy({ left: carStep(), behavior: 'smooth' });
}, 4200);
const lb = $('#lightbox');
car.addEventListener('click', e => { const f = e.target.closest('figure'); if (!f) return; $('#lbImg').src = f.querySelector('img').src; $('#lbImg').alt = f.querySelector('img').alt; $('#lbCap').textContent = f.querySelector('figcaption').textContent; lb.showModal(); });
$('#lbClose').onclick = () => lb.close(); lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });

/* =====================================================================
   Formularios de registro
   ===================================================================== */
const opt = (arr, sel, ph) => (ph ? `<option value="">${ph}</option>` : '') + arr.map(x => `<option ${x === sel ? 'selected' : ''}>${esc(x)}</option>`).join('');
const field = (id, label, input, full) => `<div class="field ${full ? 'full' : ''}" data-f="${id}"><label for="${id}">${label}</label>${input}<span class="msg"></span></div>`;

function formHTML(tipo, v = {}, ns = '', consent = false) {
  const id = n => ns + n;
  const lugares = `<datalist id="${id('lugares')}">${LUGARES.map(l => `<option value="${esc(l)}">`).join('')}</datalist>`;
  const fecha = field(id('fecha'), 'Fecha de visita', `<input type="date" id="${id('fecha')}" name="fecha" max="${today()}" value="${esc(v.fecha || today())}">`);
  const proc = field(id('procedencia'), 'Lugar de procedencia', `<input id="${id('procedencia')}" name="procedencia" list="${id('lugares')}" placeholder="Distrito, provincia, región o país" maxlength="60" value="${esc(v.procedencia || '')}">`);
  const motivo = field(id('motivo'), 'Motivo de visita', `<select id="${id('motivo')}" name="motivo">${opt(MOTIVOS, v.motivo, 'Selecciona…')}</select>`);
  const cons = consent ? `<div class="field full consent" data-f="consent"><label class="check-l"><input type="checkbox" name="consent" id="${id('consent')}"><span>Autorizo el tratamiento de mis datos personales para el control de ingreso y fines estadísticos, según el <a href="#" data-privacy>Aviso de privacidad</a> (Ley N.° 29733).</span></label><span class="msg"></span></div>` : '';
  if (tipo === 'individual') return `
    <h2>${small(ICON.user, 26)}Visitante individual</h2>
    <p class="fsec">Datos del visitante</p>
    ${field(id('nombre'), 'Nombres y apellidos', `<input id="${id('nombre')}" name="nombre" placeholder="Ej. María Quispe Vásquez" maxlength="90" value="${esc(v.nombre || '')}">`, true)}
    ${field(id('edad'), 'Edad', `<input type="number" inputmode="numeric" id="${id('edad')}" name="edad" min="0" max="120" placeholder="Años" value="${esc(v.edad ?? '')}"><small class="hint">Menores de 18 años: debe registrarlos su padre, madre o tutor.</small>`)}
    ${field(id('ocupacion'), 'Ocupación', `<input id="${id('ocupacion')}" name="ocupacion" list="${id('ocup')}" placeholder="Ej. Estudiante" maxlength="50" value="${esc(v.ocupacion || '')}"><datalist id="${id('ocup')}">${OCUPACIONES.map(o => `<option value="${o}">`).join('')}</datalist>`)}
    <p class="fsec">Datos de la visita</p>
    ${proc}${motivo}${fecha}${cons}${lugares}`;
  return `
    <h2>${small(ICON.group, 26)}Visita grupal</h2>
    <p class="fsec">Datos del grupo</p>
    ${field(id('institucion'), 'Nombre de la institución u organización', `<input id="${id('institucion')}" name="institucion" placeholder="Ej. I.E. César Vallejo" maxlength="100" value="${esc(v.institucion || '')}">`, true)}
    ${field(id('responsable'), 'Docente o responsable del grupo', `<input id="${id('responsable')}" name="responsable" placeholder="Nombre completo" maxlength="90" value="${esc(v.responsable || '')}">`)}
    ${field(id('cantidad'), 'Cantidad de visitantes', `<input type="number" inputmode="numeric" id="${id('cantidad')}" name="cantidad" min="1" max="1000" placeholder="N.º de personas" value="${esc(v.cantidad ?? '')}">`)}
    ${field(id('nivel'), 'Nivel educativo', `<select id="${id('nivel')}" name="nivel">${opt(NIVELES, v.nivel, 'Selecciona…')}</select>`)}
    <p class="fsec">Datos de la visita</p>
    ${proc}${motivo}${fecha}${cons}${lugares}`;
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
  if (req('fecha') && g('fecha') > today()) fail('fecha', 'La fecha no puede ser futura');
  if (form.elements.consent && !form.elements.consent.checked) fail('consent', 'Debes aceptar el tratamiento de datos para continuar');
  if (first) first.querySelector('input,select').focus();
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
const actions = '<div class="form-actions"><button type="reset" class="btn btn-outline">Limpiar</button><button class="btn btn-primary">Guardar registro</button></div>';
function buildForms() {
  fInd.innerHTML = formHTML('individual', {}, 'i_', true) + actions;
  fGru.innerHTML = formHTML('grupal', {}, 'g_', true) + actions;
}
function showForm(tab) {
  currentTab = tab;
  $$('.seg[data-tab]').forEach(b => { const on = b.dataset.tab === tab; b.classList.toggle('active', on); b.setAttribute('aria-selected', on); });
  fInd.classList.toggle('hidden', tab !== 'individual'); fGru.classList.toggle('hidden', tab !== 'grupal');
}
$$('.seg[data-tab]').forEach(b => b.onclick = () => { $('#successBox').classList.add('hidden'); showForm(b.dataset.tab); });

let lastCode = '';
[[fInd, 'individual'], [fGru, 'grupal']].forEach(([form, tipo]) => {
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!validate(form, tipo)) { toast('Revisa los campos marcados', 'bad'); return; }
    const btn = form.querySelector('.form-actions .btn-primary'); if (form.dataset.busy) return;
    let rec = { creado: Date.now(), consent: { at: Date.now() }, ingreso: null, ...readForm(form, tipo) };
    if (REMOTE) {
      form.dataset.busy = '1'; btn.disabled = true; btn.textContent = 'Guardando…';
      try { rec.codigo = await rpc('registrar_visita', { p: { ...readForm(form, tipo), consent: true } }); }
      catch (err) { console.error(err); toast(/fecha_invalida|datos_incompletos|sin_consentimiento/.test(err?.message || '') ? 'Revisa los datos ingresados.' : 'No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.', 'bad'); return; }
      finally { delete form.dataset.busy; btn.disabled = false; btn.textContent = 'Guardar registro'; }
    } else {
      Object.assign(rec, { id: uid(), codigo: newCode() }); data.push(rec); save(); if (S) log('Registro nuevo', `${rec.codigo} · ${nameOf(rec)}`);
    }
    buildForms(); fInd.classList.add('hidden'); fGru.classList.add('hidden');
    showSuccess(rec);
  });
  form.addEventListener('input', e => e.target.closest('.field')?.classList.remove('err'));
  form.addEventListener('change', e => e.target.closest('.field')?.classList.remove('err'));
});
function showSuccess(rec) {
  lastCode = rec.codigo;
  $('#successMsg').textContent = rec.tipo === 'individual' ? `Se registró la visita de ${rec.nombre}.` : `Se registró la visita de ${rec.institucion} con ${rec.cantidad} ${rec.cantidad === 1 ? 'persona' : 'personas'}.`;
  $('#ticketCode').textContent = rec.codigo;
  $('#ticketInfo').textContent = `Visita del ${fmtDate(rec.fecha)} · Muestra este código al guardia de seguridad al ingresar.`;
  const qr = $('#ticketQR'); qr.innerHTML = '';
  if (window.qrcode) { try { const q = window.qrcode(0, 'M'); q.addData(rec.codigo); q.make(); qr.innerHTML = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); } catch { } }
  const after = $('#btnAfter');
  after.classList.toggle('hidden', !S);
  if (S) { after.href = S.rol === 'admin' ? '#lista' : '#control'; after.textContent = S.rol === 'admin' ? 'Ver lista de visitantes' : 'Ir al control de ingreso'; }
  $('#successBox').classList.remove('hidden'); window.scrollTo({ top: 0, behavior: 'smooth' });
  toast('Registro guardado correctamente');
}
$('#btnCopy').onclick = async () => { try { await navigator.clipboard.writeText(lastCode); toast('Código copiado'); } catch { prompt('Copia tu código:', lastCode); } };
$('#btnOtro').onclick = () => { $('#successBox').classList.add('hidden'); showForm(currentTab); window.scrollTo({ top: 0 }); };

/* =====================================================================
   Control de ingreso (guardias)
   ===================================================================== */
let ctlTab = 'mios', ctlQ = '';
const ingBadge = r => r.ingreso ? `<span class="badge ok">${small(ICON.check, 12)}${hhmm(r.ingreso.at)} · ${esc(r.ingreso.turno)}</span>` : '<span class="badge pend">Pendiente</span>';
const typeBadge = r => `<span class="badge ${r.tipo}">${r.tipo === 'grupal' ? small(ICON.group) + 'Grupal' : small(ICON.user) + 'Individual'}</span>`;
const who = r => `<td class="main who c-who"><b>${esc(nameOf(r))}</b><small>${r.tipo === 'grupal' ? 'Resp.: ' + esc(r.responsable) + ' · ' + esc(r.nivel) : esc(r.ocupacion) + ' · ' + r.edad + ' años'}</small></td>`;
const viewBtn = id => `<button class="ibtn" data-act="ver" data-id="${id}" aria-label="Ver registro" title="Ver">${ICON.eye}</button>`;

function ctlSets() {
  if (REMOTE) return { mios: ctlData.mios, pend: ctlData.pend };
  const hoy = today();
  return { mios: data.filter(r => r.ingreso && r.ingreso.turno === S.turno && isoOf(r.ingreso.at) === hoy).sort((a, b) => b.ingreso.at - a.ingreso.at),
           pend: data.filter(r => r.fecha === hoy && !r.ingreso).sort((a, b) => nameOf(a).localeCompare(nameOf(b), 'es')) };
}
function renderControl() {
  if (!S || S.rol !== 'guardia') return;
  $('#ctlTurno').textContent = `Turno ${S.turno} · ${new Date().toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' })}`;
  const { mios, pend } = ctlSets();
  $('#stMios').textContent = mios.length; $('#stMiosP').textContent = `${fmtN(sum(mios.map(personas)))} personas`;
  $('#stPend').textContent = pend.length; $('#stPendP').textContent = `${fmtN(sum(pend.map(personas)))} personas`;
  $$('.seg[data-ctl]').forEach(b => b.classList.toggle('active', b.dataset.ctl === ctlTab));
  $('#ctlSearchBox').classList.toggle('hidden', ctlTab !== 'pend');
  let rows = ctlTab === 'mios' ? mios : pend;
  if (ctlTab === 'pend' && ctlQ) { const q = norm(ctlQ); rows = rows.filter(r => [r.nombre, r.institucion, r.responsable, r.codigo].some(x => norm(x).includes(q))); }
  $('#theadCtl').innerHTML = ctlTab === 'mios'
    ? '<tr><th>Hora</th><th>Código</th><th>Tipo</th><th>Visitante / Institución</th><th class="num">Personas</th><th class="actions-h">Ver</th></tr>'
    : '<tr><th>Código</th><th>Tipo</th><th>Visitante / Institución</th><th>Procedencia</th><th class="num">Personas</th><th class="actions-h">Acción</th></tr>';
  $('#tbodyCtl').innerHTML = rows.map(r => ctlTab === 'mios'
    ? `<tr><td class="c-hora" data-label="Hora"><b>${hhmm(r.ingreso.at)}</b></td><td class="c-code" data-label="Código"><span class="code">${esc(r.codigo)}</span></td><td class="c-tipo" data-label="Tipo">${typeBadge(r)}</td>${who(r)}<td class="num c-pers" data-label="Personas"><span class="pcount">${personas(r)}</span></td><td class="acts c-acts"><div class="actions">${viewBtn(r.id)}</div></td></tr>`
    : `<tr><td class="c-code" data-label="Código"><span class="code">${esc(r.codigo)}</span></td><td class="c-tipo" data-label="Tipo">${typeBadge(r)}</td>${who(r)}<td class="c-proc" data-label="Procedencia">${esc(r.procedencia)}</td><td class="num c-pers" data-label="Personas"><span class="pcount">${personas(r)}</span></td><td class="acts c-acts"><div class="actions"><button class="btn btn-primary sm" data-verify="${esc(r.codigo)}">Verificar</button></div></td></tr>`).join('');
  $('#tablaCtl').dataset.tab = ctlTab; $('#tablaCtl').classList.toggle('hidden', !rows.length);
  $('#emptyCtl').classList.toggle('hidden', !!rows.length);
  $('#emptyCtlT').textContent = ctlTab === 'mios' ? 'Aún no hay ingresos en tu turno' : (ctlQ ? 'Sin coincidencias' : 'No hay visitantes pendientes hoy');
  $('#emptyCtlP').textContent = ctlTab === 'mios' ? 'Cuando confirmes ingresos aparecerán aquí.' : 'Los registros de hoy que aún no ingresaron aparecerán aquí.';
}
$$('.seg[data-ctl]').forEach(b => b.onclick = () => { ctlTab = b.dataset.ctl; renderControl(); });
$('#ctlSearch').addEventListener('input', e => { ctlQ = e.target.value; renderControl(); });
$('#tbodyCtl').addEventListener('click', e => {
  const v = e.target.closest('[data-verify]'); if (v) { $('#codeIn').value = v.dataset.verify; verify(v.dataset.verify); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  const a = e.target.closest('[data-act="ver"]'); if (a) { const r = [...ctlData.mios, ...ctlData.pend, ...data].find(x => x.id === a.dataset.id); if (r) viewRecord(r, false); }
});

const dlItem = (k, v, full) => `<div class="${full ? 'full' : ''}"><small>${k}</small><b>${esc(v)}</b></div>`;
function detailGrid(r) {
  const g = r.tipo === 'grupal';
  return `<div class="dl">${g ? dlItem('Institución u organización', r.institucion, true) + dlItem('Docente o responsable', r.responsable) + dlItem('Cantidad de visitantes', r.cantidad) + dlItem('Nivel educativo', r.nivel)
    : dlItem('Nombres y apellidos', r.nombre, true) + dlItem('Edad', r.edad + ' años') + dlItem('Ocupación', r.ocupacion)}
    ${dlItem('Lugar de procedencia', r.procedencia)}${dlItem('Motivo de visita', r.motivo)}${dlItem('Fecha de visita', fmtDate(r.fecha))}</div>`;
}
/* ---- Lector de QR con la cámara ---- */
let scanStream = null, scanOn = false;
function stopScan() { scanOn = false; if (scanStream) { scanStream.getTracks().forEach(t => t.stop()); scanStream = null; } }
modal.addEventListener('close', stopScan);
async function startScan() {
  openModal(`${mHead('Lector de QR', 'Apunta al código')}<div class="m-body"><div class="scanner"><video id="scanVideo" playsinline muted></video><div class="scan-frame"><i></i></div></div><p class="muted scan-msg" id="scanMsg">Iniciando cámara…</p></div><div class="m-foot"><button class="btn btn-outline" data-close>Escribir código manualmente</button></div>`);
  const msg = t => { const m = $('#scanMsg'); if (m) m.textContent = t; };
  if (!navigator.mediaDevices?.getUserMedia) return msg('Este navegador no permite usar la cámara aquí. Escribe el código manualmente.');
  try {
    scanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false });
  } catch (err) { return msg(err.name === 'NotAllowedError' ? 'Permiso de cámara denegado. Actívalo en el navegador o escribe el código.' : 'No se pudo abrir la cámara. Escribe el código manualmente.'); }
  const video = $('#scanVideo'); if (!video) return stopScan();
  video.srcObject = scanStream; await video.play().catch(() => { }); scanOn = true; msg('Acerca el código QR a la cámara…');
  const detector = 'BarcodeDetector' in window ? new BarcodeDetector({ formats: ['qr_code'] }) : null;
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
  const found = text => {
    const m = String(text).toUpperCase().match(/CIR-[A-Z0-9]{5}/); if (!m) return false;
    stopScan(); navigator.vibrate?.(120); closeModal(); codeIn.value = m[0]; verify(m[0]); return true;
  };
  const tick = async () => {
    if (!scanOn) return;
    try {
      if (video.readyState >= 2 && video.videoWidth) {
        if (detector) { const r = await detector.detect(video); if (r[0] && found(r[0].rawValue)) return; }
        else if (window.jsQR) {
          const w = Math.min(640, video.videoWidth), h = Math.round(video.videoHeight * w / video.videoWidth); cv.width = w; cv.height = h; cx.drawImage(video, 0, 0, w, h);
          const q = jsQR(cx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' }); if (q && found(q.data)) return;
        }
      }
    } catch { }
    setTimeout(() => requestAnimationFrame(tick), 120);
  };
  tick();
}
$('#btnScan').onclick = startScan;

const fCode = $('#formVerify'), codeIn = $('#codeIn');
codeIn.addEventListener('input', () => { codeIn.value = codeIn.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''); });
fCode.addEventListener('submit', e => { e.preventDefault(); verify(codeIn.value); });
async function verify(raw) {
  let c = raw.trim().toUpperCase().replace(/\s+/g, ''); if (/^[A-Z0-9]{5}$/.test(c)) c = 'CIR-' + c;
  const box = $('#verifyResult');
  if (!c) { box.innerHTML = ''; return; }
  let r, hoy = today();
  if (REMOTE) {
    box.innerHTML = '<p class="muted" style="margin-top:1rem">Verificando…</p>';
    try { const j = await rpc('verificar_codigo', { p_codigo: c }); if (j.encontrado) { r = mapRow(j.registro); hoy = j.hoy; } } catch (e) { box.innerHTML = ''; return netErr(e); }
  } else r = data.find(x => x.codigo === c);
  if (!r) { log('Código no encontrado', c); box.innerHTML = `<div class="vres bad"><div class="vicon">${ICON.x}</div><div><h3>Código no registrado</h3><p>El código <b>${esc(c)}</b> no existe. Revisa que esté bien escrito o búscalo por nombre en “Pendientes de hoy”.</p></div></div>`; return; }
  let state, body = '';
  if (r.ingreso) { state = 'warn'; body = `<p><b>Este código ya fue utilizado.</b> Ingresó a las ${hhmm(r.ingreso.at)} (turno ${esc(r.ingreso.turno)}) · verificado por ${esc(r.ingreso.por)}.</p>`; }
  else if (r.fecha !== hoy) { state = 'warn'; body = `<p><b>No corresponde a hoy.</b> Este registro es para el ${fmtDate(r.fecha)}. Pide al visitante que registre una nueva visita.</p>`; }
  else { state = 'ok'; body = `<p><b>Registro válido para hoy.</b> Verifica los datos y confirma el ingreso.</p>`; }
  box.innerHTML = `<div class="vres ${state}"><div class="vicon">${state === 'ok' ? ICON.check : ICON.warn}</div><div class="vbody"><h3>${esc(nameOf(r))} <span class="code">${esc(r.codigo)}</span></h3>${body}${detailGrid(r)}
    ${state === 'ok' ? `<button class="btn btn-gold btn-block" id="btnConfirm">Confirmar ingreso · ${personas(r)} ${personas(r) === 1 ? 'persona' : 'personas'}</button>` : ''}</div></div>`;
  if (state === 'ok') $('#btnConfirm').onclick = async () => {
    const btn = $('#btnConfirm'); btn.disabled = true;
    if (REMOTE) {
      try {
        const j = await rpc('confirmar_ingreso', { p_codigo: r.codigo });
        if (!j.ok) { toast(j.motivo === 'ya_ingreso' ? 'Este código ya fue utilizado' : j.motivo === 'otra_fecha' ? 'El registro no es de hoy' : 'No se pudo confirmar', 'bad'); verify(r.codigo); refreshGuard(); return; }
      } catch (e) { btn.disabled = false; return netErr(e); }
      r.ingreso = { at: Date.now(), turno: S.turno, por: S.usuario };
    } else {
      r.ingreso = { at: Date.now(), turno: S.turno, por: S.usuario }; save();
      log('Ingreso confirmado', `${r.codigo} · ${nameOf(r)} · ${personas(r)} pers.`);
    }
    codeIn.value = '';
    box.innerHTML = `<div class="vres ok"><div class="vicon">${ICON.check}</div><div><h3>Ingreso registrado</h3><p><b>${esc(nameOf(r))}</b> · ${hhmm(r.ingreso.at)} · turno ${esc(S.turno)}</p></div></div>`;
    toast('Ingreso confirmado'); REMOTE ? refreshGuard() : renderControl();
  };
}

/* =====================================================================
   Lista de visitantes (administración)
   ===================================================================== */
const F = { q: '', desde: '', hasta: '', tipo: '', proc: '', estado: '', orden: 'fecha-desc' };
let shown = 15;
function filtered() {
  const q = norm(F.q);
  const rows = data.filter(r =>
    (!q || [r.nombre, r.institucion, r.responsable, r.codigo].some(x => norm(x).includes(q))) &&
    (!F.desde || r.fecha >= F.desde) && (!F.hasta || r.fecha <= F.hasta) &&
    (!F.tipo || r.tipo === F.tipo) && (!F.proc || r.procedencia === F.proc) &&
    (!F.estado || (F.estado === 'si' ? !!r.ingreso : !r.ingreso)));
  const nm = r => norm(nameOf(r));
  const sorters = { 'fecha-desc': (a, b) => b.fecha.localeCompare(a.fecha) || b.creado - a.creado, 'fecha-asc': (a, b) => a.fecha.localeCompare(b.fecha) || a.creado - b.creado, nombre: (a, b) => nm(a).localeCompare(nm(b)), personas: (a, b) => personas(b) - personas(a) };
  return rows.sort(sorters[F.orden]);
}
function fillProcSelect() {
  const sel = $('#fProc'), vals = [...new Set(data.map(r => r.procedencia))].sort((a, b) => a.localeCompare(b, 'es'));
  sel.innerHTML = '<option value="">Todas</option>' + vals.map(v => `<option ${v === F.proc ? 'selected' : ''}>${esc(v)}</option>`).join('');
}
function renderList(reset) {
  if (role() !== 'admin') return;
  if (reset) shown = 15;
  fillProcSelect();
  const rows = filtered(), total = rows.length, vis = rows.slice(0, shown), ppl = sum(rows.map(personas));
  $('#resultCount').textContent = `${fmtN(total)} ${total === 1 ? 'registro' : 'registros'} · ${fmtN(ppl)} ${ppl === 1 ? 'persona' : 'personas'}`;
  const chips = [];
  if (F.q) chips.push(`“${F.q}”`); if (F.tipo) chips.push(F.tipo === 'individual' ? 'Individual' : 'Grupal'); if (F.proc) chips.push(F.proc);
  if (F.estado) chips.push(F.estado === 'si' ? 'Ingresaron' : 'Pendientes'); if (F.desde) chips.push('Desde ' + fmtDate(F.desde)); if (F.hasta) chips.push('Hasta ' + fmtDate(F.hasta));
  $('#resultChips').innerHTML = chips.map(c => `<span class="chip">${esc(c)}</span>`).join('');
  $('#filterDot').classList.toggle('hidden', !(F.desde || F.hasta || F.tipo || F.proc || F.estado));
  $('#emptyList').classList.toggle('hidden', total > 0); $('#tabla').classList.toggle('hidden', total === 0);
  $('#btnMas').classList.toggle('hidden', total <= shown); $('#btnMas').textContent = `Mostrar más registros (${Math.max(0, total - shown)} restantes)`;
  $('#tbody').innerHTML = vis.map((r, i) => `<tr style="animation-delay:${Math.min(i, 15) * 25}ms">
      <td class="c-fecha" data-label="Fecha">${fmtDate(r.fecha)}</td>
      <td class="c-code" data-label="Código"><span class="code">${esc(r.codigo || '—')}</span></td>
      <td class="c-tipo" data-label="Tipo">${typeBadge(r)}</td>${who(r)}
      <td class="c-proc" data-label="Procedencia">${esc(r.procedencia)}</td>
      <td class="c-mot" data-label="Motivo">${esc(r.motivo)}</td>
      <td class="num c-pers" data-label="Personas"><span class="pcount">${personas(r)}</span></td>
      <td class="c-ing" data-label="Ingreso">${ingBadge(r)}</td>
      <td class="acts c-acts"><div class="actions">${viewBtn(r.id)}
        <button class="ibtn" data-act="edit" data-id="${r.id}" aria-label="Editar registro" title="Editar">${ICON.edit}</button>
        <button class="ibtn del" data-act="del" data-id="${r.id}" aria-label="Eliminar registro" title="Eliminar">${ICON.del}</button></div></td></tr>`).join('');
}
let tq; $('#q').addEventListener('input', e => { clearTimeout(tq); tq = setTimeout(() => { F.q = e.target.value; renderList(true); }, 150); });
[['fDesde', 'desde'], ['fHasta', 'hasta'], ['fTipo', 'tipo'], ['fProc', 'proc'], ['fEstado', 'estado'], ['fOrden', 'orden']].forEach(([id, k]) => $('#' + id).addEventListener('change', e => { F[k] = e.target.value; renderList(true); }));
$('#btnLimpiar').onclick = () => { Object.assign(F, { q: '', desde: '', hasta: '', tipo: '', proc: '', estado: '', orden: 'fecha-desc' }); ['q', 'fDesde', 'fHasta', 'fTipo', 'fProc', 'fEstado'].forEach(i => $('#' + i).value = ''); $('#fOrden').value = 'fecha-desc'; renderList(true); };
$('#filterToggle').onclick = e => { const o = $('#filters').classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', o); };
$('#btnMas').onclick = () => { shown += 15; renderList(); };
$('#tbody').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || role() !== 'admin') return;
  const r = data.find(x => x.id === b.dataset.id); if (!r) return;
  ({ ver: () => viewRecord(r, true), edit: () => editRecord(r), del: () => delRecord(r) })[b.dataset.act]();
});

function viewRecord(r, canEdit) {
  const ing = r.ingreso ? `Ingresó el ${stamp(r.ingreso.at)} · turno ${r.ingreso.turno} · verificado por ${r.ingreso.por}` : 'Aún no ha ingresado';
  openModal(`${mHead(r.tipo === 'grupal' ? 'Visita grupal' : 'Visita individual', esc(nameOf(r)))}
  <div class="m-body">${detailGrid(r)}<div class="dl" style="margin-top:.8rem">${dlItem('Código de visita', r.codigo || '—')}${dlItem('Estado de ingreso', ing)}</div></div>
  <div class="m-foot"><button class="btn btn-outline" data-close>Cerrar</button>${canEdit ? '<button class="btn btn-primary" id="mEdit">Editar información</button>' : ''}</div>`);
  if (canEdit) $('#mEdit').onclick = () => editRecord(r);
}
function editRecord(r) {
  openModal(`${mHead('Edición de información', 'Corregir registro')}
  <div class="m-body"><p class="muted" style="margin-bottom:1rem">Código: <span class="code">${esc(r.codigo)}</span></p><form class="form" id="formEdit" novalidate autocomplete="off">${formHTML(r.tipo, r, 'e_')}</form></div>
  <div class="m-foot"><button class="btn btn-outline" data-close>Cancelar</button><button class="btn btn-primary" id="mSave">Guardar cambios</button></div>`);
  const form = $('#formEdit');
  const submit = () => {
    if (!validate(form, r.tipo)) { toast('Revisa los campos marcados', 'bad'); return; }
    const vals = readForm(form, r.tipo);
    const done = () => { Object.assign(r, vals); save(); log('Edición de registro', `${r.codigo} · ${nameOf(r)}`); closeModal(); renderList(); toast('Registro actualizado'); };
    if (!REMOTE) return done();
    sb.from('visitas').update(vals).eq('id', r.id).select('id').then(({ data: rows, error }) => { if (error || !rows?.length) return netErr(error || new Error('sin permiso')); done(); });
  };
  form.addEventListener('submit', e => { e.preventDefault(); submit(); });
  form.addEventListener('input', e => e.target.closest('.field')?.classList.remove('err'));
  $('#mSave').onclick = submit;
}
function delRecord(r) {
  openModal(`<div class="m-body"><div class="confirm"><div class="warn">${ICON.warn}</div><h2>¿Eliminar este registro?</h2>
  <p class="muted" style="margin-top:.4rem">${esc(nameOf(r))} · ${fmtDate(r.fecha)}<br>Esta acción no se puede deshacer.</p></div></div>
  <div class="m-foot" style="justify-content:center"><button class="btn btn-outline" data-close>Cancelar</button><button class="btn btn-danger" id="mDel">Sí, eliminar</button></div>`);
  $('#mDel').onclick = async () => {
    if (REMOTE) { const { data: rows, error } = await sb.from('visitas').delete().eq('id', r.id).select('id'); if (error || !rows?.length) return netErr(error || new Error('sin permiso')); }
    data = data.filter(x => x.id !== r.id); save(); log('Registro eliminado', `${r.codigo} · ${nameOf(r)}`); closeModal(); renderList(); toast('Registro eliminado');
  };
}

/* =====================================================================
   Reportes (administración)
   ===================================================================== */
const R = { desde: '', hasta: '', gran: 'mes' };
const repRows = () => data.filter(r => (!R.desde || r.fecha >= R.desde) && (!R.hasta || r.fecha <= R.hasta));
function groupBy(rows, keyFn) {
  const m = new Map(); rows.forEach(r => { const k = keyFn(r); if (k == null) return; m.set(k, (m.get(k) || 0) + personas(r)); });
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
  const ind = rows.filter(r => r.tipo === 'individual'), gru = rows.filter(r => r.tipo === 'grupal'), pInd = ind.length, pGru = sum(gru.map(personas));
  return { rows, ind, gru, pInd, pGru, total: pInd + pGru, ingresaron: rows.filter(r => r.ingreso).length,
    proc: groupBy(rows, r => r.procedencia), motivo: groupBy(rows, r => r.motivo), edad: edadData(rows),
    inst: (() => { const m = new Map(); gru.forEach(r => { const o = m.get(r.institucion) || { label: r.institucion, visitas: 0, value: 0 }; o.visitas++; o.value += personas(r); m.set(r.institucion, o); }); return [...m.values()].sort((a, b) => b.value - a.value); })() };
}
function renderReports() {
  if (role() !== 'admin') return;
  $('#rDesde').value = R.desde; $('#rHasta').value = R.hasta;
  const s = computeStats(repRows());
  $('#kpis').innerHTML = [
    ['Total de visitantes', s.total, 'personas registradas'],
    ['Visitas registradas', s.rows.length, `${s.ind.length} individuales · ${s.gru.length} grupales`],
    ['Visitantes individuales', s.pInd, s.total ? Math.round(s.pInd / s.total * 100) + '% del total' : '—'],
    ['En grupos', s.pGru, s.total ? Math.round(s.pGru / s.total * 100) + '% del total' : '—']
  ].map(([t, , sub]) => `<div class="kpi"><small>${t}</small><b data-count="0">0</b><span>${sub}</span></div>`).join('');
  $$('#kpis b').forEach((b, i) => countUp(b, [s.total, s.rows.length, s.pInd, s.pGru][i]));
  const parts = [{ label: 'Individuales', value: s.pInd, color: '#b5472f' }, { label: 'En grupos', value: s.pGru, color: '#1f6f6b' }];
  const C = 2 * Math.PI * 78; let off = 0;
  $('#chTipo').innerHTML = s.total ? `<div class="donut"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="78" stroke="#f3e8cd"/>${parts.map(p => { const len = p.value / s.total * C; const el = `<circle cx="100" cy="100" r="78" stroke="${p.color}" stroke-dasharray="0 ${C}" data-len="${len}" stroke-dashoffset="${-off}"/>`; off += len; return el; }).join('')}</svg><div class="c"><b>${fmtN(s.total)}</b><span>personas</span></div></div>
    <div class="legend">${parts.map(p => `<div><i style="background:${p.color}"></i>${p.label}<b>${fmtN(p.value)}</b><em>${Math.round(p.value / s.total * 100)}%</em></div>`).join('')}</div>` : '<div class="nodata">Sin datos en este periodo</div>';
  requestAnimationFrame(() => requestAnimationFrame(() => $$('#chTipo circle[data-len]').forEach(c => c.setAttribute('stroke-dasharray', `${Math.max(0, c.dataset.len - 3)} ${C}`))));
  hbars('#chProc', s.proc.slice(0, 8), ''); hbars('#chMotivo', s.motivo.slice(0, 8), 'teal');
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
  const el = $(sel), max = Math.max(...items.map(i => i.value), 0);
  if (!max) { el.innerHTML = `<div class="nodata" style="width:100%;align-self:center">${emptyMsg || 'Sin datos en este periodo'}</div>`; return; }
  el.innerHTML = items.map(i => `<div class="col"><div class="bar" data-h="${i.value / max * 100}" title="${esc(i.label)}: ${i.value}"><em>${fmtN(i.value)}</em></div><div class="lab">${esc(i.label).replace(' · ', '<br>')}</div></div>`).join('');
  requestAnimationFrame(() => requestAnimationFrame(() => $$('.bar', el).forEach(b => b.style.height = `calc((100% - 2.6rem) * ${b.dataset.h / 100})`)));
}
function renderTime(rows) {
  $$('#gran button').forEach(b => b.classList.toggle('on', b.dataset.g === R.gran));
  const all = timeBuckets(rows, R.gran), lim = { dia: 14, semana: 12, mes: 12, anio: 10 }[R.gran];
  $('#timeSub').textContent = all.length > lim ? `Últimos ${lim} periodos` : 'Personas por ' + { dia: 'día', semana: 'semana', mes: 'mes', anio: 'año' }[R.gran];
  columns('#chFecha', all.slice(-lim), '');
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

/* =====================================================================
   Exportación a Excel (administración)
   ===================================================================== */
const HEAD = ['Código', 'Fecha', 'Tipo de visita', 'Nombres y apellidos', 'Edad', 'Ocupación', 'Institución u organización', 'Docente o responsable', 'Nivel educativo', 'Cantidad de visitantes', 'Lugar de procedencia', 'Motivo de visita', 'Estado de ingreso', 'Fecha y hora de ingreso', 'Turno', 'Verificado por'];
const toRow = r => [r.codigo || '', fmtDate(r.fecha), r.tipo === 'grupal' ? 'Grupal' : 'Individual', r.nombre || '', r.edad ?? '', r.ocupacion || '', r.institucion || '', r.responsable || '', r.nivel || '', personas(r), r.procedencia, r.motivo, r.ingreso ? 'Ingresó' : 'Pendiente', r.ingreso ? stamp(r.ingreso.at) : '', r.ingreso?.turno || '', r.ingreso?.por || ''];
/* ---------- Diseño institucional del Excel (ExcelJS) ---------- */
const XL = { wine: '5E1520', terra: 'B5472F', ochre: 'E3A72F', gold: 'F3C969', cream: 'FBF6EA', zebra: 'F8F1E7', line: 'DCC9B6', ink: '2B1A17', muted: '7A6A62', ok: '1F7A4D', warn: 'B07808', white: 'FFFFFF' };
const xc = c => ({ argb: 'FF' + c });
const xlFill = c => ({ type: 'pattern', pattern: 'solid', fgColor: xc(c) });
const xlLine = (c = XL.line, style = 'thin') => ({ style, color: xc(c) });
const xlBox = (c, style) => { const b = xlLine(c, style); return { top: b, left: b, bottom: b, right: b }; };
const xlFont = (o = {}) => ({ name: 'Calibri', size: 10, ...o, color: xc(o.color || XL.ink) });
const xlPct = (v, t) => (t ? v / t : 0);
const xlBar = (v, max, len) => (v > 0 && max > 0 ? '█'.repeat(Math.max(1, Math.round(v / max * len))) : '');
const xlCut = (t, k) => { t = String(t ?? ''); return t.length > k ? t.slice(0, k - 1) + '…' : t; };
const xlFit = (w, min = 112) => { const t = w.reduce((a, b) => a + b, 0); return t < min ? w.map(x => x + (min - t) / w.length) : w; };
const XL_FOOT = 'Documento generado por el Sistema de Registro de Visitantes · Casa de la Identidad Regional · Trujillo, La Libertad, Perú';

// Carga un logo y lo reduce en un canvas (evita incrustar imágenes muy pesadas)
function xlLogo(src, h) {
  return new Promise(res => {
    const img = new Image();
    img.onload = () => {
      try {
        const H = h * 2, W = Math.round(img.width * H / img.height), c = document.createElement('canvas');
        c.width = W; c.height = H; c.getContext('2d').drawImage(img, 0, 0, W, H);
        res({ data: c.toDataURL('image/png'), w: Math.round(W / 2), h });
      } catch { res(null); }
    };
    img.onerror = () => res(null); img.src = src;
  });
}

// Hoja con la cabecera institucional (logos, títulos, franja, datos del reporte)
function xlSheet(wb, ctx, name, w, title, freeze) {
  const n = w.length;
  const ws = wb.addWorksheet(name.slice(0, 31), {
    views: [freeze ? { state: 'frozen', ySplit: freeze, showGridLines: false } : { showGridLines: false }],
    properties: { tabColor: xc(XL.wine) },
    pageSetup: { paperSize: 9, orientation: n > 6 ? 'landscape' : 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, horizontalCentered: true, margins: { left: .4, right: .4, top: .5, bottom: .6, header: .25, footer: .3 } },
    headerFooter: { oddFooter: '&L&8Casa de la Identidad Regional · Gobierno Regional La Libertad&R&8Página &P de &N' }
  });
  if (freeze) ws.pageSetup.printTitlesRow = `${freeze}:${freeze}`;
  w.forEach((x, i) => { ws.getColumn(i + 1).width = x; });
  const last = ws.getColumn(n).letter;
  const put = (r, value, font, height, fill, align = 'center') => {
    if (n > 1) ws.mergeCells(`A${r}:${last}${r}`);
    const c = ws.getCell(`A${r}`);
    c.value = value; c.font = font; c.alignment = { horizontal: align, vertical: 'middle', wrapText: true, indent: align === 'left' ? 1 : 0 };
    if (fill) for (let i = 1; i <= n; i++) ws.getRow(r).getCell(i).fill = fill;
    if (height) ws.getRow(r).height = height;
    return c;
  };
  put(1, 'GOBIERNO REGIONAL LA LIBERTAD', xlFont({ bold: true, color: XL.muted }), 20);
  put(2, 'CASA DE LA IDENTIDAD REGIONAL', { name: 'Cambria', size: 18, bold: true, color: xc(XL.wine) }, 28);
  put(3, 'Monumento Histórico · Patrimonio Cultural de la Nación', xlFont({ size: 9, italic: true, color: XL.muted }), 16);
  put(4, '', xlFont({ size: 2 }), 5, xlFill(XL.ochre));
  put(5, title.toUpperCase(), xlFont({ size: 13, bold: true, color: XL.white }), 26, xlFill(XL.wine));
  const lb = t => ({ font: xlFont({ size: 9, bold: true, color: XL.wine }), text: t });
  const tx = t => ({ font: xlFont({ size: 9 }), text: t });
  put(6, { richText: [lb('Periodo: '), tx(ctx.meta.periodo + '      '), lb('Generado: '), tx(ctx.gen + '      '), lb('Responsable: '), tx((S && S.nombre) || '—')] }, xlFont({ size: 9 }), 20, xlFill(XL.cream));
  for (let i = 1; i <= n; i++) ws.getRow(6).getCell(i).border = { bottom: xlLine() };
  ws.getRow(7).height = 8;

  // Logos anclados en píxeles exactos: Gobierno Regional a la izquierda, Casa a la derecha
  const px = w.map(x => Math.round(x * 7)), sum = px.reduce((a, b) => a + b, 0), EMU = 9525;
  const at = (x, y) => { let acc = 0, i = 0; while (i < n - 1 && acc + px[i] <= x) acc += px[i++]; return { nativeCol: i, nativeColOff: Math.max(0, Math.round((x - acc) * EMU)), nativeRow: 0, nativeRowOff: Math.round(y * EMU) }; };
  const top = h => Math.max(4, Math.round((88 - h) / 2));
  if (ctx.goreId !== null) ws.addImage(ctx.goreId, { tl: at(12, top(ctx.gore.h)), ext: { width: ctx.gore.w, height: ctx.gore.h }, editAs: 'absolute' });
  if (ctx.casaId !== null) ws.addImage(ctx.casaId, { tl: at(Math.max(0, sum - ctx.casa.w - 12), top(ctx.casa.h)), ext: { width: ctx.casa.w, height: ctx.casa.h }, editAs: 'absolute' });
  return { ws, put, n };
}

function xlFoot(ws, put, r, n) {
  put(r, XL_FOOT, xlFont({ size: 8, italic: true, color: XL.muted }), 16);
  for (let i = 1; i <= n; i++) ws.getRow(r).getCell(i).border = { top: xlLine(XL.ochre) };
}

// Tabla con estilo: encabezado terracota, filas cebra, barras, totales. Devuelve la última fila usada.
function xlTable(ws, r0, c0, head, rows, o = {}) {
  const span = o.span || head.map(() => 1), col = [];
  let cc = c0; span.forEach(k => { col.push(cc); cc += k; });
  const each = (r, i, f) => { for (let k = col[i]; k < col[i] + span[i]; k++) f(ws.getRow(r).getCell(k)); };
  const master = (r, i) => { if (span[i] > 1) ws.mergeCells(r, col[i], r, col[i] + span[i] - 1); return ws.getRow(r).getCell(col[i]); };
  const fmt = o.fmt || {}, est = head.indexOf('Estado de ingreso');

  ws.getRow(r0).height = 30;
  head.forEach((h, i) => {
    const c = master(r0, i); c.value = h;
    each(r0, i, x => {
      x.font = xlFont({ bold: true, color: XL.white }); x.fill = xlFill(XL.terra);
      x.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      x.border = { top: xlLine(XL.wine, 'medium'), bottom: xlLine(XL.wine, 'medium'), left: xlLine(XL.white), right: xlLine(XL.white) };
    });
  });

  if (!rows.length) {
    const r = r0 + 1; ws.mergeCells(r, c0, r, cc - 1);
    const c = ws.getRow(r).getCell(c0); c.value = 'Sin datos en el periodo seleccionado';
    c.font = xlFont({ italic: true, color: XL.muted }); c.alignment = { horizontal: 'center', vertical: 'middle' };
    for (let k = c0; k < cc; k++) ws.getRow(r).getCell(k).border = xlBox(XL.line);
    ws.getRow(r).height = 20; return r;
  }

  rows.forEach((r, k) => {
    const rr = r0 + 1 + k; let wraps = false;
    r.forEach((v, i) => {
      const c = master(rr, i), num = typeof v === 'number', bar = i === o.barCol;
      const long = !num && !bar && String(v ?? '').length > span[i] * (ws.getColumn(col[i]).width || 10) - 2;
      if (long) wraps = true;
      c.value = v === '' || v === undefined ? null : v;
      if (fmt[i]) c.numFmt = fmt[i]; else if (num && Number.isInteger(v) && Math.abs(v) >= 1000) c.numFmt = '#,##0';
      each(rr, i, x => {
        x.font = bar ? { name: 'Consolas', size: 9, color: xc(k === 0 ? XL.wine : XL.terra) }
          : i === est && v ? xlFont({ bold: true, color: v === 'Ingresó' ? XL.ok : XL.warn })
          : xlFont({ bold: i === 0 && !!o.boldFirst });
        x.alignment = { vertical: 'middle', horizontal: num ? 'center' : 'left', indent: num || bar ? 0 : 1, wrapText: long };
        x.border = xlBox(XL.line);
        if (k % 2) x.fill = xlFill(XL.zebra);
      });
    });
    if (!wraps) ws.getRow(rr).height = o.rowH || 18;
  });

  let end = r0 + rows.length;
  if (o.totals) {
    end++; ws.getRow(end).height = 22;
    head.forEach((h, i) => {
      const c = master(end, i);
      if (i === 0) c.value = 'TOTAL';
      else if (o.totals.includes(i)) {
        const L = ws.getColumn(col[i]).letter;
        c.value = { formula: `SUM(${L}${r0 + 1}:${L}${end - 1})`, result: rows.reduce((a, r) => a + (Number(r[i]) || 0), 0) };
        c.numFmt = fmt[i] || '#,##0';
      }
      each(end, i, x => {
        x.font = xlFont({ bold: true, color: XL.white }); x.fill = xlFill(XL.wine); x.border = xlBox(XL.wine);
        x.alignment = { vertical: 'middle', horizontal: i === 0 ? 'left' : 'center', indent: i === 0 ? 1 : 0 };
      });
    });
  }
  if (o.filter) ws.autoFilter = { from: { row: r0, column: c0 }, to: { row: r0 + rows.length, column: cc - 1 } };
  return end;
}

// Hoja de tabla (registros y distribuciones)
function xlPlain(wb, ctx, sh) {
  const HR = 8, bar = sh.bar !== undefined;
  const head = bar ? [...sh.head, 'Distribución'] : sh.head;
  const max = bar ? Math.max(0, ...sh.rows.map(r => Number(r[sh.bar]) || 0)) : 0;
  const rows = bar ? sh.rows.map(r => [...r, xlBar(Number(r[sh.bar]) || 0, max, 26)]) : sh.rows;
  const w = xlFit(head.map((h, i) => (bar && i === head.length - 1 ? 30
    : Math.min(46, Math.max(String(h).length + 4, ...sh.rows.map(r => String(r[i] ?? '').length + 3), 10)))));
  const { ws, put, n } = xlSheet(wb, ctx, sh.name, w, ctx.meta.title + (ctx.multi ? ' — ' + sh.name : ''), HR);
  const end = xlTable(ws, HR, 1, head, rows, { fmt: sh.fmt, totals: sh.totals, barCol: bar ? head.length - 1 : -1, filter: true });
  xlFoot(ws, put, end + 2, n);
}

// Hoja "Resumen ejecutivo": hallazgo, indicadores, mini tablas con barras e índice
function xlDash(wb, ctx, sh, sheets) {
  const s = sh.dash, P = v => Math.round(v * 100) + '%';
  const w = [9.4, 9.4, 9.4, 9.4, 9.4, 9.4, 3, 9.4, 9.4, 9.4, 9.4, 9.4, 9.4]; // A-F | G separador | H-M
  const { ws, put, n } = xlSheet(wb, ctx, sh.name, w, ctx.meta.title + ' — Resumen ejecutivo');

  // Hallazgo principal
  const g = xlPct(s.pGru, s.total), top = s.proc[0], mot = s.motivo[0];
  const lead = `${s.total} ${s.total === 1 ? 'visitante' : 'visitantes'} en el periodo: el ${P(g >= .5 ? g : 1 - g)} ${g >= .5 ? 'llegó en visitas grupales' : 'vino de forma individual'}`
    + (top ? ` y ${top.label} es la principal procedencia (${P(xlPct(top.value, s.total))}).` : '.')
    + (mot ? ` El motivo más frecuente fue «${mot.label}».` : '');
  put(9, lead, { name: 'Cambria', size: 13, bold: true, color: xc(XL.wine) }, 40, null, 'left');
  ws.getRow(10).height = 8;

  // Indicadores principales
  const tiles = [
    ['Visitantes en el periodo', s.total, `${s.rows.length} ${s.rows.length === 1 ? 'visita registrada' : 'visitas registradas'}`, 1],
    ['Visitantes individuales', s.pInd, `${P(xlPct(s.pInd, s.total))} del total`, 4],
    ['Personas en visitas grupales', s.pGru, `${s.gru.length} ${s.gru.length === 1 ? 'grupo' : 'grupos'} · ${P(g)} del total`, 8],
    ['Ingresos confirmados', s.ingresaron, `de ${s.rows.length} visitas (${P(xlPct(s.ingresaron, s.rows.length))})`, 11]
  ];
  [20, 24, 24, 18].forEach((h, i) => { ws.getRow(11 + i).height = h; });
  tiles.forEach(([label, val, note, a], k) => {
    const b = a + 2, main = k === 0, bg = main ? XL.wine : XL.cream;
    ws.mergeCells(11, a, 11, b); ws.mergeCells(12, a, 13, b); ws.mergeCells(14, a, 14, b);
    const set = (r, v, font) => { const c = ws.getRow(r).getCell(a); c.value = v; c.font = font; c.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 }; return c; };
    set(11, label, xlFont({ size: 9, bold: true, color: main ? XL.gold : XL.muted }));
    set(12, val, { name: 'Cambria', size: 26, bold: true, color: xc(main ? XL.white : XL.wine) }).numFmt = '#,##0';
    set(14, note, xlFont({ size: 9, italic: true, color: main ? 'F1E3DA' : XL.muted }));
    for (let r = 11; r <= 14; r++) for (let c = a; c <= b; c++) {
      const cell = ws.getRow(r).getCell(c), bd = {};
      cell.fill = xlFill(bg);
      if (r === 11) bd.top = xlLine(XL.ochre, 'thick');
      if (r === 14) bd.bottom = xlLine(main ? XL.wine : XL.line);
      if (c === a) bd.left = xlLine(XL.white, 'thick');
      if (c === b) bd.right = xlLine(XL.white, 'thick');
      cell.border = bd;
    }
  });

  // Bloques de distribución lado a lado
  const block = (r, c0, title, head, items, total, limit) => {
    const list = items.slice(0, limit), more = items.length > limit;
    ws.mergeCells(r, c0, r, c0 + 5);
    const t = ws.getRow(r).getCell(c0);
    t.value = title + (more ? ` (principales ${limit} de ${items.length})` : '');
    t.font = xlFont({ size: 11, bold: true, color: XL.wine }); t.alignment = { vertical: 'bottom' };
    for (let c = c0; c < c0 + 6; c++) ws.getRow(r).getCell(c).border = { bottom: xlLine(XL.ochre, 'medium') };
    ws.getRow(r).height = 24;
    const max = Math.max(0, ...list.map(i => i.value));
    return xlTable(ws, r + 2, c0, [head[0], head[1], '%', 'Distribución'],
      list.map(i => [xlCut(i.label, 24), i.value, xlPct(i.value, total), xlBar(i.value, max, 15)]),
      { span: [2, 1, 1, 2], fmt: { 2: '0%' }, barCol: 3, rowH: 17 });
  };
  let r = 16;
  r = Math.max(
    block(r, 1, 'Procedencia de los visitantes', ['Lugar de procedencia', 'Visitantes'], s.proc, s.total, 8),
    block(r, 8, 'Motivo de la visita', ['Motivo', 'Visitantes'], s.motivo, s.total, 8)) + 2;
  r = Math.max(
    block(r, 1, 'Edades (visitantes individuales)', ['Rango de edad', 'Visitantes'], s.edad, s.pInd, 8),
    block(r, 8, 'Instituciones con más visitantes', ['Institución', 'Personas'], s.inst, s.pGru, 6)) + 2;

  // Índice del reporte con enlaces a cada hoja
  ws.mergeCells(r, 1, r, n);
  const ti = ws.getRow(r).getCell(1); ti.value = 'Contenido del reporte'; ti.font = xlFont({ size: 11, bold: true, color: XL.wine }); ti.alignment = { vertical: 'bottom' };
  for (let c = 1; c <= n; c++) ws.getRow(r).getCell(c).border = { bottom: xlLine(XL.ochre, 'medium') };
  ws.getRow(r).height = 24; r += 2;
  sheets.filter(x => x !== sh).forEach((x, k) => {
    ws.mergeCells(r, 1, r, 3); ws.mergeCells(r, 4, r, n);
    const a = ws.getRow(r).getCell(1), d = ws.getRow(r).getCell(4);
    a.value = { formula: `HYPERLINK("#'${x.name}'!A1","${x.name}")`, result: x.name };
    a.font = xlFont({ bold: true, underline: true, color: XL.terra }); a.alignment = { vertical: 'middle', indent: 1 };
    d.value = x.desc || ''; d.font = xlFont({ color: XL.muted }); d.alignment = { vertical: 'middle', indent: 1 };
    for (let c = 1; c <= n; c++) { const cell = ws.getRow(r).getCell(c); cell.border = { bottom: xlLine() }; if (k % 2) cell.fill = xlFill(XL.zebra); }
    ws.getRow(r).height = 18; r++;
  });
  xlFoot(ws, put, r + 1, n);
}

async function downloadPro(sheets, name, meta) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Casa de la Identidad Regional'; wb.company = 'Gobierno Regional La Libertad'; wb.title = meta.title; wb.created = new Date();
  const [gore, casa] = await Promise.all([xlLogo('assets/logo-gore.png', 56), xlLogo('assets/logo.png', 64)]);
  const now = new Date();
  const ctx = {
    meta, gore, casa, multi: sheets.length > 1, gen: `${fmtDate(iso(now))} ${hhmm(now.getTime())}`,
    goreId: gore ? wb.addImage({ base64: gore.data, extension: 'png' }) : null,
    casaId: casa ? wb.addImage({ base64: casa.data, extension: 'png' }) : null
  };
  sheets.forEach(sh => (sh.dash ? xlDash(wb, ctx, sh, sheets) : xlPlain(wb, ctx, sh)));
  const buf = await wb.xlsx.writeBuffer();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  a.download = name + '.xlsx'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
async function download(sheets, name, meta = { title: 'Reporte de visitantes', periodo: 'Todos los registros' }) {
  if (window.ExcelJS) {
    try { await downloadPro(sheets, name, meta); toast('Reporte de Excel generado'); return; }
    catch (e) { console.error('Excel con diseño falló, se usa formato simple', e); }
  }
  const plain = sheets.map(sh => ({ ...sh, rows: sh.rows.map(r => r.map((v, i) => sh.fmt && sh.fmt[i] === '0.0%' && typeof v === 'number' ? Math.round(v * 1000) / 10 + '%' : v)) }));
  if (window.XLSX) {
    const wb = XLSX.utils.book_new();
    plain.forEach(sh => {
      const ws = XLSX.utils.aoa_to_sheet([sh.head, ...sh.rows]);
      ws['!cols'] = sh.head.map((h, i) => ({ wch: Math.min(48, Math.max(String(h).length, ...sh.rows.map(r => String(r[i] ?? '').length)) + 3) }));
      XLSX.utils.book_append_sheet(wb, ws, sh.name.slice(0, 31));
    });
    XLSX.writeFile(wb, name + '.xlsx');
  } else {
    const html = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body>${plain.map(sh => `<h3>${esc(sh.name)}</h3><table border="1"><tr>${sh.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>${sh.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table><br>`).join('')}</body></html>`;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿', html], { type: 'application/vnd.ms-excel' })); a.download = name + '.xls'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  toast('Archivo de Excel generado');
}
$('#btnExportLista').onclick = () => {
  if (role() !== 'admin') return; const rows = filtered(); if (!rows.length) return toast('No hay registros para exportar', 'bad');
  log('Exportación a Excel', `Lista · ${rows.length} registros`); download([{ name: 'Registros', head: HEAD, rows: rows.map(toRow), totals: [9] }], `visitantes_${today()}`, { title: 'Listado de visitantes', periodo: `Según filtros aplicados · ${rows.length} registros` });
};
$('#btnExportRep').onclick = () => {
  if (role() !== 'admin') return; const s = computeStats(repRows()); if (!s.rows.length) return toast('No hay datos para exportar', 'bad');
  const pct = v => s.total ? v / s.total : 0, P = { 2: '0.0%' };
  const lbl = `${R.desde ? fmtDate(R.desde) : 'Inicio'} – ${R.hasta ? fmtDate(R.hasta) : 'Hoy'}`;
  log('Exportación a Excel', `Reportes · ${s.rows.length} registros`);
  download([
    { name: 'Resumen', dash: s, head: ['Indicador', 'Valor'], rows: [['Periodo', lbl], ['Total de visitantes', s.total], ['Visitas registradas', s.rows.length], ['Visitantes individuales', s.pInd], ['Personas en visitas grupales', s.pGru], ['Visitas grupales', s.gru.length], ['Ingresos confirmados por seguridad', s.ingresaron]] },
    { name: 'Registros', desc: 'Detalle completo de cada visita registrada en el periodo', head: HEAD, totals: [9], rows: [...s.rows].sort((a, b) => b.fecha.localeCompare(a.fecha)).map(toRow) },
    { name: 'Procedencia', desc: 'Visitantes por lugar de procedencia', bar: 1, head: ['Lugar de procedencia', 'Visitantes', '%'], fmt: P, totals: [1, 2], rows: s.proc.map(p => [p.label, p.value, pct(p.value)]) },
    { name: 'Motivos', desc: 'Visitantes según el motivo de la visita', bar: 1, head: ['Motivo de visita', 'Visitantes', '%'], fmt: P, totals: [1, 2], rows: s.motivo.map(p => [p.label, p.value, pct(p.value)]) },
    { name: 'Edades', desc: 'Visitantes individuales por rango de edad', bar: 1, head: ['Rango de edad', 'Visitantes individuales'], totals: [1], rows: s.edad.map(e => [e.label, e.value]) },
    { name: 'Instituciones', desc: 'Instituciones y organizaciones con visitas grupales', bar: 2, head: ['Institución u organización', 'Visitas', 'Personas'], totals: [1, 2], rows: s.inst.map(i => [i.label, i.visitas, i.value]) },
    { name: 'Por día', desc: 'Evolución diaria de visitantes', bar: 1, head: ['Día', 'Visitantes'], totals: [1], rows: timeBuckets(s.rows, 'dia').map(b => [fmtDate(b.key), b.value]) },
    { name: 'Por semana', desc: 'Visitantes por semana (de lunes a domingo)', bar: 1, head: ['Semana (inicia lunes)', 'Visitantes'], totals: [1], rows: timeBuckets(s.rows, 'semana').map(b => [fmtDate(b.key), b.value]) },
    { name: 'Por mes', desc: 'Visitantes por mes', bar: 1, head: ['Mes', 'Visitantes'], totals: [1], rows: timeBuckets(s.rows, 'mes').map(b => [b.key, b.value]) },
    { name: 'Por año', desc: 'Visitantes por año', bar: 1, head: ['Año', 'Visitantes'], totals: [1], rows: timeBuckets(s.rows, 'anio').map(b => [b.key, b.value]) }
  ], `reporte_visitantes_${today()}`, { title: 'Reporte estadístico de visitantes', periodo: lbl });
};

/* =====================================================================
   Administración: usuarios, bitácora, respaldo
   ===================================================================== */
async function renderAdmin() {
  if (role() !== 'admin') return;
  let logs;
  if (REMOTE) {
    try {
      const [p, l] = await Promise.all([sb.from('perfiles').select('*').order('rol').order('usuario'), sb.from('bitacora').select('*').order('t', { ascending: false }).limit(80)]);
      if (p.error || l.error) throw p.error || l.error;
      users = p.data.map(x => ({ ...x, cambiar: false })); logs = l.data.map(x => ({ t: Date.parse(x.t), u: x.usuario, a: x.accion, d: x.detalle }));
    } catch (e) { return netErr(e); }
    $('#dataNote').textContent = 'Los registros se guardan en la nube y están disponibles desde cualquier equipo autorizado. Descarga una copia de seguridad cuando lo necesites.';
  } else logs = read(LOG_KEY, []).slice(-80).reverse();
  $$('.local-only').forEach(el => el.classList.toggle('hidden', REMOTE));
  $('#userList').innerHTML = users.map(u => `<div class="urow ${u.activo ? '' : 'off'}">
    <span class="avatar">${esc(u.nombre.charAt(0).toUpperCase())}</span>
    <div class="uinfo"><b>${esc(u.nombre)}</b><small>@${esc(u.usuario)} · ${u.rol === 'admin' ? 'Administración' : 'Seguridad · turno ' + esc(u.turno.toLowerCase())}${u.cambiar ? ' · <em>clave inicial pendiente de cambio</em>' : ''}${u.activo ? '' : ' · <em>desactivado</em>'}</small></div>
    <div class="uact">${u.rol === 'guardia' ? `<button class="btn btn-outline sm" data-u="edit" data-n="${esc(u.usuario)}">Editar</button>` : ''}${!REMOTE && u.usuario !== S.usuario ? `<button class="btn btn-outline sm" data-u="reset" data-n="${esc(u.usuario)}">${small(ICON.key, 14)} Restablecer clave</button>` : ''}</div></div>`).join('');
  $('#tbodyLog').innerHTML = logs.map(x => `<tr><td data-label="Fecha y hora">${stamp(x.t)}</td><td data-label="Usuario">${esc(x.u)}</td><td data-label="Acción"><b>${esc(x.a)}</b></td><td data-label="Detalle">${esc(x.d)}</td></tr>`).join('') || '<tr><td colspan="4" class="nodata">Sin movimientos todavía</td></tr>';
}
$('#userList').addEventListener('click', e => {
  const b = e.target.closest('[data-u]'); if (!b) return; const u = users.find(x => x.usuario === b.dataset.n); if (!u) return;
  if (b.dataset.u === 'edit') editUser(u); else resetUser(u);
});
function tempPw() { return Seg.randomString(8, 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789') + '#7'; }
function showTemp(u, pw, intro) {
  openModal(`${mHead('Contraseña temporal', esc(u.nombre))}<div class="m-body"><p class="muted">${intro}</p><div class="ticket mini"><small>Usuario</small><b style="font-size:1.4rem">${esc(u.usuario)}</b><small>Contraseña temporal</small><b>${esc(pw)}</b></div><p class="muted" style="margin-top:.8rem">Anótala y entrégala en persona. No se volverá a mostrar. Se le pedirá cambiarla al ingresar.</p></div><div class="m-foot"><button class="btn btn-primary" data-close>Listo</button></div>`);
}
function resetUser(u) {
  openModal(`<div class="m-body"><div class="confirm"><div class="warn">${ICON.key}</div><h2>¿Restablecer contraseña?</h2><p class="muted" style="margin-top:.4rem">Se generará una contraseña temporal para <b>${esc(u.nombre)}</b>.</p></div></div><div class="m-foot" style="justify-content:center"><button class="btn btn-outline" data-close>Cancelar</button><button class="btn btn-primary" id="mOk">Restablecer</button></div>`);
  $('#mOk').onclick = () => { const pw = tempPw(); setPw(u, pw, true); log('Contraseña restablecida', u.usuario); showTemp(u, pw, 'La contraseña anterior ya no funciona.'); renderAdmin(); };
}
function editUser(u) {
  openModal(`${mHead('Editar personal', esc(u.usuario))}<div class="m-body"><form class="form one" id="formU" novalidate autocomplete="off">
    ${field('u_nombre', 'Nombre completo', `<input id="u_nombre" name="nombre" maxlength="60" value="${esc(u.nombre)}">`, true)}
    ${field('u_turno', 'Turno', `<select id="u_turno" name="turno">${opt(['Mañana', 'Tarde'], u.turno)}</select>`, true)}
    <label class="check-l full"><input type="checkbox" name="activo" ${u.activo ? 'checked' : ''}><span>Cuenta activa (puede iniciar sesión)</span></label></form></div>
  <div class="m-foot"><button class="btn btn-outline" data-close>Cancelar</button><button class="btn btn-primary" id="mOk">Guardar</button></div>`);
  $('#mOk').onclick = () => { const f = $('#formU'); const n = f.elements.nombre.value.trim(); if (n.length < 3) { const fl = f.elements.nombre.closest('.field'); fl.classList.add('err'); fl.querySelector('.msg').textContent = 'Escribe el nombre'; return; }
    const vals = { nombre: n, turno: f.elements.turno.value, activo: f.elements.activo.checked };
    const done = () => { Object.assign(u, vals); saveUsers(); log('Usuario editado', u.usuario); closeModal(); renderAdmin(); toast('Usuario actualizado'); };
    if (!REMOTE) return done();
    sb.from('perfiles').update(vals).eq('id', u.id).select('id').then(({ data: rows, error }) => { if (error || !rows?.length) return netErr(error || new Error('sin permiso')); done(); }); };
}
$('#btnNewUser').onclick = () => {
  openModal(`${mHead('Nuevo personal', 'Agregar guardia')}<div class="m-body"><form class="form one" id="formU" novalidate autocomplete="off">
    ${field('n_usuario', 'Usuario', `<input id="n_usuario" name="usuario" maxlength="24" placeholder="Ej. guardia.noche" autocapitalize="none">`, true)}
    ${field('n_nombre', 'Nombre completo', `<input id="n_nombre" name="nombre" maxlength="60">`, true)}
    ${field('n_turno', 'Turno', `<select id="n_turno" name="turno">${opt(['Mañana', 'Tarde'], 'Mañana')}</select>`, true)}</form></div>
  <div class="m-foot"><button class="btn btn-outline" data-close>Cancelar</button><button class="btn btn-primary" id="mOk">Crear usuario</button></div>`);
  $('#mOk').onclick = () => {
    const f = $('#formU'); $$('.field', f).forEach(x => x.classList.remove('err'));
    const bad = (n, m) => { const fl = f.elements[n].closest('.field'); fl.classList.add('err'); fl.querySelector('.msg').textContent = m; };
    const us = f.elements.usuario.value.trim().toLowerCase(), nm = f.elements.nombre.value.trim(); let ok = true;
    if (!/^[a-z0-9._]{3,24}$/.test(us)) { bad('usuario', 'Usa 3 a 24 letras minúsculas, números, punto o guion bajo'); ok = false; } else if (users.some(x => x.usuario === us)) { bad('usuario', 'Ese usuario ya existe'); ok = false; }
    if (nm.length < 3) { bad('nombre', 'Escribe el nombre'); ok = false; }
    if (!ok) return;
    const u = { usuario: us, nombre: nm, rol: 'guardia', turno: f.elements.turno.value, salt: '', hash: '', cambiar: true, activo: true }, pw = tempPw();
    setPw(u, pw, true); users.push(u); saveUsers(); log('Usuario creado', us); renderAdmin(); showTemp(u, pw, 'Usuario creado correctamente.');
  };
};
$('#btnMyPw').onclick = () => {
  const u = REMOTE ? null : users.find(x => x.usuario === S.usuario);
  openModal(`${mHead('Seguridad de la cuenta', 'Cambiar mi contraseña')}<div class="m-body">${pwForm('formMy', true)}</div><div class="m-foot"><button class="btn btn-outline" data-close>Cancelar</button><button class="btn btn-primary" id="mOk">Guardar</button></div>`);
  const go = async () => {
    const p = readPw($('#formMy'), u); if (!p) return;
    if (REMOTE) {
      const { error: e1 } = await sb.auth.signInWithPassword({ email: `${S.usuario}@${CFG.dominio || 'cir.pe'}`, password: $('#formMy').elements.pc.value });
      if (e1) { const fl = $('#formMy').elements.pc.closest('.field'); fl.classList.add('err'); fl.querySelector('.msg').textContent = 'La contraseña actual no es correcta'; return; }
      const { error: e2 } = await sb.auth.updateUser({ password: p }); if (e2) return netErr(e2);
    } else setPw(u, p, false);
    log('Cambio de contraseña', 'propia'); closeModal(); toast('Contraseña actualizada');
  };
  $('#mOk').onclick = go; $('#formMy').addEventListener('submit', e => { e.preventDefault(); go(); });
};

$('#btnBackup').onclick = () => {
  const blob = new Blob([JSON.stringify({ app: 'cir-visitantes', version: 2, exportado: new Date().toISOString(), visitantes: data }, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `respaldo_visitantes_${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  log('Copia de seguridad', `${data.length} registros`); toast('Copia de seguridad descargada');
};
$('#fileRestore').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const j = JSON.parse(await f.text()), arr = j.visitantes;
    if (!Array.isArray(arr) || arr.some(r => !r.id || !['individual', 'grupal'].includes(r.tipo) || !/^\d{4}-\d{2}-\d{2}$/.test(r.fecha || ''))) throw 0;
    openModal(`<div class="m-body"><div class="confirm"><div class="warn">${ICON.warn}</div><h2>¿Restaurar copia?</h2><p class="muted" style="margin-top:.4rem">Se reemplazarán los <b>${data.length}</b> registros actuales por los <b>${arr.length}</b> de la copia.</p></div></div><div class="m-foot" style="justify-content:center"><button class="btn btn-outline" data-close>Cancelar</button><button class="btn btn-primary" id="mOk">Restaurar</button></div>`);
    $('#mOk').onclick = () => { data = arr; save(); log('Copia restaurada', `${arr.length} registros`); closeModal(); renderAdmin(); toast('Copia restaurada'); };
  } catch { toast('El archivo no es una copia válida', 'bad'); }
});
$('#btnQuitarDemo').onclick = () => {
  const n = data.filter(r => r.demo).length; if (!n) return toast('No hay datos de ejemplo');
  openModal(`<div class="m-body"><div class="confirm"><div class="warn">${ICON.warn}</div><h2>¿Eliminar datos de ejemplo?</h2><p class="muted" style="margin-top:.4rem">Se quitarán <b>${n}</b> registros de demostración. Los registros reales se conservan.</p></div></div><div class="m-foot" style="justify-content:center"><button class="btn btn-outline" data-close>Cancelar</button><button class="btn btn-danger" id="mOk">Eliminar ejemplos</button></div>`);
  $('#mOk').onclick = () => { data = data.filter(r => !r.demo); save(); log('Datos de ejemplo eliminados', `${n} registros`); closeModal(); toast('Datos de ejemplo eliminados'); };
};
$('#btnBorrar').onclick = () => {
  openModal(`<div class="m-body"><div class="confirm"><div class="warn">${ICON.warn}</div><h2>¿Borrar todos los registros?</h2><p class="muted" style="margin-top:.4rem">Se eliminarán los ${data.length} registros. Descarga antes una copia de seguridad.<br>Escribe <b>BORRAR</b> para confirmar.</p><input id="mType" style="margin-top:.8rem;text-align:center" autocomplete="off"></div></div><div class="m-foot" style="justify-content:center"><button class="btn btn-outline" data-close>Cancelar</button><button class="btn btn-danger" id="mOk">Borrar todo</button></div>`);
  $('#mOk').onclick = async () => { if ($('#mType').value.trim().toUpperCase() !== 'BORRAR') { $('#mType').focus(); return toast('Escribe BORRAR para confirmar', 'bad'); } const n = data.length;
    if (REMOTE) { const { error } = await sb.from('visitas').delete().not('id', 'is', null); if (error) return netErr(error); }
    data = []; save(); log('Todos los registros borrados', `${n} registros`); closeModal(); toast('Todos los registros fueron borrados'); };
};

/* =====================================================================
   Arranque
   ===================================================================== */
/* Aparición suave al desplazarse */
(function reveal() {
  const sel = '.card, .qcard, .steps li, .tl-item, .carousel figure, .kpi, .stat, .urow';
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .08, rootMargin: '0px 0px -30px 0px' });
  const scan = () => $$(sel).forEach(el => { if (!el.dataset.rv && !el.closest('dialog')) { el.dataset.rv = '1'; el.classList.add('rv'); io.observe(el); } });
  scan(); new MutationObserver(scan).observe(document.getElementById('main'), { childList: true, subtree: true });
})();

(async function start() {
  if (CFG.url && !window.supabase) toast('No se pudo cargar la conexión con el servidor. Recarga la página.', 'bad');
  if (REMOTE) {
    try { const { data: { session } } = await sb.auth.getSession(); S = session ? await perfilDe(session.user.id) : null; if (!S) sessionStorage.removeItem(SESS_KEY); else sessionStorage.setItem(SESS_KEY, JSON.stringify(S)); } catch { S = null; }
  } else {
    ensureUsers();
    if (!localStorage.getItem(SEEDED) && !data.length) { data = demoData(); save(); localStorage.setItem(SEEDED, '1'); }
    S = loadSession();
  }
  applyRole(); buildForms(); route();
})();
})();
