/**
 * services/uploads.service.js
 * Upload image files and return stored relative path.
 */
import { BASE_URL } from './http.js';

const CANDIDATE_ENDPOINTS = [
  '/api/uploads/image',
  '/api/upload/image',
  '/api/uploads',
  '/api/upload',
];

function getAuthHeader() {
  const token = localStorage.getItem('pharma_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function pickPath(payload) {
  const candidates = [
    payload?.relativePath,
    payload?.relative_path,
    payload?.path,
    payload?.url,
    payload?.imageUrl,
    payload?.image_url,
    payload?.filePath,
    payload?.file_path,
  ].filter(Boolean);
  if (!candidates.length) return '';
  const value = String(candidates[0]);
  try {
    const u = new URL(value, BASE_URL);
    if (u.origin === new URL(BASE_URL).origin) return u.pathname;
  } catch {
    // keep as-is for already-relative values
  }
  return value;
}

const UploadsService = {
  async uploadImage(file, { folder = 'general' } = {}) {
    if (!file) throw new Error('No file selected.');

    const body = new FormData();
    body.append('file', file);
    body.append('folder', folder);

    let lastError = null;

    for (const endpoint of CANDIDATE_ENDPOINTS) {
      try {
        const res = await fetch(`${BASE_URL}${endpoint}`, {
          method: 'POST',
          headers: { ...getAuthHeader() },
          body,
        });

        if (!res.ok) {
          const text = await res.text();
          throw new Error(text || `Upload failed (${res.status})`);
        }

        const json = await res.json().catch(() => ({}));
        const payload = json?.data ?? json;
        const relativePath = pickPath(payload);
        if (!relativePath) throw new Error('Upload succeeded but no file path returned.');

        return {
          relativePath,
          raw: payload,
        };
      } catch (err) {
        lastError = err;
      }
    }

    throw lastError || new Error('Image upload failed.');
  },

  async deleteImage(relativePath) {
    const path = String(relativePath || '').trim();
    if (!path) return { deleted: false, relativePath: '' };

    const endpoint = '/api/uploads/image';
    const res = await fetch(`${BASE_URL}${endpoint}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader(),
      },
      body: JSON.stringify({ relativePath: path }),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || `Delete failed (${res.status})`);
    }

    const json = await res.json().catch(() => ({}));
    const payload = json?.data ?? json ?? {};
    return {
      deleted: !!payload?.deleted,
      relativePath: payload?.relativePath || path,
      raw: payload,
    };
  },
};

export default UploadsService;
