import axios from 'axios';
const api=axios.create({baseURL:import.meta.env.VITE_API_BASE_URL||'http://localhost:5000',headers:{'Content-Type':'application/json'}});
api.interceptors.request.use(config=>{const token=localStorage.getItem('shopsphere_token');if(token)config.headers.Authorization=`Bearer ${token}`;return config;});
api.interceptors.response.use(r=>r,e=>{if(e.response?.status===401){localStorage.removeItem('shopsphere_token');localStorage.removeItem('shopsphere_user');}return Promise.reject(e);});
export const errorMessage=e=>e?.response?.data?.message||e?.response?.data?.error||e?.message||'Something went wrong. Please try again.';
export default api;
