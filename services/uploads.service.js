/**
 * services/uploads.service.js
 * Upload image files and return stored relative path.
 */
import http, { BASE_URL } from './http.js';

const CANDIDATE_ENDPOINTS = [
  '/api/uploads/image',
  '/api/upload/image',
  '/api/uploads',
  '/api/upload',
];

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
        const payload = await http.post(endpoint, body, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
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

    const payload = (await http.delete('/api/uploads/image', {
      data: { relativePath: path },
    })) ?? {};
    return {
      deleted: !!payload?.deleted,
      relativePath: payload?.relativePath || path,
      raw: payload,
    };
  },
};

export default UploadsService;
