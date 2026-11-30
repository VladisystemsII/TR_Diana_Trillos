// ════════════════════════════════════════════════════════
//  js/agentes/agente-actualizar.js
//  PROPÓSITO : Módulo 3.3 — Actualizar Agente.
//              Busca por Codigo_agente, abre el formulario
//              con los datos actuales y envía todos los
//              campos al Form 2 (modificar). Activo = No
//              cumple la función de eliminar.
//  DEPENDE DE: admin-config.js (AGENTES_CONFIG)
//              admin-auth.js  (toast, activarVista)
//              agente-crear.js (agCampo, agEsc, agActivo,
//                               agUrlFoto, agEnviar,
//                               agSubirFoto, validarAgenteForm)
// ════════════════════════════════════════════════════════

let _agActDatos    = [];
let _agActFiltrado = [];
let _agActAgente   = null;

function initAgenteActualizar() {
  if (!document.getElementById('agente-act-tbody')) return;
  if (_agActDatos.length === 0) cargarTablaAgenteActualizar();
  else _renderTablaAgenteAct(_agActFiltrado);
  setTimeout(() => {
    const inp = document.getElementById('agente-act-search');
    if (inp) inp.focus();
  }, 150);
}

async function cargarTablaAgenteActualizar() {
  const tbody   = document.getElementById('agente-act-tbody');
  const sk      = document.getElementById('agente-act-skeleton');
  const tabWrap = document.getElementById('agente-act-tabla-wrap');

  if (sk)      sk.style.display      = 'flex';
  if (tabWrap) tabWrap.style.display = 'none';

  try {
    const res  = await fetch(AGENTES_CONFIG.API_URL);
    const json = await res.json();
    if (json && json.error) throw new Error(json.error);
    const lista = json.data || json.registros || json || [];
    _agActDatos    = Array.isArray(lista) ? lista : [];
    _agActFiltrado = [..._agActDatos];
    _renderTablaAgenteAct(_agActFiltrado);
  } catch (err) {
    toast('Error al cargar agentes: ' + err.message, 'error');
    if (tbody) tbody.innerHTML = `<tr><td colspan="5" class="empty-row">Error de conexión — intenta de nuevo.</td></tr>`;
  } finally {
    if (sk)      sk.style.display      = 'none';
    if (tabWrap) tabWrap.style.display = 'block';
  }
}

