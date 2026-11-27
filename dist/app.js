import { Family } from './family.js';
import { itemStatus, nextPurchaseProducts, purchaseCounts, setItemStatus, statusLabel } from './shopping.js';
import { recoverSavedData, sortOptions } from './saved-data.js';

const icons = {
  basket: '<path d="m5 11 4-7m10 7-4-7M3 11h18l-2 8a1 1 0 0 1-1 .8H6a1 1 0 0 1-1-.8zM10 14v3m4-3v3"/>',
  list: '<rect x="6" y="4" width="13" height="17" rx="2"/><path d="M10 4V3h5v1m-5 5h5m-5 4h5m-5 4h3"/>',
  history: '<path d="M3 12a9 9 0 1 1 2.7 6.4M3 6v6h6m3-4v4l3 2"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M5 16v4h14v-4"/>',
  bookmark: '<path d="M6 4h12v16l-6-4-6 4z"/>',
  sort: '<path d="M8 19V5m-4 4 4-4 4 4m4-4v14m-4-4 4 4 4-4"/>',
  chevronUp: '<path d="m6 15 6-6 6 6"/>',
  tag: '<path d="M4 4h8l8 8a2 2 0 0 1 0 2.8L14.8 20a2 2 0 0 1-2.8 0l-8-8z"/><circle cx="8.5" cy="8.5" r="1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  edit: '<path d="M13.5 6.5 17.5 10.5M5 19l4.5-.9L20 7.6a1.4 1.4 0 0 0 0-2L18.4 4a1.4 1.4 0 0 0-2 0L5.9 14.5z"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3m4 0-1 14H6L5 6m5 4v6m4-6v6"/>',
  refresh: '<path d="M20 7v5h-5M4 17v-5h5M5 17a8 8 0 0 0 13 1m1-11a8 8 0 0 0-13-1"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  leaf: '<path d="M20 4c-5 0-9 1-12 4s-3 7-.5 9.5S14 20 17 17s4-7 3-13ZM4 20l9-9"/>',
  pantry: '<path d="M7 3h10v4H7zM8 7v2l-2 2v8a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-8l-2-2V7M6 13h12m-12 4h12"/>',
  milk: '<path d="M9 3h6v4l3 4v9H6v-9l3-4zM9 7h6m-9 6h12"/>',
  clean: '<path d="M13 3h5m-8 4V3h3v4m-5 4h7m-7 0L6 15v4a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-4l-3-4V7H8z"/>',
  meat: '<path d="M12 4a6 6 0 0 1 8 8l-6 5a4 4 0 0 1-5 .3l-3 3a2 2 0 0 1-2.8-2.8l3-3a4 4 0 0 1 .2-5z"/>',
  bread: '<path d="M8 19c-3 3-7-1-4-4L15 4c3-3 7 1 4 4zM11 8l4 1m-7 2 4 1m-7 2 4 1"/>',
  drinks: '<path d="M9 3h6v3l2 4v9a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1v-9l2-4zm0 3h6M7 12h10m-10 4h10"/>',
  other: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12h.01M12 12h.01M16 12h.01"/>',
};

const defaultCategories = [
  { id: 'verduleria', label: 'Frutas y verduras', icon: 'leaf', color: 'green' },
  { id: 'almacen', label: 'Almacén', icon: 'pantry', color: 'orange' },
  { id: 'lacteos', label: 'Lácteos y huevos', icon: 'milk', color: 'blue' },
  { id: 'limpieza', label: 'Limpieza', icon: 'clean', color: 'violet' },
  { id: 'carnes', label: 'Carnes y pescados', icon: 'meat', color: 'rose' },
  { id: 'panaderia', label: 'Panadería', icon: 'bread', color: 'yellow' },
  { id: 'bebidas', label: 'Bebidas', icon: 'drinks', color: 'teal' },
  { id: 'otros', label: 'Otros', icon: 'other', color: 'gray' },
];

const categoryColors = [
  ['green', 'Verde'],
  ['orange', 'Naranja'],
  ['blue', 'Azul'],
  ['violet', 'Violeta'],
  ['rose', 'Rosa'],
  ['yellow', 'Amarillo'],
  ['teal', 'Turquesa'],
  ['gray', 'Gris'],
];

const starterProducts = [
  ['Manzanas', '1 kg', 'verduleria'],
  ['Tomates', '½ kg', 'verduleria'],
  ['Zanahorias', '½ kg', 'verduleria'],
  ['Arroz', '1 paquete', 'almacen'],
  ['Fideos', '2 paquetes', 'almacen'],
  ['Aceite de oliva', '1 botella', 'almacen'],
  ['Leche', '1 litro', 'lacteos'],
  ['Huevos', '6 unidades', 'lacteos'],
  ['Yogur natural', '2 unidades', 'lacteos'],
  ['Detergente', '1 botella', 'limpieza'],
  ['Esponjas', '1 paquete', 'limpieza'],
  ['Bolsas de residuos', '1 rollo', 'limpieza'],
];

const $ = (id) => document.getElementById(id);
const storageKey = 'mi-compra.v1';
let damagedPersonalData = null;
const dateFormatter = new Intl.DateTimeFormat('es-AR', { dateStyle: 'long', timeStyle: 'short' });
const nameOrder = new Intl.Collator('es-AR', { sensitivity: 'base', numeric: true });

function icon(name) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  node.setAttribute('class', 'icon');
  node.setAttribute('viewBox', '0 0 24 24');
  node.setAttribute('fill', 'none');
  node.setAttribute('stroke', 'currentColor');
  node.setAttribute('stroke-width', '1.75');
  node.setAttribute('stroke-linecap', 'round');
  node.setAttribute('stroke-linejoin', 'round');
  node.setAttribute('aria-hidden', 'true');
  node.innerHTML = Object.prototype.hasOwnProperty.call(icons, name) ? icons[name] : icons.tag;
  return node;
}

function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}

