
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  ArrowRight,
  FileText,
  X,
  CheckCircle,
  Headphones,
  CalendarDays,
  CreditCard,
  Clock3
} from 'lucide-react';
import api, { errorMessage } from '../api/client';
import { toast } from 'sonner';

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [refundNotice, setRefundNotice] = useState('');

  const load = () => {
    api.get('/api/orders')
      .then(r => setOrders(r.data || []))
      .catch(e => toast.error(errorMessage(e)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const cancel = async () => {
    if (!reason) {
      return toast.error('Please select a reason');
    }

    if (reason === 'Other' && details.trim().length < 3) {
      return toast.error('Please explain your reason');
    }

    setBusy(true);

    try {
      await api.put(`/api/orders/${cancelTarget}/cancel`, {
        reason,
        details
      });

      setRefundNotice(
        'Your cancellation request has been sent to our team. Your order will only be cancelled after admin review. If you paid by UPI, any eligible refund will be processed after approval.'
      );
      toast.success('Cancellation request submitted', {
        description: 'We will update your order after review.',
        duration: 7000
      });

      setCancelTarget(null);
      setReason('');
      setDetails('');
      load();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="wrap page-shell">
      <div className="breadcrumb">
        Home <span>/</span> My orders
      </div>

      <div className="listing-heading">
        <span className="eyebrow">YOUR SHOPPING HISTORY</span>
        <h1>Orders, <em>at a glance.</em></h1>
      </div>

      {refundNotice && (
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '12px',
            padding: '16px',
            marginBottom: '24px',
            background: '#ecfdf5',
            border: '1px solid #a7f3d0',
            borderRadius: '12px',
            color: '#065f46'
          }}
          role="status"
        >
          <CheckCircle
            size={22}
            style={{ flexShrink: 0, marginTop: '2px' }}
          />

          <div style={{ flex: 1 }}>
            <strong>Cancellation request submitted</strong>
            <p style={{ margin: '5px 0 0', lineHeight: 1.6 }}>
              {refundNotice}
            </p>
          </div>

          <button
            onClick={() => setRefundNotice('')}
            aria-label="Dismiss refund notification"
            style={{
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              color: 'inherit'
            }}
          >
            <X size={18} />
          </button>
        </div>
      )}

      {loading ? (
        <p>Loading your orders…</p>
      ) : !orders.length ? (
        <div className="empty-state">
          <Package size={32} />
          <h2>No orders yet</h2>
          <p>Your next great find is just around the corner.</p>
          <Link to="/products" className="primary-btn">
            Explore products
          </Link>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map(o => (
            <article className="order-card order-card-horizontal" key={o.orderId}>
              <div className="order-horizontal-header">
                <div className="order-reference-block">
                  <span className="order-reference-label">ORDER REFERENCE</span>
                  <strong>#{o.orderId}</strong>
                  <span className="order-date-label">
                    {new Date(o.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric'
                    })}
                  </span>
                </div>
                <span className={`order-horizontal-status status-${String(o.status || '').toLowerCase()}`}>
                  <i />
                  {String(o.status || 'PLACED').replaceAll('_', ' ')}
                </span>
              </div>

              <div className="order-horizontal-main">
                <div className="order-horizontal-image">
                  <img
                    src={o.items?.[0]?.imageUrl || '/images/product-placeholder.png'}
                    alt={o.items?.[0]?.productName || 'Ordered product'}
                    loading="lazy"
                    onError={e => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = 'https://placehold.co/640x640/f3f6f4/597264?text=Product';
                    }}
                  />
                  {o.items?.length > 1 && (
                    <span className="order-image-count">+{o.items.length - 1} more</span>
                  )}
                </div>

                <div className="order-horizontal-details">
                  <div className="order-horizontal-summary">
                    <div className="order-horizontal-title-group">
                      <span className="order-summary-eyebrow">ORDER SUMMARY</span>
                      <h2 className="order-product-title">{o.items?.[0]?.productName || `${o.items?.length || 0} products in this order`}</h2>
                    </div>
                    <div className="order-horizontal-total">
                      <span>ORDER TOTAL</span>
                      <strong>₹{Number(o.totalAmount || 0).toLocaleString('en-IN')}</strong>
                    </div>
                  </div>

                  <div className="order-horizontal-product-list">
                    {(o.items || []).map((item, index) => (
                      <div className="order-horizontal-product" key={item.productId || item._id || index}>
                        <span>{item.productName || 'Product'}</span>
                        <small>Qty: {Number(item.quantity || 1)}</small>
                      </div>
                    ))}
                  </div>

                  <div className="order-horizontal-meta">
                    <span><CreditCard size={15} /> Payment: <b>{String(o.paymentMethod || 'N/A').toUpperCase()}</b></span>
                    {o.estimatedDelivery && !['CANCELLED', 'DELIVERED'].includes(String(o.status).toUpperCase()) && (
                      <span><CalendarDays size={15} /> Est. delivery: <b>{new Date(o.estimatedDelivery).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</b></span>
                    )}
                  </div>

                  {o.cancellationRequestStatus === 'PENDING' && (
                    <div className="order-horizontal-notice pending">
                      <Clock3 size={15} /> Cancellation request awaiting admin review
                    </div>
                  )}
                  {o.cancellationRequestStatus === 'REJECTED' && (
                    <div className="order-horizontal-notice rejected">
                      <X size={15} /> Cancellation request was rejected. Your order remains active.
                    </div>
                  )}
                  {o.refundStatus && o.refundStatus !== 'NOT_REQUIRED' && (
                    <div className="order-horizontal-notice refund">
                      <CreditCard size={15} /> Refund status: <b>{String(o.refundStatus).replaceAll('_', ' ')}</b>
                    </div>
                  )}
                </div>
              </div>

              <div className="order-horizontal-footer">
                <div className="order-actions order-actions-horizontal">
                  <Link className="order-view-button" to={`/orders/${o.orderId}`}>
                    View details <ArrowRight size={15} />
                  </Link>
                  <Link to={`/orders/${o.orderId}/invoice`}>
                    <FileText size={15} /> Invoice
                  </Link>
                  <Link to={`/support?orderId=${o.orderId}`}>
                    <Headphones size={15} /> Support
                  </Link>
                </div>

                {!['CANCELLED', 'DELIVERED', 'SHIPPED', 'OUT_FOR_DELIVERY'].includes(String(o.status || '').toUpperCase()) &&
                  o.cancellationRequestStatus !== 'PENDING' &&
                  o.cancellationRequestStatus !== 'APPROVED' && (
                    <button
                      className="order-horizontal-cancel"
                      onClick={() => {
                        setCancelTarget(o.orderId);
                        setReason('');
                        setDetails('');
                      }}
                    >
                      Request cancellation
                    </button>
                  )}
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="orders-support-callout">
        <Headphones size={20} />
        <div>
          <b>Need help with an order?</b>
          <p>Our customer support team can help with delivery, cancellation and refund questions.</p>
        </div>
        <Link to="/support">Contact support</Link>
      </div>

      {cancelTarget && (
        <div className="cancel-modal-backdrop">
          <section
            className="cancel-modal"
            role="dialog"
            aria-modal="true"
          >
            <button
              className="cancel-modal-close"
              onClick={() => setCancelTarget(null)}
              aria-label="Close"
            >
              <X />
            </button>

            <span className="eyebrow">ORDER CANCELLATION</span>
            <h2>Why are you cancelling?</h2>
            <p>Your feedback helps us improve ShopSphere.</p>

            <div className="cancel-reasons">
              {[
                'Ordered by mistake',
                'Found a better price elsewhere',
                'Delivery is taking too long',
                'Want to change product or quantity',
                'Payment-related issue',
                'No longer needed',
                'Other'
              ].map(r => (
                <label key={r}>
                  <input
                    type="radio"
                    name="cancel-reason"
                    checked={reason === r}
                    onChange={() => setReason(r)}
                  />
                  {r}
                </label>
              ))}
            </div>

            {reason === 'Other' && (
              <textarea
                rows="3"
                value={details}
                onChange={e => setDetails(e.target.value)}
                placeholder="Please tell us more…"
              />
            )}

            <div className="cancel-modal-actions">
              <button
                className="return-cart-btn"
                onClick={() => setCancelTarget(null)}
              >
                Keep order
              </button>

              <button
                className="primary-btn"
                disabled={busy || !reason}
                onClick={cancel}
              >
                {busy ? 'Submitting…' : 'Submit cancellation request'}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
