/**
 * ╔══════════════════════════════════════════════════════════════╗
 * ║         MONITOR CONSOLIDADO — Dashboard multi-cuenta          ║
 * ║         Google Apps Script — v1.4                              ║
 * ╠══════════════════════════════════════════════════════════════╣
 * ║  v1.4: agrega un número de versión visible al pie de la página  ║
 * ║  para confirmar que el navegador está mostrando el código       ║
 * ║  recién desplegado y no una copia vieja en caché.                ║
 * ║  v1.3: fix — la tarjeta de Evolución dejaba la página en        ║
 * ║  blanco (Google Charts usa document.write, que dentro del       ║
 * ║  sandbox del Web App puede borrar todo lo ya renderizado).      ║
 * ║  Reemplazada por un SVG armado a mano, sin librerías externas.  ║
 * ║  v1.2: tarjeta "📈 Evolución" — gráfico del valor de la cartera ║
 * ║  en el tiempo, con cada aporte (▲) y extracción (▼) marcada.    ║
 * ║  Lee la hoja "Evolucion" que monitor_iol.js v3.53+ va           ║
 * ║  completando sola; si esa hoja no existe o está vacía, la       ║
 * ║  tarjeta no aparece (no rompe nada en planillas viejas).        ║
 * ║  v1.1: en el detalle de cada persona se agregan dos tarjetas   ║
 * ║  nuevas — "🔎 Diagnóstico" (RV/RF vs. targets de su Config,    ║
 * ║  TIR de RF vs. objetivo, y alertas de concentración por        ║
 * ║  emisor tomadas de su hoja Renta_Fija) y "📦 Principales       ║
 * ║  posiciones" (top 8 de su hoja Posiciones por % de cartera,    ║
 * ║  con resultado). Todo sigue siendo de solo lectura.            ║
 * ╠══════════════════════════════════════════════════════════════╣
 * ║  Panel de SOLO LECTURA para ver, desde el celular, un resumen  ║
 * ║  de varias planillas de monitor_iol.js a la vez (una por       ║
 * ║  persona), sin tener que abrir cada Google Sheet.              ║
 * ║                                                                 ║
 * ║  NO actualiza nada — cada persona sigue corriendo su propio    ║
 * ║  "Actualizar Todo" (a mano o con el trigger diario) en su       ║
 * ║  propia planilla. Este script solo LEE la hoja "Portfolio" de  ║
 * ║  cada una y arma una vista combinada.                          ║
 * ║                                                                 ║
 * ║  INSTALACIÓN (hacerlo UNA vez):                                ║
 * ║  1. Creá una Google Sheet nueva y en blanco (cualquier nombre, ║
 * ║     ej. "Monitor Consolidado"). NO uses ninguna de las 4        ║
 * ║     planillas existentes — esta va aparte.                     ║
 * ║  2. Extensiones → Apps Script → borrá el código de ejemplo y    ║
 * ║     pegá este archivo completo → Guardar.                       ║
 * ║  3. Volvé a la hoja → refrescá → te va a aparecer el menú       ║
 * ║     "📊 Dashboard" → "⚙️ Inicializar hoja Config".               ║
 * ║  4. En la hoja "Config" que se crea, completá el ID de la      ║
 * ║     Spreadsheet de cada persona (está en la URL de SU planilla, ║
 * ║     la parte entre /d/ y /edit) — necesitás que Frank, Trini y ║
 * ║     Jose te compartan su Google Sheet con tu cuenta de Google, ║
 * ║     alcanza con permiso de "Lector".                            ║
 * ║  5. Apps Script → Implementar → Nueva implementación → tipo     ║
 * ║     "Aplicación web".                                           ║
 * ║       - Ejecutar como: YO (tu cuenta) — así el panel usa TU     ║
 * ║         acceso de lectura a las 4 planillas.                    ║
 * ║       - Quién tiene acceso: SOLO YO — así la URL no queda       ║
 * ║         pública para cualquiera que la encuentre. Esta es la    ║
 * ║         parte que hace que sea seguro: nadie más que vos puede  ║
 * ║         abrir el panel, aunque tenga el link.                   ║
 * ║  6. Te da una URL (termina en /exec) — esa es la que agregás    ║
 * ║     como acceso directo en la pantalla de inicio del celular.   ║
 * ║     La primera vez que la abrís te va a pedir autorizar el      ║
 * ║     script con tu cuenta de Google (una sola vez).              ║
 * ╚══════════════════════════════════════════════════════════════╝
 */

