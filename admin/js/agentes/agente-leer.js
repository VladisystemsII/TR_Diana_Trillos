// ════════════════════════════════════════════════════════
//  js/agentes/agente-leer.js
//  PROPÓSITO : Módulo 3.2 — Leer / Consultar agentes.
//              Carga la tabla desde la Web App, busca por
//              Codigo_agente y muestra la ficha completa.
//  DEPENDE DE: admin-config.js (AGENTES_CONFIG.API_URL)
//              admin-auth.js  (toast, activarVista)
//              agente-crear.js (agCampo, agEsc, agActivo, agUrlFoto)
// ════════════════════════════════════════════════════════

let _agLeerDatos    = [];
let _agLeerFiltrado = [];

function initAgenteLeer() {
  if (!document.getElementById('agente-leer-tbody')) return;
  if (_agLeerDatos.length === 0) cargarTablaAgenteLeer();
  else _renderTablaAgenteLeer(_agLeerFiltrado);
  setTimeout(() => {
    const inp = document.getElementById('agente-leer-search');
    if (inp) inp.focus();
  }, 150);
}

async function cargarTablaAgenteLeer() {
  const tbody   = document.getElementById('agente-leer-tbody');
  const skWrap  = document.getElementById('agente-leer-skeleton');
  const tabWrap = document.getElementById('agente-leer-tabla-wrap');

  if (skWrap)  skWrap.style.display  = 'flex';
  if (tabWrap) tabWrap.style.display = 'none';

  try {
    const res  = await fetch(AGENTES_CONFIG.API_URL);
    const json = await res.json();
    if (json && json.error) throw new Error(json.error);
    const lista = json.data || json.registros || json || [];
    _agLeerDatos    = Array.isArray(lista) ? lista : [];
    _agLeerFiltrado = [..._agLeerDatos];
    _renderTablaAgenteLeer(_agLeerFiltrado);
  } catch (err) {
    toast('Error al cargar agentes: ' + err.message, 'error');
    if (tbody) tbody.innerHTML = `<tr><td colspan="6" class="empty-row">Error de conexión — intenta de nuevo.</td></tr>`;
  } finally {
    if (skWrap)  skWrap.style.display  = 'none';
    if (tabWrap) tabWrap.style.display = 'block';
  }
}

function _renderTablaAgenteLeer(registros) {
  const tbody = document.getElementById('agente-leer-tbody');
  if (!tbody) return;

  if (!registros || registros.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-row">No se encontraron agentes.</td></tr>`;
    return;
  }

  tbody.innerHTML = registros.map((r, idx) => {
    const codigo    = agCampo(r, 'Codigo_agente')    || '—';
    const nombres   = agCampo(r, 'Nombres')          || '—';
    const apellidos = agCampo(r, 'Apellidos')        || '—';
    const tipo      = agCampo(r, 'Tipo_documento');
    const numero    = agCampo(r, 'Numero_documento');
    const doc       = (tipo || numero) ? `${tipo} ${numero}`.trim() : '—';
    const badge     = agActivo(r)
      ? `<span class="badge-on">Sí</span>`
      : `<span class="badge-off">No</span>`;
    return `
      <tr>
        <td class="col-codigo">${agEsc(codigo)}</td>
        <td>${agEsc(nombres)}</td>
        <td>${agEsc(apellidos)}</td>
        <td>${agEsc(doc)}</td>
        <td>${badge}</td>
        <td>
          <div class="table-actions">
            <button onclick="verAgenteLeer(${idx})" title="Ver detalle completo">Ver</button>
          </div>
        </td>
      </tr>`;
  }).join('');
}

function filtrarAgenteLeer() {
  const q = (document.getElementById('agente-leer-search')?.value || '').trim().toLowerCase();
  _agLeerFiltrado = q
    ? _agLeerDatos.filter(r => agCampo(r, 'Codigo_agente').toLowerCase().includes(q))
    : [..._agLeerDatos];
  _renderTablaAgenteLeer(_agLeerFiltrado);

  if (_agLeerFiltrado.length === 1 && agCampo(_agLeerFiltrado[0], 'Codigo_agente').toLowerCase() === q) {
    verAgenteLeer(0);
  }
}

