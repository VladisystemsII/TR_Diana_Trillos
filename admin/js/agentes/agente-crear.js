// ════════════════════════════════════════════════════════
//  js/agentes/agente-crear.js
//  PROPÓSITO : Módulo 3.1 — Crear Agente + utilidades
//              compartidas por Leer y Actualizar
//              (agCampo, agEsc, agActivo, agUrlFoto,
//               agEnviar, agSubirFoto).
//  DEPENDE DE: admin-config.js (AGENTES_CONFIG, ADMIN_CONFIG)
//              admin-auth.js  (toast)
//              propiedades/admin-crear.js (_comprimirImagen)
// ════════════════════════════════════════════════════════

const AG_CLOUD_FOLDER = 'team_realty_agentes';

// ── UTILIDADES COMPARTIDAS ───────────────────────────────

// Lee un campo de la fila ignorando espacios, saltos de línea,
// tildes y mayúsculas en el encabezado (ej. "Celular1\n").
function agCampo(r, nombre) {
  const norm = s => String(s).replace(/\s+/g, '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const n = norm(nombre);
  const k = Object.keys(r || {}).find(key => norm(key) === n);
  const v = k !== undefined ? r[k] : '';
  return (v === undefined || v === null) ? '' : String(v).trim();
}

function agEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

function agActivo(r) {
  return agCampo(r, 'Activo').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').toLowerCase() === 'si';
}

// Foto: solo se usa si empieza con http o https
function agUrlFoto(r) {
  const u = agCampo(r, 'Foto');
  return /^https?:\/\//i.test(u) ? u : '';
}

// POST a Google Form (no-cors) con fvv, pageHistory y sentinels
function agEnviar(url, params, sentinels) {
  params.append('fvv', '1');
  params.append('pageHistory', '0');
  (sentinels || []).forEach(s => params.append(`${s}_sentinel`, ''));
  return fetch(url, {
    method:  'POST',
    mode:    'no-cors',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body:    params.toString()
  });
}

// Sube la foto a Cloudinary y deja la URL en el campo oculto
async function agSubirFoto(input, hiddenId, previewId) {
  if (!input.files || !input.files[0]) return;
  const CLD = ADMIN_CONFIG.CLOUDINARY;
  try {
    toast('Subiendo foto…', 'info', 2000);
    const comprimida = await _comprimirImagen(input.files[0], CLD.MAX_W, CLD.MAX_H, CLD.QUALITY);
    const fd = new FormData();
    fd.append('file', comprimida);
    fd.append('upload_preset', CLD.UPLOAD_PRESET);
    fd.append('folder', AG_CLOUD_FOLDER);
    const res  = await fetch(`https://api.cloudinary.com/v1_1/${CLD.CLOUD_NAME}/image/upload`, { method: 'POST', body: fd });
    const data = await res.json();
    if (!data.secure_url) throw new Error((data.error && data.error.message) || 'Error Cloudinary');
    document.getElementById(hiddenId).value = data.secure_url;
    const pv = previewId ? document.getElementById(previewId) : null;
    if (pv) { pv.src = data.secure_url; pv.style.display = 'block'; }
    toast('Foto subida correctamente', 'success', 2000);
  } catch (err) {
    toast(`Error foto agente: ${err.message}`, 'error');
  }
}

// Validación compartida por Crear y Actualizar
// Obligatorios: Nombres, Apellidos, Celular 1, Email 1
// (Código lo genera la rutina; Activo siempre se envía)
function validarAgenteForm(d) {
  const mail = /^\S+@\S+\.\S+$/;
  if (!d.nombres)   return 'El campo Nombres es obligatorio.';
  if (!d.apellidos) return 'El campo Apellidos es obligatorio.';
  if (!d.celular1)  return 'El campo Celular 1 es obligatorio.';
  if (!d.email1)    return 'El campo Email 1 es obligatorio.';
  if (!mail.test(d.email1)) return 'El Email 1 no tiene un formato válido.';
  if (d.email2 && !mail.test(d.email2)) return 'El Email 2 no tiene un formato válido.';
  return null;
}

// Rutina del Codigo_agente: A + 3 letras del primer nombre + 3 del primer
// apellido, MAYÚSCULA, sin tildes (Ñ → N). Siempre 7 caracteres: si una
// parte tiene menos de 3 letras, la otra completa hasta 6 letras.
// Ej.: VLADIMIR ALBA QUIROGA → AVLAALB
function generarCodigoAgente(nombres, apellidos) {
  const primera = s => String(s || '').trim().split(/\s+/)[0] || '';
  const limpiar = s => primera(s).normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z]/g, '');
  const nom = limpiar(nombres);
  const ape = limpiar(apellidos);
  let n = 3, a = 3;
  if (ape.length < 3)      { a = ape.length; n = 6 - a; }
  else if (nom.length < 3) { n = nom.length; a = 6 - n; }
  const letras = nom.slice(0, n) + ape.slice(0, a);
  return letras ? 'A' + letras : '';
}

