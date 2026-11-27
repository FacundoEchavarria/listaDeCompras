export const familyPath = 'families/home';
export const id = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join('');
export const copy = (data) => JSON.parse(JSON.stringify(data));
export const write = (path, action, data) => ({ path, action, ...(data && { data }) });
export const check = (path, fields) => ({ path, fields });
export const bumpRevision = (path) => write(path, 'update', { revision: { $increment: 1 } });
export const byPosition = (a, b) => a.position - b.position || a.id.localeCompare(b.id);

export function itemData(product, position) {
  return {
    catalogId: product.catalogId,
    creation: id(),
    category: product.category,
    name: product.name,
    quantity: product.quantity,
    checked: false,
    position,
  };
}

export function itemView({ creation, catalogId, name, category, quantity, checked, position }) {
  return { id: creation, catalogId, name, category, quantity, checked, position };
}

function differences(before, after) {
  return Object.fromEntries(Object.entries(after).filter(([field, value]) => JSON.stringify(before[field]) !== JSON.stringify(value)));
}

export function recordChanges(path, before, after, manualOrder = false) {
  const previous = new Map(before.map((record, index) => [record.id, { ...record, position: manualOrder ? index : record.position ?? index }]));
  const latest = Math.max(Date.now(), ...[...previous.values()].map((record) => record.position)) + 1;
  const changes = [];
  for (const [index, record] of after.entries()) {
    const { id: key, ...data } = record;
    const old = previous.get(key);
    data.position = manualOrder ? index : old?.position ?? latest + index;
    previous.delete(key);
    const patch = old ? differences(old, data) : data;
    if (Object.keys(patch).length) changes.push(write(path + '/' + key, old ? 'update' : 'set', patch));
  }
  for (const key of previous.keys()) changes.push(write(path + '/' + key, 'delete'));
  return changes;
}

export function shoppingChanges(path, before, after) {
  const previous = new Map(before.map((product) => [product.catalogId, product]));
  const first = Math.max(Date.now(), ...before.map(({ position }) => position ?? 0)) + 1;
  const changes = [];
  for (const [index, product] of after.entries()) {
    const key = product.catalogId;
    const old = previous.get(key);
    previous.delete(key);
    const { name, category, quantity, checked } = product;
    const patch = old ? differences(old, { name, category, quantity, checked }) : itemData(product, first + index);
    if (Object.keys(patch).length) changes.push(write(path + '/items/' + key, old ? 'update' : 'set', patch));
  }
  for (const key of previous.keys()) changes.push(write(path + '/items/' + key, 'delete'));
  return changes;
}

export function applyWrites(records, path, changes) {
  const values = new Map(records.map((row) => [row.id, row]));
  for (const { path: location, action, data } of changes) {
    if (!location.startsWith(path + '/')) continue;
    const key = location.slice(path.length + 1);
    if (key.includes('/')) continue;
    if (action === 'delete') values.delete(key);
    else if (action === 'set' || values.has(key)) values.set(key, { ...values.get(key), ...data, id: key });
  }
  return [...values.values()];
}