function newId() {
  const randomBytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(randomBytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function catalogProduct({ id, name, quantity, category }) {
  return { id, name, quantity, category };
}

function migrateCatalog(saved) {
  // Older lists used the same IDs across purchases. Keep the most recent details for each product.
  const catalog = new Map();
  for (const product of saved.products) catalog.set(product.id, catalogProduct(product));
  for (const { products } of saved.history) {
    for (const product of products) {
      if (!catalog.has(product.id)) catalog.set(product.id, catalogProduct(product));
    }
  }
  saved.catalog = [...catalog.values()];
  for (const product of saved.products) product.catalogId = product.id;
}

function initialState() {
  const state = {
    categories: defaultCategories.map((category) => ({ ...category })),
    products: starterProducts.map(([name, quantity, category], index) => ({
      id: `starter-${index}`, name, quantity, category, checked: false,
    })),
    completedAt: null,
    history: [],
    templates: [],
    order: { list: 'original', catalog: 'original' },
  };
  migrateCatalog(state);
  return state;
}

function readState() {
  let raw = null;
  try {
    raw = localStorage.getItem(storageKey);
    const saved = recoverSavedData(JSON.parse(raw), defaultCategories);
    damagedPersonalData = raw !== null && (!saved || saved.damaged) ? raw : null;
    showStorageStatus(damagedPersonalData === null ? '' : 'Hay datos guardados que no se pudieron leer. Al guardar cambios se conservará una copia del original.');
    if (saved) {
      if (!saved.state.catalog) migrateCatalog(saved.state);
      return saved.state;
    }
  } catch {
    damagedPersonalData = raw;
    showStorageStatus(raw === null
      ? 'No pudimos leer el almacenamiento. Los cambios se conservarán mientras esta app siga abierta.'
      : 'No pudimos leer la lista guardada. Al guardar cambios se conservará una copia del original.');
  }
  return initialState();
}

function showStorageStatus(message) {
  $('storage-error').textContent = message;
  $('storage-error').hidden = !message;
}

function writeState() {
  if (workspace === 'family') {
    family.save(state);
    return;
  }
  try {
    if (damagedPersonalData !== null) {
      localStorage.setItem(storageKey + '.recovery', damagedPersonalData);
      damagedPersonalData = null;
    }
    localStorage.setItem(storageKey, JSON.stringify(state));
    showStorageStatus('');
  } catch {
    showStorageStatus('No pudimos guardar los cambios. Se conservarán mientras esta app siga abierta.');
  }
}

function getPreference(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}

function rememberPreference(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { /* The preference still applies in this session. */ }
}

let personal = readState();
let state = personal;
let workspace = getPreference('mi-compra.workspace', 'personal') === 'family' ? 'family' : 'personal';
let familyOrder = sortOptions(getPreference('mi-compra.family-order', null));
let familyVisible = false;
let confirmedListVersion = null;
let familyImportSource = null;
const family = new Family(updateFamilyView);
let filter = 'all';
let superMode = false;
let superShowAll = false;
let pickerMode = 'quick';
let pickerListId = null;
let editingListProductId = null;
let listProductDraft = null;
let editingCatalogProductId = null;
let catalogProductDraft = null;
let editingCategoryId = null;
let categoryDraft = null;
let editingTemplateId = null;
let templateOriginal = null;
let templateDraft = new Map();
let templateToUse = null;
let categoryOrderDraft = [];
const selection = new Set();
let toastTimeout;
let undoChange;

for (const host of document.querySelectorAll('[data-icon]')) host.replaceChildren(icon(host.dataset.icon));

for (const [value, name] of categoryColors) {
  const label = element('label', 'color-choice');
  label.dataset.color = value;
  const radio = element('input');
  radio.type = 'radio';
  radio.name = 'color';
  radio.value = value;
  radio.setAttribute('aria-label', name);
  label.append(radio, icon('check'));
  $('category-colors').append(label);
}

function productDetails(product) {
  const details = element('span', 'product-details');
  details.append(element('span', 'product-name', product.name));
  if (product.quantity) details.append(element('span', 'product-quantity', product.quantity));
  if (product.note) details.append(element('span', 'product-note', product.note));
  if (itemStatus(product) === 'unavailable') details.append(element('span', 'unavailable-badge', 'No había'));
  return details;
}

function updateItemStatus(id, status, control) {
  if (state.completedAt || (workspace === 'family' && family.busy)) return;
  const product = state.products.find((item) => item.id === id);
  if (!product) return;
  const hadFocus = document.activeElement === control;
  setItemStatus(product, status);
  writeState();
  renderList();
  if (hadFocus) {
    const row = $('products').querySelector(`[data-product-id="${CSS.escape(id)}"]`);
    const selector = control.matches('input') ? '.product-checkbox' : '.super-unavailable';
    const fallback = superMode ? $('super-show-all') : $('list-tools').querySelector('[aria-pressed="true"]');
    (row?.querySelector(selector) ?? $('products').querySelector('.product-checkbox') ?? fallback).focus({ preventScroll: true });
  }
}

function productRow(product) {
  const row = element('li', 'product-row');
  row.dataset.productId = product.id;
  const unavailable = itemStatus(product) === 'unavailable';

  const toggle = element('label', 'product-toggle');
  const checkbox = element('input', 'product-checkbox');
  checkbox.type = 'checkbox';
  checkbox.checked = product.checked;
  checkbox.disabled = Boolean(state.completedAt);
  checkbox.setAttribute('aria-label', `${product.name}${product.quantity ? ', ' + product.quantity : ''}`);
  checkbox.addEventListener('change', () => {
    updateItemStatus(product.id, checkbox.checked ? 'checked' : 'pending', checkbox);
  });
  toggle.append(checkbox, productDetails(product));
  row.append(toggle);

  if (superMode) {
    const label = unavailable ? 'Volver a pendiente' : 'No había';
    const action = element('button', 'button button-secondary super-unavailable', label);
    action.type = 'button';
    action.setAttribute('aria-label', `${label} · ${product.name}`);
    action.addEventListener('click', () => updateItemStatus(product.id, unavailable ? 'pending' : 'unavailable', action));
    row.append(action);
  } else if (!state.completedAt) {
    const edit = element('button', 'icon-button edit-product');
    edit.type = 'button';
    edit.setAttribute('aria-label', `Editar producto de la lista · ${product.name}`);
    edit.append(icon('edit'));
    edit.addEventListener('click', () => openListProduct(product));
    row.append(edit);
  }

  return row;
}

function updateCategoryCounts() {
  const totals = new Map();
  for (const product of state.products) {
    const id = categoryOf(product);
    const count = totals.get(id) || { all: 0, checked: 0 };
    count.all += 1;
    count.checked += Number(product.checked);
    totals.set(id, count);
  }
  for (const section of $('products').children) {
    const count = totals.get(section.dataset.category);
    const badge = section.querySelector('.category-count');
    badge.textContent = `${count.checked}/${count.all}`;
    badge.setAttribute('aria-label', `${count.checked} de ${count.all} comprados`);
  }
}

function updateCounts({ checked, pending, unavailable } = purchaseCounts(state.products)) {
  const total = state.products.length;
  const completed = Boolean(state.completedAt);

  $('list-title').textContent = completed ? 'Compra finalizada' : 'Mi lista de compras';
  $('hero-caption').hidden = !completed;
  $('progress-value').textContent = `${checked} de ${total}`;
  $('progress').max = Math.max(total, 1);
  $('progress').value = checked;
  $('item-count').textContent = total;
  $('item-count').setAttribute('aria-label', `${total} productos en la lista`);

  $('dock-title').textContent = completed ? 'Lista guardada' : `${pending} pendiente${pending === 1 ? '' : 's'}`;
  $('dock-detail').textContent = completed ? 'Para la próxima compra'
    : unavailable ? `${unavailable} sin encontrar` : `de ${total} producto${total === 1 ? '' : 's'}`;
  $('dock-icon').replaceChildren(icon(completed ? 'check' : 'basket'));
  $('finish-shopping').disabled = !checked && !unavailable;
  $('finish-shopping').hidden = completed;
  $('repeat-actions').hidden = !completed;
  $('carry-unavailable').hidden = !completed || !unavailable;
  $('list-view').classList.toggle('purchase-with-unavailable', completed && Boolean(unavailable));
  $('add-product').hidden = completed;
  $('enter-super').hidden = completed || !total;
  $('list-order').value = state.order.list;
  $('export-list').disabled = !total;
}

function categoryOf(product) {
  if (state.categories.some(({ id }) => id === product.category)) return product.category;
  return state.categories.find(({ id }) => id === 'otros')?.id ?? state.categories[0]?.id;
}

function categoryIcon(category) {
  const mark = element('span', 'category-icon');
  mark.append(icon(category.icon));
  return mark;
}

function setEmpty(container, title, copy) {
  container.replaceChildren(element('strong', '', title), element('p', '', copy));
}

function productGroups(products, order = 'original') {
  const grouped = new Map();
  for (const product of products) {
    const id = categoryOf(product);
    if (!grouped.has(id)) grouped.set(id, []);
    grouped.get(id).push(product);
  }

  const direction = order === 'desc' ? -1 : 1;
  return state.categories.filter(({ id }) => grouped.has(id)).map((category) => {
    const members = grouped.get(category.id);
    if (order !== 'original') members.sort((a, b) => direction * nameOrder.compare(a.name, b.name));
    return { category, members };
  });
}

function renderGrouped(container, products, createRow, { heading = 'h3', order = 'original' } = {}) {
  const cards = productGroups(products, order).map(({ category, members }) => {
    const card = element('section', 'category');
    card.dataset.category = category.id;
    card.dataset.color = category.color;
    const header = element('header', 'category-header');
    const title = element(heading, '', category.label);
    title.id = `${container.id}-category-${category.id}`;
    card.setAttribute('aria-labelledby', title.id);
    header.append(categoryIcon(category), title, element('span', 'category-count', members.length));
    const list = element('ul', 'category-list');
    list.append(...members.map(createRow));
    card.append(header, list);
    return card;
  });

  container.replaceChildren(...cards);
}

function renderList() {
  if (state.completedAt) superMode = false;
  $('list-view').classList.toggle('super-mode', superMode);
  $('list-tools').hidden = superMode;
  $('super-toolbar').hidden = !superMode;
  $('super-show-all').setAttribute('aria-pressed', String(superShowAll));
  $('super-show-all').textContent = superShowAll ? 'Ver pendientes' : 'Ver todos';
  const counts = purchaseCounts(state.products);
  const { checked, pending, unavailable } = counts;
  $('super-summary').textContent = `Pendientes ${pending} · Comprados ${checked}${unavailable ? ` · No había ${unavailable}` : ''}`;
  updateCounts(counts);
  const activeFilter = superMode ? (superShowAll ? 'all' : 'pending') : filter;
  const visible = state.products.filter((product) => activeFilter === 'all' || itemStatus(product) === activeFilter);
  renderGrouped($('products'), visible, productRow, { order: state.order.list });
  updateCategoryCounts();
  for (const button of document.querySelectorAll('[data-filter]')) {
    button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
  }

  const empty = $('list-empty');
  empty.hidden = Boolean(visible.length);
  if (visible.length) return;
  if (!state.products.length) {
    setEmpty(empty, 'Tu lista está vacía', 'Tocá Agregar producto para empezar.');
  } else if (activeFilter === 'checked') {
    setEmpty(empty, 'Todavía no marcaste productos', 'Los productos que compres van a aparecer acá.');
  } else {
    setEmpty(empty, 'Ya no quedan pendientes', 'Podés finalizar la compra o revisar todos los productos.');
  }
}

function renderCatalog() {
  $('catalog-order').value = state.order.catalog;
  $('export-catalog').disabled = !state.catalog.length;
  renderGrouped($('catalog-products'), state.catalog, (product) => {
    const row = element('li', 'product-row catalog-row');
    const edit = element('button', 'icon-button');
    edit.type = 'button';
    edit.id = `edit-catalog-product-${product.id}`;
    edit.setAttribute('aria-label', `Editar producto ${product.name}`);
    edit.append(icon('edit'));
    edit.addEventListener('click', () => openCatalogProduct(product));
    row.append(productDetails(product), edit);
    return row;
  }, { heading: 'h2', order: state.order.catalog });
  const empty = $('catalog-empty');
  empty.hidden = Boolean(state.catalog.length);
  if (!empty.hidden) setEmpty(empty, 'Todavía no hay productos guardados', 'Tocá Nuevo producto para empezar.');
}

function updatePickerAction() {
  const button = $('add-selection');
  button.hidden = pickerMode !== 'catalog';
  button.disabled = !selection.size || Boolean(state.completedAt);
  button.textContent = selection.size ? `Agregar a la lista (${selection.size})` : 'Agregar a la lista';
}

function quickMatches() {
  const search = normalizeLabel($('picker-search').value.trim());
  return state.catalog.filter(({ name }) => normalizeLabel(name).includes(search))
    .sort((a, b) => Number(normalizeLabel(b.name).startsWith(search)) - Number(normalizeLabel(a.name).startsWith(search))
      || nameOrder.compare(a.name, b.name));
}

function renderQuickPicker(container, included) {
  const search = $('picker-search').value.trim();
  const products = search ? quickMatches() : quickMatches().slice(0, 8);
  $('picker-new-product').hidden = Boolean(search && products.some(({ name }) => normalizeLabel(name) === normalizeLabel(search)));
  const found = element('ul', 'quick-products');
  for (const product of products) {
    const row = element('li', 'product-row quick-product');
    const details = productDetails(product);
    const category = state.categories.find(({ id }) => id === categoryOf(product));
    if (category) details.append(element('span', 'quick-category', category.label));
    const present = included.has(product.id);
    const button = element('button', 'button button-secondary', present ? 'En la lista' : 'Agregar');
    button.type = 'button';
    button.disabled = present;
    button.setAttribute('aria-label', present ? `${product.name} · En la lista` : `Agregar ${product.name}`);
    button.addEventListener('click', () => addFromPicker([product]));
    row.append(details, button);
    found.append(row);
  }
  container.replaceChildren(found);
  if (!products.length) {
    const empty = element('div', 'empty picker-empty');
    setEmpty(empty, search ? 'No encontramos ese producto' : 'Tu catálogo está vacío', 'Tocá Nuevo producto para guardarlo y agregarlo.');
    container.replaceChildren(empty);
  }
}

function renderPicker() {
  const included = new Set(state.products.map(({ catalogId }) => catalogId));
  for (const id of included) selection.delete(id);
  const container = $('picker-products');
  $('picker-switch').textContent = pickerMode === 'catalog' ? 'Volver al agregado rápido' : 'Ver catálogo por categorías';
  if (pickerMode === 'quick') {
    renderQuickPicker(container, included);
    updatePickerAction();
    return;
  }
  $('picker-new-product').hidden = false;
  const search = normalizeLabel($('picker-search').value.trim());
  const visible = state.catalog.filter(({ name }) => normalizeLabel(name).includes(search));
  renderGrouped(container, visible, (product) => {
    const present = included.has(product.id);
    const row = element('li', 'product-row');
    row.dataset.catalogId = product.id;
    const label = element('label', 'product-toggle');
    const checkbox = element('input', 'product-checkbox');
    checkbox.type = 'checkbox';
    checkbox.checked = present || selection.has(product.id);
    checkbox.disabled = present;
    checkbox.addEventListener('change', () => {
      if (checkbox.checked) selection.add(product.id);
      else selection.delete(product.id);
      updatePickerAction();
    });
    label.append(checkbox, productDetails(product));
    if (present) label.append(element('span', 'picker-included', 'En la lista'));
    row.append(label);
    return row;
  }, { order: state.order.catalog });
  if (!visible.length) {
    const empty = element('div', 'empty picker-empty');
    if (state.catalog.length) setEmpty(empty, 'No encontramos productos', 'Probá con otro nombre.');
    else setEmpty(empty, 'Todavía no hay productos guardados', 'Tocá Nuevo producto para crear uno.');
    container.append(empty);
  }
  updatePickerAction();
}

function renderCategories() {
  $('reorder-categories').disabled = state.categories.length < 2;
  const counts = new Map();
  for (const product of state.catalog) {
    const id = categoryOf(product);
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }

  const rows = state.categories.map((category) => {
    const count = counts.get(category.id) ?? 0;
    const row = element('li', 'category-entry');
    row.dataset.color = category.color;
    const details = element('div', 'category-details');
    details.append(
      element('h2', '', category.label),
      element('p', '', `${count} producto${count === 1 ? '' : 's'}`),
    );
    const edit = element('button', 'icon-button edit-category');
    edit.type = 'button';
    edit.id = `edit-category-${category.id}`;
    edit.setAttribute('aria-label', `Editar categoría ${category.label}`);
    edit.append(icon('edit'));
    edit.addEventListener('click', () => openCategory(category));
    row.append(categoryIcon(category), details, edit);
    return row;
  });
  $('categories').replaceChildren(...rows);
}

function renderCategoryOrder(focusId, direction) {
  const categories = new Map(state.categories.map((category) => [category.id, category]));
  const rows = categoryOrderDraft.map((id, index) => {
    const category = categories.get(id);
    const row = element('li', 'order-row');
    row.dataset.color = category.color;
    row.append(categoryIcon(category), element('strong', '', category.label));
    for (const [step, action, symbol] of [[-1, 'Subir', 'chevronUp'], [1, 'Bajar', 'chevronDown']]) {
      const button = element('button', 'icon-button');
      button.id = `category-move-${id}-${step}`;
      button.type = 'button';
      button.setAttribute('aria-label', `${action} ${category.label}`);
      button.disabled = index + step < 0 || index + step >= categoryOrderDraft.length;
      button.append(icon(symbol));
      button.addEventListener('click', () => {
        const [moved] = categoryOrderDraft.splice(index, 1);
        categoryOrderDraft.splice(index + step, 0, moved);
        renderCategoryOrder(id, step);
      });
      row.append(button);
    }
    return row;
  });
  $('category-order-rows').replaceChildren(...rows);
  if (focusId) {
    const move = $(`category-move-${focusId}-${direction}`);
    (move.disabled ? $(`category-move-${focusId}-${-direction}`) : move).focus();
  }
}

function catalogProductsFor(template) {
  const catalog = new Map(state.catalog.map((product) => [product.id, product]));
  return template.items.flatMap(({ catalogId, quantity }) => {
    const product = catalog.get(catalogId);
    return product ? [{ ...product, catalogId, quantity }] : [];
  });
}

function csvCell(value) {
  const text = String(value ?? '');
  const safe = /^[\t\r\n]|^\s*[=+\-@]/u.test(text) ? "'" + text : text;
  return '"' + safe.replace(/"/g, '""') + '"';
}

function exportProducts(products, order, name, includeChecked = false) {
  if (!products.length) return;
  const rows = [['Categoría', 'Producto', 'Cantidad']];
  if (includeChecked) rows[0].push('Comprado', 'Estado', 'Nota');
  for (const { category, members } of productGroups(products, order)) {
    for (const product of members) {
      const row = [category.label, product.name, product.quantity];
      if (includeChecked) row.push(product.checked ? 'Sí' : 'No', statusLabel[itemStatus(product)], product.note ?? '');
      rows.push(row);
    }
  }

  const slug = normalizeLabel(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 55) || 'lista';
  const filename = `mi-compra-${slug}.csv`;
  const csv = '\uFEFF' + rows.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
  if (window.MiCompraAndroid) {
    window.MiCompraAndroid.saveCsv(filename, csv);
    return;
  }

  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = element('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function renderTemplates() {
  const container = $('templates');
  if (!state.templates.length) {
    const empty = element('div', 'empty');
    setEmpty(empty, 'Todavía no hay listas habituales', 'Podés copiar tu lista actual o elegir productos del catálogo.');
    container.replaceChildren(empty);
    return;
  }

  const cards = state.templates.map((template) => {
    const products = catalogProductsFor(template);
    const card = element('article', 'template-card');
    const title = element('h2', '', template.name);
    const count = products.length;
    const subtitle = element('p', '', count === 1 ? '1 producto' : `${count} productos`);
    const actions = element('div', 'template-actions');
    const use = element('button', 'button button-primary', 'Usar lista');
    const edit = element('button', 'button button-secondary', 'Editar');
    const exportButton = element('button', 'button button-secondary', 'Exportar');
    use.type = edit.type = exportButton.type = 'button';
    use.id = `use-template-${template.id}`;
    edit.id = `edit-template-${template.id}`;
    use.setAttribute('aria-label', `Usar ${template.name}`);
    edit.setAttribute('aria-label', `Editar ${template.name}`);
    exportButton.setAttribute('aria-label', `Exportar ${template.name}`);
    use.disabled = exportButton.disabled = !count;
    use.addEventListener('click', () => requestTemplate(template));
    edit.addEventListener('click', () => openTemplate(template));
    exportButton.addEventListener('click', () => exportProducts(products, state.order.list, template.name));
    actions.append(use, edit, exportButton);
    card.append(title, subtitle, actions);
    return card;
  });
  container.replaceChildren(...cards);
}

function updateTemplateAction() {
  const count = templateDraft.size;
  $('save-template').disabled = !count;
  $('save-template').textContent = count ? `Guardar lista habitual (${count})` : 'Guardar lista habitual';
}

function renderTemplateProducts() {
  const container = $('template-products');
  const search = normalizeLabel($('template-search').value.trim());
  const visible = state.catalog.filter(({ name }) => normalizeLabel(name).includes(search));
  renderGrouped(container, visible, (product) => {
    const row = element('li', 'product-row template-product');
    const label = element('label', 'product-toggle');
    const checkbox = element('input', 'product-checkbox');
    checkbox.type = 'checkbox';
    checkbox.checked = templateDraft.has(product.id);
    const quantity = element('input', 'template-quantity');
    quantity.type = 'text';
    quantity.maxLength = 40;
    quantity.placeholder = 'Cantidad';
    quantity.value = templateDraft.get(product.id) ?? product.quantity;
    quantity.setAttribute('aria-label', `Cantidad de ${product.name}`);
    quantity.hidden = !checkbox.checked;
    checkbox.addEventListener('change', () => {
      if (checkbox.checked) templateDraft.set(product.id, quantity.value);
      else templateDraft.delete(product.id);
      quantity.hidden = !checkbox.checked;
      updateTemplateAction();
    });
    quantity.addEventListener('input', () => templateDraft.set(product.id, quantity.value));
    label.append(checkbox, element('span', 'product-name', product.name));
    row.append(label, quantity);
    return row;
  }, { order: state.order.catalog });
  if (!visible.length) {
    const empty = element('div', 'empty picker-empty');
    if (state.catalog.length) setEmpty(empty, 'No encontramos productos', 'Probá con otro nombre.');
    else setEmpty(empty, 'Tu catálogo está vacío', 'Creá productos desde la sección Productos.');
    container.append(empty);
  }
  updateTemplateAction();
}

function openTemplate(template) {
  editingTemplateId = template?.id ?? null;
  templateOriginal = template;
  templateDraft = new Map(template?.items.map(({ catalogId, quantity }) => [catalogId, quantity]));
  $('template-dialog-title').textContent = template ? 'Editar lista habitual' : 'Nueva lista habitual';
  $('template-name').value = template?.name ?? '';
  $('template-name').setCustomValidity('');
  $('template-search').value = '';
  $('delete-template').hidden = !template;
  $('copy-current-list').disabled = !state.products.length;
  renderTemplateProducts();
  $('template-dialog').showModal();
  $('template-products').scrollTop = 0;
}

function requestTemplate(template) {
  if (!state.products.length) {
    applyTemplate(template, workspace === 'family' ? family.version : null);
    return;
  }
  templateToUse = template.id;
  confirmedListVersion = listVersion();
  $('use-template-note').textContent = `Vas a empezar con «${template.name}». Los productos de la lista actual se reemplazarán.`;
  $('use-template-dialog').showModal();
}

function listVersion() {
  return workspace === 'family' ? family.version : JSON.stringify([state.completedAt, state.products]);
}

function templateChanged(template) {
  return Boolean(editingTemplateId && (!template || template.name !== templateOriginal.name
    || JSON.stringify(template.items) !== JSON.stringify(templateOriginal.items)));
}

function applyTemplate(template, version) {
  const products = catalogProductsFor(template);
  if (!products.length) return;
  if (workspace === 'family') {
    changeFamilyPurchase('replace', version, products);
    return;
  }
  const previous = state.products;
  const completedAt = state.completedAt;
  const replacement = products.map((product) => ({ ...product, id: newId(), checked: false }));
  state.products = replacement;
  state.completedAt = null;
  filter = 'all';
  writeState();
  location.hash = 'lista';
  showToast('Lista habitual cargada', () => {
    if (state.products !== replacement) return;
    state.products = previous;
    state.completedAt = completedAt;
    filter = 'all';
    writeState();
    renderView();
  });
}

function renderHistory() {
  const container = $('history-entries');
  const total = workspace === 'family' ? family.completedLists.length : state.history.length;
  const loading = workspace === 'family' && state.history.length < Math.min(total, family.historyLimit);
  const hasMore = workspace === 'family' && total > family.historyLimit;
  if (!state.history.length && !loading) {
    const empty = element('div', 'empty');
    setEmpty(empty, 'Todavía no hay compras', 'Las compras que finalices se guardan acá.');
    container.replaceChildren(empty);
    return;
  }

  const expanded = new Set([...container.querySelectorAll('details[open]')].map(({ dataset }) => dataset.purchase));
  const entries = state.history.map((purchase) => {
    const entry = element('details', 'history-entry');
    entry.dataset.purchase = purchase.id ?? purchase.date;
    entry.open = expanded.has(entry.dataset.purchase);
    const summary = element('summary');
    const info = element('div');
    const timestamp = element('time', '', dateFormatter.format(new Date(purchase.date)));
    timestamp.dateTime = purchase.date;
    const { checked, unavailable } = purchaseCounts(purchase.products);
    const summaryText = `${checked} de ${purchase.products.length} productos comprados${unavailable ? ` · ${unavailable} sin encontrar` : ''}`;
    info.append(timestamp, element('span', 'summary-detail', summaryText));
    summary.append(info, icon('chevronDown'));
    const receipt = element('ul', 'receipt-list');
    for (const product of purchase.products) {
      const row = element('li', '');
      const details = productDetails(product);
      const status = itemStatus(product);
      row.append(details);
      if (status !== 'unavailable') row.append(element('span', 'receipt-status', statusLabel[status]));
      receipt.append(row);
    }
    entry.append(summary, receipt);
    return entry;
  });
  if (loading) {
    const status = element('p', '', family.cached ? 'Hay compras pendientes de cargar hasta que vuelva la conexión.' : 'Cargando compras familiares…');
    status.setAttribute('role', 'status');
    entries.push(status);
  }
  if (hasMore) {
    const more = element('button', 'button button-secondary', 'Cargar más compras');
    more.type = 'button';
    more.addEventListener('click', () => family.showMorePurchases());
    entries.push(more);
  }
  container.replaceChildren(...entries);
}

function renderView() {
  family.showPurchases(workspace === 'family' && location.hash === '#historial');
  const views = [
    { name: 'lista', id: 'list-view', render: renderList },
    { name: 'productos', id: 'catalog-view', render: renderCatalog },
    { name: 'categorias', id: 'categories-view', render: renderCategories },
    { name: 'historial', id: 'history-view', render: renderHistory },
    { name: 'habituales', id: 'templates-view', render: renderTemplates },
  ];
  if (workspace === 'family' && !familyVisible) {
    for (const view of views) $(view.id).hidden = true;
    return;
  }
  const active = views.find(({ name }) => `#${name}` === location.hash) ?? views[0];
  if (active.name !== 'lista') superMode = false;
  for (const view of views) {
    $(view.id).hidden = view !== active;
    $(view.id).inert = workspace === 'family' && family.busy;
  }
  for (const link of document.querySelectorAll('.navigation [data-nav]')) {
    if (link.dataset.nav === active.name || (active.name === 'habituales' && link.dataset.nav === 'lista')) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  active.render();
}

function closeWorkspaceDialogs() {
  for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
  dismissToast();
  selection.clear();
}

function updateFamilyView() {
  const sharing = workspace === 'family';
  $('workspace-personal').setAttribute('aria-pressed', String(!sharing));
  $('workspace-family').setAttribute('aria-pressed', String(sharing));
  if (!sharing) {
    $('family-bar').hidden = true;
    $('family-access').hidden = true;
    return;
  }
  const next = family.view(familyOrder);
  if (familyVisible && !next) closeWorkspaceDialogs();
  const changed = familyVisible !== Boolean(next) || (next && JSON.stringify(next) !== JSON.stringify(state));
  familyVisible = Boolean(next);
  if (changed || !next) state = next ?? personal;
  $('family-bar').hidden = !familyVisible;
  $('family-access').hidden = familyVisible;
  $('family-settings').disabled = family.busy;
  $('family-retry').hidden = !family.needsReconnect;
  $('family-retry').disabled = family.busy || Boolean(family.closing);
  $('family-sign-in').hidden = family.phase !== 'signed-out' || family.needsReconnect;
  $('family-sign-in').disabled = Boolean(family.closing);
  $('family-start-import').hidden = family.phase !== 'waiting' || !family.owner || family.needsReconnect;
  $('family-start-import').disabled = family.busy;
  $('family-access-sign-out').hidden = !family.account;
  $('family-access-sign-out').disabled = family.busy;
  const messages = {
    loading: navigator.onLine ? 'Conectando con el grupo familiar…' : 'Conectate a internet para entrar a Familia.',
    unconfigured: 'El grupo familiar todavía no está configurado en esta versión.',
    'signed-out': 'Entrá con la cuenta de Google que autorizó quien administra el grupo.',
    denied: 'Este correo todavía no está autorizado para entrar a Familia.',
    waiting: family.owner ? 'Copiá la lista, el catálogo y las listas habituales de este celular.' : 'Esperá a que quien administra el grupo copie los datos iniciales.',
    ready: 'Cargando los productos y la lista familiar…',
    error: 'No pudimos conectar con Familia.',
  };
  $('family-access-note').textContent = family.closing ? 'Cerrando sesión…'
    : family.busy ? 'Copiando los datos de este celular…' : family.message || messages[family.phase];
  $('family-status').textContent = family.busy ? 'Guardando la compra…' : family.message
    || (family.pendingChanges ? 'Cambios pendientes' : family.cached ? 'Sin conexión · Última lista guardada' : 'Familia · Al día');
  if (changed || !familyVisible) renderView();
  for (const view of document.querySelectorAll('main > section:not(#family-access)')) view.inert = family.busy;
  if (changed && $('product-picker').open) renderPicker();
  if ($('family-dialog').open) renderFamilySettings();
}

function selectWorkspace(next) {
  if (workspace !== next) {
    closeWorkspaceDialogs();
    workspace = next;
    filter = 'all';
    superMode = false;
    familyVisible = false;
    rememberPreference('mi-compra.workspace', next);
  }
  if (next === 'personal') {
    state = personal;
    updateFamilyView();
    renderView();
  } else {
    updateFamilyView();
    family.initialize();
  }
}

function renderFamilySettings() {
  $('family-email').textContent = family.account?.email ?? '';
  $('family-members-section').hidden = !family.owner;
  $('family-copy-link').hidden = !family.webUrl;
  $('family-members').replaceChildren(...family.members.map(({ email }) => {
    const row = element('li', 'order-row');
    row.append(element('strong', '', email));
    if (email !== family.account?.email?.toLowerCase()) {
      const button = element('button', 'button button-secondary', 'Revocar');
      button.type = 'button';
      button.setAttribute('aria-label', `Revocar acceso de ${email}`);
      button.addEventListener('click', async () => {
        button.disabled = true;
        try { await family.revoke(email); }
        catch { $('family-settings-note').textContent = 'No pudimos revocar el acceso. Revisá la conexión.'; }
        finally { button.disabled = false; }
      });
      row.append(button);
    }
    return row;
  }));
}

async function changeFamilyPurchase(action, version, products) {
  try {
    await family.purchase(action, version, products);
    if (workspace !== 'family') return;
    filter = 'all';
    if (action === 'replace') location.hash = 'lista';
    showToast(action === 'finish' ? 'Compra guardada en el historial familiar' : 'Lista familiar lista para comprar');
  } catch (error) {
    const message = error.message === 'conflict' || error.message.includes('failed-precondition')
      ? 'La lista familiar cambió. Revisala y volvé a confirmar.'
      : error.message === 'pending'
        ? 'Esperá a que se sincronicen los cambios de Familia.'
        : 'Conectate a internet para completar esta acción en Familia.';
    family.report(message);
    if (workspace === 'family') showToast(message);
  }
}

function openCatalogProduct(product, prefill = '') {
  editingCatalogProductId = product?.id ?? null;
  $('product-dialog-title').textContent = product ? 'Editar producto' : 'Nuevo producto';
  $('save-product').textContent = product ? 'Guardar cambios' : 'Guardar producto';
  $('product-name').setCustomValidity('');
  $('product-name').value = product?.name ?? prefill.slice(0, 80);
  const select = $('product-category');
  select.replaceChildren(...state.categories.map(({ id, label }) => new Option(label, id)));
  select.value = product ? categoryOf(product) : state.categories[0].id;
  $('product-quantity').value = product?.quantity ?? '';
  catalogProductDraft = product && { name: product.name, category: select.value, quantity: product.quantity };
  $('product-dialog').showModal();
}

function openListProduct(product) {
  if (state.completedAt) return;
  editingListProductId = product.id;
  $('list-product-title').textContent = product.name;
  listProductDraft = { quantity: product.quantity, note: product.note ?? '', status: itemStatus(product) };
  $('list-product-quantity').value = listProductDraft.quantity;
  $('list-product-note').value = listProductDraft.note;
  $('list-product-status').value = listProductDraft.status;
  $('list-product-dialog').showModal();
}

function setCategoryError(message = '') {
  $('category-error').textContent = message;
  $('category-error').hidden = !message;
  if (message) $('category-name').setAttribute('aria-invalid', 'true');
  else $('category-name').removeAttribute('aria-invalid');
}

function openCategory(category) {
  editingCategoryId = category?.id ?? null;
  $('category-dialog-title').textContent = category ? 'Editar categoría' : 'Nueva categoría';
  $('save-category').textContent = category ? 'Guardar cambios' : 'Crear categoría';
  $('category-name').value = category?.label ?? '';
  $('category-form').elements.color.value = category?.color ?? 'green';
  categoryDraft = category && { label: category.label, color: category.color };
  setCategoryError();
  $('category-dialog').showModal();
}

function normalizeLabel(label) {
  return label.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es-AR');
}

function dismissToast() {
  clearTimeout(toastTimeout);
  $('toast').hidden = true;
  undoChange = null;
}

function showToast(message, undo) {
  dismissToast();
  undoChange = undo ?? null;
  $('undo').hidden = !undo;
  $('toast').hidden = false;
  $('toast-text').textContent = message;
  toastTimeout = setTimeout(dismissToast, undo ? 9000 : 4500);
}

function focusProduct(id) {
  const row = [...document.querySelectorAll('[data-product-id]')].find((item) => item.dataset.productId === id);
  (row?.querySelector('.edit-product') ?? $('add-product')).focus({ preventScroll: true });
}

function pickerCanAdd() {
  return !state.completedAt && (workspace !== 'family'
    || (!family.busy && familyVisible && family.version?.active === pickerListId));
}

function appendProducts(catalogProducts) {
  const included = new Set(state.products.map(({ catalogId }) => catalogId));
  let count = 0;
  for (const product of catalogProducts) {
    if (included.has(product.id)) continue;
    state.products.push({ ...catalogProduct(product), id: newId(), catalogId: product.id, checked: false });
    included.add(product.id);
    count++;
  }
  return count;
}

function finishPicker(count) {
  selection.clear();
  if (filter === 'checked') filter = 'all';
  $('product-picker').close();
  renderList();
  $('add-product').focus({ preventScroll: true });
  showToast(count === 1 ? 'Producto agregado a la lista'
    : count ? `${count} productos agregados a la lista` : 'El producto ya está en la lista');
}

function addFromPicker(products) {
  if (!pickerCanAdd()) {
    $('product-picker').close();
    showToast('La lista cambió. Volvé a abrir Agregar.');
    return;
  }
  const count = appendProducts(products);
  if (count) writeState();
  finishPicker(count);
}

function submitQuickSearch() {
  const name = $('picker-search').value.trim();
  if (!name) return;
  const matches = quickMatches();
  const exact = matches.filter((product) => normalizeLabel(product.name) === normalizeLabel(name));
  if (exact.length === 1) addFromPicker(exact);
  else if (matches.length === 1) addFromPicker(matches);
  else if (!matches.length) openCatalogProduct(undefined, name);
}

$('add-product').addEventListener('click', () => {
  if (state.completedAt) return;
  selection.clear();
  pickerMode = 'quick';
  pickerListId = workspace === 'family' ? family.version?.active : null;
  $('picker-search').value = '';
  renderPicker();
  $('product-picker').showModal();
  $('picker-search').focus();
  $('picker-products').scrollTop = 0;
});

$('picker-search').addEventListener('input', () => {
  renderPicker();
  $('picker-products').scrollTop = 0;
});
$('picker-search').addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.isComposing && pickerMode === 'quick') {
    event.preventDefault();
    submitQuickSearch();
  }
});
$('new-product').addEventListener('click', () => openCatalogProduct());
$('picker-new-product').addEventListener('click', () => openCatalogProduct(undefined, $('picker-search').value.trim()));
$('picker-switch').addEventListener('click', () => {
  pickerMode = pickerMode === 'quick' ? 'catalog' : 'quick';
  renderPicker();
  $('picker-products').scrollTop = 0;
});
$('product-name').addEventListener('input', () => $('product-name').setCustomValidity(''));

$('add-category').addEventListener('click', () => openCategory());
$('category-name').addEventListener('input', () => setCategoryError());

$('workspace-personal').addEventListener('click', () => selectWorkspace('personal'));
$('workspace-family').addEventListener('click', () => selectWorkspace('family'));
$('family-retry').addEventListener('click', () => family.reconnect());
$('family-sign-in').addEventListener('click', () => family.signIn());
$('family-settings').addEventListener('click', () => {
  $('family-settings-note').textContent = '';
  renderFamilySettings();
  $('family-dialog').showModal();
});
$('family-copy-link').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(family.webUrl);
    $('family-settings-note').textContent = 'Enlace copiado';
  } catch {
    $('family-settings-note').textContent = family.webUrl;
  }
});
$('family-member-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const submit = event.submitter;
  submit.disabled = true;
  try {
    await family.invite($('family-member-email').value);
    $('family-member-email').value = '';
    $('family-settings-note').textContent = 'Correo autorizado. Ya puede entrar con Google.';
  } catch {
    $('family-settings-note').textContent = 'No pudimos autorizar el correo. Revisá la dirección y la conexión.';
  } finally {
    submit.disabled = false;
  }
});
$('family-start-import').addEventListener('click', () => {
  familyImportSource = JSON.parse(JSON.stringify(personal));
  $('family-import-summary').textContent = `Vas a copiar ${familyImportSource.catalog.length} productos del catálogo, ${familyImportSource.templates.length} listas habituales y ${familyImportSource.products.length} productos de tu lista actual.`;
  $('family-import-dialog').showModal();
});
$('family-import-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  $('family-import-dialog').close();
  const source = familyImportSource;
  familyImportSource = null;
  if (!source) return;
  try {
    await family.importPersonal(source);
    showToast('Los datos ya están disponibles en Familia');
  } catch {
    family.report('No se completó la copia. Conectate y volvé a intentar desde este celular.');
  }
});

