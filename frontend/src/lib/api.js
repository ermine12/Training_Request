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
      throw new Error(errorData.error || 'An unexpected error occurred. Please check your credentials or network.');
    }

    return await res.json();
  } catch (error) {
    throw error;
  }
};
