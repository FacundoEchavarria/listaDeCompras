import test from 'node:test';
import assert from 'node:assert/strict';
import { recoverSavedData, templateItems } from '../dist/saved-data.js';

const categories = [{ id: 'otros', label: 'Otros', icon: 'other', color: 'gray' }];
const oldItem = { id: 'pan', name: 'Pan', quantity: '1', category: 'otros', checked: true };

test('preserves the original fields of legacy receipts while making active rows usable', () => {
  const history = [{ date: '2026-11-14T19:00:00Z', products: [oldItem] }];
  const result = recoverSavedData({ history, products: [oldItem] }, categories);
  assert.equal(result.damaged, false);
  assert.deepEqual(result.state.history, history);
  assert.deepEqual(result.state.products, [{ ...oldItem, catalogId: oldItem.id }]);
  assert.equal(result.state.catalog, undefined);
});

test('keeps valid records if parts of storage are unreadable', () => {
  const result = recoverSavedData({
    history: [null, { date: 'yesterday', products: [] }],
    products: [null, oldItem, { ...oldItem, id: 'leche', note: null, checked: true, unavailable: true }],
    templates: [{ id: 'usual', name: 'Todos los martes', items: [null, { catalogId: 'pan', quantity: '2' }] }],
    completedAt: 'incorrect',
    categories: [],
    order: { list: 'ascending', catalog: 'desc' },
  }, categories);
  assert.equal(result.damaged, true);
  assert.deepEqual(result.state.categories, categories);
  assert.deepEqual(result.state.history, []);
  assert.equal(result.state.completedAt, null);
  assert.deepEqual(result.state.order, { list: 'original', catalog: 'desc' });
  assert.deepEqual(result.state.templates[0].items, [{ catalogId: 'pan', quantity: '2' }]);
  assert.deepEqual(result.state.products[1], { ...oldItem, id: 'leche', catalogId: 'leche', note: '', unavailable: false });
});

test('only exposes valid, unique entries from a shared template', () => {
  assert.deepEqual(templateItems([null, { catalogId: 'pan', quantity: '1' }, 4,
    { catalogId: '', quantity: '' }, { catalogId: 'leche', quantity: null },
    { catalogId: 'pan', quantity: '3' }]), [{ catalogId: 'pan', quantity: '3' }]);
});