function requestFamilySignOut() {
  if (family.busy) return;
  if (family.pendingChanges) $('family-sign-out-dialog').showModal();
  else {
    closeWorkspaceDialogs();
    family.signOut();
  }
}

$('family-sign-out').addEventListener('click', requestFamilySignOut);
$('family-access-sign-out').addEventListener('click', requestFamilySignOut);
$('family-sign-out-form').addEventListener('submit', (event) => {
  event.preventDefault();
  closeWorkspaceDialogs();
  family.signOut();
});

for (const [scope, render] of [['list', renderList], ['catalog', renderCatalog]]) {
  $(`${scope}-order`).addEventListener('change', (event) => {
    state.order[scope] = event.target.value;
    if (workspace === 'family') {
      familyOrder = { ...state.order };
      rememberPreference('mi-compra.family-order', familyOrder);
    } else writeState();
    render();
  });
}

$('export-list').addEventListener('click', () => exportProducts(state.products, state.order.list, 'lista-actual', true));
$('export-catalog').addEventListener('click', () => exportProducts(state.catalog, state.order.catalog, 'catalogo'));

$('reorder-categories').addEventListener('click', () => {
  categoryOrderDraft = state.categories.map(({ id }) => id);
  renderCategoryOrder();
  $('category-order-dialog').showModal();
});

