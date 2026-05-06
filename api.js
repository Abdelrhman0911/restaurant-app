import axios from 'axios';

// في dev: يستخدم الـ proxy (setupProxy.js) — baseURL = '/api'
// في production: يستخدم REACT_APP_API_URL المحدد في Vercel
const BASE_URL = process.env.REACT_APP_API_URL || '/api';

const API = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  timeout: 15000,
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
}, (error) => Promise.reject(error));

API.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  register:   (d) => API.post('/auth/register', d),
  login:      (d) => API.post('/auth/login', d),
  googleAuth: (d) => API.post('/auth/google', d),
  getMe:      ()  => API.get('/auth/me'),
};

export const productsAPI = {
  getAll:   (p)    => API.get('/products', { params: p }),
  getOne:   (id)   => API.get(`/products/${id}`),
  create:   (d)    => API.post('/products', d),
  update:   (id,d) => API.put(`/products/${id}`, d),
  delete:   (id)   => API.delete(`/products/${id}`),
  getStats: ()     => API.get('/products/stats'),
};

export const ordersAPI = {
  create:         (d)       => API.post('/orders', d),
  getMyOrders:    ()        => API.get('/orders/my'),
  getAll:         (p)       => API.get('/orders', { params: p }),
  getOne:         (id)      => API.get(`/orders/${id}`),
  getStats:       ()        => API.get('/orders/stats'),
  getPrintData:   (id)      => API.get(`/orders/print/${id}`),
  accept:         (id,d)    => API.put(`/orders/${id}/accept`, d),
  reject:         (id,d)    => API.put(`/orders/${id}/reject`, d),
  updateStatus:   (id,s)    => API.put(`/orders/${id}/status`, { status: s }),
  getOnlineUsers: ()        => API.get('/orders/online'),
};

export const driverAPI = {
  getOrders:       ()    => API.get('/driver/orders'),
  getList:         ()    => API.get('/driver/list'),
  getMyStats:      ()    => API.get('/driver/stats/me'),
  rejectDelivery:  (id)  => API.put(`/driver/orders/${id}/reject`),
  pick:            (id)  => API.put(`/driver/orders/${id}/pick`),
  startDelivering: (id)  => API.put(`/driver/orders/${id}/delivering`),
  deliver:         (id)  => API.put(`/driver/orders/${id}/delivered`),
};

export const usersAPI = {
  getAll:        (p)    => API.get('/users', { params: p }),
  create:        (d)    => API.post('/users', d),
  update:        (id,d) => API.put(`/users/${id}`, d),
  delete:        (id)   => API.delete(`/users/${id}`),
  getStats:      (id)   => API.get(`/users/${id}/stats`),
  updateMyPhone: (phone)=> API.put('/users/me/phone', { phone }),
};

export const settingsAPI = {
  getPublic:  ()     => API.get('/settings'),
  getAll:     ()     => API.get('/settings/all'),
  update:     (k,v)  => API.put('/settings', { key: k, value: v }),
  bulkUpdate: (arr)  => API.put('/settings/bulk', { settings: arr }),
};

export default API;
