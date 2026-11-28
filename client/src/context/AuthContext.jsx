import React,{createContext,useContext,useEffect,useState} from 'react';
import api from '../api/client';
const C=createContext(null);
const decode=token=>{try{return JSON.parse(atob(token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')))}catch{return {}}};
export function AuthProvider({children}){
 const [token,setToken]=useState(()=>localStorage.getItem('shopsphere_token'));
 const [user,setUser]=useState(()=>{try{return JSON.parse(localStorage.getItem('shopsphere_user'))}catch{return null}});
 useEffect(()=>{if(token){localStorage.setItem('shopsphere_token',token);if(!user){const p=decode(token);const u={email:p.sub||p.email,role:(p.roles||p.authorities||[]).toString().includes('ADMIN')?'ADMIN':'USER'};setUser(u);localStorage.setItem('shopsphere_user',JSON.stringify(u));}}else{localStorage.removeItem('shopsphere_token');localStorage.removeItem('shopsphere_user');}},[token]);
 const login=async credentials=>{const {data}=await api.post('/api/auth/login',credentials);setToken(data.token);const p=decode(data.token);const u={email:credentials.email,role:JSON.stringify(p).includes('ADMIN')?'ADMIN':'USER'};setUser(u);localStorage.setItem('shopsphere_user',JSON.stringify(u));return u;};
 const register=async payload=>{await api.post('/api/auth/register/request-otp',payload);sessionStorage.setItem('shopsphere_pending_email',payload.email.toLowerCase());return payload.email.toLowerCase();};
 const verifyRegistrationOtp=async ({email,otp})=>{const {data}=await api.post('/api/auth/register/verify-otp',{email,otp});setToken(data.token);setUser(data.user);localStorage.setItem('shopsphere_user',JSON.stringify(data.user));sessionStorage.removeItem('shopsphere_pending_email');return data.user;};
 const resendRegistrationOtp=async email=>api.post('/api/auth/register/resend-otp',{email});
 const logout=()=>{setToken(null);setUser(null);};
 return <C.Provider value={{token,user,login,register,verifyRegistrationOtp,resendRegistrationOtp,logout,isAdmin:user?.role==='ADMIN'}}>{children}</C.Provider>;
}
export const useAuth=()=>useContext(C);
