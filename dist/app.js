const icons = {
  basket: '<path d="m5 11 4-7m10 7-4-7M3 11h18l-2 8a1 1 0 0 1-1 .8H6a1 1 0 0 1-1-.8zM10 14v3m4-3v3"/>',
  list: '<rect x="6" y="4" width="13" height="17" rx="2"/><path d="M10 4V3h5v1m-5 5h5m-5 4h5m-5 4h3"/>',
  history: '<path d="M3 12a9 9 0 1 1 2.7 6.4M3 6v6h6m3-4v4l3 2"/>',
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
const dateFormatter = new Intl.DateTimeFormat('es-AR', { dateStyle: 'long', timeStyle: 'short' });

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
  node.innerHTML = icons[name];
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
  };
  migrateCatalog(state);
  return state;
}

function readState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved?.products) && Array.isArray(saved.history)) {
      saved.categories ??= defaultCategories.map((category) => ({ ...category }));
      if (!Array.isArray(saved.catalog)) migrateCatalog(saved);
      return saved;
    }
  } catch {
    $('storage-error').hidden = false;
  }
  return initialState();
}

function writeState() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    $('storage-error').hidden = true;
  } catch {
    $('storage-error').hidden = false;
  }
}

let state = readState();
let filter = 'all';
let editingListProductId = null;
let editingCatalogProductId = null;
let editingCategoryId = null;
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
  return details;
}

function productRow(product) {
  const row = element('li', 'product-row');
  row.dataset.productId = product.id;

  const toggle = element('label', 'product-toggle');
  const checkbox = element('input', 'product-checkbox');
  checkbox.type = 'checkbox';
  checkbox.checked = product.checked;
  checkbox.disabled = Boolean(state.completedAt);
  checkbox.setAttribute('aria-label', `${product.name}${product.quantity ? ', ' + product.quantity : ''}`);
  checkbox.addEventListener('change', () => {
    if (state.completedAt) return;
    const hadFocus = document.activeElement === checkbox;
    product.checked = checkbox.checked;
    writeState();
    if (filter === 'all') {
      updateCounts();
      updateCategoryCounts();
    } else {
      renderList();
      if (hadFocus) {
        const next = $('products').querySelector('.product-checkbox') || document.querySelector('[aria-pressed="true"]');
        next.focus({ preventScroll: true });
      }
    }
  });
  toggle.append(checkbox, productDetails(product));
  row.append(toggle);

  if (!state.completedAt) {
    const edit = element('button', 'icon-button edit-product');
    edit.type = 'button';
    edit.setAttribute('aria-label', `Editar cantidad de ${product.name}`);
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

function updateCounts() {
  const total = state.products.length;
  const checked = state.products.filter((product) => product.checked).length;
  const pending = total - checked;
  const completed = Boolean(state.completedAt);

  $('list-title').textContent = completed ? 'Compra finalizada' : 'Mi lista de compras';
  $('hero-caption').hidden = !completed;
  $('progress-value').textContent = `${checked} de ${total}`;
  $('progress').max = Math.max(total, 1);
  $('progress').value = checked;
  $('item-count').textContent = total;
  $('item-count').setAttribute('aria-label', `${total} productos en la lista`);

  $('dock-title').textContent = completed ? 'Lista guardada' : `${pending} pendiente${pending === 1 ? '' : 's'}`;
  $('dock-detail').textContent = completed ? 'Para la próxima compra' : `de ${total} producto${total === 1 ? '' : 's'}`;
  $('dock-icon').replaceChildren(icon(completed ? 'check' : 'basket'));
  $('finish-shopping').disabled = !checked;
  $('finish-shopping').hidden = completed;
  $('repeat-shopping').hidden = !completed;
  $('add-product').hidden = completed;
}

function categoryOf(product) {
  return state.categories.some(({ id }) => id === product.category) ? product.category : 'otros';
}

function categoryIcon(category) {
  const mark = element('span', 'category-icon');
  mark.append(icon(category.icon));
  return mark;
}

function setEmpty(container, title, copy) {
  container.replaceChildren(element('strong', '', title), element('p', '', copy));
}

function renderGrouped(container, products, createRow, heading = 'h3') {
  const grouped = new Map();
  for (const product of products) {
    const id = categoryOf(product);
    if (!grouped.has(id)) grouped.set(id, []);
    grouped.get(id).push(product);
  }

  const cards = [];
  for (const category of state.categories) {
    const products = grouped.get(category.id);
    if (!products?.length) continue;
    const card = element('section', 'category');
    card.dataset.category = category.id;
    card.dataset.color = category.color;
    const header = element('header', 'category-header');
    const title = element(heading, '', category.label);
    title.id = `${container.id}-category-${category.id}`;
    card.setAttribute('aria-labelledby', title.id);
    header.append(categoryIcon(category), title, element('span', 'category-count', products.length));
    const list = element('ul', 'category-list');
    list.append(...products.map(createRow));
    card.append(header, list);
    cards.push(card);
  }

  container.replaceChildren(...cards);
}

function renderList() {
  updateCounts();
  const visible = state.products.filter((product) => (
    filter === 'all' || (filter === 'pending' && !product.checked) || (filter === 'checked' && product.checked)
  ));
  renderGrouped($('products'), visible, productRow);
  updateCategoryCounts();
  for (const button of document.querySelectorAll('[data-filter]')) {
    button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
  }

  const empty = $('list-empty');
  empty.hidden = Boolean(visible.length);
  if (visible.length) return;
  if (!state.products.length) {
    setEmpty(empty, 'Tu lista está vacía', 'Tocá Agregar producto para empezar.');
  } else if (filter === 'checked') {
    setEmpty(empty, 'Todavía no marcaste productos', 'Los productos que compres van a aparecer acá.');
  } else {
    setEmpty(empty, '¡Ya marcaste todos los productos!', 'Podés finalizar la compra cuando quieras.');
  }
}

function renderCatalog() {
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
  }, 'h2');
  const empty = $('catalog-empty');
  empty.hidden = Boolean(state.catalog.length);
  if (!empty.hidden) setEmpty(empty, 'Todavía no hay productos guardados', 'Tocá Nuevo producto para empezar.');
}

