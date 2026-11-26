export const NEXT_PUBLIC_API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

export const handleFetch = async (endpoint, options = {}) => {
  let token = null;
  if (typeof window !== 'undefined') {
    token = localStorage.getItem('token');
  }

  const headers = {
    ...options.headers,
  };
  

  // Only set Content-Type to JSON if we're not sending a file (FormData)
  const isFormData = options.body instanceof FormData || (options.body && typeof options.body.append === 'function');
  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }


  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${NEXT_PUBLIC_API_URL}${endpoint}`, {
    cache: 'no-store',
    ...options,
    headers
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    const message = errorData.error || 'An unexpected error occurred. Please check your credentials or network.';
    // If account was deactivated, force logout immediately
    if (token && (res.status === 401 && endpoint !== '/login' && endpoint !== '/password' || res.status === 403 && message.toLowerCase().includes('deactivated'))) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
        window.location.href = res.status === 401 ? '/login' : '/login?reason=deactivated';
      }
    }
    throw new Error(message);
  }

  const data = await res.json();
  if (endpoint === '/password' && data.token) localStorage.setItem('token', data.token);
  return data;
};

export async function downloadAttachment(endpoint, filename, previewType) {
  const preview = ['application/pdf', 'image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(previewType);
  const view = preview ? window.open('', '_blank') : null;
  if (view) view.opener = null;
  try {
    const response = await fetch(NEXT_PUBLIC_API_URL + endpoint, {
      headers: { Authorization: 'Bearer ' + localStorage.getItem('token') },
      cache: 'no-store'
    });
    if (!response.ok) throw new Error('Could not load the attachment.');
    const data = await response.blob();
    const url = URL.createObjectURL(data.slice(0, data.size, preview ? previewType : 'application/octet-stream'));
    if (view) {
      view.location.replace(url);
    } else {
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.click();
    }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (error) {
    view?.close();
    window.alert(error.message);
  }
}
