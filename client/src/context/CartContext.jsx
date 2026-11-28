import React,{createContext,useContext,useEffect,useState} from 'react';
import api from '../api/client';
import {useAuth} from './AuthContext';
const C=createContext(null);
export function CartProvider({children}){
 const {token}=useAuth();const [cart,setCart]=useState({items:[],totalAmount:0});const [loading,setLoading]=useState(false);
 const refresh=async()=>{if(!token){setCart({items:[],totalAmount:0});return;}setLoading(true);try{const {data}=await api.get('/api/cart');setCart(data);}catch(e){if(e.response?.status!==404)console.error(e);}finally{setLoading(false);}};
 useEffect(()=>{refresh();},[token]);
 const add=async(productId,quantity=1)=>{await api.post('/api/cart/add',{productId,quantity});await refresh();};
 const update=async(itemId,quantity)=>{await api.put(`/api/cart/items/${itemId}`,{quantity});await refresh();};
 const remove=async itemId=>{await api.delete(`/api/cart/items/${itemId}`);await refresh();};
 const clear=async()=>{await api.delete('/api/cart');setCart({items:[],totalAmount:0});};
 return <C.Provider value={{cart,loading,refresh,add,update,remove,clear,count:cart.items?.reduce((n,x)=>n+x.quantity,0)||0}}>{children}</C.Provider>;
}
export const useCart=()=>useContext(C);
