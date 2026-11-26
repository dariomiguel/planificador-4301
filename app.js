import { PROGRAMS, ALL_SECTORS } from './data.js';

// =========================
// 1. Estado local y utilidades
// =========================
const STORAGE_KEY = 'planificadorSIV.frontend.v1';
const todayISO = toISODate(new Date());
const nextMonthDate = new Date();
nextMonthDate.setDate(1);
nextMonthDate.setMonth(nextMonthDate.getMonth() + 1);
const initialMonth = `${nextMonthDate.getFullYear()}-${String(nextMonthDate.getMonth() + 1).padStart(2, '0')}`;
let importedOdsFile = null;
let activeTab = 'resumen';
let state = loadState();

function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
function parseISO(value) {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}
function daysInMonth(month) {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}
function monthLabel(month) {
  const [y, m] = month.split('-').map(Number);
  return new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' }).format(new Date(y, m - 1, 1));
}
function dateLabel(iso, options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) {
  return new Intl.DateTimeFormat('es-AR', options).format(parseISO(iso));
}
function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}
function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved && saved.version === 1) {
      return {
        version: 1,
        selectedMonth: saved.selectedMonth || initialMonth,
        selectedDate: saved.selectedDate || `${initialMonth}-01`,
        includeSaturday: Boolean(saved.includeSaturday),
        inspector: saved.inspector || '',
        establishment: saved.establishment || '',
        plans: saved.plans || {},
        exceptions: saved.exceptions || {},
        completed: saved.completed || {},
        notes: saved.notes || {}
      };
    }
  } catch (error) {
    console.warn('No se pudo leer el almacenamiento local:', error);
  }
  return {
    version: 1, selectedMonth: initialMonth, selectedDate: `${initialMonth}-01`,
    includeSaturday: false, inspector: '', establishment: '',
    plans: {}, exceptions: {}, completed: {}, notes: {}
  };
}
function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
function ensureMonthExceptions(month = state.selectedMonth) {
  if (!state.exceptions[month]) state.exceptions[month] = { globalOff: [], sectorOff: {} };
  if (!state.exceptions[month].globalOff) state.exceptions[month].globalOff = [];
  if (!state.exceptions[month].sectorOff) state.exceptions[month].sectorOff = {};
  return state.exceptions[month];
}
function currentPlan() { return state.plans[state.selectedMonth] || null; }
function isPlanDirty() { return Boolean(currentPlan()?.needsRegeneration); }
function sectorById(id) { return ALL_SECTORS.find(s => s.id === id); }
function taskById(sectorId, taskId) { return sectorById(sectorId)?.tasks.find(t => t.id === taskId); }
function weekStartISO(iso) {
  const date = parseISO(iso);
  const dow = date.getDay() || 7;
  date.setDate(date.getDate() - dow + 1);
  return toISODate(date);
}
function shuffled(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
function getMonthDates(month) {
  const count = daysInMonth(month);
  return Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`);
}
function getActiveDatesForWeek(weekStart, month, sectorId = null) {
  const exceptions = ensureMonthExceptions(month);
  const monthDates = new Set(getMonthDates(month));
  const output = [];
  for (let offset = 0; offset < 7; offset++) {
    const date = parseISO(weekStart);
    date.setDate(date.getDate() + offset);
    const iso = toISODate(date);
    if (!monthDates.has(iso)) continue;
    const dow = date.getDay();
    const normalWorkingDay = dow >= 1 && dow <= 5;
    const saturdayWorkingDay = dow === 6 && state.includeSaturday;
    if (!(normalWorkingDay || saturdayWorkingDay)) continue;
    if (exceptions.globalOff.includes(iso)) continue;
    if (sectorId && (exceptions.sectorOff[iso] || []).includes(sectorId)) continue;
    output.push(iso);
  }
  return output;
}
function taskInstanceId(date, sectorId, taskId) {
  return `${date}::${sectorId}::${taskId}`;
}
function markPlanNeedsRegeneration() {
  if (currentPlan()) currentPlan().needsRegeneration = true;
  saveState();
}

// Núcleo del generador: baraja el catálogo de cada sector y reparte sus tareas
// entre los días hábiles de cada semana, sin duplicarlas dentro de esa semana.
function generatePlan(month = state.selectedMonth, { preserveCompleted = true } = {}) {
  const previous = state.plans[month];
  const oldEntries = previous?.entries || [];
  const keep = preserveCompleted ? oldEntries.filter(entry => state.completed[entry.id]) : [];
  const keptIds = new Set(keep.map(entry => entry.id));
  const generated = [...keep];
  const warnings = [];
  const dates = getMonthDates(month);
  const weekStarts = [...new Set(dates.map(weekStartISO))];

  for (const weekStart of weekStarts) {
    const weekDates = dates.filter(d => weekStartISO(d) === weekStart);
    for (const sector of ALL_SECTORS) {
      const preserved = keep.filter(entry => entry.weekStart === weekStart && entry.sectorId === sector.id);
      const preservedTaskIds = new Set(preserved.map(entry => entry.taskId));
      const pendingTasks = sector.tasks.filter(task => !preservedTaskIds.has(task.id));
      if (!pendingTasks.length) continue;
      const availableDates = getActiveDatesForWeek(weekStart, month, sector.id);
      if (!availableDates.length) {
        warnings.push({ weekStart, sectorId: sector.id, sectorName: sector.name, taskCount: pendingTasks.length });
        continue;
      }
      const randomizedTasks = shuffled(pendingTasks);
      randomizedTasks.forEach((task, index) => {
        const date = availableDates[index % availableDates.length];
        const id = taskInstanceId(date, sector.id, task.id);
        if (keptIds.has(id)) return;
        generated.push({
          id, date, weekStart, taskId: task.id, task: task.label,
          sectorId: sector.id, sectorName: sector.name,
          programId: sector.programId, programName: sector.programName,
          phase: sector.phase || '', programOrder: sector.programOrder,
          source: task.source
        });
      });
    }
  }

  generated.sort((a, b) => a.date.localeCompare(b.date)
    || a.programOrder - b.programOrder
    || ALL_SECTORS.findIndex(s => s.id === a.sectorId) - ALL_SECTORS.findIndex(s => s.id === b.sectorId)
    || a.id.localeCompare(b.id));

  state.plans[month] = {
    generatedAt: new Date().toISOString(),
    entries: generated,
    warnings,
    needsRegeneration: false
  };
  if (!state.selectedDate.startsWith(month)) state.selectedDate = `${month}-01`;
  saveState();
  return { entries: generated, warnings };
}
function setSelectedMonth(month) {
  state.selectedMonth = month;
  if (!state.selectedDate.startsWith(month)) state.selectedDate = `${month}-01`;
  ensureMonthExceptions(month);
  saveState();
  render();
}
function selectDate(date) {
  state.selectedDate = date;
  saveState();
  render();
}
function entriesForDate(date = state.selectedDate) {
  return (currentPlan()?.entries || []).filter(entry => entry.date === date);
}
function isComplete(entry) { return Boolean(state.completed[entry.id]); }
function completedCount(entries = currentPlan()?.entries || []) { return entries.filter(isComplete).length; }
function groupEntries(entries) {
  const programGroups = [];
  const byProgram = new Map();
  for (const entry of entries) {
    if (!byProgram.has(entry.programId)) {
      const group = { programId: entry.programId, programName: entry.programName, sectors: [], sectorMap: new Map() };
      byProgram.set(entry.programId, group);
      programGroups.push(group);
    }
    const pg = byProgram.get(entry.programId);
    if (!pg.sectorMap.has(entry.sectorId)) {
      const sector = { sectorId: entry.sectorId, sectorName: entry.sectorName, phase: entry.phase, tasks: [] };
      pg.sectorMap.set(entry.sectorId, sector);
      pg.sectors.push(sector);
    }
    pg.sectorMap.get(entry.sectorId).tasks.push(entry);
  }
  return programGroups;
}
function programProgress() {
  const entries = currentPlan()?.entries || [];
  return PROGRAMS.map(program => {
    const list = entries.filter(e => e.programId === program.id);
    const done = list.filter(isComplete).length;
    return { ...program, total: list.length, done, percent: list.length ? Math.round(done / list.length * 100) : 0 };
  });
}
function notify(message, kind = 'success') {
  const host = document.getElementById('toastHost');
  const item = document.createElement('div');
  item.className = `toast ${kind === 'error' ? 'error' : ''}`;
  item.textContent = message;
  host.appendChild(item);
  setTimeout(() => item.remove(), 3400);
}

// =========================
// 2. Renderizado de pantallas
// =========================
function render() {
  document.getElementById('app').innerHTML = `
    <div class="app-shell">
      ${renderSidebar()}
      <main class="main-area">
        ${renderTopbar()}
        <div class="content">${renderView()}</div>
      </main>
    </div>`;
  bindEvents();
}
function renderSidebar() {
  const plan = currentPlan();
  const navItems = [
    ['resumen', '▦', 'Resumen'],
    ['planificacion', '▦', 'Planificación'],
    ['diaria', '☷', 'Inspección diaria'],
    ['seguimiento', '▤', 'Seguimiento mensual'],
    ['configuracion', '⚙', 'Configuración']
  ];
  return `<aside class="sidebar" id="sidebar">
    <div class="brand"><div class="brand-mark">SIV</div><div><div class="brand-title">Planificador</div><span class="brand-sub">INSPECCIÓN VETERINARIA</span></div></div>
    <div class="nav-label">Espacio de trabajo</div>
    <nav class="nav-list">${navItems.map(([id, icon, label]) => `<button class="nav-btn ${activeTab === id ? 'active' : ''}" data-action="navigate" data-tab="${id}"><span class="nav-icon">${icon}</span>${label}</button>`).join('')}</nav>
    <div class="sidebar-foot"><strong>Plan mensual</strong><br>${escapeHtml(monthLabel(state.selectedMonth))}<br><span>${plan ? `${plan.entries.length} tareas programadas` : 'Todavía sin generar'}</span><br><br>Los datos se guardan en este navegador.</div>
  </aside>`;
}
function renderTopbar() {
  return `<header class="topbar">
    <div class="top-context"><span class="status-dot"></span> Planificación local · Frontend de prueba</div>
    <div class="top-actions">
      <div class="month-control"><span>MES</span><input id="monthInput" type="month" value="${state.selectedMonth}" aria-label="Mes de planificación"></div>
      <div class="avatar">SIV</div>
      <button class="mobile-menu" data-action="mobile-menu" aria-label="Abrir menú">☰</button>
    </div>
  </header>`;
}
function renderView() {
  switch (activeTab) {
    case 'planificacion': return renderPlanning();
    case 'diaria': return renderDaily();
    case 'seguimiento': return renderTracking();
    case 'configuracion': return renderSettings();
    default: return renderDashboard();
  }
}
function renderPageHeading(eyebrow, title, description, action = '') {
  return `<div class="page-heading"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p class="page-description">${description}</p></div>${action}</div>`;
}
function renderDashboard() {
  const plan = currentPlan();
  const entries = plan?.entries || [];
  const todayEntries = entriesForDate(state.selectedDate);
  const done = completedCount(entries);
  const todayDone = todayEntries.filter(isComplete).length;
  const sectorCount = new Set(entries.map(e => e.sectorId)).size;
  const action = plan
    ? `<button class="btn btn-primary" data-action="navigate" data-tab="diaria">Abrir inspección del día&nbsp; →</button>`
    : `<button class="btn btn-primary" data-action="generate">Generar planificación&nbsp; →</button>`;
  return `${renderPageHeading('CENTRO DE CONTROL', 'Resumen de inspecciones', `Vista general de ${escapeHtml(monthLabel(state.selectedMonth))}. La planificación incluye todos los sectores cargados desde el ODS de referencia.`, action)}
    ${plan?.needsRegeneration ? `<div class="inline-notice warning" style="margin-bottom:15px">Cambiaste días de actividad o excepciones. Reorganizá la planificación para aplicar los cambios sin perder las tareas ya marcadas como realizadas. <button class="btn btn-small btn-secondary" data-action="generate" style="margin-left:8px">Reorganizar ahora</button></div>` : ''}
    <div class="stats-grid">
      <div class="stat-card"><div class="stat-head">Tareas del mes <span class="stat-icon">☷</span></div><div class="stat-value">${plan ? entries.length : '—'}</div><div class="stat-note">Tareas distribuidas en las semanas</div></div>
      <div class="stat-card"><div class="stat-head">Sectores incluidos <span class="stat-icon">⌖</span></div><div class="stat-value">${plan ? sectorCount : ALL_SECTORS.length}</div><div class="stat-note">De los cinco programas SIV</div></div>
      <div class="stat-card"><div class="stat-head">Inspecciones realizadas <span class="stat-icon">✓</span></div><div class="stat-value">${plan ? done : '—'}</div><div class="stat-note">${plan ? `${entries.length ? Math.round(done / entries.length * 100) : 0}% del plan mensual` : 'Se actualiza al marcar tareas'}</div></div>
      <div class="stat-card"><div class="stat-head">Tareas del día <span class="stat-icon">◷</span></div><div class="stat-value">${plan ? todayEntries.length : '—'}</div><div class="stat-note">${plan ? `${todayDone} realizadas · ${todayEntries.length - todayDone} pendientes` : 'Generá el calendario mensual'}</div></div>
    </div>
    <div class="grid-two">
      <section class="panel">
        <div class="panel-header"><div><h2 class="panel-title">Programas SIV</h2><p class="panel-subtitle">Progreso general de cada programa durante el mes</p></div><span class="pill">${plan ? 'Plan generado' : 'Sin plan'}</span></div>
        <div class="panel-body">${plan ? programProgress().map(p => `<div class="progress-row"><div class="progress-label"><span><strong>${escapeHtml(p.name)}</strong> · ${escapeHtml(p.subtitle)}</span><span>${p.done}/${p.total}</span></div><div class="progress-track"><div class="progress-fill" style="width:${p.percent}%"></div></div></div>`).join('') : `<div class="empty-state"><div class="empty-icon">▦</div><h3>El mes todavía no tiene planificación</h3><p>Se distribuirá aleatoriamente el catálogo de tareas de cada sector entre los días de actividad de cada semana.</p><button class="btn btn-primary" data-action="generate">Generar planificación</button></div>`}</div>
      </section>
      <section class="panel">
        <div class="panel-header"><div><h2 class="panel-title">Jornada seleccionada</h2><p class="panel-subtitle">${escapeHtml(dateLabel(state.selectedDate))}</p></div><button class="btn btn-secondary btn-small" data-action="navigate" data-tab="diaria">Ver día</button></div>
        <div class="panel-body">${plan ? todayEntries.length ? `<div class="day-detail"><div class="day-detail-date">${escapeHtml(dateLabel(state.selectedDate, { day: 'numeric', month: 'long' }))}</div><div class="day-detail-stat"><span>Tareas programadas</span><strong>${todayEntries.length}</strong></div><div class="day-detail-stat"><span>Realizadas</span><strong style="color:var(--green)">${todayDone}</strong></div><div class="day-detail-stat"><span>Pendientes</span><strong>${todayEntries.length - todayDone}</strong></div><div class="progress-track"><div class="progress-fill" style="width:${todayEntries.length ? todayDone / todayEntries.length * 100 : 0}%"></div></div></div>` : `<div class="empty-state" style="padding:22px 10px"><div class="empty-icon">◷</div><h3>Sin tareas para este día</h3><p>Puede ser un día no laborable, un feriado o un día con toda la actividad suspendida.</p><button class="btn btn-secondary btn-small" data-action="navigate" data-tab="planificacion">Ver calendario</button></div>` : `<div class="empty-state" style="padding:22px 10px"><div class="empty-icon">◷</div><h3>Esperando planificación</h3><p>Generá el mes para consultar el recorrido diario.</p></div>`}</div>
      </section>
    </div>
    <div style="margin-top:16px" class="inline-notice">Regla de distribución: todas las tareas de cada sector se programan una vez por semana, sin repetir dentro de esa semana. De lunes a viernes por defecto; el sábado se puede habilitar.</div>`;
}
function renderPlanning() {
  const month = state.selectedMonth;
  const plan = currentPlan();
  const exc = ensureMonthExceptions(month);
  const countDays = daysInMonth(month);
  const firstDay = parseISO(`${month}-01`).getDay();
  const offset = firstDay === 0 ? 6 : firstDay - 1;
  const cells = [];
  for (let i = 0; i < offset; i++) cells.push('<div></div>');
  for (let day = 1; day <= countDays; day++) {
    const iso = `${month}-${String(day).padStart(2, '0')}`;
    const dt = parseISO(iso);
    const dow = dt.getDay();
    const weekday = dow >= 1 && dow <= 5;
    const sat = dow === 6 && state.includeSaturday;
    const globalOff = exc.globalOff.includes(iso);
    const defaultOff = !(weekday || sat);
    const sectorOffCount = (exc.sectorOff[iso] || []).length;
    const entries = (plan?.entries || []).filter(e => e.date === iso);
    const completed = entries.filter(isComplete).length;
    const selected = state.selectedDate === iso;
    const statusClass = globalOff ? 'no-activity' : (defaultOff ? 'off' : '');
    cells.push(`<button class="calendar-day ${selected ? 'selected' : ''} ${statusClass}" data-action="select-date" data-date="${iso}">
      <span class="calendar-day-number">${day}</span><span class="calendar-day-status ${globalOff ? 'off' : (defaultOff ? '' : 'active')}"></span>
      ${plan ? `<span class="calendar-day-count"><strong>${entries.length}</strong> tareas${entries.length ? `<br>${completed} realizadas` : ''}</span>` : `<span class="calendar-day-count">${globalOff ? 'Sin faena' : defaultOff ? 'No laborable' : 'Día hábil'}</span>`}
      ${sectorOffCount ? `<span class="calendar-day-count" style="color:#b27a32">${sectorOffCount} sector(es) pausado(s)</span>` : ''}
    </button>`);
  }
  const selectedEntries = entriesForDate(state.selectedDate);
  const globalOff = exc.globalOff.includes(state.selectedDate);
  const sectorOff = exc.sectorOff[state.selectedDate] || [];
  const availableSectors = ALL_SECTORS.filter(s => !sectorOff.includes(s.id));
  const monthWarnings = plan?.warnings || [];
  const headingAction = plan
    ? `<button class="btn btn-primary" data-action="generate">↻ Reorganizar planificación</button>`
    : `<button class="btn btn-primary" data-action="generate">✦ Generar mes aleatorio</button>`;
  return `${renderPageHeading('CALENDARIO DE TRABAJO', 'Planificación mensual', 'Seleccioná un día para declarar feriados o sectores sin actividad. Después generá la distribución aleatoria para el mes.', headingAction)}
    ${plan?.needsRegeneration ? `<div class="inline-notice warning" style="margin-bottom:14px">Hay cambios sin aplicar. Presioná “Reorganizar planificación” para recalcular las tareas de las semanas afectadas; las tareas ya marcadas como realizadas se conservan.</div>` : ''}
    <div class="grid-two">
      <section class="panel">
        <div class="panel-header"><div><h2 class="panel-title">${escapeHtml(capitalize(monthLabel(month)))}</h2><p class="panel-subtitle">Elegí una fecha del calendario</p></div><div class="calendar-legend"><span><i class="legend-dot" style="background:#20a37c"></i>Hábil</span><span><i class="legend-dot" style="background:#d27c70"></i>Sin faena</span></div></div>
        <div class="panel-body"><div class="calendar-grid">${['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'].map(d => `<div class="calendar-weekday">${d}</div>`).join('')}${cells.join('')}</div>
          ${plan ? `<div style="margin-top:14px" class="inline-notice ${monthWarnings.length ? 'warning' : 'success'}">${monthWarnings.length ? `Hay ${monthWarnings.length} sector(es) sin días disponibles para completar su semana. Revisá las excepciones.` : `${plan.entries.length} tareas asignadas. Cada sector distribuye todas sus tareas una vez por semana.`}</div>` : ''}
        </div>
      </section>
      <section class="panel">
        <div class="panel-header"><div><h2 class="panel-title">Excepciones del día</h2><p class="panel-subtitle">${escapeHtml(dateLabel(state.selectedDate))}</p></div><span class="pill">Configuración</span></div>
        <div class="panel-body">
          <label class="check-line"><input type="checkbox" data-action="toggle-global-off" ${globalOff ? 'checked' : ''}> Suspender toda la faena este día</label>
          <div style="height:1px;background:var(--line);margin:16px 0"></div>
          <div class="form-block"><label class="field-label" for="sectorOffSelect">Sector sin actividad</label><select id="sectorOffSelect" class="select">${availableSectors.map(s => `<option value="${s.id}">${escapeHtml(s.programName)} · ${escapeHtml(s.name)}${s.phase ? ` · ${escapeHtml(s.phase)}` : ''}</option>`).join('')}</select></div>
          <button class="btn btn-secondary" data-action="add-sector-off" ${globalOff || !availableSectors.length ? 'disabled' : ''}>+ Agregar sector sin actividad</button>
          ${sectorOff.length ? `<div class="exception-list">${sectorOff.map(id => { const s = sectorById(id); return `<span class="exception-chip">${escapeHtml(s?.programName || '')} · ${escapeHtml(s?.name || id)} <button aria-label="Quitar" data-action="remove-sector-off" data-sector="${id}" style="border:0;background:none;color:inherit;font-weight:800;padding:0 0 0 4px">×</button></span>`; }).join('')}</div>` : `<p class="panel-subtitle" style="margin-top:10px">No hay sectores suspendidos para esta fecha.</p>`}
          <div style="height:1px;background:var(--line);margin:16px 0"></div>
          <div class="day-detail-stat"><span>Tareas programadas</span><strong>${selectedEntries.length}</strong></div>
          <div class="day-detail-stat"><span>Tareas realizadas</span><strong style="color:var(--green)">${selectedEntries.filter(isComplete).length}</strong></div>
          <button class="btn btn-secondary" style="width:100%;margin-top:10px" data-action="navigate" data-tab="diaria">Abrir recorrido de este día →</button>
        </div>
      </section>
    </div>
    <section class="panel" style="margin-top:16px"><div class="panel-header"><div><h2 class="panel-title">Reglas de planificación</h2><p class="panel-subtitle">Configuración general de días activos</p></div></div><div class="panel-body"><div class="form-row"><label class="check-line"><input type="checkbox" checked disabled> Lunes a viernes habilitados por defecto</label><label class="check-line"><input type="checkbox" data-action="toggle-saturday" ${state.includeSaturday ? 'checked' : ''}> Incluir sábados ocasionales</label></div><p class="panel-subtitle" style="margin-top:12px">Las tareas de cada sector que no se puedan realizar en un día suspendido se distribuyen entre los días activos restantes de la misma semana.</p></div></section>`;
}
function capitalize(text) { return text ? text[0].toUpperCase() + text.slice(1) : text; }
function renderDaily() {
  const plan = currentPlan();
  if (!plan) return `${renderPageHeading('RECORRIDO DIARIO', 'Inspección del día', 'Consultá las tareas asignadas y marcá cada una al finalizar la inspección.')}<section class="panel"><div class="panel-body">${renderEmptyPlan()}</div></section>`;
  const entries = entriesForDate();
  const done = entries.filter(isComplete).length;
  const taskGroups = groupEntries(entries);
  const exc = ensureMonthExceptions();
  const isGlobalOff = exc.globalOff.includes(state.selectedDate);
  return `${renderPageHeading('RECORRIDO DIARIO', 'Inspección del día', 'Marcá las tareas realizadas durante el recorrido. El avance se guarda automáticamente en este navegador.', `<button class="btn btn-primary" data-action="print-daily" ${entries.length ? '' : 'disabled'}>▣ Imprimir / Guardar PDF</button>`)}
    ${plan.needsRegeneration ? `<div class="inline-notice warning" style="margin-bottom:13px">El calendario tiene excepciones pendientes de aplicar. Reorganizá la planificación desde la sección Planificación.</div>` : ''}
    <div class="panel" style="margin-bottom:15px"><div class="panel-body"><div class="daily-toolbar"><div><div class="eyebrow" style="margin-bottom:4px">FECHA DE INSPECCIÓN</div><div class="day-detail-date">${escapeHtml(dateLabel(state.selectedDate))}</div></div><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><span class="pill">${entries.length} tareas</span><span class="pill pill-green">${done} realizadas</span><span class="pill pill-amber">${entries.length - done} pendientes</span></div></div><div class="progress-track"><div class="progress-fill" style="width:${entries.length ? done / entries.length * 100 : 0}%"></div></div></div></div>
    ${isGlobalOff ? `<section class="panel"><div class="panel-body"><div class="empty-state"><div class="empty-icon">⏸</div><h3>Jornada suspendida</h3><p>Marcaste este día como sin actividad general. No hay tareas programadas.</p></div></div></section>` : entries.length ? taskGroups.map(pg => `<section class="panel" style="margin-bottom:13px"><div class="panel-header"><div><h2 class="panel-title">${escapeHtml(pg.programName)}</h2><p class="panel-subtitle">${pg.sectors.reduce((sum,s)=>sum+s.tasks.length,0)} tareas asignadas para este programa</p></div><span class="pill">${pg.sectors.length} sector(es)</span></div><div class="panel-body">${pg.sectors.map(sg => `<div class="sector-card"><div class="sector-head"><div><div class="sector-name">${escapeHtml(sg.sectorName)}</div></div>${sg.phase ? `<span class="sector-phase">${escapeHtml(sg.phase)}</span>` : `<span class="pill">${sg.tasks.length} tarea(s)</span>`}</div><div class="sector-rows">${sg.tasks.map(entry => `<label class="task-row"><input class="task-check" type="checkbox" data-action="toggle-task" data-id="${escapeHtml(entry.id)}" ${isComplete(entry) ? 'checked' : ''}><span class="task-label ${isComplete(entry) ? 'done' : ''}">${escapeHtml(entry.task)}</span>${isComplete(entry) ? '<span class="task-done-label">Realizada</span>' : '<span></span>'}</label>`).join('')}</div></div>`).join('')}</div></section>`).join('') : `<section class="panel"><div class="panel-body"><div class="empty-state"><div class="empty-icon">◷</div><h3>No hay tareas asignadas</h3><p>Puede ser un día sin actividad o una fecha en la que el calendario no programa inspecciones.</p><button class="btn btn-secondary" data-action="navigate" data-tab="planificacion">Revisar planificación</button></div></div></section>`}
    <div class="inline-notice">Al marcar una tarea como realizada, queda registrada para el seguimiento mensual. La planilla PDF siempre muestra casilleros en blanco para completar en papel.</div>`;
}
function renderEmptyPlan() {
  return `<div class="empty-state"><div class="empty-icon">▦</div><h3>Primero generá el plan del mes</h3><p>Se crearán los recorridos de todos los sectores para cada semana, con tareas aleatorias y sin repetición dentro de la semana.</p><button class="btn btn-primary" data-action="generate">Generar planificación</button></div>`;
}
function renderTracking() {
  const plan = currentPlan();
  if (!plan) return `${renderPageHeading('CONTROL DE CUMPLIMIENTO', 'Seguimiento mensual', 'La matriz muestra qué sectores tuvieron tareas asignadas y cuáles se completaron cada día.')}<section class="panel"><div class="panel-body">${renderEmptyPlan()}</div></section>`;
  const days = daysInMonth(state.selectedMonth);
  let body = '';
  for (const program of PROGRAMS) {
    body += `<tr class="program-band"><td colspan="${days + 1}">${escapeHtml(program.name)}</td></tr>`;
    for (const sector of program.sectors) {
      const cells = Array.from({ length: days }, (_, index) => {
        const day = index + 1;
        const date = `${state.selectedMonth}-${String(day).padStart(2, '0')}`;
        const list = plan.entries.filter(e => e.sectorId === sector.id && e.date === date);
        if (!list.length) return `<td></td>`;
        const done = list.filter(isComplete).length;
        const klass = done === list.length ? 'complete' : done ? 'partial' : 'pending';
        return `<td class="track-cell ${klass}" title="${done} de ${list.length} tareas realizadas" data-action="track-cell" data-date="${date}">${done}/${list.length}</td>`;
      }).join('');
      body += `<tr><th>${escapeHtml(sector.name)}${sector.phase ? `<br><span style="font-weight:500;color:#84939d;font-size:8px">${escapeHtml(sector.phase)}</span>` : ''}</th>${cells}</tr>`;
    }
  }
  const total = plan.entries.length;
  const done = completedCount(plan.entries);
  return `${renderPageHeading('CONTROL DE CUMPLIMIENTO', 'Seguimiento mensual', 'Cada celda resume las tareas de ese sector programadas para esa fecha. Verde: todas realizadas; amarillo: avance parcial; celeste: pendientes.', `<button class="btn btn-secondary" data-action="export-csv">↓ Exportar CSV</button>`)}
    <div class="stats-grid" style="grid-template-columns:repeat(3,minmax(0,1fr))"><div class="stat-card"><div class="stat-head">Tareas programadas</div><div class="stat-value">${total}</div></div><div class="stat-card"><div class="stat-head">Tareas completadas</div><div class="stat-value">${done}</div></div><div class="stat-card"><div class="stat-head">Cumplimiento</div><div class="stat-value">${total ? Math.round(done / total * 100) : 0}%</div></div></div>
    <section class="panel"><div class="panel-header"><div><h2 class="panel-title">Matriz de sectores · ${escapeHtml(capitalize(monthLabel(state.selectedMonth)))}</h2><p class="panel-subtitle">Seleccioná una celda para abrir el recorrido del día.</p></div><div class="calendar-legend"><span><i class="legend-dot" style="background:#e1f2e8"></i>Completo</span><span><i class="legend-dot" style="background:#fff1d9"></i>Parcial</span><span><i class="legend-dot" style="background:#edf5f8"></i>Pendiente</span></div></div><div class="panel-body"><div class="tracking-wrap"><table class="tracking-table"><thead><tr><th>Programa / sector</th>${Array.from({length:days},(_,i)=>`<th>${i+1}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div></div></section>
    <div style="margin-top:14px" class="inline-notice">El seguimiento se guarda en el navegador. Desde Configuración podés cargar el ODS original y generar una copia con las fechas completadas pintadas en verde.</div>`;
}
function renderSettings() {
  const exceptions = ensureMonthExceptions();
  const globalOff = exceptions.globalOff;
  const sectorCount = Object.values(exceptions.sectorOff).reduce((sum, list) => sum + list.length, 0);
  return `${renderPageHeading('PREFERENCIAS Y DATOS', 'Configuración', 'Ajustá los días de trabajo, los datos del encabezado de impresión y la exportación del seguimiento al archivo ODS.')}
    <div class="settings-grid">
      <section class="panel settings-card"><h3>Días de actividad</h3><p>Por defecto, el planificador trabaja de lunes a viernes. El sábado queda opcional.</p><div class="weekday-row">${['Lun','Mar','Mié','Jue','Vie'].map(d=>`<label class="weekday-chip"><input type="checkbox" checked disabled>${d}</label>`).join('')}<label class="weekday-chip"><input type="checkbox" data-action="toggle-saturday" ${state.includeSaturday ? 'checked' : ''}>Sáb</label><label class="weekday-chip"><input type="checkbox" disabled>Dom</label></div><div style="margin-top:15px" class="inline-notice">Los feriados y paradas generales se cargan desde el calendario mensual, seleccionando el día y activando “Suspender toda la faena”.</div></section>
      <section class="panel settings-card"><h3>Datos de la planilla diaria</h3><p>Estos datos aparecen en el encabezado del PDF que se imprime para cada recorrido.</p><div class="form-block"><label class="field-label" for="establishmentInput">Establecimiento</label><input class="field" id="establishmentInput" value="${escapeHtml(state.establishment)}" placeholder="Nombre del establecimiento"></div><div class="form-block"><label class="field-label" for="inspectorInput">Inspector / agente</label><input class="field" id="inspectorInput" value="${escapeHtml(state.inspector)}" placeholder="Nombre y apellido"></div><button class="btn btn-secondary" data-action="save-settings">Guardar datos</button></section>
      <section class="panel settings-card"><h3>Actualizar el ODS con las inspecciones</h3><p>Seleccioná el archivo ODS original. El sistema creará una copia y pintará en verde las celdas de los días en que marcaste tareas como realizadas. El archivo original no se modifica.</p><div class="file-drop"><input type="file" id="odsFileInput" accept=".ods,application/vnd.oasis.opendocument.spreadsheet"><div id="odsFileName" class="file-name">${importedOdsFile ? escapeHtml(importedOdsFile.name) : 'Todavía no seleccionaste un archivo.'}</div></div><div style="margin-top:13px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="btn btn-primary" data-action="export-ods" ${importedOdsFile && currentPlan() ? '' : 'disabled'}>↓ Descargar ODS actualizado</button><span class="panel-subtitle">${Object.keys(state.completed).filter(id => state.completed[id]).length} marcas guardadas en total</span></div></section>
      <section class="panel settings-card"><h3>Almacenamiento local</h3><p>La planificación, las excepciones y las tareas realizadas se guardan en el almacenamiento local de este navegador.</p><div class="day-detail-stat"><span>Días sin faena cargados</span><strong>${globalOff.length}</strong></div><div class="day-detail-stat"><span>Suspensiones de sectores</span><strong>${sectorCount}</strong></div><div class="day-detail-stat"><span>Planificación del mes</span><strong>${currentPlan() ? 'Generada' : 'Pendiente'}</strong></div><div style="margin-top:13px"><button class="btn btn-danger btn-small" data-action="reset-month">Borrar planificación de este mes</button></div></section>
    </div>`;
}

// =========================
// 3. Eventos e interacciones
// =========================
function bindEvents() {
  const app = document.getElementById('app');
  app.querySelectorAll('[data-action="navigate"]').forEach(btn => btn.addEventListener('click', () => {
    activeTab = btn.dataset.tab;
    document.getElementById('sidebar')?.classList.remove('open');
    render();
  }));
  app.querySelector('[data-action="mobile-menu"]')?.addEventListener('click', () => document.getElementById('sidebar')?.classList.toggle('open'));
  app.querySelector('#monthInput')?.addEventListener('change', event => setSelectedMonth(event.target.value));

  app.querySelectorAll('[data-action="select-date"]').forEach(btn => btn.addEventListener('click', () => selectDate(btn.dataset.date)));
  app.querySelectorAll('[data-action="toggle-task"]').forEach(input => input.addEventListener('change', () => {
    if (input.checked) state.completed[input.dataset.id] = true;
    else delete state.completed[input.dataset.id];
    saveState();
    render();
  }));

  app.querySelector('[data-action="generate"]')?.addEventListener('click', () => {
    const oldPlan = currentPlan();
    if (oldPlan && !confirm('Se volverá a sortear la distribución de las tareas pendientes del mes. Las tareas ya marcadas como realizadas se conservarán. ¿Continuar?')) return;
    const result = generatePlan(state.selectedMonth, { preserveCompleted: true });
    activeTab = activeTab === 'resumen' ? 'resumen' : activeTab;
    notify(`Plan generado: ${result.entries.length} tareas asignadas.`);
    if (result.warnings.length) notify(`${result.warnings.length} sector(es) sin días disponibles en alguna semana.`, 'error');
    render();
  });

  app.querySelector('[data-action="toggle-global-off"]')?.addEventListener('change', event => {
    const exceptions = ensureMonthExceptions();
    const list = exceptions.globalOff;
    if (event.target.checked && !list.includes(state.selectedDate)) list.push(state.selectedDate);
    if (!event.target.checked) exceptions.globalOff = list.filter(date => date !== state.selectedDate);
    markPlanNeedsRegeneration();
    notify(event.target.checked ? 'Día marcado como sin actividad.' : 'Se reactivó el día. Reorganizá el plan para aplicar el cambio.');
    render();
  });
  app.querySelector('[data-action="add-sector-off"]')?.addEventListener('click', () => {
    const sectorId = app.querySelector('#sectorOffSelect')?.value;
    if (!sectorId) return;
    const exceptions = ensureMonthExceptions();
    if (!exceptions.sectorOff[state.selectedDate]) exceptions.sectorOff[state.selectedDate] = [];
    if (!exceptions.sectorOff[state.selectedDate].includes(sectorId)) exceptions.sectorOff[state.selectedDate].push(sectorId);
    markPlanNeedsRegeneration();
    notify('Sector suspendido para la fecha seleccionada.');
    render();
  });
  app.querySelectorAll('[data-action="remove-sector-off"]').forEach(btn => btn.addEventListener('click', () => {
    const exceptions = ensureMonthExceptions();
    exceptions.sectorOff[state.selectedDate] = (exceptions.sectorOff[state.selectedDate] || []).filter(id => id !== btn.dataset.sector);
    markPlanNeedsRegeneration();
    render();
    notify('Se quitó la suspensión del sector.');
  }));
  app.querySelectorAll('[data-action="toggle-saturday"]').forEach(input => input.addEventListener('change', () => {
    state.includeSaturday = input.checked;
    markPlanNeedsRegeneration();
    notify(input.checked ? 'Se habilitaron los sábados.' : 'Los sábados quedaron deshabilitados.');
    render();
  }));
  app.querySelectorAll('[data-action="track-cell"]').forEach(cell => cell.addEventListener('click', () => {
    state.selectedDate = cell.dataset.date;
    activeTab = 'diaria';
    saveState();
    render();
  }));
  app.querySelector('[data-action="print-daily"]')?.addEventListener('click', () => printDaily());
  app.querySelector('[data-action="export-csv"]')?.addEventListener('click', () => exportCSV());
  app.querySelector('[data-action="save-settings"]')?.addEventListener('click', () => {
    state.establishment = app.querySelector('#establishmentInput')?.value.trim() || '';
    state.inspector = app.querySelector('#inspectorInput')?.value.trim() || '';
    saveState();
    notify('Datos del encabezado guardados.');
  });
  app.querySelector('#odsFileInput')?.addEventListener('change', event => {
    importedOdsFile = event.target.files?.[0] || null;
    const name = app.querySelector('#odsFileName');
    if (name) name.textContent = importedOdsFile ? importedOdsFile.name : 'Todavía no seleccionaste un archivo.';
    app.querySelector('[data-action="export-ods"]')?.toggleAttribute('disabled', !importedOdsFile || !currentPlan());
  });
  app.querySelector('[data-action="export-ods"]')?.addEventListener('click', () => exportODS());
  app.querySelector('[data-action="reset-month"]')?.addEventListener('click', () => {
    if (!confirm(`¿Borrar la planificación, marcas y excepciones de ${monthLabel(state.selectedMonth)}? Esta acción no se puede deshacer.`)) return;
    const plan = state.plans[state.selectedMonth];
    (plan?.entries || []).forEach(entry => delete state.completed[entry.id]);
    delete state.plans[state.selectedMonth];
    delete state.exceptions[state.selectedMonth];
    saveState();
    notify('Se borró la planificación del mes.');
    render();
  });
}

// La salida PDF usa la función de impresión del navegador: el usuario elige
// 'Guardar como PDF'. El CSS de impresión restringe la salida a formato A4.
function printDaily() {
  const entries = entriesForDate();
  if (!entries.length) return;
  const grouped = groupEntries(entries);
  let counter = 0;
  const body = grouped.map(pg => `<section class="print-group">
    <div class="print-program">${escapeHtml(pg.programName)}</div>
    ${pg.sectors.map(sg => `<div class="print-sector">${escapeHtml(sg.sectorName)}${sg.phase ? `<em>${escapeHtml(sg.phase)}</em>` : ''}</div>
      <table class="print-table"><tbody>
      <tr class="print-colhead"><td>N°</td><td>TAREA A INSPECCIONAR</td><td>RESULTADO</td><td>OBSERVACIONES</td></tr>
      ${sg.tasks.map(entry => `<tr><td>${++counter}</td><td>${escapeHtml(entry.task)}</td><td>☐ C &nbsp; ☐ NC</td><td></td></tr>`).join('')}
      </tbody></table>`).join('')}
    </section>`).join('');
  document.getElementById('printRoot').innerHTML = `<div class="print-sheet">
    <div class="print-header"><div class="print-kicker">Servicio de Inspección Veterinaria · SIV</div><div class="print-title">PLANILLA DIARIA DE INSPECCIÓN VETERINARIA</div><div class="print-meta">
      <span>Establecimiento: ${escapeHtml(state.establishment || '________________________________')}</span>
      <span>Fecha: ${escapeHtml(dateLabel(state.selectedDate, { day: '2-digit', month: '2-digit', year: 'numeric' }))}</span>
      <span>Inspector: ${escapeHtml(state.inspector || '________________________________')}</span>
    </div></div>
    <div class="print-summary"><strong>Jornada:</strong> ${escapeHtml(dateLabel(state.selectedDate, { weekday: 'long' }))} <span>·</span> <strong>Tareas:</strong> ${entries.length} <span>·</span> <strong>Sectores:</strong> ${new Set(entries.map(e => e.sectorId)).size}</div>
    ${body}
    <div class="print-notes"><strong>OBSERVACIONES GENERALES:</strong></div>
    <div class="print-footer"><div class="print-line">Firma y aclaración del inspector</div><div class="print-line">Firma / recepción</div></div>
  </div>`;
  setTimeout(() => window.print(), 80);
}

function exportCSV() {
  const plan = currentPlan();
  if (!plan) return;
  const rows = [['Fecha', 'Programa', 'Sector', 'Etapa', 'Tarea', 'Realizada']];
  for (const entry of plan.entries) rows.push([
    entry.date, entry.programName, entry.sectorName, entry.phase || '', entry.task, isComplete(entry) ? 'Sí' : 'No'
  ]);
  const csv = rows.map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(';')).join('\r\n');
  downloadBlob(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }), `Seguimiento_SIV_${state.selectedMonth}.csv`);
  notify('Se descargó el seguimiento en CSV.');
}
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