$('category-order-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const remaining = new Map(state.categories.map((category) => [category.id, category]));
  const ordered = [];
  for (const id of categoryOrderDraft) {
    if (remaining.has(id)) ordered.push(remaining.get(id));
    remaining.delete(id);
  }
  state.categories = [...ordered, ...remaining.values()];
  writeState();
  $('category-order-dialog').close();
  renderCategories();
  showToast('Orden de categorías guardado');
});

$('new-template').addEventListener('click', () => openTemplate());
$('template-name').addEventListener('input', () => $('template-name').setCustomValidity(''));
$('template-search').addEventListener('input', () => {
  renderTemplateProducts();
  $('template-products').scrollTop = 0;
});
$('copy-current-list').addEventListener('click', () => {
  templateDraft = new Map(state.products.map(({ catalogId, quantity }) => [catalogId, quantity]));
  $('template-search').value = '';
  renderTemplateProducts();
  $('template-products').scrollTop = 0;
});

$('template-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const input = $('template-name');
  const name = input.value.trim().replace(/\s+/g, ' ');
  const duplicate = state.templates.some((template) => (
    template.id !== editingTemplateId && normalizeLabel(template.name) === normalizeLabel(name)
  ));
  if (!name || duplicate) {
    input.setCustomValidity(name ? 'Ya hay una lista con ese nombre.' : 'Escribí un nombre para la lista.');
    input.reportValidity();
    return;
  }
  const items = [...templateDraft].map(([catalogId, quantity]) => ({ catalogId, quantity: quantity.trim() }));
  if (!items.length) return;
  const existing = state.templates.find(({ id }) => id === editingTemplateId);
  if (templateChanged(existing)) {
    $('template-dialog').close();
    showToast('La lista habitual cambió. Volvé a abrirla para editar.');
    return;
  }
  const template = existing ?? { id: newId() };
  Object.assign(template, { name, items });
  if (!existing) state.templates.push(template);
  writeState();
  $('template-dialog').close();
  renderTemplates();
  $(`edit-template-${template.id}`).focus({ preventScroll: true });
  showToast('Lista habitual guardada');
});

