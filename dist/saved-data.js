const isText = (value) => typeof value === 'string';
const key = (value) => isText(value) && value.length > 0;
const isDate = (value) => isText(value) && Number.isFinite(Date.parse(value));

export function templateItems(items) {
  const valid = new Map();
  for (const item of Array.isArray(items) ? items : []) {
    if (key(item?.catalogId) && isText(item.quantity)) valid.set(item.catalogId, item.quantity);
  }
  return [...valid].map(([catalogId, quantity]) => ({ catalogId, quantity }));
}

export function sortOptions(order) {
  return Object.fromEntries(['list', 'catalog'].map((scope) => [
    scope, ['original', 'asc', 'desc'].includes(order?.[scope]) ? order[scope] : 'original',
  ]));
}

export function recoverSavedData(saved, defaultCategories) {
  if (!saved || typeof saved !== 'object'
    || !['products', 'history', 'catalog', 'templates', 'categories'].some((field) => Array.isArray(saved[field]))) return null;

  let damaged = false;
  function recover(records, parse, optional = false) {
    if (optional && records == null) return undefined;
    if (!Array.isArray(records)) {
      damaged = true;
      return undefined;
    }
    const values = [];
    const ids = new Set();
    for (const record of records) {
      const value = parse(record);
      if (!value || (value.id && ids.has(value.id))) {
        damaged = true;
        continue;
      }
      if (value.id) ids.add(value.id);
      values.push(value);
    }
    return values;
  }

  const product = (value) => key(value?.id) && key(value.name) && isText(value.quantity) && key(value.category) ? value : null;
  const listProduct = (value, active = true) => {
    if (!product(value)) return null;
    const row = { ...value };
    if (active && !key(row.catalogId)) row.catalogId = row.id;
    if ('checked' in row) row.checked = row.checked === true;
    if ('unavailable' in row) row.unavailable = !row.checked && row.unavailable === true;
    if ('note' in row && !isText(row.note)) row.note = '';
    return row;
  };
  const categories = recover(saved.categories, (category) => (
    key(category?.id) && key(category.label) && key(category.icon) && key(category.color) ? category : null
  ), true) ?? defaultCategories.map((category) => ({ ...category }));
  if (!categories.some(({ id }) => id === 'otros')) {
    categories.push({ ...defaultCategories.find(({ id }) => id === 'otros') });
  }
  const products = recover(saved.products, listProduct) ?? [];
  const catalog = recover(saved.catalog, product, true);
  const history = recover(saved.history, (purchase) => {
    if (!isDate(purchase?.date) || !Array.isArray(purchase.products)) return null;
    return { ...purchase, products: recover(purchase.products, (value) => listProduct(value, false)) };
  }) ?? [];
  const templates = recover(saved.templates, (template) => {
    if (!key(template?.id) || !key(template.name) || !Array.isArray(template.items)) return null;
    const items = templateItems(template.items);
    if (items.length !== template.items.length) damaged = true;
    return { ...template, items };
  }, true) ?? [];
  if (saved.completedAt != null && !isDate(saved.completedAt)) damaged = true;
  const completedAt = isDate(saved.completedAt) ? saved.completedAt : null;
  return { state: { categories, products, catalog, history, templates, completedAt, order: sortOptions(saved.order) }, damaged };
}