function verAgenteLeer(idxEnFiltrado) {
  const r = _agLeerFiltrado[idxEnFiltrado];
  if (!r) return;

  const v = key => agEsc(agCampo(r, key) || '—');
  const foto   = agUrlFoto(r);
  const activo = agActivo(r);

  const ficha = document.getElementById('agente-leer-ficha');
  if (!ficha) return;

  ficha.innerHTML = `
    <div class="ficha-section">
      <h3 class="section-label">Foto</h3>
      ${foto
        ? `<img src="${agEsc(foto)}" alt="Foto del agente" style="width:100%;height:320px;object-fit:contain;">`
        : `<p class="ficha-desc">Sin foto.</p>`}
    </div>

    <div class="ficha-section">
      <h3 class="section-label">Información del Agente</h3>
      <div class="ficha-grid">
        <div class="ficha-row"><span class="dc-label">Código</span><span class="dc-val">${v('Codigo_agente')}</span></div>
        <div class="ficha-row"><span class="dc-label">Nombres</span><span class="dc-val">${v('Nombres')}</span></div>
        <div class="ficha-row"><span class="dc-label">Apellidos</span><span class="dc-val">${v('Apellidos')}</span></div>
        <div class="ficha-row"><span class="dc-label">Tipo de documento</span><span class="dc-val">${v('Tipo_documento')}</span></div>
        <div class="ficha-row"><span class="dc-label">Número de documento</span><span class="dc-val">${v('Numero_documento')}</span></div>
      </div>
    </div>

    <div class="ficha-section">
      <h3 class="section-label">Contacto</h3>
      <div class="ficha-grid">
        <div class="ficha-row"><span class="dc-label">Celular 1</span><span class="dc-val">${v('Celular1')}</span></div>
        <div class="ficha-row"><span class="dc-label">Celular 2</span><span class="dc-val">${v('Celular2')}</span></div>
        <div class="ficha-row"><span class="dc-label">Email 1</span><span class="dc-val">${v('Email1')}</span></div>
        <div class="ficha-row"><span class="dc-label">Email 2</span><span class="dc-val">${v('Email2')}</span></div>
      </div>
    </div>

    <div class="ficha-section ficha-section-activo">
      <h3 class="section-label">Estado</h3>
      <span class="${activo ? 'badge-on' : 'badge-off'} badge-lg">
        ${activo ? '● Activo' : '● Inactivo'}
      </span>
    </div>
  `;

  document.getElementById('agente-leer-vista-tabla').style.display = 'none';
  document.getElementById('agente-leer-vista-ficha').style.display = 'block';
  document.getElementById('bc-view').textContent = 'Leer · Detalle';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function agenteLeerVolverListado() {
  document.getElementById('agente-leer-vista-ficha').style.display = 'none';
  document.getElementById('agente-leer-vista-tabla').style.display = 'block';
  document.getElementById('bc-view').textContent = 'Leer';
}

function recargarAgenteLeer() {
  _agLeerDatos    = [];
  _agLeerFiltrado = [];
  const inp = document.getElementById('agente-leer-search');
  if (inp) inp.value = '';
  cargarTablaAgenteLeer();
}

// ── HOOK NAVEGACIÓN ──────────────────────────────────────
(function () {
  const _orig = window.activarVista;
  window.activarVista = function (viewId, section, viewName, btn) {
    _orig(viewId, section, viewName, btn);
    if (viewId === 'agente-leer' && document.getElementById('view-agente-leer')) {
      const ft = document.getElementById('agente-leer-vista-ficha');
      const tt = document.getElementById('agente-leer-vista-tabla');
      if (ft) ft.style.display = 'none';
      if (tt) tt.style.display = 'block';
      initAgenteLeer();
    }
  };
})();