$('delete-template').addEventListener('click', () => {
  const index = state.templates.findIndex(({ id }) => id === editingTemplateId);
  if (templateChanged(state.templates[index]) || index < 0) {
    $('template-dialog').close();
    showToast('La lista habitual cambió. Volvé a abrirla para quitarla.');
    return;
  }
  const [removed] = state.templates.splice(index, 1);
  writeState();
  $('template-dialog').close();
  renderTemplates();
  $('new-template').focus();
  showToast('Lista habitual eliminada', () => {
    if (state.templates.some(({ id }) => id === removed.id)) return;
    state.templates.splice(index, 0, removed);
    writeState();
    renderView();
  });
});

$('use-template-form').addEventListener('submit', (event) => {
  event.preventDefault();
  $('use-template-dialog').close();
  if (workspace === 'personal' && listVersion() !== confirmedListVersion) {
    showToast('La lista cambió. Revisala y volvé a confirmar.');
    return;
  }
  const template = state.templates.find(({ id }) => id === templateToUse);
  if (template) applyTemplate(template, confirmedListVersion);
});

$('category-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const category = state.categories.find(({ id }) => id === editingCategoryId);
  const typedLabel = $('category-name').value.trim().replace(/\s+/g, ' ');
  const label = category && typedLabel === categoryDraft?.label ? category.label : typedLabel;
  const duplicate = state.categories.some((category) => (
    category.id !== editingCategoryId && normalizeLabel(category.label) === normalizeLabel(label)
  ));
  if (!label || duplicate) {
    setCategoryError(label ? 'Ya hay una categoría con ese nombre.' : 'Escribí un nombre para la categoría.');
    $('category-name').focus();
    return;
  }

  const color = event.currentTarget.elements.color.value;
  if (category) {
    category.label = label;
    if (color !== categoryDraft?.color) category.color = color;
  }
  else state.categories.push({ id: newId(), label, color, icon: 'tag' });
  writeState();
  $('category-dialog').close();
  renderCategories();
  (category ? $(`edit-category-${category.id}`) : $('add-category')).focus({ preventScroll: true });
  showToast(category ? 'Categoría actualizada' : 'Categoría creada');
});

