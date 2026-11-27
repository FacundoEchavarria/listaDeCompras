import test from 'node:test';
import assert from 'node:assert/strict';
import { applyWrites, itemView, recordChanges, shoppingChanges, write } from '../dist/family-core.js';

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
    write('list/items/m', 'update', { checked: true }),
  ]);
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
