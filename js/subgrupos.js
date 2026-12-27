/* ============================================================
   DSport · Subgrupos: el nivel que va adentro de la categoría
   Rubro (solapa de la tienda) → Categoría → Subgrupo → Subgrupo adentro de otro
   Ej: Entrenamiento → Body pump → Bandas elásticas → Circulares
   - Maestros > Subgrupos (ABM)
   - Ficha del producto y Nuevo modelo: el subgrupo se elige entre los de la categoría elegida
   ============================================================ */
let SUB = [];
async function subgruposCargar() { try { SUB = await _rpcOrig('abm_listar', { p_tabla: 'subgrupos' }, { silencio: true }) || []; } catch (e) { } return SUB; }
const subActivo = s => { const p = s.padre_id && SUB.find(x => x.id === s.padre_id); return s.estado === 'activo' && (!p || p.estado === 'activo'); };
const subDe = catId => SUB.filter(s => s.categoria_id === Number(catId) && subActivo(s));
// El subgrupo y los que tiene adentro
const subConHijos = id => SUB.filter(s => s.id === Number(id) || s.padre_id === Number(id)).map(s => s.id);
OPC.subgrupos = () => SUB.filter(subActivo).map(s => [s.id, s.ruta]);
OPC.subgruposTodos = () => SUB.map(s => [s.id, s.ruta]);
OPC.subgruposConCategoria = () => SUB.filter(subActivo).map(s => [s.id, s.categoria + ' › ' + s.ruta]);

/* ---------- Maestros > Subgrupos ---------- */
ABM.subgrupos = { titulo: 'Subgrupos', icono: 'sitemap', sub: 'Lo que va adentro de cada categoría. Ej: Body pump → Bandas elásticas', est: ['activo', 'inactivo'],
  cols: [{ t: 'Categoría', k: 'categoria' }, { t: 'Subgrupo', k: 'ruta' }, { t: 'Artículos', k: 'productos', f: 'n', cls: 'tr' }, { t: 'Orden', k: 'orden', f: 'n', cls: 'tr' }, { t: 'Estado', k: 'estado', f: 'e' }],
  campos: [{ k: 'nombre', l: 'Nombre del subgrupo', req: 1, ph: 'Ej: Bandas elásticas' },
    { k: 'categoria_id', l: 'Categoría', t: 'sel', op: OPC.categorias, req: 1, ayuda: 'En qué categoría va. Ej: Body pump.' },
    { k: 'padre_id', l: 'Adentro de otro subgrupo (opcional)', t: 'sel', op: [], vacio: 'No: va directo en la categoría', ayuda: 'Solo si querés abrir más un subgrupo. Ej: Circulares adentro de Bandas elásticas.' },
    { k: 'orden', l: 'Orden', t: 'num', def: 0, ayuda: 'Menor número = aparece primero. Con el mismo número, por orden alfabético.' }] };
PAGINAS.subgrupos = () => abmPagina('subgrupos');
(() => { const g = MENU.find(x => x.s === 'Maestros'); if (g && !g.it.some(i => i[0] === 'subgrupos')) { const k = g.it.findIndex(i => i[0] === 'categorias'); g.it.splice(k + 1, 0, ['subgrupos', 'Subgrupos', 'sitemap']); } })();
const _abmEditarSub = abmEditar;
abmEditar = function (clave, id) {
  if (clave !== 'subgrupos') return _abmEditarSub(clave, id);
  const r = id ? PAG.abm.find(x => x.id === id) : {};
  const o = modalForm({ titulo: (id ? 'Editar · ' : 'Nuevo · ') + 'Subgrupo', campos: ABM.subgrupos.campos, v: r, guardar: async p => {
    p.categoria_id = Number(p.categoria_id); p.padre_id = p.padre_id ? Number(p.padre_id) : null; p.orden = Math.trunc(p.orden || 0);
    await rpc('abm_guardar', { p_tabla: 'subgrupos', p });
    toast('Subgrupo guardado', 'g'); await cargarMaestros(); PAG.abm = SUB; abmPintar('subgrupos');
  } });
  const cat = o.querySelector('[id$="_categoria_id"]'), pad = o.querySelector('[id$="_padre_id"]');
  const llenar = v => {
    const l = SUB.filter(s => s.categoria_id === Number(cat.value) && !s.padre_id && s.id !== id && (s.estado === 'activo' || s.id === v));
    pad.innerHTML = '<option value="">No: va directo en la categoría</option>' + l.map(s => `<option value="${s.id}" ${s.id === v ? 'selected' : ''}>${esc(s.nombre)}</option>`).join('');
  };
  llenar(r.padre_id); cat.addEventListener('change', () => llenar(null));
};

/* ---------- Subgrupo en la ficha del producto y en Nuevo modelo ---------- */
CAMPOS_PRODUCTO.splice(CAMPOS_PRODUCTO.findIndex(c => c.k === 'categoria_id') + 1, 0,
  { k: 'subgrupo_id', l: 'Subgrupo (opcional)', t: 'sel', op: OPC.subgrupos, opTodas: OPC.subgruposTodos, vacio: 'Sin subgrupo', ayuda: 'Se arma en Maestros → Subgrupos. Ej: Body pump → Bandas elásticas.' });
// El desplegable de subgrupo muestra solo los de la categoría elegida
function subgrupoEnlazar(cat, sub) {
  const llenar = v => {
    const l = subDe(cat.value); const act = v && SUB.find(s => s.id === Number(v) && s.categoria_id === Number(cat.value));
    if (act && !l.includes(act)) l.push(act);
    sub.innerHTML = `<option value="">${!cat.value ? 'Elegí primero la categoría' : l.length ? 'Sin subgrupo' : 'Esta categoría no tiene subgrupos'}</option>` + l.map(s => `<option value="${s.id}" ${act === s ? 'selected' : ''}>${esc(s.ruta)}${s.estado !== 'activo' ? ' (inactivo)' : ''}</option>`).join('');
    sub.disabled = !l.length;
  };
  llenar(sub.value); cat.addEventListener('change', () => llenar(null));
}
const _modalFormSub = modalForm;
modalForm = function (cfg) {
  const o = _modalFormSub(cfg);
  if (o && cfg.campos === CAMPOS_PRODUCTO) { const c = o.querySelector('[id$="_categoria_id"]'), s = o.querySelector('[id$="_subgrupo_id"]'); if (c && s) subgrupoEnlazar(c, s); }
  return o;
};
const _cargarMaestrosSub = cargarMaestros;
cargarMaestros = async function () { const r = await _cargarMaestrosSub(); await subgruposCargar(); return r; };