$('product-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const name = $('product-name').value.trim();
  if (!name) {
    $('product-name').setCustomValidity('Escribí el nombre del producto.');
    $('product-name').reportValidity();
    return;
  }

  const fromPicker = $('product-picker').open;
  if (fromPicker && !pickerCanAdd()) {
    $('product-dialog').close();
    $('product-picker').close();
    showToast('La lista cambió. Volvé a abrir Agregar.');
    return;
  }
  const quickCreate = fromPicker && pickerMode === 'quick';
  const fields = {
    name,
    category: $('product-category').value,
    quantity: $('product-quantity').value.trim(),
  };
  const match = quickCreate && state.catalog.find((product) => (
    product.category === fields.category && normalizeLabel(product.name) === normalizeLabel(name)
  ));
  if (match) {
    $('product-dialog').close();
    addFromPicker([match]);
    return;
  }
  const existing = state.catalog.find(({ id }) => id === editingCatalogProductId);
  if (editingCatalogProductId && !existing) return $('product-dialog').close();
  const product = existing ?? { id: newId() };
  for (const [field, value] of Object.entries(fields)) {
    if (!existing || value !== catalogProductDraft?.[field]) product[field] = value;
  }
  if (existing) {
    for (const listed of state.products) {
      if (listed.catalogId === product.id) Object.assign(listed, { name: product.name, category: product.category });
    }
  } else {
    state.catalog.push(product);
  }
  const added = quickCreate ? appendProducts([product]) : 0;
  writeState();
  $('product-dialog').close();
  if (quickCreate) {
    finishPicker(added);
    return;
  }
  if (fromPicker) {
    selection.add(product.id);
    $('picker-search').value = '';
    renderPicker();
    return;
  }
  renderCatalog();
  (existing ? $(`edit-catalog-product-${product.id}`) : $('new-product')).focus({ preventScroll: true });
  showToast(existing ? 'Cambios guardados' : 'Producto guardado');
});

