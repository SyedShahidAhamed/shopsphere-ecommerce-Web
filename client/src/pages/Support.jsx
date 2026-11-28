import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Headphones, Send, ArrowLeft, PackageCheck } from 'lucide-react';
import { toast } from 'sonner';
import api, { errorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Support() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const orderId = params.get('orderId') || '';
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    subject: orderId ? `Help with order ${orderId}` : '',
    message: orderId ? `I need help with order ${orderId}.\n\n` : ''
  });
  const [sending, setSending] = useState(false);

  const update = e => setForm(previous => ({
    ...previous,
    [e.target.name]: e.target.value
  }));

  const submit = async e => {
    e.preventDefault();
    setSending(true);
    try {
      const { data } = await api.post('/api/support/contact', {
        name: form.name.trim(),
        email: form.email.trim(),
        subject: form.subject.trim(),
        message: form.message.trim()
      });
      toast.success(data.message || 'Support request sent successfully');
      setForm(previous => ({ ...previous, subject: '', message: '' }));
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="wrap page-shell support-page">
      <div className="breadcrumb"><Link to="/">Home</Link><span>/</span> Customer support</div>
      <section className="support-page-hero">
        <span className="support-page-icon"><Headphones size={25} /></span>
        <span className="eyebrow">SHOPSPHERE CUSTOMER CARE</span>
        <h1>How can we <em>help?</em></h1>
        <p>Tell us what happened. Our support team will receive your message by email and can reply to your address.</p>
      </section>

      {orderId && (
        <div className="support-order-context">
          <PackageCheck size={20} />
          <div><b>Order support</b><span>We attached order #{orderId} to your message subject.</span></div>
        </div>
      )}

      <form className="support-page-form" onSubmit={submit}>
        <div className="support-form-grid">
          <label className="field-label">Your name
            <input name="name" value={form.name} onChange={update} required maxLength={100} autoComplete="name" />
          </label>
          <label className="field-label">Email address
            <input name="email" type="email" value={form.email} onChange={update} required maxLength={254} autoComplete="email" />
          </label>
        </div>
        <label className="field-label">Subject
          <input name="subject" value={form.subject} onChange={update} required maxLength={150} placeholder="Order, delivery, payment or refund question" />
        </label>
        <label className="field-label">How can we help?
          <textarea name="message" value={form.message} onChange={update} required maxLength={3000} rows={7} placeholder="Please include relevant details so our team can help you." />
        </label>
        <div className="support-form-footer">
          <span>Do not include passwords, OTPs or full payment credentials.</span>
          <button className="primary-btn" type="submit" disabled={sending}>
            <Send size={16} /> {sending ? 'Sending…' : 'Send to customer support'}
          </button>
        </div>
      </form>
      <Link className="support-back-link" to={orderId ? `/orders/${orderId}` : '/orders'}><ArrowLeft size={16} /> Back</Link>
    </div>
  );
}
