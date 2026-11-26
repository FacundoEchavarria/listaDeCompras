const icons = {
  basket: '<path d="m5 11 4-7m10 7-4-7M3 11h18l-2 8a1 1 0 0 1-1 .8H6a1 1 0 0 1-1-.8zM10 14v3m4-3v3"/>',
  list: '<rect x="6" y="4" width="13" height="17" rx="2"/><path d="M10 4V3h5v1m-5 5h5m-5 4h5m-5 4h3"/>',
  history: '<path d="M3 12a9 9 0 1 1 2.7 6.4M3 6v6h6m3-4v4l3 2"/>',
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

const categories = [
  { id: 'verduleria', label: 'Frutas y verduras', icon: 'leaf' },
  { id: 'almacen', label: 'Almacén', icon: 'pantry' },
  { id: 'lacteos', label: 'Lácteos y huevos', icon: 'milk' },
  { id: 'limpieza', label: 'Limpieza', icon: 'clean' },
  { id: 'carnes', label: 'Carnes y pescados', icon: 'meat' },
  { id: 'panaderia', label: 'Panadería', icon: 'bread' },
  { id: 'bebidas', label: 'Bebidas', icon: 'drinks' },
  { id: 'otros', label: 'Otros', icon: 'other' },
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

function initialState() {
  return {
    products: starterProducts.map(([name, quantity, category], index) => ({
      id: `starter-${index}`, name, quantity, category, checked: false,
    })),
    completedAt: null,
    history: [],
  };
}

function readState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved?.products) && Array.isArray(saved.history)) return saved;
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
let editingId = null;
let toastTimeout;
let undoChange;

for (const host of document.querySelectorAll('[data-icon]')) host.replaceChildren(icon(host.dataset.icon));
for (const category of categories) $('product-category').add(new Option(category.label, category.id));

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
  toggle.append(checkbox, element('span', 'product-name', product.name));
  if (product.quantity) toggle.append(element('span', 'product-quantity', product.quantity));
  row.append(toggle);

  if (!state.completedAt) {
    const edit = element('button', 'icon-button edit-product');
    edit.type = 'button';
    edit.setAttribute('aria-label', `Editar ${product.name}`);
    edit.append(icon('edit'));
    edit.addEventListener('click', () => openProduct(product));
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
  $('hero-caption').textContent = completed
    ? 'Tu lista quedó guardada para la próxima compra.'
    : 'Marcá los productos a medida que los ponés en el changuito.';
  $('progress-label').textContent = 'Progreso de la compra';
  $('progress-value').textContent = `${checked} de ${total}`;
  $('progress').max = Math.max(total, 1);
  $('progress').value = checked;
  $('item-count').textContent = total;
  $('item-count').setAttribute('aria-label', `${total} productos en la lista`);

  $('dock-title').textContent = checked === 1 ? '1 producto comprado' : `${checked} productos comprados`;
  $('dock-detail').textContent = pending === 1 ? '1 pendiente' : `${pending} pendientes`;
  $('dock-icon').replaceChildren(icon(completed ? 'check' : 'basket'));
  $('finish-shopping').disabled = !checked;
  $('finish-shopping').hidden = completed;
  $('repeat-shopping').hidden = !completed;
  $('add-product').hidden = completed;
}

function categoryOf(product) {
  return categories.some(({ id }) => id === product.category) ? product.category : 'otros';
}

function setEmpty(container, title, copy) {
  container.replaceChildren(element('strong', '', title), element('p', '', copy));
}

function renderList() {
  updateCounts();

  const visible = state.products.filter((product) => (
    filter === 'all' || (filter === 'pending' && !product.checked) || (filter === 'checked' && product.checked)
  ));
  const grouped = new Map();
  for (const product of visible) {
    const id = categoryOf(product);
    if (!grouped.has(id)) grouped.set(id, []);
    grouped.get(id).push(product);
  }

  const cards = [];
  for (const category of categories) {
    const products = grouped.get(category.id);
    if (!products?.length) continue;
    const card = element('section', 'category');
    card.dataset.category = category.id;
    const header = element('header', 'category-header');
    const mark = element('span', 'category-icon');
    mark.append(icon(category.icon));
    const title = element('h3', '', category.label);
    title.id = `category-${category.id}`;
    card.setAttribute('aria-labelledby', title.id);
    header.append(mark, title, element('span', 'category-count'));
    const list = element('ul', 'category-list');
    list.append(...products.map(productRow));
    card.append(header, list);
    cards.push(card);
  }

  $('products').replaceChildren(...cards);
  updateCategoryCounts();
  for (const button of document.querySelectorAll('[data-filter]')) {
    button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
  }

  const empty = $('list-empty');
  empty.hidden = Boolean(cards.length);
  if (cards.length) return;
  if (!state.products.length) {
    setEmpty(empty, 'Tu lista está vacía', 'Tocá Agregar producto para empezar.');
  } else if (filter === 'checked') {
    setEmpty(empty, 'Todavía no marcaste productos', 'Los productos que compres van a aparecer acá.');
  } else {
    setEmpty(empty, '¡Ya marcaste todos los productos!', 'Podés finalizar la compra cuando quieras.');
  }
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
  const history = location.hash === '#historial';
  $('list-view').hidden = history;
  $('history-view').hidden = !history;
  for (const link of document.querySelectorAll('.navigation [data-nav]')) {
    if ((link.dataset.nav === 'historial') === history) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (history) renderHistory();
  else renderList();
}

function openProduct(product) {
  if (state.completedAt) return;
  editingId = product?.id ?? null;
  $('product-dialog-title').textContent = product ? 'Editar producto' : 'Agregar producto';
  $('save-product').textContent = product ? 'Guardar cambios' : 'Agregar a la lista';
  $('delete-product').hidden = !product;
  $('product-name').setCustomValidity('');
  $('product-name').value = product?.name ?? '';
  $('product-category').value = product ? categoryOf(product) : 'verduleria';
  $('product-quantity').value = product?.quantity ?? '';
  $('product-dialog').showModal();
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

$('add-product').addEventListener('click', () => openProduct());
$('product-name').addEventListener('input', () => $('product-name').setCustomValidity(''));

$('product-form').addEventListener('submit', (event) => {
  event.preventDefault();
  if (state.completedAt) return $('product-dialog').close();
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
  let product;
  if (editingId) {
    product = state.products.find((item) => item.id === editingId);
    if (!product) return $('product-dialog').close();
    Object.assign(product, fields);
  } else {
    const randomBytes = crypto.getRandomValues(new Uint8Array(16));
    const id = Array.from(randomBytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
    product = { id, ...fields, checked: false };
    state.products.push(product);
    if (filter === 'checked') filter = 'all';
  }

  writeState();
  $('product-dialog').close();
  renderList();
  if (editingId) focusProduct(product.id);
  else $('add-product').focus();
  showToast(editingId ? 'Cambios guardados' : 'Producto agregado');
});

$('delete-product').addEventListener('click', () => {
  if (state.completedAt) return $('product-dialog').close();
  const index = state.products.findIndex((product) => product.id === editingId);
  if (index < 0) return $('product-dialog').close();
  const [removed] = state.products.splice(index, 1);
  writeState();
  $('product-dialog').close();
  renderList();
  $('add-product').focus();
  showToast('Producto eliminado', () => {
    if (state.completedAt || state.products.some((product) => product.id === removed.id)) return;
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
});

renderView();

if ('serviceWorker' in navigator && location.hostname !== 'appassets.androidplatform.net') {
  navigator.serviceWorker.register('./sw.js').catch((error) => {
    console.warn('No se pudo activar el modo sin conexión.', error);
  });
}
