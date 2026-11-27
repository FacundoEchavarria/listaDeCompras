import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithRedirect, getRedirectResult, signOut } from 'firebase/auth';
import {
  initializeFirestore, persistentLocalCache, persistentSingleTabManager, doc, collection,
  onSnapshot, getDocFromServer, getDocsFromServer, writeBatch,
  runTransaction, serverTimestamp, increment, terminate, clearIndexedDbPersistence,
} from 'firebase/firestore';

function decoded(value) {
  if (value?.toDate instanceof Function) return value.toDate().toISOString();
  if (Array.isArray(value)) return value.map(decoded);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, decoded(item)]));
  return value;
}

function encoded(value) {
  if (value?.$now === true) return serverTimestamp();
  if (typeof value?.$increment === 'number') return increment(value.$increment);
  return value;
}

function result(snapshot, many) {
  const read = (item) => item.exists() ? { ...decoded(item.data()), id: item.id } : null;
  return {
    data: many ? snapshot.docs.map(read) : read(snapshot),
    cached: snapshot.metadata.fromCache,
    pending: snapshot.metadata.hasPendingWrites,
  };
}

export function createWebDriver(config) {
  const app = initializeApp(config);
  const auth = getAuth(app);
  const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentSingleTabManager({ forceOwnership: false }) }) });
  let retired = false;
  const location = (path, many) => many ? collection(db, path) : doc(db, path);

  function write(writer, changes) {
    for (const { path, action, data } of changes) {
      const ref = doc(db, path);
      if (action === 'delete') writer.delete(ref);
      else writer[action](ref, Object.fromEntries(Object.entries(data).map(([field, value]) => [field, encoded(value)])));
    }
  }

  return {
    async init(onAccount, onError) {
      onAuthStateChanged(auth, (user) => onAccount(user && { uid: user.uid, email: user.email, verified: user.emailVerified }), onError);
      getRedirectResult(auth).catch(onError);
      return { webUrl: 'https://' + config.authDomain };
    },
    signIn() { return signInWithRedirect(auth, new GoogleAuthProvider()); },
    async signOut() {
      retired = true;
      await signOut(auth);
      await terminate(db);
      await clearIndexedDbPersistence(db);
      window.location.reload();
    },
    watch(path, many, next, fail) {
      if (retired) return () => {};
      return onSnapshot(location(path, many), { includeMetadataChanges: true }, (snapshot) => next(result(snapshot, many)), fail);
    },
    async get(path, many = false) {
      const snapshot = await (many ? getDocsFromServer(location(path, true)) : getDocFromServer(location(path, false)));
      return result(snapshot, many).data;
    },
    async commit(changes, checks = []) {
      if (!checks.length) {
        const batch = writeBatch(db);
        write(batch, changes);
        await batch.commit();
        return;
      }
      await runTransaction(db, async (transaction) => {
        for (const { path, fields } of checks) {
          const snapshot = await transaction.get(doc(db, path));
          const data = snapshot.exists() ? decoded(snapshot.data()) : null;
          if (fields === null ? data !== null : !data || Object.entries(fields).some(([key, value]) => data[key] !== value)) {
            throw new Error('conflict');
          }
        }
        write(transaction, changes);
      });
    },
  };
}
