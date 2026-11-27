import test from 'node:test';
import assert from 'node:assert/strict';
import { applyWrites, itemView, recordChanges, shoppingChanges, templateChanges, visibleItems, write } from '../dist/family-core.js';
import { itemStatus, nextPurchaseProducts, purchaseCounts } from '../dist/shopping.js';
import { Family } from '../dist/family.js';

test('patches only the changed fields and assigns a shared category order', () => {
  const old = [{ id: 'a', label: 'A', color: 'green', position: 0 }, { id: 'b', label: 'B', color: 'blue', position: 1 }];
  const reordered = [{ ...old[1], label: 'Nuevo' }, old[0]];
  assert.deepEqual(recordChanges('categories', old, reordered, true), [
    write('categories/b', 'update', { label: 'Nuevo', position: 0 }),
    write('categories/a', 'update', { position: 1 }),
  ]);
});

test('uses the catalog ID as the shopping document and never overwrites purchase fields on edit', () => {
  const original = { id: 'item', catalogId: 'm', name: 'Manzanas', quantity: '1 kg', category: 'verduleria', checked: false, position: 0 };
  const [insert] = shoppingChanges('list', [], [original]);
  assert.equal(insert.path, 'list/items/m');
  assert.equal(insert.action, 'set');
  assert.equal(itemView(insert.data).catalogId, 'm');
  assert.deepEqual(shoppingChanges('list', [original], [{ ...original, checked: true }]), [
    write('list/items/m', 'update', { checked: true, unavailable: false, creation: 'item' }),
  ]);
  assert.deepEqual(shoppingChanges('list', [original], [{ ...original, unavailable: true }]), [
    write('list/items/m', 'update', { checked: false, unavailable: true, creation: 'item' }),
  ]);
  assert.deepEqual(shoppingChanges('list', [original], [{ ...original, note: 'Sin lactosa' }]), [
    write('list/items/m', 'update', { note: 'Sin lactosa', creation: 'item' }),
  ]);
});

test('ignores a stale removal and restores a removed row with a fresh generation and the same status', () => {
  const [insert] = shoppingChanges('list', [], [{ catalogId: 'm', name: 'Manzanas', category: 'frutas', quantity: '1' }]);
  const snapshot = [{ id: 'm', ...insert.data, unavailable: true, note: 'Maduras' }];
  const [row] = visibleItems(snapshot);
  const removal = shoppingChanges('list', [row], []);
  const removed = applyWrites(snapshot, 'list/items', removal);
  assert.deepEqual(visibleItems(removed), []);
  const restoration = shoppingChanges('list', [], [{ ...row, restoring: true }]);
  const restored = applyWrites(removed, 'list/items', restoration);
  assert.notEqual(restored[0].creation, snapshot[0].creation);
  assert.deepEqual(visibleItems(restored), [{ ...row, id: restored[0].creation }]);
  assert.deepEqual(applyWrites(restored, 'list/items', removal), restored);
});

test('assigns an edit token tied to the exact previous template revision', () => {
  const legacy = [{ id: 'usual', name: 'La semanal', position: 0, items: [{ catalogId: 'a', quantity: '2' }] }];
  assert.deepEqual(templateChanges('templates', legacy, legacy), []);
  const [first] = templateChanges('templates', legacy, [{ ...legacy[0], name: 'Los martes' }]);
  assert.match(first.data.revision, /^[a-f0-9]{32}$/);
  assert.equal(first.data.previousRevision, '');
  const preview = applyWrites(legacy, 'templates', [first]);
  const [second] = templateChanges('templates', preview, [{ ...preview[0], name: 'Los jueves' }]);
  assert.equal(second.data.previousRevision, first.data.revision);
  const concurrent = [{ ...legacy[0], name: 'Los domingos', revision: 'a'.repeat(32) }];
  assert.deepEqual(applyWrites(concurrent, 'templates', [first, second]), concurrent);
  const [remove] = templateChanges('templates', preview, []);
  assert.equal(remove.action, 'update');
  assert.equal(remove.data.removed, true);
  assert.deepEqual(applyWrites(concurrent, 'templates', [remove]), concurrent);
  const removed = applyWrites(preview, 'templates', [remove]);
  const [restore] = templateChanges('templates', removed, preview);
  assert.equal(restore.data.removed, false);
  assert.equal(restore.data.previousRevision, remove.data.revision);
});

test('keeps old purchase states and carries notes only when starting from unavailable items', () => {
  const items = [
    { id: '1', name: 'Pan', quantity: '1', checked: true },
    { id: '2', name: 'Leche', quantity: '1 litro', checked: false, unavailable: true, note: 'Sin lactosa' },
    { id: '3', name: 'Peras', quantity: '2', checked: false, note: 'Maduras' },
  ];
  assert.deepEqual(purchaseCounts(items), { pending: 1, checked: 1, unavailable: 1 });
  const repeat = nextPurchaseProducts(items);
  assert.equal(repeat.length, 3);
  assert.ok(repeat.every((item) => itemStatus(item) === 'pending' && item.note === ''));
  assert.deepEqual(nextPurchaseProducts(items, true), [{
    id: '2', name: 'Leche', quantity: '1 litro', checked: false, unavailable: false, note: 'Sin lactosa',
  }]);
  assert.equal(items[1].unavailable, true);
});