$('picker-form').addEventListener('submit', (event) => {
  event.preventDefault();
  if (pickerMode === 'quick') {
    submitQuickSearch();
    return;
  }
  const picked = state.catalog.filter(({ id }) => selection.has(id));
  if (picked.length) addFromPicker(picked);
});

$('list-product-form').addEventListener('submit', (event) => {
  event.preventDefault();
  $('list-product-dialog').close();
  if (state.completedAt || !listProductDraft) return;
  const product = state.products.find(({ id }) => id === editingListProductId);
  if (!product) return;
  const quantity = $('list-product-quantity').value.trim();
  const note = $('list-product-note').value.trim();
  const status = $('list-product-status').value;
  if (listProductDraft.quantity !== quantity) product.quantity = quantity;
  if (listProductDraft.note !== note) product.note = note;
  if (listProductDraft.status !== status) setItemStatus(product, status);
  writeState();
  renderList();
  focusProduct(product.id);
  showToast('Cambios guardados');
});

$('delete-product').addEventListener('click', () => {
  $('list-product-dialog').close();
  if (state.completedAt) return;
  const index = state.products.findIndex(({ id }) => id === editingListProductId);
  if (index < 0) return;
  const [removed] = state.products.splice(index, 1);
  const currentList = workspace === 'family' ? family.version?.active : null;
  writeState();
  renderList();
  $('add-product').focus();
  showToast('Producto quitado de la lista', () => {
    if (workspace === 'family' && family.version?.active !== currentList) return;
    if (state.completedAt || state.products.some(({ catalogId }) => catalogId === removed.catalogId)) return;
    const saved = state.catalog.find(({ id }) => id === removed.catalogId);
    if (saved) Object.assign(removed, { name: saved.name, category: saved.category });
    if (workspace === 'family') removed.restoring = true;
    state.products.splice(index, 0, removed);
    writeState();
    renderList();
    focusProduct(removed.id);
  });
});