// Actualiza una COPIA del ODS: localiza las filas de origen y colorea la columna
// del día de cada tarea completada. El archivo seleccionado nunca se sobrescribe.
async function exportODS() {
  if (!importedOdsFile) return notify('Primero seleccioná el archivo ODS original.', 'error');
  if (!currentPlan()) return notify('Primero generá la planificación mensual.', 'error');
  if (!window.JSZip) return notify('No se pudo cargar la librería necesaria para editar el ODS. Revisá la conexión a Internet.', 'error');
  const doneEntries = currentPlan().entries.filter(isComplete);
  if (!doneEntries.length) return notify('Todavía no marcaste tareas realizadas para este mes.', 'error');
  try {
    const zip = await window.JSZip.loadAsync(await importedOdsFile.arrayBuffer());
    const contentFile = zip.file('content.xml');
    if (!contentFile) throw new Error('El archivo no contiene content.xml y no parece ser un ODS válido.');
    const xmlText = await contentFile.async('text');
    const parser = new DOMParser();
    const xml = parser.parseFromString(xmlText, 'application/xml');
    if (xml.querySelector('parsererror')) throw new Error('No se pudo interpretar el contenido XML del ODS.');
    const NS = {
      office: 'urn:oasis:names:tc:opendocument:xmlns:office:1.0',
      table: 'urn:oasis:names:tc:opendocument:xmlns:table:1.0',
      style: 'urn:oasis:names:tc:opendocument:xmlns:style:1.0',
      fo: 'urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0',
      text: 'urn:oasis:names:tc:opendocument:xmlns:text:1.0'
    };
    const tables = Array.from(xml.getElementsByTagNameNS(NS.table, 'table'));
    const styleNames = new Set();
    let marksApplied = 0;

    for (const entry of doneEntries) {
      const source = entry.source;
      if (!source?.sheet || !source?.row) continue;
      const table = tables.find(t => t.getAttributeNS(NS.table, 'name') === source.sheet);
      if (!table) continue;
      const row = getLogicalRow(table, source.row, NS);
      if (!row) continue;
      const dayOfMonth = Number(entry.date.slice(-2));
      const dayColumn = 3 + dayOfMonth; // La fecha 1 ocupa la columna D del ODS.
      const cell = getLogicalCell(row, dayColumn, NS);
      if (!cell) continue;
      const baseStyle = cell.getAttributeNS(NS.table, 'style-name') || 'Default';
      const greenStyle = ensureGreenStyle(xml, baseStyle, NS, styleNames);
      cell.setAttributeNS(NS.table, 'table:style-name', greenStyle);
      marksApplied++;
    }

    updateOdsMonthTitles(xml, state.selectedMonth, NS);
    const serializer = new XMLSerializer();
    zip.file('content.xml', serializer.serializeToString(xml));
    zip.file('mimetype', 'application/vnd.oasis.opendocument.spreadsheet', { compression: 'STORE' });
    const blob = await zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.oasis.opendocument.spreadsheet' });
    downloadBlob(blob, `Seguimiento_SIV_${state.selectedMonth}.ods`);
    notify(`ODS actualizado: ${marksApplied} celdas marcadas en verde.`);
  } catch (error) {
    console.error(error);
    notify(`No se pudo actualizar el ODS: ${error.message}`, 'error');
  }
}
function getLogicalRow(table, rowNumber, NS) {
  const rowNodes = Array.from(table.children).filter(node => node.namespaceURI === NS.table && node.localName === 'table-row');
  let current = 1;
  for (const row of rowNodes) {
    const repeat = Number(row.getAttributeNS(NS.table, 'number-rows-repeated') || 1);
    if (rowNumber >= current && rowNumber < current + repeat) {
      if (repeat === 1) return row;
      const beforeCount = rowNumber - current;
      const afterCount = repeat - beforeCount - 1;
      const next = row.nextSibling;
      const replacements = [];
      if (beforeCount) {
        const before = row.cloneNode(true);
        before.setAttributeNS(NS.table, 'table:number-rows-repeated', String(beforeCount));
        replacements.push(before);
      }
      const target = row.cloneNode(true);
      target.removeAttributeNS(NS.table, 'number-rows-repeated');
      replacements.push(target);
      if (afterCount) {
        const after = row.cloneNode(true);
        after.setAttributeNS(NS.table, 'table:number-rows-repeated', String(afterCount));
        replacements.push(after);
      }
      table.removeChild(row);
      for (const replacement of replacements) table.insertBefore(replacement, next);
      return target;
    }
    current += repeat;
  }
  return null;
}
function getLogicalCell(row, columnNumber, NS) {
  const cellNodes = Array.from(row.children).filter(node => node.namespaceURI === NS.table && (node.localName === 'table-cell' || node.localName === 'covered-table-cell'));
  let current = 1;
  for (const cell of cellNodes) {
    const repeat = Number(cell.getAttributeNS(NS.table, 'number-columns-repeated') || 1);
    const span = Number(cell.getAttributeNS(NS.table, 'number-columns-spanned') || 1);
    const width = repeat * span;
    if (columnNumber >= current && columnNumber < current + width) {
      if (repeat === 1 && span === 1) return cell;
      // Las celdas repetidas del área de fechas se separan para poder pintar un solo día.
      if (span > 1) return cell;
      const beforeCount = columnNumber - current;
      const afterCount = repeat - beforeCount - 1;
      const next = cell.nextSibling;
      const replacements = [];
      if (beforeCount) {
        const before = cell.cloneNode(true);
        before.setAttributeNS(NS.table, 'table:number-columns-repeated', String(beforeCount));
        replacements.push(before);
      }
      const target = cell.cloneNode(true);
      target.removeAttributeNS(NS.table, 'number-columns-repeated');
      replacements.push(target);
      if (afterCount) {
        const after = cell.cloneNode(true);
        after.setAttributeNS(NS.table, 'table:number-columns-repeated', String(afterCount));
        replacements.push(after);
      }
      row.removeChild(cell);
      for (const replacement of replacements) row.insertBefore(replacement, next);
      return target;
    }
    current += width;
  }
  return null;
}
function ensureGreenStyle(xml, baseStyle, NS, usedNames) {
  const styleContainer = xml.getElementsByTagNameNS(NS.office, 'automatic-styles')[0];
  if (!styleContainer) throw new Error('No se encontró la sección de estilos automáticos del ODS.');
  const safeBase = String(baseStyle).replace(/[^a-zA-Z0-9_-]/g, '_');
  const name = `sivGreen_${safeBase}`;
  if (usedNames.has(name)) return name;
  const existing = Array.from(styleContainer.getElementsByTagNameNS(NS.style, 'style')).find(node => node.getAttributeNS(NS.style, 'name') === name);
  if (existing) { usedNames.add(name); return name; }
  const base = Array.from(styleContainer.getElementsByTagNameNS(NS.style, 'style')).find(node => node.getAttributeNS(NS.style, 'name') === baseStyle);
  let styleNode;
  if (base) {
    styleNode = base.cloneNode(true);
    styleNode.setAttributeNS(NS.style, 'style:name', name);
  } else {
    styleNode = xml.createElementNS(NS.style, 'style:style');
    styleNode.setAttributeNS(NS.style, 'style:name', name);
    styleNode.setAttributeNS(NS.style, 'style:family', 'table-cell');
  }
  let properties = styleNode.getElementsByTagNameNS(NS.style, 'table-cell-properties')[0];
  if (!properties) {
    properties = xml.createElementNS(NS.style, 'style:table-cell-properties');
    styleNode.appendChild(properties);
  }
  properties.setAttributeNS(NS.fo, 'fo:background-color', '#D9EAD3');
  styleContainer.appendChild(styleNode);
  usedNames.add(name);
  return name;
}
function updateOdsMonthTitles(xml, month, NS) {
  const [year, monthNumber] = month.split('-').map(Number);
  const monthName = new Intl.DateTimeFormat('es-AR', { month: 'long' }).format(new Date(year, monthNumber - 1, 1)).toLocaleUpperCase('es-AR');
  const replacement = `MES DE ${monthName} ${year}`;
  const paragraphs = Array.from(xml.getElementsByTagNameNS(NS.text, 'p'));
  for (const paragraph of paragraphs) {
    const oldText = paragraph.textContent || '';
    if (/MES\s+DE\s+/i.test(oldText)) {
      const newText = oldText.replace(/MES\s+DE\s+[^\n]+/i, replacement);
      if (newText !== oldText) paragraph.textContent = newText;
    }
  }
}

ensureMonthExceptions();
if (!state.selectedDate.startsWith(state.selectedMonth)) state.selectedDate = `${state.selectedMonth}-01`;
saveState();
render();
