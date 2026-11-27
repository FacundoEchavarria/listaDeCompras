export const familyPath = 'families/home';
export const id = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join('');
export const copy = (data) => JSON.parse(JSON.stringify(data));
export const write = (path, action, data) => ({ path, action, ...(data && { data }) });
export const check = (path, fields) => ({ path, fields });
export const bumpRevision = (path) => write(path, 'update', { revision: { $increment: 1 } });
export const byPosition = (a, b) => a.position - b.position || a.id.localeCompare(b.id);

export function itemData(product, position, restoring = false) {
  return {
    catalogId: product.catalogId,
    creation: id(),
    category: product.category,
    name: product.name,
    quantity: product.quantity,
    checked: restoring && Boolean(product.checked),
    note: product.note ?? '',
    unavailable: restoring && Boolean(product.unavailable),
    position,
    ...(restoring && { restoredFrom: product.id }),
  };
}

export function itemView({ creation, catalogId, name, category, quantity, checked, position, note = '', unavailable = false }) {
  return { id: creation, catalogId, name, category, quantity, checked, position, note, unavailable };
}

export function visibleItems(records) {
  return records.filter(({ removed }) => !removed).sort(byPosition).map(itemView);
}

function differences(before, after) {
  return Object.fromEntries(Object.entries(after).filter(([field, value]) => JSON.stringify(before[field]) !== JSON.stringify(value)));
}

export function recordChanges(path, before, after, manualOrder = false) {
  const reordered = manualOrder && before.some(({ id }, index) => id !== after[index]?.id);
  const previous = new Map(before.map((record, index) => [record.id, { ...record, position: record.position ?? index }]));
  const latest = Math.max(Date.now(), ...[...previous.values()].map((record) => record.position)) + 1;
  const changes = [];
  for (const [index, record] of after.entries()) {
    const { id: key, ...data } = record;
    const old = previous.get(key);
    data.position = reordered ? index : old?.position ?? latest + index;
    previous.delete(key);
    const patch = old ? differences(old, data) : data;
    if (reordered) patch.position = index;
    if (Object.keys(patch).length) changes.push(write(path + '/' + key, old ? 'update' : 'set', patch));
  }
  for (const key of previous.keys()) changes.push(write(path + '/' + key, 'delete'));
  return changes;
}

export function templateChanges(path, before, after) {
  const previous = new Map(before.map((template) => [path + '/' + template.id, template]));
  const next = after.map((template) => previous.get(path + '/' + template.id)?.removed
    ? { ...template, removed: false }
    : template);
  return recordChanges(path, before, next).flatMap((change) => {
    const original = previous.get(change.path);
    if (change.action === 'delete') {
      if (original.removed) return [];
      change = write(change.path, 'update', { removed: true });
    }
    if (change.action === 'set') {
      change.data.revision = id();
      delete change.data.previousRevision;
    }
    if (change.action === 'update') {
      change.data.previousRevision = original.revision ?? '';
      change.data.revision = id();
    }
    return [change];
  });
}

export function shoppingChanges(path, before, after) {
  const previous = new Map(before.map((product) => [product.catalogId, product]));
  const first = Math.max(Date.now(), ...before.map(({ position }) => position ?? 0)) + 1;
  const changes = [];
  for (const [index, product] of after.entries()) {
    const key = product.catalogId;
    const old = previous.get(key);
    previous.delete(key);
    const { name, category, quantity, checked, note = '', unavailable = false } = product;
    const patch = old
      ? differences({ note: '', ...old }, { name, category, quantity, note })
      : product.restoring
        ? itemData(product, product.position, true)
        : itemData(product, first + index);
    // Updating both flags together keeps the states exclusive when two people mark the same item.
    if (old && (old.checked !== checked || Boolean(old.unavailable) !== unavailable)) {
      Object.assign(patch, { checked, unavailable });
    }
    if (Object.keys(patch).length) {
      if (old) patch.creation = old.id;
      changes.push(write(path + '/items/' + key, old ? 'update' : 'set', patch));
    }
  }
  for (const [key, product] of previous) {
    changes.push(write(path + '/items/' + key, 'update', { removed: true, creation: product.id }));
  }
  return changes;
}

export function applyWrites(records, path, changes) {
  const values = new Map(records.map((row) => [row.id, row]));
  for (const { path: location, action, data } of changes) {
    if (!location.startsWith(path + '/')) continue;
    const key = location.slice(path.length + 1);
    if (key.includes('/')) continue;
    const current = values.get(key);
    if (action === 'delete') values.delete(key);
    else if (action === 'set') {
      if (data.restoredFrom && current?.creation !== data.restoredFrom && current?.creation !== data.creation) continue;
      if (!data.creation || !current || current.removed || current.creation === data.creation) {
        values.set(key, { ...data, id: key });
      }
    } else if (current && (!data.creation || (data.creation === current.creation && !current.removed))
      && (!('previousRevision' in data) || data.previousRevision === (current.revision ?? ''))) {
      values.set(key, { ...current, ...data, id: key });
    }
  }
  return [...values.values()];
}