// ── CREAR ────────────────────────────────────────────────
function getAgenteFormData() {
  const g = id => {
    const el = document.getElementById(id);
    if (!el) return '';
    if (el.type === 'checkbox') return el.checked ? 'Si' : 'No';
    return (el.value || '').trim();
  };
  return {
    nombres:   g('ag-nombres'),
    apellidos: g('ag-apellidos'),
    foto:      g('ag-foto'),
    tipo:      g('ag-tipo'),
    numero:    g('ag-numero'),
    celular1:  g('ag-celular1'),
    celular2:  g('ag-celular2'),
    email1:    g('ag-email1'),
    email2:    g('ag-email2'),
    activo:    g('ag-activo')
  };
}

async function crearAgente() {
  const data  = getAgenteFormData();
  const error = validarAgenteForm(data);
  if (error) { toast(error, 'error'); return; }

  data.codigo = generarCodigoAgente(data.nombres, data.apellidos);
  if (!data.codigo) { toast('No se pudo generar el código del agente.', 'error'); return; }

  const btn = document.getElementById('btn-agente-crear');
  if (btn) { btn.disabled = true; btn.textContent = 'Enviando…'; }
  toast('Registrando agente en el sistema…', 'info', 2500);

  const E      = AGENTES_CONFIG.ENTRY_CREAR;
  const params = new URLSearchParams();
  params.append(E.NOMBRES,          data.nombres);
  params.append(E.APELLIDOS,        data.apellidos);
  params.append(E.FOTO,             data.foto);
  params.append(E.TIPO_DOCUMENTO,   data.tipo);
  params.append(E.NUMERO_DOCUMENTO, data.numero);
  params.append(E.CELULAR1,         data.celular1);
  params.append(E.CELULAR2,         data.celular2);
  params.append(E.EMAIL1,           data.email1);
  params.append(E.EMAIL2,           data.email2);
  params.append(E.CODIGO,           data.codigo);
  params.append(E.ACTIVO,           data.activo);

  try {
    await agEnviar(AGENTES_CONFIG.FORM_CREAR_URL, params, AGENTES_CONFIG.SENTINELS_CREAR);
    mostrarCodigoAgente(data.nombres, data.codigo, limpiarAgenteFormCrear);
  } catch (e) {
    toast(`Error al registrar: ${e.message}`, 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Guardar Agente'; }
  }
}

// Recuadro con el código generado; se queda hasta pulsar Aceptar
function mostrarCodigoAgente(nombres, codigo, alCerrar) {
  const previo = document.getElementById('ag-codigo-modal');
  if (previo) previo.remove();

  const ov = document.createElement('div');
  ov.id = 'ag-codigo-modal';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;';
  ov.innerHTML = `
    <div style="background:#fff;color:#111;border-radius:12px;max-width:440px;width:100%;padding:32px 28px;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,.35);">
      <p style="margin:0 0 6px;font-size:16px;">¡Agente registrado!</p>
      <p style="margin:0 0 18px;font-size:15px;">${agEsc(nombres)}, tu código de agente será:</p>
      <p style="margin:0 0 22px;font-size:36px;font-weight:700;letter-spacing:4px;">${agEsc(codigo)}</p>
      <button type="button" class="btn-primary" id="ag-codigo-ok">Aceptar</button>
    </div>`;
  document.body.appendChild(ov);
  document.getElementById('ag-codigo-ok').onclick = () => {
    ov.remove();
    if (typeof alCerrar === 'function') alCerrar();
  };
}

function limpiarAgenteFormCrear() {
  ['ag-nombres', 'ag-apellidos', 'ag-tipo', 'ag-numero',
   'ag-celular1', 'ag-celular2', 'ag-email1', 'ag-email2', 'ag-foto', 'file-ag'
  ].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });

  const pv = document.getElementById('ag-foto-preview');
  if (pv) { pv.removeAttribute('src'); pv.style.display = 'none'; }

  const chk = document.getElementById('ag-activo');
  if (chk) {
    chk.checked = true;
    const lbl = document.getElementById('ag-activo-label');
    if (lbl) lbl.textContent = 'Sí';
  }
}
