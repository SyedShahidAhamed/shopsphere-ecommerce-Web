
import React, { useEffect, useState } from 'react';
import {
  Plus, Package, Tags, Trash2, Edit3, CreditCard, CheckCircle2,
  XCircle, Truck, ClipboardList, Wallet, RefreshCw, X
} from 'lucide-react';
import api, { errorMessage } from '../api/client';
import { toast } from 'sonner';

const blank = {
  name: '',
  description: '',
  price: '',
  stock: '',
  brand: '',
  imageUrl: '',
  categoryId: ''
};

const statuses = [
  'PLACED',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'DELIVERED'
];

export default function Admin() {
  const [tab, setTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [payments, setPayments] = useState([]);
  const [orders, setOrders] = useState([]);
  const [requests, setRequests] = useState([]);

  const [form, setForm] = useState(blank);
  const [catForm, setCatForm] = useState({
    name: '',
    description: ''
  });

  const [editing, setEditing] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [notes, setNotes] = useState({});
  const [refundRefs, setRefundRefs] = useState({});
  const [tracking, setTracking] = useState({});
  const [busyId, setBusyId] = useState('');
  const [selectedProof, setSelectedProof] = useState(null);

  // Load all admin data
  const load = async () => {
    const results = await Promise.allSettled([
      api.get('/api/admin/orders'),
      api.get('/api/admin/payments'),
      api.get('/api/products', {
        params: { page: 0, size: 100 }
      }),
      api.get('/api/categories'),
      api.get('/api/admin/cancellation-requests')
    ]);

    if (results[0].status === 'fulfilled') {
      setOrders(results[0].value.data || []);
    }

    if (results[1].status === 'fulfilled') {
      setPayments(results[1].value.data || []);
    }

    if (results[2].status === 'fulfilled') {
      setProducts(results[2].value.data.content || []);
    } else {
      toast.error(errorMessage(results[2].reason));
    }

    if (results[3].status === 'fulfilled') {
      setCategories(results[3].value.data || []);
    } else {
      toast.error(errorMessage(results[3].reason));
    }

    if (results[4].status === 'fulfilled') {
      setRequests(results[4].value.data || []);
    } else {
      console.error(
        'Cancellation requests could not be loaded:',
        results[4].reason
      );
    }
  };

  // Initial load and automatic refresh every 15 seconds
  useEffect(() => {
    load();

    const interval = setInterval(() => {
      load();
    }, 15000);

    return () => clearInterval(interval);
  }, []);

  // Close the payment-proof preview with Escape
  useEffect(() => {
    if (!selectedProof) return;

    const handleKeyDown = event => {
      if (event.key === 'Escape') setSelectedProof(null);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedProof]);

  // Count UPI payments awaiting review
  const pendingPayments = payments.filter(
    payment => payment.paymentStatus === 'PENDING_VERIFICATION'
  ).length;

  // Product creation and update
  const submitProduct = async e => {
    e.preventDefault();

    const payload = {
      ...form,
      price: Number(form.price),
      stock: Number(form.stock),
      categoryId: String(form.categoryId)
    };

    try {
      if (editing) {
        await api.put(`/api/products/${editing}`, payload);
      } else {
        await api.post('/api/products', payload);
      }

      toast.success(
        editing ? 'Product updated' : 'Product created'
      );

      setForm(blank);
      setEditing(null);
      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  // Edit product
  const edit = p => {
    setEditing(p.id);

    setForm({
      name: p.name,
      description: p.description || '',
      price: p.price,
      stock: p.stock,
      brand: p.brand,
      imageUrl: p.imageUrl,
      categoryId: p.categoryId
    });

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  };

  // Delete product
  const del = async id => {
    try {
      await api.delete(`/api/products/${id}`);

      toast.success('Product deleted');
      setDeleteId(null);
      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  // Create category
  const saveCategory = async e => {
    e.preventDefault();

    try {
      await api.post('/api/categories', catForm);

      setCatForm({
        name: '',
        description: ''
      });

      toast.success('Category created');
      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  // Update order status
  const updateStatus = async (order, status) => {
    try {
      await api.patch(
        `/api/admin/orders/${order.orderId}/status`,
        {
          status,
          trackingNumber:
            status === 'SHIPPED'
              ? String(tracking[order.orderId] || '').trim()
              : ''
        }
      );

      toast.success('Order status updated');
      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  // Review cancellation
  const reviewCancellation = async (orderId, decision) => {
    setBusyId(orderId);

    try {
      const { data } = await api.patch(
        `/api/admin/orders/${orderId}/cancellation`,
        {
          decision,
          adminNote: notes[orderId] || ''
        }
      );

      toast.success(
        data.message || `Cancellation ${decision.toLowerCase()}d`
      );

      setNotes(previous => ({
        ...previous,
        [orderId]: ''
      }));

      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusyId('');
    }
  };

  // Complete refund
  const completeRefund = async orderId => {
    const refundReference = String(
      refundRefs[orderId] || ''
    ).trim();

    if (!refundReference) {
      return toast.error(
        'Enter the refund transaction reference'
      );
    }

    setBusyId(orderId);

    try {
      const { data } = await api.patch(
        `/api/admin/orders/${orderId}/refund`,
        { refundReference }
      );

      toast.success(
        data.message || 'Refund marked as completed'
      );

      setRefundRefs(previous => ({
        ...previous,
        [orderId]: ''
      }));

      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusyId('');
    }
  };

  // Approve or reject UPI payment
  const reviewPayment = async (id, decision) => {
    setBusyId(id);

    try {
      await api.patch(
        `/api/admin/payments/${id}/review`,
        { decision }
      );

      toast.success(
        decision === 'APPROVE'
          ? 'Payment approved'
          : 'Payment rejected'
      );

      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusyId('');
    }
  };

  const money = value =>
    Number(value || 0).toLocaleString('en-IN');

  const date = value =>
    value
      ? new Date(value).toLocaleString('en-IN')
      : '—';

  const id = value =>
    String(value || '').slice(-9).toUpperCase();

  // Admin navigation with dynamic UPI count
  const tabs = [
    ['products', <Package size={17} />, 'Products'],
    ['categories', <Tags size={17} />, 'Categories'],
    ['orders', <Truck size={17} />, 'Orders'],
    [
      'cancellations',
      <ClipboardList size={17} />,
      `Cancellation requests${requests.length ? ` (${requests.length})` : ''}`
    ],
    [
      'payments',
      <CreditCard size={17} />,
      `UPI verification${pendingPayments ? ` (${pendingPayments})` : ''}`
    ]
  ];

  return (
    <div className="wrap page-shell">
      <div className="breadcrumb">
        ShopSphere <span>/</span> Admin workspace
      </div>

      <div className="listing-heading">
        <span className="eyebrow">STORE MANAGEMENT</span>
        <h1>
          Admin <em>workspace.</em>
        </h1>
        <p className="muted">
          Manage catalogue, orders, customer requests and refunds.
        </p>
      </div>

      {/* MOBILE SCROLLABLE ADMIN NAVIGATION */}
      <div
        className="admin-tabs"
        style={{
          display: 'flex',
          flexWrap: 'nowrap',
          overflowX: 'auto',
          overflowY: 'hidden',
          whiteSpace: 'nowrap',
          WebkitOverflowScrolling: 'touch',
          scrollbarWidth: 'thin',
          maxWidth: '100%',
          touchAction: 'pan-x'
        }}
      >
        {tabs.map(([key, icon, label]) => (
          <button
            key={key}
            type="button"
            className={tab === key ? 'active' : ''}
            onClick={() => setTab(key)}
            style={{
              flex: '0 0 auto',
              whiteSpace: 'nowrap'
            }}
          >
            {icon}
            {label}
          </button>
        ))}
      </div>

      {/* PRODUCTS */}
      {tab === 'products' && (
        <>
          <form
            className="admin-form"
            onSubmit={submitProduct}
          >
            <h2>
              {editing ? 'Edit product' : 'Add a product'}
            </h2>

            <div className="admin-form-grid">
              {[
                ['name', 'Product name'],
                ['brand', 'Brand'],
                ['price', 'Price (₹)'],
                ['stock', 'Stock'],
                ['imageUrl', 'Image URL']
              ].map(([key, label]) => (
                <label
                  className="field-label"
                  key={key}
                >
                  {label}
                  <input
                    required
                    value={form[key]}
                    onChange={e =>
                      setForm({
                        ...form,
                        [key]: e.target.value
                      })
                    }
                  />
                </label>
              ))}

              <label className="field-label">
                Category
                <select
                  required
                  value={form.categoryId}
                  onChange={e =>
                    setForm({
                      ...form,
                      categoryId: e.target.value
                    })
                  }
                >
                  <option value="">Choose category</option>

                  {categories.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field-label span-2">
                Description
                <textarea
                  value={form.description}
                  onChange={e =>
                    setForm({
                      ...form,
                      description: e.target.value
                    })
                  }
                />
              </label>
            </div>

            <div className="admin-form-actions">
              <button className="primary-btn">
                <Plus size={17} />
                {editing ? 'Save changes' : 'Create product'}
              </button>

              {editing && (
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => {
                    setEditing(null);
                    setForm(blank);
                  }}
                >
                  Cancel edit
                </button>
              )}
            </div>
          </form>

          <div className="admin-table-wrap">
            <h2>
              Product catalogue <small>{products.length} records</small>
            </h2>

            <div className="admin-table">
              {products.map(p => (
                <div className="admin-row" key={p.id}>
                  <img
                    src={p.imageUrl}
                    alt={p.name}
                    onError={e => {
                      e.currentTarget.style.visibility = 'hidden';
                    }}
                  />

                  <div>
                    <b>{p.name}</b>
                    <span>{p.brand} · {p.categoryName}</span>
                  </div>

                  <strong>₹{money(p.price)}</strong>
                  <span>{p.stock} in stock</span>

                  <div className="admin-row-actions">
                    <button
                      type="button"
                      onClick={() => edit(p)}
                      title="Edit"
                    >
                      <Edit3 />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setDeleteId(
                          deleteId === p.id ? null : p.id
                        )
                      }
                      title="Delete"
                    >
                      <Trash2 />
                    </button>

                    {deleteId === p.id && (
                      <button
                        type="button"
                        className="confirm-delete"
                        onClick={() => del(p.id)}
                      >
                        Confirm
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* CATEGORIES */}
      {tab === 'categories' && (
        <>
          <form
            className="admin-form category-admin"
            onSubmit={saveCategory}
          >
            <h2>Create a category</h2>

            <div className="admin-form-grid">
              <label className="field-label">
                Category name
                <input
                  required
                  value={catForm.name}
                  onChange={e =>
                    setCatForm({
                      ...catForm,
                      name: e.target.value
                    })
                  }
                />
              </label>

              <label className="field-label">
                Description
                <input
                  value={catForm.description}
                  onChange={e =>
                    setCatForm({
                      ...catForm,
                      description: e.target.value
                    })
                  }
                />
              </label>
            </div>

            <button className="primary-btn">
              <Plus size={17} /> Create category
            </button>
          </form>

          <div className="category-admin-list">
            {categories.map(c => (
              <div key={c.id}>
                <Tags />
                <b>{c.name}</b>
                <span>{c.description}</span>
                <small>
                  {c.active ? 'Active' : 'Inactive'}
                </small>
              </div>
            ))}
          </div>
        </>
      )}

      {/* ORDERS */}
      {tab === 'orders' && (
        <div className="admin-table-wrap">
          <h2>
            Order fulfilment <small>{orders.length} orders</small>
          </h2>

          {orders.map(o => (
            <article
              className="admin-order-card"
              key={o.orderId}
            >
              <div className="admin-order-copy">
                <b>#{id(o.orderId)}</b>

                <span>
                  {o.items?.map(item => item.productName).join(', ')}
                  {' · '}₹{money(o.totalAmount)}
                </span>

                <small>
                  {o.status} · {date(o.createdAt)}
                </small>

                {o.cancellationRequestStatus === 'PENDING' && (
                  <small className="order-request-status">
                    Cancellation request awaiting review
                  </small>
                )}
              </div>

              {o.status !== 'CANCELLED' && (
                <div className="admin-order-controls">
                  <select
                    value={o.status}
                    onChange={e =>
                      updateStatus(o, e.target.value)
                    }
                  >
                    {!statuses.includes(o.status) && (
                      <option value={o.status}>
                        {o.status}
                      </option>
                    )}

                    {statuses.map(status => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>

                  {o.status === 'SHIPPED' && (
                    <>
                      <input
                        value={
                          tracking[o.orderId] ??
                          o.trackingNumber ??
                          ''
                        }
                        placeholder="Tracking number"
                        onChange={e =>
                          setTracking(previous => ({
                            ...previous,
                            [o.orderId]: e.target.value
                          }))
                        }
                      />

                      <button
                        type="button"
                        className="secondary-btn"
                        onClick={() =>
                          updateStatus(o, 'SHIPPED')
                        }
                      >
                        Save tracking
                      </button>
                    </>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* CANCELLATION REQUESTS */}
      {tab === 'cancellations' && (
        <div className="admin-table-wrap">
          <div className="admin-section-heading">
            <div>
              <h2>
                Cancellation requests{' '}
                <small>{requests.length} pending review</small>
              </h2>

              <p className="muted">
                Review the customer reason and payment verification
                before deciding.
              </p>
            </div>

            <button
              className="secondary-btn"
              type="button"
              onClick={load}
            >
              <RefreshCw size={16} /> Refresh
            </button>
          </div>

          {requests.length ? (
            requests.map(o => (
              <article
                className="admin-cancellation-card"
                key={o.orderId}
              >
                <div className="admin-cancellation-header">
                  <div>
                    <b>Order #{id(o.orderId)}</b>
                    <small>
                      Requested {date(o.cancellationRequestedAt)}
                    </small>
                  </div>

                  <span className="status pending">
                    PENDING REVIEW
                  </span>
                </div>

                <div className="admin-cancellation-grid">
                  <div>
                    <span>Customer</span>
                    <b>{o.customer?.name || 'Customer'}</b>
                    <small>
                      {o.customer?.email || 'Email unavailable'}
                    </small>
                  </div>

                  <div>
                    <span>Amount</span>
                    <b>₹{money(o.totalAmount)}</b>
                  </div>

                  <div>
                    <span>Order status</span>
                    <b>{o.status}</b>
                  </div>

                  <div>
                    <span>Payment</span>
                    <b>
                      {o.paymentMethod || 'Not selected'} ·{' '}
                      {o.paymentStatus || 'NOT_FOUND'}
                    </b>
                  </div>
                </div>

                <div className="admin-cancellation-reason">
                  <b>
                    Reason: {o.cancellationReason || 'Not provided'}
                  </b>
                  <p>
                    {o.cancellationDetails || 'No additional details.'}
                  </p>
                </div>

                <div className="admin-request-products">
                  {o.items?.map((item, index) => (
                    <div key={item.productId || index}>
                      <img
                        src={
                          item.imageUrl ||
                          'https://placehold.co/72x72/f3f6f4/597264?text=Item'
                        }
                        alt={item.productName}
                      />

                      <span>
                        {item.productName} × {item.quantity}
                      </span>

                      <b>₹{money(item.subTotal)}</b>
                    </div>
                  ))}
                </div>

                {o.paymentMethod === 'UPI' &&
                  ['PENDING', 'PENDING_VERIFICATION'].includes(
                    o.paymentStatus
                  ) && (
                    <p className="admin-warning">
                      Review this UPI payment in the UPI Verification
                      tab before approving cancellation.
                    </p>
                  )}

                <label className="field-label">
                  Admin note (optional)
                  <textarea
                    rows="2"
                    value={notes[o.orderId] || ''}
                    onChange={e =>
                      setNotes(previous => ({
                        ...previous,
                        [o.orderId]: e.target.value
                      }))
                    }
                    placeholder="Reason for your decision..."
                  />
                </label>

                <div className="admin-cancellation-actions">
                  <button
                    className="primary-btn"
                    disabled={busyId === o.orderId}
                    onClick={() =>
                      reviewCancellation(o.orderId, 'APPROVE')
                    }
                  >
                    <CheckCircle2 size={17} />
                    Approve cancellation
                  </button>

                  <button
                    className="secondary-btn"
                    disabled={busyId === o.orderId}
                    onClick={() =>
                      reviewCancellation(o.orderId, 'REJECT')
                    }
                  >
                    <XCircle size={17} />
                    Reject request
                  </button>
                </div>
              </article>
            ))
          ) : (
            <div className="empty-state">
              <ClipboardList size={34} />
              <h3>No pending cancellation requests</h3>
              <p>New customer requests will appear here.</p>
            </div>
          )}

          {/* REFUNDS */}
          <div className="admin-refunds">
            <h2>UPI refunds awaiting completion</h2>

            {orders.filter(
              o =>
                o.status === 'CANCELLED' &&
                o.refundStatus === 'PENDING'
            ).length ? (
              orders
                .filter(
                  o =>
                    o.status === 'CANCELLED' &&
                    o.refundStatus === 'PENDING'
                )
                .map(o => (
                  <article
                    className="admin-refund-card"
                    key={o.orderId}
                  >
                    <div>
                      <b>Order #{id(o.orderId)}</b>
                      <span>
                        Refund amount: ₹{money(o.totalAmount)}
                      </span>
                      <small>
                        Verified UPI payment · Refund pending
                      </small>
                    </div>

                    <div className="admin-refund-controls">
                      <input
                        value={refundRefs[o.orderId] || ''}
                        onChange={e =>
                          setRefundRefs(previous => ({
                            ...previous,
                            [o.orderId]: e.target.value
                          }))
                        }
                        placeholder="Actual UPI refund reference"
                      />

                      <button
                        className="primary-btn"
                        disabled={busyId === o.orderId}
                        onClick={() =>
                          completeRefund(o.orderId)
                        }
                      >
                        <Wallet size={16} /> Mark refunded
                      </button>
                    </div>
                  </article>
                ))
            ) : (
              <p className="muted">
                No UPI refunds are waiting for completion.
              </p>
            )}
          </div>
        </div>
      )}

      {/* UPI PAYMENT VERIFICATION */}
      {tab === 'payments' && (
        <div className="admin-table-wrap">
          <div className="admin-section-heading">
            <div>
              <h2>
                UPI payment verification{' '}
                <small>{pendingPayments} awaiting review</small>
              </h2>
            </div>

            <button
              className="secondary-btn"
              type="button"
              onClick={load}
            >
              <RefreshCw size={16} /> Refresh
            </button>
          </div>

          {payments.length ? (
            payments.map(p => (
              <article
                className="payment-admin-card"
                key={p.id}
              >
                <div>
                  <b>
                    {p.user?.name ||
                      p.user?.email ||
                      'Customer'}
                  </b>

                  <span>
                    {p.user?.email} · Order #{id(p.orderId)}
                  </span>

                  <strong>₹{money(p.amount)}</strong>

                  <small>
                    Reference: {p.transactionReference || 'Not provided'}
                    {' · '}
                    {date(p.createdAt)}
                  </small>

                  <span className="status">
                    {p.paymentStatus}
                  </span>
                </div>

                {p.proofDataUrl && (
                  <button
                    type="button"
                    className="payment-proof-preview-button"
                    onClick={() => setSelectedProof({
                      src: p.proofDataUrl,
                      customer: p.user?.name || p.user?.email || 'Customer',
                      orderId: p.orderId
                    })}
                    aria-label="View uploaded payment screenshot"
                    style={{
                      display: 'block',
                      width: '100%',
                      maxWidth: '220px',
                      padding: 0,
                      margin: '14px 0',
                      border: '1px solid var(--border, #e5e7eb)',
                      borderRadius: '10px',
                      overflow: 'hidden',
                      background: '#fff',
                      cursor: 'zoom-in'
                    }}
                  >
                    <img
                      className="payment-proof-thumb"
                      src={p.proofDataUrl}
                      alt="Uploaded customer payment proof — click to enlarge"
                      style={{
                        display: 'block',
                        width: '100%',
                        height: 'auto',
                        maxHeight: '180px',
                        objectFit: 'contain'
                      }}
                    />
                    <span style={{ display: 'block', padding: '7px 9px', fontSize: '12px' }}>
                      View payment screenshot
                    </span>
                  </button>
                )}

                {p.paymentStatus === 'PENDING_VERIFICATION' && (
                  <div className="admin-row-actions">
                    <button
                      title="Approve payment"
                      disabled={busyId === p.id}
                      onClick={() =>
                        reviewPayment(p.id, 'APPROVE')
                      }
                    >
                      <CheckCircle2 />
                    </button>

                    <button
                      title="Reject payment"
                      disabled={busyId === p.id}
                      onClick={() =>
                        reviewPayment(p.id, 'REJECT')
                      }
                    >
                      <XCircle />
                    </button>
                  </div>
                )}
              </article>
            ))
          ) : (
            <div className="empty-state">
              <h3>No UPI submissions yet</h3>
              <p>
                Customer payment screenshots will appear here.
              </p>
            </div>
          )}
        </div>
      )}

      {/* FULL-SIZE UPI PAYMENT PROOF PREVIEW */}
      {selectedProof && (
        <div
          role="presentation"
          onClick={() => setSelectedProof(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            background: 'rgba(10, 20, 16, 0.82)'
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Payment screenshot preview"
            onClick={event => event.stopPropagation()}
            style={{
              position: 'relative',
              width: 'min(100%, 900px)',
              maxHeight: '92vh',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              padding: '14px',
              borderRadius: '14px',
              background: '#fff',
              boxShadow: '0 20px 60px rgba(0,0,0,.35)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
              <div style={{ minWidth: 0 }}>
                <strong style={{ display: 'block' }}>Payment screenshot</strong>
                <small style={{ display: 'block', overflowWrap: 'anywhere' }}>
                  {selectedProof.customer} · Order #{id(selectedProof.orderId)}
                </small>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProof(null)}
                aria-label="Close payment screenshot"
                style={{ flex: '0 0 auto', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '40px', height: '40px', border: 0, borderRadius: '50%', background: '#eef2ef', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>
            <div style={{ overflow: 'auto', textAlign: 'center', minHeight: 0 }}>
              <img
                src={selectedProof.src}
                alt="Full-size uploaded UPI payment proof"
                style={{ display: 'inline-block', maxWidth: '100%', maxHeight: 'calc(92vh - 105px)', width: 'auto', height: 'auto', objectFit: 'contain' }}
              />
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