for (const button of document.querySelectorAll('[data-close]')) {
  button.addEventListener('click', () => $(button.dataset.close).close());
}

for (const button of document.querySelectorAll('[data-filter]')) {
  button.addEventListener('click', () => {
    filter = button.dataset.filter;
    renderList();
  });
}

$('enter-super').addEventListener('click', () => {
  if (state.completedAt) return;
  superMode = true;
  superShowAll = false;
  renderList();
  $('super-show-all').focus({ preventScroll: true });
  window.scrollTo(0, 0);
});
$('super-show-all').addEventListener('click', () => {
  superShowAll = !superShowAll;
  renderList();
});
$('exit-super').addEventListener('click', () => {
  superMode = false;
  renderList();
  $('enter-super').focus({ preventScroll: true });
});

$('finish-shopping').addEventListener('click', () => {
  const { checked, unavailable, pending } = purchaseCounts(state.products);
  if ((!checked && !unavailable) || state.completedAt) return;
  confirmedListVersion = listVersion();
  $('finish-summary').textContent = `Comprados ${checked} · Pendientes ${pending} · No había ${unavailable}`;
  $('finish-next').textContent = unavailable
    ? 'La compra quedará en el historial. Después podés reutilizar toda la lista o pasar solo los agotados.'
    : 'La compra quedará en el historial y podrás reutilizar toda la lista.';
  $('finish-dialog').showModal();
});

$('finish-form').addEventListener('submit', (event) => {
  event.preventDefault();
  $('finish-dialog').close();
  if (workspace === 'family') {
    changeFamilyPurchase('finish', confirmedListVersion);
    return;
  }
  if (listVersion() !== confirmedListVersion) {
    showToast('La lista cambió. Revisala y volvé a confirmar.');
    return;
  }
  const { checked, unavailable } = purchaseCounts(state.products);
  if (state.completedAt || (!checked && !unavailable)) return;
  state.completedAt = new Date().toISOString();
  state.history.unshift({
    date: state.completedAt,
    products: state.products.map((product) => ({ ...product })),
  });
  filter = 'all';
  writeState();
  renderList();
  $('repeat-shopping').focus({ preventScroll: true });
  showToast('Compra guardada en el historial');
});

function reopenPurchase(onlyUnavailable = false) {
  if (!state.completedAt) return;
  const products = nextPurchaseProducts(state.products, onlyUnavailable);
  if (onlyUnavailable && !products.length) return;
  if (workspace === 'family') {
    changeFamilyPurchase('reuse', family.version, products);
    return;
  }
  state.products = products;
  state.completedAt = null;
  filter = 'all';
  writeState();
  renderList();
  $('add-product').focus({ preventScroll: true });
  window.scrollTo(0, 0);
  showToast(onlyUnavailable ? 'Los agotados ya están en la nueva lista' : 'Ya podés empezar otra compra');
}

$('repeat-shopping').addEventListener('click', () => reopenPurchase());
$('carry-unavailable').addEventListener('click', () => reopenPurchase(true));

$('undo').addEventListener('click', () => {
  const undo = undoChange;
  dismissToast();
  if (undo) undo();
});
$('dismiss-toast').addEventListener('click', dismissToast);

window.addEventListener('hashchange', () => {
  window.scrollTo(0, 0);
  renderView();
});
for (const event of ['online', 'offline']) window.addEventListener(event, updateFamilyView);

window.addEventListener('storage', (event) => {
  if (event.key !== storageKey && event.key !== null) return;
  personal = readState();
  if (workspace === 'family') return;
  state = personal;
  renderView();
  if ($('product-picker').open) renderPicker();
  if ($('template-dialog').open) {
    const available = new Set(state.catalog.map(({ id }) => id));
    for (const id of templateDraft.keys()) {
      if (!available.has(id)) templateDraft.delete(id);
    }
    $('copy-current-list').disabled = !state.products.length;
    renderTemplateProducts();
  }
  if ($('category-order-dialog').open) {
    const ids = state.categories.map(({ id }) => id);
    categoryOrderDraft = categoryOrderDraft.filter((id) => ids.includes(id));
    categoryOrderDraft.push(...ids.filter((id) => !categoryOrderDraft.includes(id)));
    renderCategoryOrder();
  }
});

selectWorkspace(workspace);

if ('serviceWorker' in navigator && location.hostname !== 'appassets.androidplatform.net') {
  navigator.serviceWorker.register('./sw.js').catch((error) => {
    console.warn('No se pudo activar el modo sin conexión.', error);
  });
}
