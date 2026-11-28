import React,{useEffect,useState} from 'react';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import {Mail,ShieldCheck,ArrowLeft,RefreshCw} from 'lucide-react';
import {toast} from 'sonner';
import {useAuth} from '../context/AuthContext';
import {errorMessage} from '../api/client';
export default function VerifyOtp(){
 const location=useLocation(),nav=useNavigate();const {verifyRegistrationOtp,resendRegistrationOtp}=useAuth();
 const [email,setEmail]=useState(location.state?.email||sessionStorage.getItem('shopsphere_pending_email')||'');const [otp,setOtp]=useState('');const [busy,setBusy]=useState(false);const [resending,setResending]=useState(false);const [seconds,setSeconds]=useState(60);
 useEffect(()=>{if(!email)nav('/register',{replace:true});},[email,nav]);
 useEffect(()=>{if(seconds<=0)return;const t=setTimeout(()=>setSeconds(s=>s-1),1000);return()=>clearTimeout(t);},[seconds]);
 const verify=async e=>{e.preventDefault();setBusy(true);try{await verifyRegistrationOtp({email,otp});toast.success('Email verified. Welcome to ShopSphere!');nav('/');}catch(e){toast.error(errorMessage(e));}finally{setBusy(false);}};
 const resend=async()=>{setResending(true);try{await resendRegistrationOtp(email);setSeconds(60);setOtp('');toast.success('A new code has been sent');}catch(e){toast.error(errorMessage(e));}finally{setResending(false);}};
 return <div className="auth-page"><div className="auth-visual"><span className="eyebrow">ONE QUICK CHECK</span><h1>Your inbox.<br/><em>One step away.</em></h1><p>Verify your email to finish setting up your ShopSphere account.</p><div className="auth-visual-bottom"><ShieldCheck/><span>Private. Secure. Yours.</span></div></div><div className="auth-panel"><div className="auth-card"><span className="eyebrow"><Mail size={14}/> EMAIL VERIFICATION</span><h2>Check your inbox</h2><p>We sent a six-digit verification code to <b>{email}</b>. Enter it below to activate your account.</p><form onSubmit={verify}><label className="field-label">Verification code<input autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,'').slice(0,6))} required placeholder="000000" style={{letterSpacing:'.45em',fontSize:'1.35rem',fontWeight:700}}/></label><button className="primary-btn auth-submit" disabled={busy||otp.length!==6}>{busy?'Verifying…':'Verify email'}</button></form><div className="auth-switch">{seconds>0?`Resend code in ${seconds}s`:<button type="button" className="clear-filters" disabled={resending} onClick={resend}><RefreshCw size={14}/>{resending?' Sending…':' Resend code'}</button>}</div><div className="secure-caption"><ShieldCheck size={16}/> The code expires after 10 minutes.</div><Link className="back-link" to="/register"><ArrowLeft size={16}/> Back to registration</Link></div></div></div>;
}
