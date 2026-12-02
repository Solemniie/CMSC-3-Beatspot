/* Stores songs the visitor imports, inside THEIR browser (IndexedDB).
   The files never leave the device, so they work offline and you never host
   anyone's copyrighted music. */

let databasePromise;

function openDatabase() {
  databasePromise ||= new Promise((resolve, reject) => {
    const request = indexedDB.open('beatspot', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('songs', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return databasePromise;
}

async function run(mode, action) {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction('songs', mode);
    const request = action(transaction.objectStore('songs'));
    transaction.oncomplete = () => resolve(request && request.result);
    transaction.onerror = () => reject(transaction.error);
  });
}

export const Uploads = {
  all: () => run('readonly', (songs) => songs.getAll()),
  save: (song) => run('readwrite', (songs) => songs.put(song)),
  remove: (id) => run('readwrite', (songs) => songs.delete(id))
};
