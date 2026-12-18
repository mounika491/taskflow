const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

async function request(path, { token, ...options } = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    }
  });
  if (response.status === 204) return null;
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || 'Something went wrong. Please try again.');
  return body;
}

export const api = {
  register: values => request('/auth/register', { method: 'POST', body: JSON.stringify(values) }),
  login: values => request('/auth/login', { method: 'POST', body: JSON.stringify(values) }),
  tasks: (token, filters = {}) => {
    const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value));
    return request(`/tasks${query.size ? `?${query}` : ''}`, { token });
  },
  summary: token => request('/tasks/summary', { token }),
  createTask: (token, values) => request('/tasks', { token, method: 'POST', body: JSON.stringify(values) }),
  updateTask: (token, id, values) => request(`/tasks/${id}`, { token, method: 'PATCH', body: JSON.stringify(values) }),
  deleteTask: (token, id) => request(`/tasks/${id}`, { token, method: 'DELETE' })
};
