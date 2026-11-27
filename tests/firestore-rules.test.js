import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import {
  collection, disableNetwork, doc, enableNetwork, getDocFromServer, getDocsFromServer, increment,
  onSnapshot, runTransaction, serverTimestamp, setDoc, writeBatch,
} from 'firebase/firestore';
import { Family } from '../dist/family.js';
import { nextPurchaseProducts, setItemStatus } from '../dist/shopping.js';

const group = 'families/home';
const ownerEmail = 'facu@example.com';
const memberEmail = 'mama@example.com';
let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-mi-compra',
    firestore: { rules: await readFile('firestore.rules', 'utf8') },
  });
  await env.clearFirestore();
});
after(async () => { await env?.cleanup(); });

function account(uid, email, verified = true) {
  return env.authenticatedContext(uid, {
    email, email_verified: verified, firebase: { sign_in_provider: 'google.com' },
  }).firestore();
}

function unpack(snapshot, many) {
  const read = (entry) => entry.exists() ? Object.fromEntries([
    ...Object.entries(entry.data()).map(([key, value]) => [key, value?.toDate ? value.toDate().toISOString() : value]),
    ['id', entry.id],
  ]) : null;
  return { data: many ? snapshot.docs.map(read) : read(snapshot), cached: snapshot.metadata.fromCache, pending: snapshot.metadata.hasPendingWrites };
}

function realDriver(db) {
  const encode = (value) => value?.$increment ? increment(value.$increment) : value?.$now ? serverTimestamp() : value;
  const apply = (writer, changes) => {
    for (const { action, path, data } of changes) {
      const ref = doc(db, path);
      if (action === 'delete') writer.delete(ref);
      else writer[action](ref, Object.fromEntries(Object.entries(data).map(([key, value]) => [key, encode(value)])));
    }
  };
  return {
    watch(path, many, next, fail) {
      return onSnapshot(many ? collection(db, path) : doc(db, path), { includeMetadataChanges: true },
        (snapshot) => next(unpack(snapshot, many)), fail);
    },
    async get(path, many) {
      return unpack(await (many ? getDocsFromServer(collection(db, path)) : getDocFromServer(doc(db, path))), many).data;
    },
    async commit(changes, checks = []) {
      if (!checks.length) {
        const batch = writeBatch(db);
        apply(batch, changes);
        return batch.commit();
      }
      return runTransaction(db, async (tx) => {
        for (const { path, fields } of checks) {
          const current = await tx.get(doc(db, path));
          if (fields === null ? current.exists()
            : !current.exists() || Object.entries(fields).some(([key, value]) => current.get(key) !== value)) {
            throw new Error('conflict');
          }
        }
        apply(tx, changes);
      });
    },
  };
}

async function until(condition) {
  for (let step = 0; step < 150; step++) {
    if (condition()) return;
    await new Promise((resolve) => setTimeout(resolve, 60));
  }
  throw new Error('No llegó la actualización esperada');
}

