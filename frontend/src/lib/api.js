export const NEXT_PUBLIC_API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';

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

  try {
    const res = await fetch(`${NEXT_PUBLIC_API_URL}${endpoint}`, {
      cache: 'no-store',
      ...options,
      headers
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      const message = errorData.error || 'An unexpected error occurred. Please check your credentials or network.';
      // If account was deactivated, force logout immediately
      if (res.status === 403 && message.toLowerCase().includes('deactivated')) {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('token');
          window.location.href = '/login?reason=deactivated';
        }
      }
      throw new Error(message);
    }

    return await res.json();
  } catch (error) {
    throw error;
  }
};