const CONFIG_SHEET = 'Config';
const DASHBOARD_VERSION = 'v1.4';

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('📊 Dashboard')
    .addItem('⚙️ Inicializar hoja Config', 'inicializarConfig')
    .addToUi();
}

// ─────────────────────────────────────────────
// CONFIG — lista de personas y el ID de cada Spreadsheet
// ─────────────────────────────────────────────
function inicializarConfig() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CONFIG_SHEET);
  if (!sheet) sheet = ss.insertSheet(CONFIG_SHEET);

  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, 3).setValues([['Persona', 'ID de la Spreadsheet', 'Emoji (opcional)']]);
    sheet.getRange(1, 1, 1, 3)
      .setFontWeight('bold').setBackground('#1a73e8').setFontColor('white');
    sheet.getRange(2, 1, 4, 3).setValues([
      ['Maki',  '', '👩'],
      ['Frank', '', '👨'],
      ['Trini', '', '👧'],
      ['Jose',  '', '🧑'],
    ]);
    sheet.autoResizeColumns(1, 3);
  }

  SpreadsheetApp.getUi().alert(
    '✅ Hoja "Config" lista.\n\n' +
    'Completá el ID de la Spreadsheet de cada persona (la parte de la URL ' +
    'de SU planilla entre /d/ y /edit).\n\n' +
    'Antes tenés que pedirle a cada una que comparta su Google Sheet con ' +
    'tu cuenta de Google — con permiso de "Lector" alcanza, no hace falta ' +
    'que puedan editar nada.'
  );
}

function _leerPersonas() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG_SHEET);
  if (!sheet) return [];
  return sheet.getDataRange().getValues().slice(1)
    .filter(f => f[0] && f[1])
    .map(f => ({
      nombre: String(f[0]).trim(),
      id:     String(f[1]).trim(),
      emoji:  String(f[2] || '💼').trim(),
    }));
}

// ─────────────────────────────────────────────
// LEER "Portfolio" de una planilla ajena, por label → valor
// ─────────────────────────────────────────────
// Portfolio (en monitor_iol.js) tiene todo en pares Columna A = label /
// Columna B = valor — no hace falta saber el número de fila de cada cosa,
// alcanza con buscar por el texto exacto de la etiqueta. Así este panel
// no se rompe si el otro script agrega o reordena filas de Portfolio.
function _abrirSS(spreadsheetId) {
  try {
    return { ss: SpreadsheetApp.openById(spreadsheetId) };
  } catch (e) {
    // Motivo típico: la planilla no fue compartida con esta cuenta, o el
    // ID en Config está mal copiado.
    return { error: 'No se pudo abrir (¿está compartida con tu cuenta? ¿el ID es correcto?): ' + e.message };
  }
}

function _mapaPortfolioDesdeSS(ss) {
  const sheet = ss.getSheetByName('Portfolio');
  if (!sheet) return { error: 'Esa planilla no tiene una hoja "Portfolio".' };

  const datos = sheet.getDataRange().getValues();
  const mapa  = {};
  datos.forEach(fila => {
    const label = String(fila[0] || '').trim();
    if (label) mapa[label] = fila[1];
  });
  mapa.__url = ss.getUrl();
  return mapa;
}

function _mapaPortfolio(spreadsheetId) {
  const { ss, error } = _abrirSS(spreadsheetId);
  if (error) return { error };
  return _mapaPortfolioDesdeSS(ss);
}