function _renderTablaAgenteAct(registros) {
  const tbody = document.getElementById('agente-act-tbody');
  if (!tbody) return;

  if (!registros || registros.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="empty-row">No se encontraron agentes.</td></tr>`;
    return;
  }

  tbody.innerHTML = registros.map((r, idx) => {
    const activo = agActivo(r);
    return `
      <tr>
        <td class="col-codigo">${agEsc(agCampo(r, 'Codigo_agente') || '—')}</td>
        <td>${agEsc(agCampo(r, 'Nombres') || '—')}</td>
        <td>${agEsc(agCampo(r, 'Apellidos') || '—')}</td>
        <td><span class="${activo ? 'badge-on' : 'badge-off'}">${activo ? 'Sí' : 'No'}</span></td>
        <td>
          <div class="table-actions">
            <button onclick="abrirFormAgenteActualizar(${idx})">Modificar</button>
          </div>
        </td>
      </tr>`;
  }).join('');
}

function filtrarAgenteActualizar() {
  const q = (document.getElementById('agente-act-search')?.value || '').trim().toLowerCase();
  _agActFiltrado = q
    ? _agActDatos.filter(r => agCampo(r, 'Codigo_agente').toLowerCase().includes(q))
    : [..._agActDatos];
  _renderTablaAgenteAct(_agActFiltrado);

  if (_agActFiltrado.length === 1 && agCampo(_agActFiltrado[0], 'Codigo_agente').toLowerCase() === q) {
    abrirFormAgenteActualizar(0);
  }
}

function abrirFormAgenteActualizar(idxEnFiltrado) {
  const r = _agActFiltrado[idxEnFiltrado];
  if (!r) return;
  _agActAgente = r;

  const s = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };

  const codEl = document.getElementById('agente-act-codigo-display');
  if (codEl) codEl.textContent = agCampo(r, 'Codigo_agente') || '—';

  s('agact-nombres',  agCampo(r, 'Nombres'));
  s('agact-apellidos', agCampo(r, 'Apellidos'));
  s('agact-numero',   agCampo(r, 'Numero_documento'));
  s('agact-celular1', agCampo(r, 'Celular1'));
  s('agact-celular2', agCampo(r, 'Celular2'));
  s('agact-email1',   agCampo(r, 'Email1'));
  s('agact-email2',   agCampo(r, 'Email2'));

  // Tipo de documento: si el valor no está en la lista, se agrega para no perderlo
  const tipo = agCampo(r, 'Tipo_documento');
  const sel  = document.getElementById('agact-tipo');
  if (sel) {
    if (tipo && ![...sel.options].some(o => o.value === tipo)) {
      sel.add(new Option(tipo, tipo));
    }
    sel.value = tipo;
  }

  // Foto actual
  const foto = agUrlFoto(r);
  s('agact-foto', foto);
  const fileEl = document.getElementById('file-ag-act');
  if (fileEl) fileEl.value = '';
  const pv = document.getElementById('agact-foto-preview');
  if (pv) {
    if (foto) { pv.src = foto; pv.style.display = 'block'; }
    else      { pv.removeAttribute('src'); pv.style.display = 'none'; }
  }

  const activo = agActivo(r);
  const chk    = document.getElementById('agact-activo');
  if (chk) {
    chk.checked = activo;
    const lbl = document.getElementById('agact-activo-label');
    if (lbl) lbl.textContent = activo ? 'Sí' : 'No';
  }

  document.getElementById('agente-act-vista-tabla').style.display = 'none';
  document.getElementById('agente-act-vista-form').style.display  = 'block';
  document.getElementById('bc-view').textContent = 'Actualizar · Editar';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function guardarAgenteActualizacion() {
  if (!_agActAgente) return;

  const g = id => {
    const el = document.getElementById(id);
    if (!el) return '';
    if (el.type === 'checkbox') return el.checked ? 'Si' : 'No';
    return (el.value || '').trim();
  };

  const codigo = agCampo(_agActAgente, 'Codigo_agente');
  if (!codigo) { toast('Error: no hay código del agente', 'error'); return; }

  const data = {
    codigo,
    nombres:   g('agact-nombres'),
    apellidos: g('agact-apellidos'),
    foto:      g('agact-foto'),
    tipo:      g('agact-tipo'),
    numero:    g('agact-numero'),
    celular1:  g('agact-celular1'),
    celular2:  g('agact-celular2'),
    email1:    g('agact-email1'),
    email2:    g('agact-email2'),
    activo:    g('agact-activo')
  };

  const error = validarAgenteForm(data);
  if (error) { toast(error, 'error'); return; }

  const btn = document.getElementById('agente-btn-actualizar');
  if (btn) { btn.disabled = true; btn.textContent = 'Guardando…'; }
  toast('Enviando cambios al sistema…', 'info', 2500);

  const E      = AGENTES_CONFIG.ENTRY_MODIFICAR;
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
    await agEnviar(AGENTES_CONFIG.FORM_MODIFICAR_URL, params, AGENTES_CONFIG.SENTINELS_MODIFICAR);

    _agActDatos    = [];
    _agActFiltrado = [];

    const espera = AGENTES_CONFIG.ESPERA_TRIGGER_SEG;
    let seg = espera;
    toast(`✓ Agente "${codigo}" actualizado. Recargando en ${espera}s…`, 'success', (espera + 0.5) * 1000);
    if (btn) btn.textContent = `Actualizando… ${seg}s`;
    const intervalo = setInterval(() => {
      seg--;
      if (btn) btn.textContent = `Actualizando… ${seg}s`;
      if (seg <= 0) {
        clearInterval(intervalo);
        if (btn) { btn.disabled = false; btn.textContent = 'Guardar Cambios'; }
        agenteActVolverListado();
      }
    }, 1000);

  } catch (e) {
    toast(`Error al actualizar: ${e.message}`, 'error');
    if (btn) { btn.disabled = false; btn.textContent = 'Guardar Cambios'; }
  }
}

function agenteActVolverListado() {
  _agActDatos    = [];
  _agActFiltrado = [];
  _agActAgente   = null;
  const inp = document.getElementById('agente-act-search');
  if (inp) inp.value = '';
  document.getElementById('agente-act-vista-form').style.display  = 'none';
  document.getElementById('agente-act-vista-tabla').style.display = 'block';
  document.getElementById('bc-view').textContent = 'Actualizar';
  cargarTablaAgenteActualizar();
}

// ── HOOK NAVEGACIÓN ──────────────────────────────────────
(function () {
  const _orig = window.activarVista;
  window.activarVista = function (viewId, section, viewName, btn) {
    _orig(viewId, section, viewName, btn);
    if (viewId === 'agente-actualizar' && document.getElementById('view-agente-actualizar')) {
      const vf = document.getElementById('agente-act-vista-form');
      const vt = document.getElementById('agente-act-vista-tabla');
      if (vf) vf.style.display = 'none';
      if (vt) vt.style.display = 'block';
      initAgenteActualizar();
    }
  };
})();
