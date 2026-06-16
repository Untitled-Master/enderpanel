const API_BASE = '/api';

function getToken() {
  return localStorage.getItem('token');
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = { ...options.headers };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    if (res.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('username');
      window.location.href = '/login';
      throw new Error('Unauthorized');
    }

    let errorMsg = `HTTP ${res.status}`;
    try {
      const errBody = await res.json();
      if (errBody.error) errorMsg = errBody.error;
    } catch {}
    throw new Error(errorMsg);
  }

  if (res.headers.get('content-type')?.includes('application/json')) {
    return res.json();
  }

  return res;
}

export const auth = {
  login: (username, password) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
};

export const dashboard = {
  get: () => request('/dashboard'),
};

export const system = {
  get: () => request('/system'),
};

export const servers = {
  versions: () => request('/servers/versions'),
  list: () => request('/servers'),
  get: (id) => request(`/servers/${id}`),
  installProgressUrl: (id) => `/api/servers/${id}/progress?token=${localStorage.getItem('token')}`,
  create: (data) =>
    request('/servers', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  delete: (id) =>
    request(`/servers/${id}`, { method: 'DELETE' }),
  start: (id) =>
    request(`/servers/${id}/start`, { method: 'POST' }),
  stop: (id) =>
    request(`/servers/${id}/stop`, { method: 'POST' }),
  restart: (id) =>
    request(`/servers/${id}/restart`, { method: 'POST' }),
  command: (id, command) =>
    request(`/servers/${id}/command`, {
      method: 'POST',
      body: JSON.stringify({ command }),
    }),
  players: (id) => request(`/servers/${id}/players`),
};

export const files = {
  list: (id, path = '') =>
    request(`/servers/${id}/files${path ? `?path=${encodeURIComponent(path)}` : ''}`),
  get: (id, filePath) =>
    request(`/servers/${id}/file?path=${encodeURIComponent(filePath)}`),
  save: (id, path, content) =>
    request(`/servers/${id}/file`, {
      method: 'PUT',
      body: JSON.stringify({ path, content }),
    }),
  upload: (id, file, dirPath = '') => {
    const formData = new FormData();
    formData.append('file', file);
    return request(
      `/servers/${id}/upload${dirPath ? `?path=${encodeURIComponent(dirPath)}` : ''}`,
      { method: 'POST', body: formData }
    );
  },
  delete: (id, path) =>
    request(`/servers/${id}/file?path=${encodeURIComponent(path)}`, { method: 'DELETE' }),
};

export const backups = {
  list: (id) => request(`/servers/${id}/backups`),
  create: (id) =>
    request(`/servers/${id}/backup`, { method: 'POST' }),
  restore: (id, backup) =>
    request(`/servers/${id}/restore`, {
      method: 'POST',
      body: JSON.stringify({ backup }),
    }),
  delete: (id, backup) =>
    request(`/servers/${id}/backup`, {
      method: 'DELETE',
      body: JSON.stringify({ backup }),
    }),
  downloadUrl: (id, name) =>
    `/api/servers/${id}/backup/download?name=${encodeURIComponent(name)}`,
};

export const settings = {
  get: (id) => request(`/servers/${id}/settings`),
  update: (id, data) =>
    request(`/servers/${id}/settings`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
};

export const serverUsers = {
  ops: {
    list: (id) => request(`/servers/${id}/ops`),
    add: (id, player) =>
      request(`/servers/${id}/ops`, {
        method: 'POST',
        body: JSON.stringify({ player }),
      }),
    remove: (id, player) =>
      request(`/servers/${id}/ops/${encodeURIComponent(player)}`, { method: 'DELETE' }),
  },
  whitelist: {
    list: (id) => request(`/servers/${id}/whitelist`),
    add: (id, player) =>
      request(`/servers/${id}/whitelist`, {
        method: 'POST',
        body: JSON.stringify({ player }),
      }),
    remove: (id, player) =>
      request(`/servers/${id}/whitelist/${encodeURIComponent(player)}`, { method: 'DELETE' }),
  },
  bans: {
    list: (id) => request(`/servers/${id}/bans`),
    unban: (id, player) =>
      request(`/servers/${id}/unban`, {
        method: 'POST',
        body: JSON.stringify({ player }),
      }),
  },
};