test('authorized Google members share data, preserve edits and cannot alter a closed purchase', { timeout: 55000 }, async () => {
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, 'setup/family'), { owner: ownerEmail });
    await setDoc(doc(db, group + '/members/' + ownerEmail), { email: ownerEmail });
  });

  const adminDb = account('admin', ownerEmail);
  const parentDb = account('parent', memberEmail.toUpperCase());
  const outsider = account('outsider', 'out@example.com');
  const unverified = account('unverified', memberEmail, false);
  const unauthenticated = env.unauthenticatedContext().firestore();
  const admin = new Family(() => {});
  const parent = new Family(() => {});
  admin.driver = realDriver(adminDb);
  parent.driver = realDriver(parentDb);
  parent.showPurchases(true);
  const order = { list: 'asc', catalog: 'original' };
  const category = { id: 'verduleria', label: 'Frutas y verduras', color: 'green', icon: 'leaf' };
  const apple = { id: 'apple', name: 'Manzanas', category: category.id, quantity: '1 kg' };
  const pear = { id: 'pear', name: 'Peras', category: category.id, quantity: '2 kg' };
  const orange = { id: 'orange', name: 'Naranjas', category: category.id, quantity: '3 kg' };
  const personal = {
    categories: [category], catalog: [apple, pear, orange],
    products: [{ ...apple, id: 'old-list-item', catalogId: apple.id, checked: true }],
    templates: [{ id: 'usual', name: 'Fin de semana', items: [{ catalogId: apple.id, quantity: '5 kg' }] }],
    history: [{ date: '2026-11-01', products: [] }],
  };
  const before = JSON.stringify(personal);

  try {
    admin.accountChanged({ uid: 'admin', email: ownerEmail, verified: true });
    await until(() => admin.owner && admin.phase === 'waiting');
    await assertFails(getDocFromServer(doc(outsider, group)));
    await assertFails(setDoc(doc(outsider, group + '/members/out@example.com'), { email: 'out@example.com' }));
    await admin.invite(memberEmail);
    parent.accountChanged({ uid: 'parent', email: memberEmail.toUpperCase(), verified: true });
    await until(() => parent.phase === 'waiting');
    await assertFails(getDocFromServer(doc(unverified, group)));
    await assertFails(getDocFromServer(doc(unauthenticated, group)));
    await assertFails(setDoc(doc(parentDb, group + '/members/out@example.com'), { email: 'out@example.com' }));

    const actualCommit = admin.driver.commit;
    let interrupted = false;
    admin.driver.commit = (writes, checks) => {
      if (!interrupted && writes.some(({ path }) => path.includes('/templates/'))) {
        interrupted = true;
        throw new Error('interrupted');
      }
      return actualCommit(writes, checks);
    };
    await assert.rejects(admin.importPersonal(personal), /interrupted/);
    const staged = await admin.driver.get(group);
    assert.equal(staged.ready, false);
    await assertFails(getDocFromServer(doc(parentDb, group + '/spaces/' + staged.space + '/catalog/apple')));
    admin.driver.commit = actualCommit;
    await admin.importPersonal(personal);
    const first = await admin.driver.get(group);
    assert.notEqual(first.space, staged.space);
    assert.equal(first.ready, true);
    await assertFails(getDocFromServer(doc(outsider, group + '/spaces/' + first.space + '/catalog/apple')));
    await assertFails(setDoc(doc(parentDb, group + '/spaces/' + first.space + '/catalog/invalid'), { position: 0 }));

    await until(() => admin.view(order)?.products.length === 1 && parent.view(order)?.products.length === 1);
    assert.equal(JSON.stringify(personal), before);
    assert.equal(parent.view(order).history.length, 0);
    assert.equal(parent.view(order).products[0].checked, false);
    assert.equal(parent.view(order).templates[0].items[0].quantity, '5 kg');

    const adminList = admin.view(order);
    const parentList = parent.view(order);
    setItemStatus(adminList.products[0], 'checked');
    parentList.products[0].quantity = '4 kg';
    parentList.products[0].note = 'Medianas';
    admin.save(adminList);
    parent.save(parentList);
    await until(() => {
      const item = parent.view(order)?.products[0];
      return item?.checked && item.quantity === '4 kg' && item.note === 'Medianas' && !parent.pendingChanges && !admin.pendingChanges;
    });

    for (const client of [admin, parent]) {
      const view = client.view(order);
      view.products.push({ ...pear, catalogId: pear.id, checked: false });
      client.save(view);
    }
    await until(() => !admin.pendingChanges && !parent.pendingChanges && parent.view(order)?.products.length === 2);
    assert.equal(admin.view(order).products.filter(({ catalogId }) => catalogId === pear.id).length, 1);
    const missing = parent.view(order);
    const missingPear = missing.products.find(({ catalogId }) => catalogId === pear.id);
    setItemStatus(missingPear, 'unavailable');
    missingPear.note = 'Pueden ser manzanas';
    parent.save(missing);
    await until(() => admin.view(order)?.products.find(({ catalogId }) => catalogId === pear.id)?.unavailable
      && !parent.pendingChanges);

    const removePear = parent.view(order);
    const retainedPear = removePear.products.find(({ catalogId }) => catalogId === pear.id);
    removePear.products = removePear.products.filter(({ catalogId }) => catalogId !== pear.id);
    parent.save(removePear);
    await until(() => admin.view(order)?.products.length === 1 && !parent.pendingChanges);
    const undoPear = parent.view(order);
    undoPear.products.push({ ...retainedPear, restoring: true });
    parent.save(undoPear);
    await until(() => admin.view(order)?.products.length === 2 && !parent.pendingChanges);
    const restoredPear = admin.view(order).products.find(({ catalogId }) => catalogId === pear.id);
    assert.notEqual(restoredPear.id, retainedPear.id);
    assert.deepEqual({ ...restoredPear, id: retainedPear.id }, retainedPear);

    await disableNetwork(parentDb);
    const offline = parent.view(order);
    offline.products.push({ ...orange, catalogId: orange.id, checked: false });
    parent.save(offline);
    assert.equal(parent.view(order).products.length, 3);
    assert.equal(parent.pendingChanges, true);
    assert.equal(admin.view(order).products.length, 2);
    await enableNetwork(parentDb);
    await until(() => admin.view(order)?.products.length === 3 && !parent.pendingChanges);

    await disableNetwork(parentDb);
    const editOrange = parent.view(order);
    editOrange.products.find(({ catalogId }) => catalogId === orange.id).note = 'Nota de la fila anterior';
    parent.save(editOrange);
    const removeOrangeOffline = parent.view(order);
    removeOrangeOffline.products = removeOrangeOffline.products.filter(({ catalogId }) => catalogId !== orange.id);
    parent.save(removeOrangeOffline);
    const replaceOrange = admin.view(order);
    const previousOrange = replaceOrange.products.find(({ catalogId }) => catalogId === orange.id);
    replaceOrange.products = replaceOrange.products.filter(({ catalogId }) => catalogId !== orange.id);
    admin.save(replaceOrange);
    await until(() => admin.view(order)?.products.length === 2 && !admin.pendingChanges);
    const addOrange = admin.view(order);
    addOrange.products.push({ ...orange, catalogId: orange.id, checked: false, note: 'Nota nueva' });
    admin.save(addOrange);
    await until(() => admin.view(order)?.products.length === 3 && !admin.pendingChanges);
    await enableNetwork(parentDb);
    await until(() => parent.view(order)?.products.length === 3 && !parent.pendingChanges);
    const replacement = parent.view(order).products.find(({ catalogId }) => catalogId === orange.id);
    assert.notEqual(replacement.id, previousOrange.id);
    assert.equal(replacement.note, 'Nota nueva');

    const usualPath = group + '/spaces/' + first.space + '/templates/usual';
    const usualAdmin = admin.view(order);
    usualAdmin.templates[0].name = 'Los martes';
    admin.save(usualAdmin);
    await until(() => parent.view(order)?.templates[0].revision && !admin.pendingChanges);
    const oldEdit = writeBatch(parentDb);
    oldEdit.update(doc(parentDb, usualPath), {
      name: 'Nombre de una revisión anterior', revision: 'b'.repeat(32), previousRevision: '',
    });
    await assertFails(oldEdit.commit());
    const laterOfflineEdit = writeBatch(parentDb);
    laterOfflineEdit.update(doc(parentDb, usualPath), {
      name: 'Nombre editado dos veces sin conexión', revision: 'c'.repeat(32), previousRevision: 'b'.repeat(32),
    });
    await assertFails(laterOfflineEdit.commit());
    assert.equal((await getDocFromServer(doc(adminDb, usualPath))).data().name, 'Los martes');

    const removeUsual = parent.view(order);
    const retainedUsual = removeUsual.templates.pop();
    parent.save(removeUsual);
    await until(() => admin.view(order)?.templates.length === 0 && !parent.pendingChanges);
    const undoUsual = parent.view(order);
    undoUsual.templates.push(retainedUsual);
    parent.save(undoUsual);
    await until(() => admin.view(order)?.templates[0]?.name === 'Los martes' && !parent.pendingChanges);

    const revision = admin.version;
    const newer = parent.view(order);
    newer.products.find(({ catalogId }) => catalogId === 'orange').quantity = '6 kg';
    parent.save(newer);
    await until(() => admin.version?.revision !== revision.revision && !parent.pendingChanges);
    await assert.rejects(admin.purchase('finish', revision), /conflict/);
    await disableNetwork(parentDb);
    const pendingBeforeClose = parent.view(order);
    const pendingPear = pendingBeforeClose.products.find(({ catalogId }) => catalogId === 'pear');
    setItemStatus(pendingPear, 'checked');
    pendingPear.note = 'Edición tardía';
    parent.save(pendingBeforeClose);
    await admin.purchase('finish', admin.version);
    await enableNetwork(parentDb);
    await until(() => parent.view(order)?.history.length === 1);
    const frozenPear = parent.view(order).history[0].products.find(({ catalogId }) => catalogId === 'pear');
    assert.equal(frozenPear.checked, false);
    assert.equal(frozenPear.unavailable, true);
    assert.equal(frozenPear.note, 'Pueden ser manzanas');
    const oldList = group + '/spaces/' + first.space + '/lists/' + first.active;
    const stale = writeBatch(parentDb);
    stale.update(doc(parentDb, oldList + '/items/apple'), { checked: false });
    stale.update(doc(parentDb, oldList), { revision: increment(1) });
    await assertFails(stale.commit());
    assert.equal((await getDocFromServer(doc(adminDb, oldList + '/items/apple'))).data().checked, true);

    await admin.purchase('reuse', admin.version, nextPurchaseProducts(admin.view(order).products, true));
    await until(() => parent.version?.active !== first.active && parent.view(order)?.completedAt === null);
    assert.deepEqual(parent.view(order).products.map(({ name, note, checked, unavailable }) =>
      ({ name, note, checked, unavailable })), [
      { name: 'Peras', note: 'Pueden ser manzanas', checked: false, unavailable: false },
    ]);
    assert.equal(parent.view(order).history.length, 1);

    const current = parent.version.active;
    const usual = parent.view(order).templates[0];
    await parent.purchase('replace', parent.version,
      usual.items.map(({ catalogId, quantity }) => ({ ...apple, catalogId, quantity })));
    await until(() => admin.version?.active !== current && admin.view(order)?.products.length === 1);
    assert.equal(admin.view(order).products[0].quantity, '5 kg');
    assert.equal(parent.view(order).history.length, 1);

    await admin.revoke(memberEmail);
    await until(() => parent.phase === 'denied');
    assert.equal(parent.view(order), null);
    await assertFails(getDocFromServer(doc(parentDb, group)));
    await assertSucceeds(getDocFromServer(doc(adminDb, group)));
  } finally {
    admin.stop();
    parent.stop();
  }
});
