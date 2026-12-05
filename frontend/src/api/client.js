const BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

// Keys Spring Boot's default error body uses; they are not form-field errors.
const FRAMEWORK_KEYS = new Set(['timestamp', 'status', 'error', 'path', 'trace', 'message']);

export class ApiError extends Error {
  constructor(status, message, fieldErrors = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status; // 0 = network failure
    this.fieldErrors = fieldErrors;
  }
}

export async function request(method, path, body) {
  const hasBody = body !== undefined;
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: hasBody
        ? { 'Content-Type': 'application/json', Accept: 'application/json' }
        : { Accept: 'application/json' },
      body: hasBody ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check that the backend is running on port 8080.');
  }

  const text = await res.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); } catch { data = text; }
  }

  if (!res.ok) {
    const fieldErrors = {};
    if (res.status === 400 && data && typeof data === 'object') {
      for (const [k, v] of Object.entries(data)) {
        if (!FRAMEWORK_KEYS.has(k) && typeof v === 'string') fieldErrors[k] = v;
      }
    }
    const hasFields = Object.keys(fieldErrors).length > 0;
    const message = hasFields
      ? 'Please correct the highlighted fields.'
      : (data && typeof data === 'object' && data.message) ||
        (res.status >= 500 ? 'The server hit an error. Check the backend logs and database connection.' : res.statusText) ||
        `Request failed (${res.status})`;
    throw new ApiError(res.status, message, fieldErrors);
  }
  return data;
}