function _fmtUSD(v) {
  if (typeof v !== 'number') return v || '—';
  const signo = v < 0 ? '-USD ' : 'USD ';
  return signo + Math.abs(v).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function _fmtPct(v) {
  if (typeof v !== 'number') return v || '—';
  return (v * 100).toFixed(2) + '%';
}

// ─────────────────────────────────────────────
// DIAGNÓSTICO + COMPOSICIÓN — leen Config/Renta_Fija/Posiciones de la
// planilla ajena (mismo patrón que _mapaPortfolio: por nombre de columna,
// no por número de fila/columna fijo, para no romperse si esas hojas
// cambian de orden).
// ─────────────────────────────────────────────
function _leerConfigMap(ss) {
  const sheet = ss.getSheetByName('Config');
  if (!sheet) return {};
  const mapa = {};
  sheet.getDataRange().getValues().slice(1).forEach(f => {
    const param = String(f[0] || '').trim();
    if (param) mapa[param] = f[1];
  });
  return mapa;
}

function _diagnostico(ss, m) {
  const cfg = _leerConfigMap(ss);
  const out = { items: [], concentraciones: [] };

  const targetRV = cfg['Target Renta Variable'];
  const targetRF = cfg['Target Renta Fija'];
  const umbral   = typeof cfg['Umbral Rebalanceo Min'] === 'number' ? cfg['Umbral Rebalanceo Min'] : 0.03;
  const rv = m['% Renta Variable'];
  const rf = m['% Renta Fija'];

  if (typeof targetRV === 'number' && typeof rv === 'number') {
    const diff = rv - targetRV;
    out.items.push({
      ok: Math.abs(diff) <= umbral,
      texto: `Renta Variable: ${_fmtPct(rv)} (target ${_fmtPct(targetRV)})`,
      detalle: Math.abs(diff) <= umbral ? 'Alineado' : (diff > 0 ? `${_fmtPct(diff)} por encima del target` : `${_fmtPct(-diff)} por debajo del target`),
    });
  }
  if (typeof targetRF === 'number' && typeof rf === 'number') {
    const diff = rf - targetRF;
    out.items.push({
      ok: Math.abs(diff) <= umbral,
      texto: `Renta Fija: ${_fmtPct(rf)} (target ${_fmtPct(targetRF)})`,
      detalle: Math.abs(diff) <= umbral ? 'Alineado' : (diff > 0 ? `${_fmtPct(diff)} por encima del target` : `${_fmtPct(-diff)} por debajo del target`),
    });
  }

  const tirRF = m['TIR Renta Fija'];
  const objTirRF = cfg['Objetivo TIR Renta Fija'];
  if (typeof tirRF === 'number' && typeof objTirRF === 'number') {
    out.items.push({
      ok: tirRF >= objTirRF,
      texto: `TIR Renta Fija: ${_fmtPct(tirRF)} (objetivo ${_fmtPct(objTirRF)})`,
      detalle: tirRF >= objTirRF ? 'Supera objetivo' : 'Por debajo del objetivo',
    });
  }

  const sheetRF = ss.getSheetByName('Renta_Fija');
  if (sheetRF) {
    const datos = sheetRF.getDataRange().getValues().slice(1);
    const vistos = new Set();
    datos.forEach(f => {
      const emisor = String(f[3] || '').trim();
      const pctRF  = f[9];
      const flag   = String(f[11] || '');
      if (emisor && flag.indexOf('⚠') !== -1 && !vistos.has(emisor)) {
        vistos.add(emisor);
        out.concentraciones.push({ emisor, pct: pctRF });
      }
    });
  }

  return out;
}

function _topPosiciones(ss, n) {
  const sheet = ss.getSheetByName('Posiciones');
  if (!sheet) return [];
  const datos = sheet.getDataRange().getValues().slice(1);
  return datos
    .map(f => ({ ticker: f[0], pct: f[13], valor: f[6], gpPct: f[8] }))
    .filter(p => p.ticker && typeof p.pct === 'number')
    .sort((a, b) => b.pct - a.pct)
    .slice(0, n);
}

// ─────────────────────────────────────────────
// EVOLUCIÓN — gráfico con la hoja "Evolucion" que monitor_iol.js v3.53+
// va completando (una fila por día: valor total + aportes/extracciones).
// Si esa hoja no existe todavía o está vacía (persona con el script
// viejo, o recién actualizado y nunca corrió "Actualizar Todo" ni
// "Cargar Evolución Histórica"), esta sección simplemente no aparece.
// ─────────────────────────────────────────────
// v1.3: se había armado con Google Charts (loader.js + google.charts.load),
// pero esa librería usa document.write() en algunos casos — dentro del
// sandbox de un Web App de Apps Script eso puede borrar TODA la página ya
// renderizada, dejándola en blanco (confirmado: a Maki le pasó justo en
// esta tarjeta). Se reemplaza por un SVG armado a mano del lado del
// servidor — sin ninguna librería externa ni <script> de por medio, no
// puede volver a romper la página así.
function _renderEvolucion(ss) {
  const sh = ss.getSheetByName('Evolucion');
  if (!sh || sh.getLastRow() < 2) return '';

  const datos = sh.getDataRange().getValues().slice(1)
    .filter(f => f[0] && typeof f[1] === 'number')
    .map(f => ({ fecha: (f[0] instanceof Date) ? f[0] : new Date(f[0]), valor: f[1], aporte: f[2] || 0, retiro: f[3] || 0 }))
    .sort((a, b) => a.fecha - b.fecha);
  if (datos.length < 2) return ''; // con un solo punto no hay línea que trazar

  const W = 600, H = 220, PAD_L = 60, PAD_R = 10, PAD_T = 16, PAD_B = 8;
  const innerW = W - PAD_L - PAD_R, innerH = H - PAD_T - PAD_B;

  const valores = datos.map(d => d.valor);
  const minV = Math.min.apply(null, valores), maxV = Math.max.apply(null, valores);
  const rango = (maxV - minV) || 1;

  const x = i => PAD_L + (innerW * i) / (datos.length - 1);
  const y = v => PAD_T + innerH - ((v - minV) / rango) * innerH;

  const puntos = datos.map((d, i) => `${x(i).toFixed(1)},${y(d.valor).toFixed(1)}`).join(' ');

  const marcadores = datos.map((d, i) => {
    const cx = x(i).toFixed(1), cy = y(d.valor).toFixed(1);
    if (d.aporte > 0) {
      return `<circle cx="${cx}" cy="${cy}" r="4" fill="#5ec98f"><title>${_fmtFechaCorta(d.fecha)} · Aporte ${_fmtUSD(d.aporte)}</title></circle>`;
    }
    if (d.retiro > 0) {
      return `<circle cx="${cx}" cy="${cy}" r="4" fill="#e8685c"><title>${_fmtFechaCorta(d.fecha)} · Extracción ${_fmtUSD(d.retiro)}</title></circle>`;
    }
    return '';
  }).join('');

  const primero = datos[0], ultimo = datos[datos.length - 1];

  return `<div class="card">
    <h2>📈 Evolución</h2>
    <div class="metric-row" style="border:none;"><span class="metric-label">${_fmtFechaCorta(primero.fecha)} — ${_fmtFechaCorta(ultimo.fecha)} · ` +
      `<span style="color:#5ec98f">●</span> aporte · <span style="color:#e8685c">●</span> extracción (tocá un punto para el detalle)</span></div>
    <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;">
      <text x="${PAD_L}" y="${PAD_T - 4}" fill="#9aa0a6" font-size="10">${_fmtUSD(maxV)}</text>
      <text x="${PAD_L}" y="${PAD_T + innerH + 2}" fill="#9aa0a6" font-size="10">${_fmtUSD(minV)}</text>
      <polyline points="${puntos}" fill="none" stroke="#5b8def" stroke-width="2" />
      ${marcadores}
    </svg>
  </div>`;
}

function _fmtFechaCorta(d) {
  return Utilities.formatDate(d, Session.getScriptTimeZone(), 'dd/MM/yy');
}

function _renderDiagnostico(diag) {
  if (diag.items.length === 0 && diag.concentraciones.length === 0) return '';
  let out = '<div class="card"><h2>🔎 Diagnóstico</h2>';
  diag.items.forEach(it => {
    out += `<div class="metric-row"><span class="metric-label">${it.ok ? '✅' : '⚠️'} ${it.texto}</span>` +
           `<span class="metric-value ${it.ok ? 'pos' : 'warn2'}">${it.detalle}</span></div>`;
  });
  diag.concentraciones.forEach(c => {
    out += `<div class="metric-row"><span class="metric-label">⚠️ Concentración en ${c.emisor}</span>` +
           `<span class="metric-value warn2">${_fmtPct(c.pct)} de RF</span></div>`;
  });
  out += '</div>';
  return out;
}

function _renderComposicion(top) {
  if (top.length === 0) return '';
  let out = '<div class="card"><h2>📦 Principales posiciones</h2>';
  top.forEach(p => {
    const gClass = typeof p.gpPct === 'number' ? (p.gpPct >= 0 ? 'pos' : 'neg') : '';
    out += `<div class="metric-row"><span class="metric-label">${p.ticker} · ${_fmtPct(p.pct)}</span>` +
           `<span class="metric-value ${gClass}">${_fmtUSD(p.valor)} (${_fmtPct(p.gpPct)})</span></div>`;
  });
  out += '</div>';
  return out;
}

// ─────────────────────────────────────────────
// WEB APP
// ─────────────────────────────────────────────
function doGet(e) {
  // Diagnóstico temporal: abrí la URL con "?test=1" al final (ej.
  // .../exec?test=1) para confirmar que el Web App en sí sirve contenido
  // rápido, sin tocar ninguna planilla — si ESTO también se queda en
  // blanco/no avanza, el problema es de red/navegador, no de este código.
  if (e.parameter.test) {
    return HtmlService.createHtmlOutput(_layout('<h1>✅ Funciona</h1><div class="card">Si ves esto, el Web App en sí anda bien.</div>'))
      .setTitle('Monitor Consolidado — test')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }

  // Diagnóstico temporal #2: ".../exec?test2=1" — abre la planilla de
  // Maki (primera persona de la Config) y muestra solo el mapa crudo de
  // su hoja Portfolio, sin Diagnóstico/Composición/Evolución. Si esto
  // también queda en blanco, el problema está en abrir la spreadsheet o
  // en leer Portfolio; si esto funciona, el problema está en una de las
  // tres secciones nuevas.
  if (e.parameter.test2) {
    let out = '<h1>🔧 Test 2</h1>';
    try {
      const personasT = _leerPersonas();
      const pT = personasT[0];
      out += `<div class="card">Persona: ${pT ? pT.nombre : '(ninguna en Config)'}</div>`;
      if (pT) {
        const { ss, error } = _abrirSS(pT.id);
        if (error) {
          out += `<div class="card">⚠️ ${error}</div>`;
        } else {
          const m = _mapaPortfolioDesdeSS(ss);
          out += `<div class="card"><pre style="white-space:pre-wrap;font-size:11px;">${JSON.stringify(m, null, 2).replace(/</g, '&lt;')}</pre></div>`;
        }
      }
    } catch (err) {
      out += `<div class="card">⚠️ Excepción: ${err.message}<br><pre style="white-space:pre-wrap;font-size:10px;">${(err.stack || '').replace(/</g, '&lt;')}</pre></div>`;
    }
    return HtmlService.createHtmlOutput(_layout(out))
      .setTitle('Monitor Consolidado — test2')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }

  const persona  = e.parameter.persona;
  const personas = _leerPersonas();

  let contenido;
  try {
    if (!persona) {
      contenido = _renderResumen(personas);
    } else {
      const p = personas.find(x => x.nombre === persona);
      contenido = p ? _renderDetalle(p) : '<div class="card">Persona no encontrada.</div>';
    }
  } catch (err) {
    contenido = `<a class="back" href="?">← Volver</a><div class="card"><span class="warn">⚠️ Error: ${err.message}</span><br><br>` +
      `<span style="font-size:11px;color:#9aa0a6;">${(err.stack || '').toString().replace(/</g, '&lt;')}</span></div>`;
  }

  return HtmlService.createHtmlOutput(_layout(contenido))
    .setTitle('Monitor Consolidado')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function _layout(contenido) {
  return `<!DOCTYPE html><html><head><base target="_top">
<style>
  * { box-sizing: border-box; }
  body { font-family: -apple-system, Roboto, Arial, sans-serif; background:#0f1115; color:#e8e8e8;
         margin:0; padding:16px; max-width:480px; margin-left:auto; margin-right:auto; }
  .card { background:#1a1d24; border-radius:14px; padding:16px; margin-bottom:14px;
          box-shadow:0 1px 3px rgba(0,0,0,.3); }
  .card a { text-decoration:none; color:inherit; display:block; }
  h1 { font-size:20px; margin:0 0 16px; }
  h2 { font-size:17px; margin:0 0 4px; }
  .metric-row { display:flex; justify-content:space-between; gap:12px; padding:7px 0;
                border-bottom:1px solid #2a2d34; font-size:14px; }
  .metric-row:last-child { border-bottom:none; }
  .metric-label { color:#9aa0a6; }
  .metric-value { font-weight:600; text-align:right; }
  .pos { color:#5ec98f; }
  .neg { color:#e8685c; }
  .back { display:inline-block; margin-bottom:14px; color:#8ab4f8; text-decoration:none; font-size:14px; }
  .dist-bar { display:flex; height:10px; border-radius:5px; overflow:hidden; margin-top:10px; background:#2a2d34; }
  .dist-rv { background:#5b8def; }
  .dist-rf { background:#f2a94e; }
  .dist-rm { background:#8a8f98; }
  .dist-labels { display:flex; justify-content:space-between; font-size:11px; color:#9aa0a6; margin-top:4px; }
  .footer-link { display:block; text-align:center; margin-top:8px; font-size:13px; color:#8ab4f8; }
  .warn { color:#f2a94e; font-size:13px; }
  .warn2 { color:#f2a94e; font-weight:600; }
  .version { text-align:center; margin-top:18px; font-size:11px; color:#4a4d54; }
</style></head><body>${contenido}<div class="version">${DASHBOARD_VERSION}</div></body></html>`;
}

function _distBar(pctRV, pctRF, pctRM) {
  const rv = typeof pctRV === 'number' ? pctRV * 100 : 0;
  const rf = typeof pctRF === 'number' ? pctRF * 100 : 0;
  const rm = typeof pctRM === 'number' ? pctRM * 100 : 0;
  return `<div class="dist-bar">
      <div class="dist-rv" style="width:${rv}%"></div>
      <div class="dist-rf" style="width:${rf}%"></div>
      <div class="dist-rm" style="width:${rm}%"></div>
    </div>
    <div class="dist-labels"><span>RV ${rv.toFixed(0)}%</span><span>RF ${rf.toFixed(0)}%</span><span>Mixta ${rm.toFixed(0)}%</span></div>`;
}

function _renderResumen(personas) {
  let out = '<h1>📊 Monitor Consolidado</h1>';

  if (personas.length === 0) {
    out += '<div class="card"><span class="warn">No hay personas configuradas todavía. ' +
      'Corré "📊 Dashboard → ⚙️ Inicializar hoja Config" desde el editor y completá la hoja Config.</span></div>';
    return out;
  }

  personas.forEach(p => {
    const m = _mapaPortfolio(p.id);
    if (m.error) {
      out += `<div class="card"><h2>${p.emoji} ${p.nombre}</h2><span class="warn">⚠️ ${m.error}</span></div>`;
      return;
    }
    const invertido = m['Costo Total Invertido (USD)'];
    const actual    = m['TOTAL PORTFOLIO (USD)'];
    const ganancia  = m['Ganancia Total Absoluta (USD)'];
    const tir       = m['TIR Anualizada (XIRR)'];
    const gClass    = typeof ganancia === 'number' ? (ganancia >= 0 ? 'pos' : 'neg') : '';

    out += `<div class="card"><a href="?persona=${encodeURIComponent(p.nombre)}">
      <h2>${p.emoji} ${p.nombre}</h2>
      <div class="metric-row"><span class="metric-label">Invertido</span><span class="metric-value">${_fmtUSD(invertido)}</span></div>
      <div class="metric-row"><span class="metric-label">Actual</span><span class="metric-value">${_fmtUSD(actual)}</span></div>
      <div class="metric-row"><span class="metric-label">Ganancia</span><span class="metric-value ${gClass}">${_fmtUSD(ganancia)}</span></div>
      <div class="metric-row"><span class="metric-label">TIR</span><span class="metric-value">${_fmtPct(tir)}</span></div>
      ${_distBar(m['% Renta Variable'], m['% Renta Fija'], m['% Renta Mixta / FCI'])}
    </a></div>`;
  });

  return out;
}

function _renderDetalle(p) {
  const { ss, error } = _abrirSS(p.id);
  if (error) {
    return `<a class="back" href="?">← Volver</a><div class="card"><span class="warn">⚠️ ${error}</span></div>`;
  }
  const m = _mapaPortfolioDesdeSS(ss);
  if (m.error) {
    return `<a class="back" href="?">← Volver</a><div class="card"><span class="warn">⚠️ ${m.error}</span></div>`;
  }

  const filas = [
    ['Costo Total Invertido (USD)', 'usd'],
    ['Valor Actual Total (USD)',    'usd'],
    ['Efectivo Disponible (USD)',   'usd'],
    ['TOTAL PORTFOLIO (USD)',       'usd'],
    ['Ganancia Total Absoluta (USD)', 'usd'],
    ['Retorno Total %',             'pct'],
    ['TIR Anualizada (XIRR)',       'pct'],
    ['TIR Renta Variable',          'pct'],
    ['TIR Renta Fija',              'pct'],
    ['Renta Variable (USD)',        'usd'],
    ['Renta Fija (USD)',            'usd'],
    ['Renta Mixta / FCI (USD)',     'usd'],
    ['Posiciones Abiertas',         'num'],
    ['Posiciones Cerradas (Historial)', 'num'],
  ];

  let out = `<a class="back" href="?">← Volver</a><h1>${p.emoji} ${p.nombre}</h1><div class="card">`;
  filas.forEach(([label, tipo]) => {
    const v = m[label];
    let disp;
    if (tipo === 'usd') disp = _fmtUSD(v);
    else if (tipo === 'pct') disp = _fmtPct(v);
    else disp = (v === undefined || v === '') ? '—' : v;
    out += `<div class="metric-row"><span class="metric-label">${label.replace(' (USD)', '')}</span><span class="metric-value">${disp}</span></div>`;
  });
  out += `</div>${_distBar(m['% Renta Variable'], m['% Renta Fija'], m['% Renta Mixta / FCI'])}`;

  out += _renderEvolucion(ss);
  out += _renderDiagnostico(_diagnostico(ss, m));
  out += _renderComposicion(_topPosiciones(ss, 8));

  out += `<a class="footer-link" href="${m.__url}" target="_blank">Abrir planilla completa de ${p.nombre} →</a>`;

  return out;
}