test('merges optimistic patches without walking into subsequent lists or reviving removed records', () => {
  const changes = [
    write('list/items/a', 'update', { checked: true }),
    write('list/items/b', 'delete'),
    write('list/items/b', 'update', { checked: true }),
    write('other/items/c', 'set', { checked: false }),
  ];
  assert.deepEqual(applyWrites([{ id: 'a', quantity: '2 kg' }, { id: 'b' }], 'list/items', changes), [
    { id: 'a', quantity: '2 kg', checked: true },
  ]);
});

test('retries opening Familia after initialization fails', async () => {
  const family = new Family(() => {});
  let attempts = 0;
  family.driver = {
    async init(onAccount) {
      if (++attempts === 1) throw new Error('unavailable');
      onAccount(null);
      return { webUrl: 'https://mi-compra.example' };
    },
  };
  await family.initialize();
  assert.equal(family.needsReconnect, true);
  assert.equal(family.phase, 'error');

  await family.reconnect();
  assert.equal(attempts, 2);
  assert.equal(family.needsReconnect, false);
  assert.equal(family.phase, 'signed-out');
});

test('invalidates a failed subscription and reconnects without dropping local pending writes', () => {
  const family = new Family(() => {});
  const listeners = new Map();
  family.driver = {
    async get() { return null; },
    watch(path, many, next, fail) {
      const listener = { next, fail, stopped: false };
      listeners.set(path, listener);
      return () => { listener.stopped = true; };
    },
  };
  const group = 'families/home';
  const email = 'familia@example.com';
  const membership = `${group}/members/${email}`;
  const space = `${group}/spaces/shared`;
  const list = 'active';
  const catalog = `${space}/catalog`;
  const snapshot = (path, data) => listeners.get(path).next({ cached: false, pending: false, data });
  const showList = () => {
    snapshot(membership, { email });
    snapshot(group, { ready: true, active: list, space: 'shared' });
    snapshot(`${space}/lists`, [{ id: list, status: 'open', revision: 0 }]);
    snapshot(`${space}/categories`, [{ id: 'otros', label: 'Otros', position: 0 }]);
    for (const path of [catalog, `${space}/templates`, `${space}/lists/${list}/items`]) snapshot(path, []);
  };

  family.initialized = true;
  family.accountChanged({ uid: 'family', email, verified: true });
  showList();
  assert.ok(family.view({}));
  family.pending.set('local-write', []);
  const stale = listeners.get(catalog);
  stale.fail(new Error('unavailable'));
  assert.equal(stale.stopped, true);
  assert.equal(family.view({}), null);
  assert.equal(family.needsReconnect, true);

  family.reconnect();
  showList();
  stale.fail(new Error('unavailable'));
  assert.ok(family.view({}));
  assert.equal(family.needsReconnect, false);
  assert.equal(family.pendingChanges, true);
});

test('loads only the requested page of receipts and waits for empty cached details', () => {
  const family = new Family(() => {});
  const space = 'families/home/spaces/shared';
  const receipts = Array.from({ length: 14 }, (_, index) => ({
    id: String(index + 10), status: 'completed', completedAt: '2026-11-' + (index + 10),
  }));
  const snapshot = (path, data, cached = false) => family.snapshots.set(path, { data, cached, pending: false });
  family.phase = 'ready';
  family.space = space;
  family.group = { active: 'active' };
  family.driver = { watch() { return () => {}; } };
  snapshot(space + '/lists', [{ id: 'active', status: 'open' }, ...receipts]);
  snapshot(space + '/lists/active/items', []);
  snapshot(space + '/categories', [{ id: 'otros', position: 0 }]);
  snapshot(space + '/catalog', []);
  snapshot(space + '/templates', []);
  family.showPurchases(true);
  assert.equal(family.watches.size, 13);
  snapshot(space + '/lists/23/items', [], true);
  assert.deepEqual(family.view({}).history, []);
  snapshot(space + '/lists/23/items', []);
  assert.equal(family.view({}).history[0].id, '23');
  family.showMorePurchases();
  assert.equal(family.watches.size, 15);
});

test('keeps the sign-in flow available after signing out with a cache cleanup error', async () => {
  const family = new Family(() => {});
  let signedIn = false;
  family.initialized = true;
  family.account = { uid: 'family' };
  family.driver = {
    async signOut() { throw new Error('cache'); },
    async signIn() { signedIn = true; },
  };

  await family.signOut();
  assert.equal(family.account, null);
  assert.equal(family.phase, 'signed-out');
  assert.equal(family.closing, false);
  assert.equal(family.needsReconnect, false);
  assert.match(family.message, /borrar la copia/);
  await family.signIn();
  assert.equal(signedIn, true);
});
