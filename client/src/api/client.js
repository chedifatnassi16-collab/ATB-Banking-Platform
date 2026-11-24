import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('atb_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const fetchBankInfo = () => api.get('/bank').then((r) => r.data);
export const fetchStats = () => api.get('/stats').then((r) => r.data);
export const fetchDepositBreakdown = (year = 2025) =>
  api.get('/stats/deposits', { params: { year } }).then((r) => r.data);
export const fetchServices = () => api.get('/services').then((r) => r.data);
export const fetchBranches = (region = 'all') =>
  api.get('/branches', { params: { region } }).then((r) => r.data);
export const sendContact = (payload) =>
  api.post('/contact', payload).then((r) => r.data);

export const loginRequest = (payload) =>
  api.post('/auth/login', payload).then((r) => r.data);
export const registerRequest = (payload) =>
  api.post('/auth/register', payload).then((r) => r.data);
export const fetchMe = () => api.get('/auth/me').then((r) => r.data);
export const forgotPassword = (payload) =>
  api.post('/auth/forgot-password', payload).then((r) => r.data);
export const changePassword = (payload) =>
  api.post('/auth/change-password', payload).then((r) => r.data);

export const fetchClientOverview = () =>
  api.get('/client/overview').then((r) => r.data);
export const fetchClientTransactions = () =>
  api.get('/client/transactions').then((r) => r.data);
export const createTransfer = (payload) =>
  api.post('/client/transfer', payload).then((r) => r.data);
export const fetchClientCard = () => api.get('/client/card').then((r) => r.data);
export const toggleClientCard = () =>
  api.post('/client/card/toggle').then((r) => r.data);
export const fetchClientLoans = () => api.get('/client/loans').then((r) => r.data);
export const requestLoan = (payload) =>
  api.post('/client/loans/request', payload).then((r) => r.data);
export const askLoanAssistant = (payload) =>
  api.post('/client/loan-assistant', payload).then((r) => r.data);
export const fetchNotifications = () =>
  api.get('/client/notifications').then((r) => r.data);
export const markNotificationsRead = () =>
  api.post('/client/notifications/read').then((r) => r.data);

export const fetchAdminOverview = () =>
  api.get('/admin/overview').then((r) => r.data);
export const fetchAdminRules = () => api.get('/admin/rules').then((r) => r.data);
export const fetchAdminUsers = () => api.get('/admin/users').then((r) => r.data);
export const createAdminUser = (payload) =>
  api.post('/admin/users', payload).then((r) => r.data);
export const updateAdminUser = (id, payload) =>
  api.put(`/admin/users/${id}`, payload).then((r) => r.data);
export const deleteAdminUser = (id) =>
  api.delete(`/admin/users/${id}`).then((r) => r.data);

// Session
export const logoutRequest = () => api.post('/auth/logout').then((r) => r.data);

// Client — comptes et demandes
export const fetchClientAccounts = () => api.get('/client/accounts').then((r) => r.data);
export const fetchClientRequests = () => api.get('/client/requests').then((r) => r.data);
export const createCardRequest = (payload) =>
  api.post('/client/card/requests', payload).then((r) => r.data);
export const fetchAccountRequestEligibility = () =>
  api.get('/client/account-request/eligibility').then((r) => r.data);
export const createAccountRequest = (payload) =>
  api.post('/client/account-requests', payload).then((r) => r.data);

// Admin — demandes
export const fetchAdminRequests = () => api.get('/admin/requests').then((r) => r.data);
export const fetchAdminRequestCounts = () =>
  api.get('/admin/requests/counts').then((r) => r.data);
export const decideAdminRequest = (type, id, payload) =>
  api.post(`/admin/requests/${type}/${id}/decision`, payload).then((r) => r.data);
export const fetchAdminNotifications = () =>
  api.get('/admin/notifications').then((r) => r.data);
export const markAdminNotificationsRead = () =>
  api.post('/admin/notifications/read').then((r) => r.data);

export default api;