function updatePickerAction() {
  const button = $('add-selection');
  button.disabled = !selection.size || Boolean(state.completedAt);
  button.textContent = selection.size ? `Agregar a la lista (${selection.size})` : 'Agregar a la lista';
}

function renderPicker() {
  const included = new Set(state.products.map(({ catalogId }) => catalogId));
  for (const id of included) selection.delete(id);
  const search = normalizeLabel($('picker-search').value.trim());
  const visible = state.catalog.filter(({ name }) => normalizeLabel(name).includes(search));
  const container = $('picker-products');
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
  });
  if (!visible.length) {
    const empty = element('div', 'empty picker-empty');
    if (state.catalog.length) setEmpty(empty, 'No encontramos productos', 'Probá con otro nombre.');
    else setEmpty(empty, 'Todavía no hay productos guardados', 'Tocá Nuevo producto para crear uno.');
    container.append(empty);
  }
  updatePickerAction();
}

function renderCategories() {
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

function renderHistory() {
  const container = $('history-entries');
  if (!state.history.length) {
    const empty = element('div', 'empty');
    setEmpty(empty, 'Todavía no hay compras', 'Las compras que finalices se guardan acá.');
    container.replaceChildren(empty);
    return;
  }

  const entries = state.history.map((purchase) => {
    const entry = element('details', 'history-entry');
    const summary = element('summary');
    const info = element('div');
    const timestamp = element('time', '', dateFormatter.format(new Date(purchase.date)));
    timestamp.dateTime = purchase.date;
    const bought = purchase.products.filter((product) => product.checked);
    info.append(timestamp, element('span', 'summary-detail', `${bought.length} de ${purchase.products.length} productos comprados`));
    summary.append(info, icon('chevronDown'));
    const receipt = element('ul', 'receipt-list');
    for (const product of bought) {
      const row = element('li', '');
      row.append(element('span', '', product.name));
      if (product.quantity) row.append(element('span', '', product.quantity));
      receipt.append(row);
    }
    entry.append(summary, receipt);
    return entry;
  });
  container.replaceChildren(...entries);
}

function renderView() {
  const views = [
    { name: 'lista', id: 'list-view', render: renderList },
    { name: 'productos', id: 'catalog-view', render: renderCatalog },
    { name: 'categorias', id: 'categories-view', render: renderCategories },
    { name: 'historial', id: 'history-view', render: renderHistory },
  ];
  const active = views.find(({ name }) => `#${name}` === location.hash) ?? views[0];
  for (const view of views) $(view.id).hidden = view !== active;
  for (const link of document.querySelectorAll('.navigation [data-nav]')) {
    if (link.dataset.nav === active.name) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  active.render();
}

function openCatalogProduct(product) {
  editingCatalogProductId = product?.id ?? null;
  $('product-dialog-title').textContent = product ? 'Editar producto' : 'Nuevo producto';
  $('save-product').textContent = product ? 'Guardar cambios' : 'Guardar producto';
  $('product-name').setCustomValidity('');
  $('product-name').value = product?.name ?? '';
  const select = $('product-category');
  select.replaceChildren(...state.categories.map(({ id, label }) => new Option(label, id)));
  select.value = product ? categoryOf(product) : state.categories[0].id;
  $('product-quantity').value = product?.quantity ?? '';
  $('product-dialog').showModal();
}

function openListProduct(product) {
  if (state.completedAt) return;
  editingListProductId = product.id;
  $('list-product-title').textContent = product.name;
  $('list-product-quantity').value = product.quantity;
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

$('add-product').addEventListener('click', () => {
  if (state.completedAt) return;
  selection.clear();
  $('picker-search').value = '';
  renderPicker();
  $('product-picker').showModal();
  $('picker-products').scrollTop = 0;
});

$('picker-search').addEventListener('input', () => {
  renderPicker();
  $('picker-products').scrollTop = 0;
});
$('new-product').addEventListener('click', () => openCatalogProduct());
$('picker-new-product').addEventListener('click', () => openCatalogProduct());
$('product-name').addEventListener('input', () => $('product-name').setCustomValidity(''));

$('add-category').addEventListener('click', () => openCategory());
$('category-name').addEventListener('input', () => setCategoryError());

$('category-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const label = $('category-name').value.trim().replace(/\s+/g, ' ');
  const duplicate = state.categories.some((category) => (
    category.id !== editingCategoryId && normalizeLabel(category.label) === normalizeLabel(label)
  ));
  if (!label || duplicate) {
    setCategoryError(label ? 'Ya hay una categoría con ese nombre.' : 'Escribí un nombre para la categoría.');
    $('category-name').focus();
    return;
  }

  const color = event.currentTarget.elements.color.value;
  const category = state.categories.find(({ id }) => id === editingCategoryId);
  if (category) Object.assign(category, { label, color });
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

  const fields = {
    name,
    category: $('product-category').value,
    quantity: $('product-quantity').value.trim(),
  };
  const existing = state.catalog.find(({ id }) => id === editingCatalogProductId);
  if (editingCatalogProductId && !existing) return $('product-dialog').close();
  const product = existing ?? { id: newId() };
  Object.assign(product, fields);
  if (existing) {
    for (const listed of state.products) {
      if (listed.catalogId === product.id) Object.assign(listed, { name, category: fields.category });
    }
  } else {
    state.catalog.push(product);
  }

  writeState();
  $('product-dialog').close();
  if ($('product-picker').open) {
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
  if (state.completedAt) return $('product-picker').close();
  const included = new Set(state.products.map(({ catalogId }) => catalogId));
  const picked = state.catalog.filter(({ id }) => selection.has(id) && !included.has(id));
  if (!picked.length) return;
  for (const product of picked) {
    state.products.push({ ...product, id: newId(), catalogId: product.id, checked: false });
  }
  selection.clear();
  if (filter === 'checked') filter = 'all';
  writeState();
  $('product-picker').close();
  renderList();
  $('add-product').focus({ preventScroll: true });
  showToast(picked.length === 1 ? 'Producto agregado a la lista' : `${picked.length} productos agregados a la lista`);
});

$('list-product-form').addEventListener('submit', (event) => {
  event.preventDefault();
  $('list-product-dialog').close();
  if (state.completedAt) return;
  const product = state.products.find(({ id }) => id === editingListProductId);
  if (!product) return;
  product.quantity = $('list-product-quantity').value.trim();
  writeState();
  renderList();
  focusProduct(product.id);
  showToast('Cantidad guardada');
});

$('delete-product').addEventListener('click', () => {
  $('list-product-dialog').close();
  if (state.completedAt) return;
  const index = state.products.findIndex(({ id }) => id === editingListProductId);
  if (index < 0) return;
  const [removed] = state.products.splice(index, 1);
  writeState();
  renderList();
  $('add-product').focus();
  showToast('Producto quitado de la lista', () => {
    if (state.completedAt || state.products.some(({ catalogId }) => catalogId === removed.catalogId)) return;
    const saved = state.catalog.find(({ id }) => id === removed.catalogId);
    if (saved) Object.assign(removed, { name: saved.name, category: saved.category });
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

$('finish-shopping').addEventListener('click', () => {
  const checked = state.products.filter((product) => product.checked).length;
  if (!checked || state.completedAt) return;
  $('finish-summary').textContent = `Marcaste ${checked} de ${state.products.length} productos como comprados.`;
  $('finish-dialog').showModal();
});

$('finish-form').addEventListener('submit', (event) => {
  event.preventDefault();
  $('finish-dialog').close();
  if (state.completedAt || !state.products.some((product) => product.checked)) return;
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

$('repeat-shopping').addEventListener('click', () => {
  if (!state.completedAt) return;
  for (const product of state.products) product.checked = false;
  state.completedAt = null;
  filter = 'all';
  writeState();
  renderList();
  $('add-product').focus({ preventScroll: true });
  window.scrollTo(0, 0);
  showToast('Ya podés empezar otra compra');
});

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

window.addEventListener('storage', (event) => {
  if (event.key !== storageKey && event.key !== null) return;
  state = readState();
  renderView();
  if ($('product-picker').open) renderPicker();
});

renderView();

if ('serviceWorker' in navigator && location.hostname !== 'appassets.androidplatform.net') {
  navigator.serviceWorker.register('./sw.js').catch((error) => {
    console.warn('No se pudo activar el modo sin conexión.', error);
  });
}
