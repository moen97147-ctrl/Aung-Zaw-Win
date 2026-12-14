export const MAIN_ADMIN_EMAIL = 'xingtaisolar@gmail.com';

export interface AdminUser {
  uid: string;
  email: string;
  role: 'main_admin';
}

export interface AuthStatusInfo {
  configured: boolean;
  dbConnected: boolean;
  needsSetup: boolean;
  adminEmail: string;
  previewMode?: boolean;
}

// Held strictly in JS memory (never written to localStorage/sessionStorage).
let memoryAuthToken: string | null = null;

export function setMemoryAuthToken(token: string | null): void {
  memoryAuthToken = token && token.trim() ? token.trim() : null;
}

export function getMemoryAuthToken(): string | null {
  return memoryAuthToken;
}

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 500, code = 'API_ERROR') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export class BackendUnavailableError extends Error {
  constructor(message = 'PHP/MySQL API is only active after deploying to your z.com web hosting server.') {
    super(message);
    this.name = 'BackendUnavailableError';
  }
}

export function isBackendUnavailableError(err: unknown): boolean {
  return err instanceof BackendUnavailableError;
}

function buildAuthHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'XMLHttpRequest',
    ...extra,
  };
  if (memoryAuthToken) {
    headers['Authorization'] = `Bearer ${memoryAuthToken}`;
  }
  return headers;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = path.startsWith('/api/') ? path : `/api/${path.replace(/^\/+/, '')}`;
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const baseHeaders: Record<string, string> = isFormData
    ? {}
    : { 'Content-Type': 'application/json' };

  let res: Response;
  try {
    res = await fetch(url, {
      credentials: 'same-origin',
      ...options,
      headers: buildAuthHeaders({
        ...baseHeaders,
        ...((options.headers as Record<string, string>) || {}),
      }),
    });
  } catch {
    throw new BackendUnavailableError('Unable to reach server API.');
  }

  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    if (res.status >= 500 || res.status === 429) {
      throw new ApiError(
        `Server is temporarily busy (HTTP ${res.status}). Please click Refresh and try again.`,
        res.status,
        'SERVER_BUSY'
      );
    }
    // Inside local Vite preview without PHP, /api/* returns HTML (index.html) or 404
    throw new BackendUnavailableError();
  }

  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    throw new BackendUnavailableError('Server returned an unreadable response.');
  }

  if (!res.ok) {
    const code = typeof data.error === 'string' ? data.error : 'API_ERROR';
    const message =
      typeof data.message === 'string'
        ? data.message
        : code;
    throw new ApiError(message, res.status, code);
  }

  return data as T;
}

export function uploadFormDataWithProgress<T>(
  path: string,
  formData: FormData,
  onByteProgress?: (loaded: number) => void
): Promise<T> {
  const url = path.startsWith('/api/') ? path : `/api/${path.replace(/^\/+/, '')}`;

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url, true);
    xhr.withCredentials = true;
    xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
    if (memoryAuthToken) {
      xhr.setRequestHeader('Authorization', `Bearer ${memoryAuthToken}`);
    }

    if (onByteProgress) {
      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable || evt.loaded > 0) {
          onByteProgress(evt.loaded);
        }
      };
    }

    xhr.onload = () => {
      const ct = (xhr.getResponseHeader('content-type') || '').toLowerCase();
      if (!ct.includes('application/json')) {
        if (xhr.status >= 500 || xhr.status === 429) {
          reject(
            new ApiError(
              `Server is temporarily busy (HTTP ${xhr.status}). Please try again.`,
              xhr.status,
              'SERVER_BUSY'
            )
          );
          return;
        }
        reject(new BackendUnavailableError());
        return;
      }
      try {
        const parsed = JSON.parse(xhr.responseText || '{}') as Record<string, unknown>;
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(parsed as T);
        } else {
          const code = typeof parsed.error === 'string' ? parsed.error : 'UPLOAD_FAILED';
          const msg = typeof parsed.message === 'string' ? parsed.message : code;
          reject(new ApiError(msg, xhr.status, code));
        }
      } catch {
        reject(new BackendUnavailableError());
      }
    };

    xhr.onerror = () => reject(new BackendUnavailableError('Network error during file upload.'));
    xhr.send(formData);
  });
}

export async function downloadAuthenticatedBlob(path: string, fileName: string): Promise<void> {
  const url = path.startsWith('/api/') ? path : `/api/${path.replace(/^\/+/, '')}`;
  const res = await fetch(url, {
    method: 'GET',
    credentials: 'same-origin',
    headers: buildAuthHeaders(),
  });
  if (!res.ok) {
    throw new Error('Unable to download private file.');
  }
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = fileName || 'document';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}
