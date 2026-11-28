import React,{useEffect,useMemo,useState} from 'react';
import {Link,useNavigate,useParams} from 'react-router-dom';
import {ArrowLeft,CheckCircle2,Copy,LockKeyhole,Package,ShieldCheck,Upload,Wallet} from 'lucide-react';
import {toast} from 'sonner';
import api,{errorMessage} from '../api/client';

export default function PaymentPage(){
 const {id}=useParams(),nav=useNavigate();
 const [order,setOrder]=useState(null),[payment,setPayment]=useState(null),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[proof,setProof]=useState(null),[proofPreview,setProofPreview]=useState(''),[reference,setReference]=useState('');
 const upiId=import.meta.env.VITE_UPI_ID||'9100882336@ybl';
 const amount=Number(order?.totalAmount||0);
 const upiUri=useMemo(()=>`upi://pay?pa=${encodeURIComponent(upiId)}&pn=ShopSphere&am=${amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(`Order ${id}`)}`,[upiId,amount,id]);
 useEffect(()=>{let active=true;(async()=>{try{const [o,p]=await Promise.all([api.get(`/api/orders/${id}`),api.get(`/api/payments/order/${id}`).catch(()=>null)]);if(!active)return;setOrder(o.data);if(p?.data)setPayment(p.data);else{const created=await api.post('/api/payments',{orderId:id,paymentMethod:'UPI'});if(active)setPayment(created.data);}}catch(e){if(active)toast.error(errorMessage(e));}finally{if(active)setLoading(false);}})();return()=>{active=false};},[id]);
 const upload=async()=>{if(!proof){toast.error('Please upload your payment screenshot');return;}setBusy(true);try{
  const signed=await api.post('/api/payments/upi-proof-signature',{orderId:id});
  const sig=signed.data;
  const form=new FormData();
  form.append('file',proof);
  form.append('api_key',sig.apiKey);
  form.append('timestamp',String(sig.timestamp));
  form.append('public_id',sig.publicId);
  form.append('signature',sig.signature);
  const cloudRes=await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`,{method:'POST',body:form});
  const cloudData=await cloudRes.json();
  if(!cloudRes.ok)throw new Error(cloudData.error?.message||'Cloudinary upload failed');
  const {data}=await api.post('/api/payments/upi-proof',{orderId:id,proofUrl:cloudData.secure_url,proofPublicId:cloudData.public_id,transactionReference:reference});
  setPayment(p=>({...p,paymentStatus:'PENDING_VERIFICATION',proofSubmitted:true}));
  toast.success(data.message||'Payment submitted successfully! Awaiting admin verification.');
  nav(`/orders/${id}`,{replace:true,state:{paymentSubmitted:true}});
 }catch(e){toast.error(errorMessage(e));}finally{setBusy(false);}};
 const chooseFile=e=>{const f=e.target.files?.[0];if(!f)return;if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>5*1024*1024){toast.error('Choose a PNG, JPG or WEBP image under 5 MB');e.target.value='';return;}setProof(f);setProofPreview(URL.createObjectURL(f));};
 const copy=async()=>{try{await navigator.clipboard.writeText(upiId);toast.success('UPI ID copied');}catch{toast.error('Could not copy UPI ID');}};
 if(loading)return <div className="wrap page-shell">Preparing secure payment…</div>;
 if(!order)return <div className="wrap page-shell"><h2>Order not found</h2><Link to="/orders">Back to orders</Link></div>;
 const pending=payment?.paymentStatus==='PENDING_VERIFICATION'||payment?.proofSubmitted;
 return <main className="wrap page-shell payment-page"><div className="payment-top"><Link to={`/orders/${id}`} className="payment-back"><ArrowLeft size={16}/> Back to order</Link><span className="secure-pill"><LockKeyhole size={14}/> Secure checkout</span></div>
 <div className="payment-heading"><span className="eyebrow">ORDER PAYMENT</span><h1>Complete your <em>payment.</em></h1><p>Scan the QR code, pay using your UPI app, then submit your payment proof.</p></div>
 <div className="payment-steps"><div className="payment-step done"><b>01</b> Order details</div><div className="payment-step active"><b>02</b> Payment</div><div className={`payment-step ${pending?'done':''}`}><b>03</b> Verification</div></div>
 <div className="payment-layout"><section className="payment-left"><header><span className="eyebrow">YOUR ORDER</span><h2>Order summary & verification</h2></header><div className="payment-order-meta"><div><small>Order ID</small><b>#{order.orderId}</b></div><div><small>Items</small><b>{order.items?.reduce((n,x)=>n+Number(x.quantity||0),0)||0} item(s)</b></div><div><small>Total payable</small><b className="payment-total">₹{amount.toLocaleString('en-IN')}</b></div></div><div className="payment-item-list">{order.items?.map((item,i)=><div className="payment-item" key={i}>{item.imageUrl?<img src={item.imageUrl} alt=""/>:<span className="payment-item-placeholder"><Package/></span>}<div><b>{item.productName}</b><small>Quantity: {item.quantity}</small></div><strong>₹{(Number(item.priceAtPurchase||0)*Number(item.quantity||0)).toLocaleString('en-IN')}</strong></div>)}</div><div className="payment-help"><ShieldCheck size={18}/><div><b>Ready to pay?</b><span>Pay the exact amount shown on the right. Upload your screenshot after completing the UPI payment.</span></div></div>
 {pending?<div className="payment-pending"><CheckCircle2/><div><b>Payment submitted for verification</b><span>Our team will review your screenshot. Your order will be confirmed after successful verification.</span></div></div>:<><label className="field-label">UPI transaction reference (optional)<input value={reference} onChange={e=>setReference(e.target.value)} placeholder="Enter UPI transaction ID"/></label><label className="field-label">Payment confirmation screenshot<input type="file" accept="image/png,image/jpeg,image/webp" onChange={chooseFile}/><small>PNG, JPG or WEBP · Maximum 5 MB</small></label>{proofPreview&&<img className="payment-proof-preview" src={proofPreview} alt="Payment screenshot preview"/>}<button className="primary-btn payment-submit" onClick={upload} disabled={busy||!proof}><Upload size={16}/>{busy?'Submitting…':'Submit payment for verification'}</button><p className="payment-legal"><LockKeyhole size={13}/> Payment remains pending until an admin verifies it.</p></>}</section>
 <aside className="payment-right"><header><span className="eyebrow">PAYMENT</span><h2>Scan & pay with UPI</h2></header><div className="upi-apps"><span>Google Pay</span><span>PhonePe</span><span>Paytm</span><span>BHIM</span></div><div className="upi-payment-card"><span className="scan-caption">● SCAN TO MAKE PAYMENT</span><div className="upi-qr-frame payment-qr"><div className="qr-scan"><img src={`https://api.qrserver.com/v1/create-qr-code/?size=280x280&margin=10&data=${encodeURIComponent(upiUri)}`} alt="ShopSphere UPI payment QR code"/><span className="gold-scan-line"/></div></div><strong className="upi-amount">₹{amount.toLocaleString('en-IN')}</strong><span className="pay-to">Pay to ShopSphere</span><button className="upi-copy" onClick={copy}><Wallet size={14}/>{upiId}<Copy size={13}/></button><a className="upi-open-app" href={upiUri}>Open UPI app</a></div><div className="payment-instructions"><b><Wallet size={15}/> Payment instructions</b><ol><li>Open your preferred UPI app.</li><li>Scan the QR code and pay exactly ₹{amount.toLocaleString('en-IN')}.</li><li>Return here and upload your payment screenshot.</li><li>Submit for admin verification.</li></ol></div></aside></div>
 </main>;
}
