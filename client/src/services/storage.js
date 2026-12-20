import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage, isFirebaseConfigured } from './firebase.js';

export async function uploadAsset(file, path) {
  if (!isFirebaseConfigured || !storage) throw new Error('Firebase Storage is not configured.');
  const storageRef = ref(storage, path);
  const snap = await uploadBytes(storageRef, file, { contentType: file.type || undefined });
  const url = await getDownloadURL(snap.ref);
  return { url, path: snap.ref.fullPath };
}

export function productImagePath(fileName) {
  const safe = String(fileName || 'image').replace(/[^a-zA-Z0-9._-]/g, '-').toLowerCase();
  return `products/${Date.now()}-${safe}`;
}
