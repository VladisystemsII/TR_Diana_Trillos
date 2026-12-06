// ════════════════════════════════════════════════════════
//  js/filtros/filtro-propiedades.js
//  PROPÓSITO : Módulo de filtros (independiente). Antes de
//              mostrar el listado de Leer, Actualizar y
//              Activar/Desactivar, muestra un panel con los
//              filtros. Al pulsar "Aplicar filtros" el listado
//              muestra solo las propiedades que cumplen.
//  FILTROS   : Por agente · Por venta o por arriendo ·
//              Por activas o inactivas. Sin elegir ninguno
//              se muestra el lote completo.
//  REFERENCIA: Tras aplicar, una línea arriba indica los filtros
//              activos (Perfil de agente: Nombre · negocio · estado).
//  DEPENDE DE: admin-config.js (AGENTES_CONFIG.API_URL)
//              admin-auth.js   (toast, activarVista)
//              admin-leer.js, admin-actualizar.js,
//              admin-activar.js (cargarTablaX)
//  EXPONE    : window.FiltroPropiedades.filtrar(vista, datos)
//  CARGAR    : después de admin-activar.js en admin.html
// ════════════════════════════════════════════════════════
(function () {
  'use strict';

  // ── CONFIGURACIÓN POR VISTA ─────────────────────────────
  const VISTAS = {
    leer: {
      seccion:  'view-leer',
      buscador: 'leer-search',
      cargar:   function () { if (typeof cargarTablaLeer === 'function') cargarTablaLeer(); }
    },
    actualizar: {
      seccion:  'view-actualizar',
      buscador: 'act-search',
      cargar:   function () { if (typeof cargarTablaActualizar === 'function') cargarTablaActualizar(); }
    },
    activar: {
      seccion:  'view-activar',
      buscador: 'act2-search',
      cargar:   function () { if (typeof cargarTablaActivar === 'function') cargarTablaActivar(); }
    }
  };

  // Valores de "Tipo de Negocio" (los mismos de los formularios)
  const NEGOCIOS = ['En Venta', 'Vendida', 'En Arriendo', 'Arrendada', 'En Venta o En Arriendo'];

  // Filtros aplicados por vista (solo en memoria). null = sin aplicar.
  const estado = { leer: null, actualizar: null, activar: null };
  const cargasAgentes = { leer: 0, actualizar: 0, activar: 0 };

  // ── UTILIDADES ──────────────────────────────────────────
  // Compara ignorando espacios, saltos de línea, tildes y mayúsculas
  function norm(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/\s+/g, '')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  // Lee un campo del registro buscando el encabezado sin distinguir formato
  function val(r, nombre) {
    if (!r) return '';
    const k = Object.keys(r).find(function (x) { return norm(x) === norm(nombre); });
    return k === undefined || r[k] === null || r[k] === undefined ? '' : String(r[k]).trim();
  }

  // ── FILTRAR (usada por los módulos existentes) ──────────
  function filtrar(vista, datos) {
    const lista = Array.isArray(datos) ? datos : [];
    const f = estado[vista];
    if (!f) return lista.slice();

    return lista.filter(function (r) {
      // Por agente: el CÓDIGO empieza con Codigo_agente + "-"
      if (f.agente) {
        const cod = val(r, 'CÓDIGO').toUpperCase();
        if (cod.indexOf(f.agente.toUpperCase() + '-') !== 0) return false;
      }
      // Por venta o por arriendo: coincidencia exacta con Tipo de Negocio
      if (f.negocio) {
        if (norm(val(r, 'Tipo de Negocio')) !== norm(f.negocio)) return false;
      }
      // Por activas o inactivas: misma regla que los módulos existentes
      if (f.activo) {
        const esActivo = (val(r, 'Activo (si/no)') || 'no').toLowerCase() === 'si';
        if (f.activo === 'si' && !esActivo) return false;
        if (f.activo === 'no' && esActivo)  return false;
      }
      return true;
    });
  }

  // ── ESTILOS (solo ocultar listado mientras se eligen filtros) ──
  function asegurarEstilos() {
    if (document.getElementById('filtro-propiedades-css')) return;
    const st = document.createElement('style');
    st.id = 'filtro-propiedades-css';
    st.textContent =
      '.filtro-panel{display:none}' +
      '.filtro-pendiente > .filtro-panel{display:block}' +
      '.filtro-pendiente > :not(.filtro-panel){display:none !important}' +
      '.filtro-panel select.filtro-vacio{color:var(--muted)}' +
      '.filtro-resumen{background:var(--ivory-deep);border:1px solid var(--border);border-radius:var(--r);padding:.6rem 1rem;margin-bottom:1rem;font-family:var(--font-body);font-size:.85rem;color:var(--ink-mid)}';
    document.head.appendChild(st);
  }

  // ── CREAR PANEL ─────────────────────────────────────────
  function crearPanel(vista) {
    const panel = document.createElement('div');
    panel.className = 'filtro-panel';
    panel.id = 'filtro-panel-' + vista;

    const opcionesNegocio = NEGOCIOS.map(function (n) {
      return '<option value="' + n + '">' + n + '</option>';
    }).join('');

    panel.innerHTML =
      '<div class="view-header">' +
        '<p>Elige los filtros y pulsa <strong>Aplicar filtros</strong>. Sin filtros se muestran todas las propiedades.</p>' +
      '</div>' +
      '<div class="form-section">' +
        '<h3 class="section-label">Filtros</h3>' +
        '<div class="fields-row three">' +
          '<div class="field-group">' +
            '<label>Por agente</label>' +
            '<select id="filtro-agente-' + vista + '" class="filtro-vacio"><option value="">Seleccionar…</option></select>' +
          '</div>' +
          '<div class="field-group">' +
            '<label>Por venta o por arriendo</label>' +
            '<select id="filtro-negocio-' + vista + '" class="filtro-vacio">' +
              '<option value="">Seleccionar…</option>' + opcionesNegocio +
            '</select>' +
          '</div>' +
          '<div class="field-group">' +
            '<label>Por activas o inactivas</label>' +
            '<select id="filtro-activo-' + vista + '" class="filtro-vacio">' +
              '<option value="">Seleccionar…</option>' +
              '<option value="si">Activas</option>' +
              '<option value="no">Inactivas</option>' +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="form-actions">' +
          '<button type="button" class="btn-primary" id="filtro-aplicar-' + vista + '">Aplicar filtros</button>' +
        '</div>' +
      '</div>';

    // Texto gris mientras no hay una opción elegida
    panel.querySelectorAll('select').forEach(function (s) {
      s.addEventListener('change', function () {
        s.classList.toggle('filtro-vacio', !s.value);
      });
    });
    panel.querySelector('#filtro-aplicar-' + vista).addEventListener('click', function () {
      aplicar(vista);
    });

    return panel;
  }

  // ── CARGAR AGENTES ACTIVOS (JSON del módulo Agentes) ────
  async function cargarAgentes(vista) {
    const sel = document.getElementById('filtro-agente-' + vista);
    const btn = document.getElementById('filtro-aplicar-' + vista);
    if (!sel) return;

    const token = ++cargasAgentes[vista];
    sel.disabled = true;
    if (btn) btn.disabled = true;
    sel.innerHTML = '';
    sel.appendChild(new Option('Cargando agentes…', ''));
    sel.classList.add('filtro-vacio');

    try {
      const res  = await fetch(AGENTES_CONFIG.API_URL);
      const json = await res.json();
      if (json && json.error) throw new Error(json.error);
      const lista = Array.isArray(json) ? json : ((json && (json.data || json.registros)) || []);
      if (token !== cargasAgentes[vista]) return;

      sel.innerHTML = '';
      sel.appendChild(new Option('Seleccionar…', ''));
      lista.forEach(function (r) {
        if (norm(val(r, 'Activo')) !== 'si') return;
        const codigo = val(r, 'Codigo_agente');
        if (!codigo) return;
        const nombre = (val(r, 'Nombres') + ' ' + val(r, 'Apellidos')).trim();
        const op = new Option(nombre ? codigo + ' - ' + nombre : codigo, codigo);
        op.dataset.nombre = nombre || codigo;
        sel.appendChild(op);
      });
    } catch (e) {
      if (token !== cargasAgentes[vista]) return;
      sel.innerHTML = '';
      sel.appendChild(new Option('No se pudieron cargar los agentes', ''));
      if (typeof toast === 'function') toast('No se pudieron cargar los agentes.', 'error');
    } finally {
      if (token === cargasAgentes[vista]) {
        sel.disabled = false;
        if (btn) btn.disabled = false;
      }
    }
  }

  // ── MOSTRAR PANEL AL ENTRAR A LA OPCIÓN DEL MENÚ ────────
  function mostrarPanel(vista) {
    const cfg = VISTAS[vista];
    const sec = document.getElementById(cfg.seccion);
    if (!sec) return;                       // el módulo aún no se ha inyectado

    asegurarEstilos();

    let panel = document.getElementById('filtro-panel-' + vista);
    if (!panel) {
      panel = crearPanel(vista);
      sec.insertBefore(panel, sec.firstChild);
    }

    // Línea de referencia con los filtros aplicados (queda tras el panel)
    let resumen = document.getElementById('filtro-resumen-' + vista);
    if (!resumen) {
      resumen = document.createElement('div');
      resumen.className = 'filtro-resumen';
      resumen.id = 'filtro-resumen-' + vista;
      sec.insertBefore(resumen, panel.nextSibling);
    }
    resumen.textContent = '';

    // Filtros en blanco cada vez que se entra
    estado[vista] = null;
    ['agente', 'negocio', 'activo'].forEach(function (c) {
      const s = document.getElementById('filtro-' + c + '-' + vista);
      if (s) { s.value = ''; s.classList.add('filtro-vacio'); }
    });

    // Actualizar: si quedó abierto el formulario de edición, volver a la tabla
    if (vista === 'actualizar') {
      const fm = document.getElementById('act-vista-form');
      const tb = document.getElementById('act-vista-tabla');
      if (fm) fm.style.display = 'none';
      if (tb) tb.style.display = 'block';
    }

    sec.classList.add('filtro-pendiente');
    cargarAgentes(vista);
  }

  // ── APLICAR FILTROS ─────────────────────────────────────
  function aplicar(vista) {
    const cfg = VISTAS[vista];
    const g = function (c) {
      const s = document.getElementById('filtro-' + c + '-' + vista);
      return s ? s.value : '';
    };

    estado[vista] = { agente: g('agente'), negocio: g('negocio'), activo: g('activo') };

    // Línea de referencia: Perfil de agente: Nombre · negocio · estado
    const partes = [];
    const selAg = document.getElementById('filtro-agente-' + vista);
    if (estado[vista].agente && selAg && selAg.selectedOptions[0]) {
      partes.push('Perfil de agente: ' + (selAg.selectedOptions[0].dataset.nombre || estado[vista].agente));
    }
    if (estado[vista].negocio) partes.push(estado[vista].negocio);
    if (estado[vista].activo)  partes.push(estado[vista].activo === 'si' ? 'Activas' : 'Inactivas');
    const resumen = document.getElementById('filtro-resumen-' + vista);
    if (resumen) resumen.textContent = partes.length ? partes.join(' · ') : 'Mostrando todas las propiedades';

    const sec = document.getElementById(cfg.seccion);
    if (sec) sec.classList.remove('filtro-pendiente');

    const inp = document.getElementById(cfg.buscador);
    if (inp) inp.value = '';

    cfg.cargar();   // vuelve a leer y el módulo pinta solo lo que cumple
  }

  // ── HOOK DE NAVEGACIÓN ──────────────────────────────────
  (function () {
    const _orig = window.activarVista;
    window.activarVista = function (viewId, section, viewName, btn) {
      const r = _orig.apply(this, arguments);
      if (VISTAS[viewId]) mostrarPanel(viewId);
      return r;
    };
  })();

  // ── API PÚBLICA ─────────────────────────────────────────
  window.FiltroPropiedades = { filtrar: filtrar };
})();
