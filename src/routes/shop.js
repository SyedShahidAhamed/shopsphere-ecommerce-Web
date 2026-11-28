
import { Router } from 'express';
import mongoose from 'mongoose';
import crypto from 'crypto';
import { cloudinaryConfigured, signCloudinaryUpload } from '../config/cloudinary.js';

import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import ActionOtp from '../models/ActionOtp.js';
import User from '../models/User.js';
import Wishlist from '../models/Wishlist.js';

import { protect, adminOnly } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

import {
  sendActionOtpEmail,
  sendOrderEmail,
  sendPaymentStatusEmail,
  sendOrderStatusEmail,
  sendPaymentSubmittedEmail,
  sendOrderCancellationEmail
} from '../services/email.js';

const router = Router();
router.use(protect);

const hashOtp = otp =>
  crypto.createHash('sha256').update(otp).digest('hex');

const orderDto = o => ({
  orderId: o._id,
  status: o.status,
  totalAmount: o.totalAmount,
  shippingAddress: o.shippingAddress,
  paymentMethod: o.paymentMethod,
  createdAt: o.createdAt,
  updatedAt: o.updatedAt,
  trackingNumber: o.trackingNumber || '',
  estimatedDelivery: o.estimatedDelivery || null,
  cancellationReason: o.cancellationReason || '',
  cancellationDetails: o.cancellationDetails || '',
  cancellationRequestStatus: o.cancellationRequestStatus || 'NONE',
  cancellationRequestedAt: o.cancellationRequestedAt || null,
  cancellationReviewedAt: o.cancellationReviewedAt || null,
  cancellationAdminNote: o.cancellationAdminNote || '',
  refundStatus: o.refundStatus || 'NOT_REQUIRED',
  refundReference: o.refundReference || '',
  refundedAt: o.refundedAt || null,
  statusHistory: o.statusHistory || [],
  items: o.items.map(i => ({
    productId: i.product,
    productName: i.productName,
    imageUrl: i.imageUrl,
    quantity: i.quantity,
    priceAtPurchase: i.priceAtPurchase,
    subTotal: Number(
      (i.priceAtPurchase * i.quantity).toFixed(2)
    )
  }))
});

const cartDto = cart => ({
  cartId: cart._id,
  items: cart.items
    .filter(i => i.product)
    .map(i => ({
      itemId: i._id,
      id: i._id,
      productId: i.product._id,
      productName: i.product.name,
      imageUrl: i.product.imageUrl,
      unitPrice: i.product.price,
      quantity: i.quantity,
      subtotal: Number(
        (i.product.price * i.quantity).toFixed(2)
      )
    })),
  totalAmount: Number(
    cart.items.reduce(
      (s, i) =>
        s + (i.product ? i.product.price * i.quantity : 0),
      0
    ).toFixed(2)
  )
});

async function getCart(userId) {
  let cart = await Cart.findOne({ user: userId })
    .populate('items.product');

  if (!cart) {
    cart = await Cart.create({
      user: userId,
      items: []
    });
  }

  return cart;
}

// ==========================================
// CART ROUTES
// ==========================================

router.get('/cart', asyncHandler(async (req, res) => {
  res.json(cartDto(await getCart(req.user._id)));
}));

router.post('/cart/add', asyncHandler(async (req, res) => {
  const product = await Product.findOne({
    _id: req.body.productId,
    active: true
  });

  const qty = Math.max(
    1,
    Number(req.body.quantity) || 1
  );

  if (!product) {
    return res.status(404).json({
      message: 'Product not found'
    });
  }

  if (product.stock < qty) {
    return res.status(400).json({
      message: 'Not enough stock available'
    });
  }

  const cart = await getCart(req.user._id);

  const item = cart.items.find(
    i => i.product.toString() === product._id.toString()
  );

  if (item) {
    item.quantity += qty;
  } else {
    cart.items.push({
      product: product._id,
      quantity: qty
    });
  }

  await cart.save();
  await cart.populate('items.product');

  res.status(201).json(cartDto(cart));
}));

router.put('/cart/items/:itemId', asyncHandler(async (req, res) => {
  const qty = Number(req.body.quantity);

  if (!Number.isInteger(qty) || qty < 1) {
    return res.status(400).json({
      message: 'Quantity must be at least 1'
    });
  }

  const cart = await getCart(req.user._id);
  const item = cart.items.id(req.params.itemId);

  if (!item) {
    return res.status(404).json({
      message: 'Cart item not found'
    });
  }

  const product = await Product.findById(item.product);

  if (!product || product.stock < qty) {
    return res.status(400).json({
      message: 'Requested quantity is not available'
    });
  }

  item.quantity = qty;

  await cart.save();
  await cart.populate('items.product');

  res.json(cartDto(cart));
}));

router.delete('/cart/items/:itemId', asyncHandler(async (req, res) => {
  const cart = await getCart(req.user._id);
  const item = cart.items.id(req.params.itemId);

  if (!item) {
    return res.status(404).json({
      message: 'Cart item not found'
    });
  }

  item.deleteOne();

  await cart.save();
  await cart.populate('items.product');

  res.json(cartDto(cart));
}));

router.delete('/cart', asyncHandler(async (req, res) => {
  await Cart.findOneAndUpdate(
    { user: req.user._id },
    { $set: { items: [] } }
  );

  res.status(204).end();
}));

// ==========================================
// WISHLIST ROUTES
// ==========================================

router.get('/wishlist', asyncHandler(async (req, res) => {
  const row = await Wishlist.findOne({
    user: req.user._id
  }).populate({
    path: 'products',
    match: { active: true }
  });

  res.json({
    items: (row?.products || []).map(p => ({
      id: p._id,
      productId: p._id,
      name: p.name,
      price: p.price,
      imageUrl: p.imageUrl,
      stock: p.stock,
      brand: p.brand
    }))
  });
}));

router.post('/wishlist/:productId', asyncHandler(async (req, res) => {
  const p = await Product.findOne({
    _id: req.params.productId,
    active: true
  });

  if (!p) {
    return res.status(404).json({
      message: 'Product not found'
    });
  }

  const row = await Wishlist.findOneAndUpdate(
    { user: req.user._id },
    { $addToSet: { products: p._id } },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true
    }
  ).populate('products');

  res.status(201).json({
    message: 'Added to your wishlist',
    count: row.products.length
  });
}));

router.delete('/wishlist/:productId', asyncHandler(async (req, res) => {
  await Wishlist.findOneAndUpdate(
    { user: req.user._id },
    { $pull: { products: req.params.productId } }
  );

  res.json({
    message: 'Removed from your wishlist'
  });
}));

router.delete('/wishlist', asyncHandler(async (req, res) => {
  await Wishlist.findOneAndUpdate(
    { user: req.user._id },
    { $set: { products: [] } }
  );

  res.json({
    message: 'Wishlist cleared'
  });
}));

// ==========================================
// CHECKOUT OTP ROUTES
// ==========================================

router.post('/orders/checkout/request-otp', asyncHandler(async (req, res) => {
  const address = String(
    req.body.shippingAddress || ''
  ).trim();

  if (address.length < 8 || address.length > 500) {
    return res.status(400).json({
      message: 'Enter a valid shipping address'
    });
  }

  const cart = await getCart(req.user._id);

  if (!cart.items.length) {
    return res.status(400).json({
      message: 'Your cart is empty'
    });
  }

  const user = await User.findById(req.user._id);

  if (!user?.email) {
    return res.status(400).json({
      message: 'Your account email is unavailable'
    });
  }

  const purpose = 'ORDER_CONFIRMATION';
  const email = user.email;

  const existing = await ActionOtp.findOne({
    email,
    purpose
  });

  const wait =
    Number(process.env.OTP_RESEND_SECONDS || 60) * 1000 -
    (Date.now() - (existing?.lastSentAt?.getTime() || 0));

  if (existing && wait > 0) {
    return res.status(429).json({
      message: `Please wait ${Math.ceil(wait / 1000)} seconds before requesting another code`
    });
  }

  const otp = String(crypto.randomInt(100000, 1000000));

  await ActionOtp.findOneAndUpdate(
    { email, purpose },
    {
      email,
      purpose,
      user: user._id,
      otpHash: hashOtp(otp),
      expiresAt: new Date(
        Date.now() +
        Number(process.env.OTP_EXPIRES_MINUTES || 10) * 60000
      ),
      lastSentAt: new Date(),
      attempts: 0,
      payload: {
        shippingAddress: address
      }
    },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true
    }
  );

  await sendActionOtpEmail(
    email,
    user.name,
    otp,
    purpose
  );

  res.json({
    success: true,
    message: 'Order confirmation code sent to your registered email',
    email
  });
}));

router.post('/orders/checkout/verify-otp', asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const otp = String(req.body.otp || '').trim();

  const record = await ActionOtp.findOne({
    email: user.email,
    purpose: 'ORDER_CONFIRMATION',
    user: user._id
  });

  if (!record || record.expiresAt < Date.now()) {
    return res.status(400).json({
      message: 'Order confirmation code expired. Request a new code'
    });
  }

  if (record.attempts >= 5) {
    await record.deleteOne();

    return res.status(429).json({
      message: 'Too many incorrect attempts. Request a new code'
    });
  }

  if (
    !/^\d{6}$/.test(otp) ||
    !crypto.timingSafeEqual(
      Buffer.from(hashOtp(otp)),
      Buffer.from(record.otpHash)
    )
  ) {
    record.attempts++;
    await record.save();

    return res.status(400).json({
      message: 'Incorrect verification code'
    });
  }

  const cart = await getCart(req.user._id);

  if (!cart.items.length) {
    return res.status(400).json({
      message: 'Your cart is empty'
    });
  }

  const items = [];
  let total = 0;

  for (const ci of cart.items) {
    const p = await Product.findById(ci.product);

    if (!p || !p.active) {
      return res.status(400).json({
        message: 'A product in your cart is no longer available'
      });
    }

    if (p.stock < ci.quantity) {
      return res.status(400).json({
        message: `Insufficient stock for ${p.name}`
      });
    }

    items.push({
      product: p._id,
      productName: p.name,
      imageUrl: p.imageUrl,
      quantity: ci.quantity,
      priceAtPurchase: p.price
    });

    total += p.price * ci.quantity;
  }

  const reserved = [];

  for (const ci of cart.items) {
    const result = await Product.updateOne(
      {
        _id: ci.product,
        active: true,
        stock: { $gte: ci.quantity }
      },
      {
        $inc: { stock: -ci.quantity }
      }
    );

    if (!result.modifiedCount) {
      for (const r of reserved) {
        await Product.updateOne(
          { _id: r.product },
          { $inc: { stock: r.quantity } }
        );
      }

      return res.status(409).json({
        message: 'Stock changed while confirming. Please review your cart'
      });
    }

    reserved.push({
      product: ci.product,
      quantity: ci.quantity
    });
  }

  const order = await Order.create({
    user: req.user._id,
    items,
    totalAmount: Number(total.toFixed(2)),
    shippingAddress: record.payload.shippingAddress,
    status: 'PLACED',
    statusHistory: [{
      status: 'PLACED',
      at: new Date(),
      note: 'Order placed successfully'
    }]
  });

  cart.items = [];
  await cart.save();
  await record.deleteOne();

  res.status(201).json(orderDto(order));
}));

router.post('/orders/checkout', asyncHandler(async (req, res) => {
  res.status(410).json({
    message: 'Email confirmation is required. Use /orders/checkout/request-otp and /orders/checkout/verify-otp'
  });
}));

// ==========================================
// ORDER ROUTES
// ==========================================

router.get('/orders', asyncHandler(async (req, res) => {
  const orders = await Order.find({
    user: req.user._id
  }).sort({ createdAt: -1 });

  res.json(orders.map(orderDto));
}));

router.get('/orders/:orderId', asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.orderId)) {
    return res.status(404).json({
      message: 'Order not found'
    });
  }

  const o = await Order.findOne({
    _id: req.params.orderId,
    user: req.user._id
  });

  if (!o) {
    return res.status(404).json({
      message: 'Order not found'
    });
  }

  res.json(orderDto(o));
}));

// ==========================================
// CUSTOMER ORDER CANCELLATION
// ==========================================

router.put('/orders/:orderId/cancel', asyncHandler(async (req, res) => {
  const order = await Order.findOne({
    _id: req.params.orderId,
    user: req.user._id
  });

  if (!order) {
    return res.status(404).json({ message: 'Order not found' });
  }

  if (['SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'].includes(order.status)) {
    return res.status(400).json({ message: 'This order can no longer be cancelled' });
  }

  if (order.cancellationRequestStatus === 'PENDING') {
    return res.status(409).json({ message: 'Your cancellation request is already awaiting admin review' });
  }

  if (order.cancellationRequestStatus === 'APPROVED') {
    return res.status(409).json({ message: 'This order has already been cancelled' });
  }

  const reason = String(req.body.reason || '').trim();
  const details = String(req.body.details || '').trim();

  if (!reason) {
    return res.status(400).json({ message: 'Please select a cancellation reason' });
  }

  if (reason === 'Other' && details.length < 3) {
    return res.status(400).json({ message: 'Please explain your reason' });
  }

  order.cancellationReason = reason;
  order.cancellationDetails = details.slice(0, 500);
  order.cancellationRequestStatus = 'PENDING';
  order.cancellationRequestedAt = new Date();
  order.cancellationReviewedAt = null;
  order.cancellationReviewedBy = null;
  order.cancellationAdminNote = '';

  await order.save();

  res.json({
    success: true,
    message: 'Cancellation request submitted. Please wait for admin approval.',
    order: orderDto(order)
  });
}));

// ==========================================
// ADMIN ORDER ROUTES
// ==========================================

router.get('/admin/orders', adminOnly, asyncHandler(async (req, res) => {
  const rows = await Order.find()
    .sort({ createdAt: -1 })
    .limit(300);

  res.json(rows.map(orderDto));
}));

// ==========================================
// ADMIN CANCELLATION & REFUND ROUTES
// ==========================================

router.get('/admin/cancellation-requests', adminOnly, asyncHandler(async (req, res) => {
  const rows = await Order.find({ cancellationRequestStatus: 'PENDING' })
    .populate('user', 'name email')
    .sort({ cancellationRequestedAt: -1 });

  const requests = await Promise.all(rows.map(async order => {
    const payment = await Payment.findOne({ order: order._id })
      .select('paymentMethod paymentStatus transactionReference');

    return {
      ...orderDto(order),
      customer: order.user ? { name: order.user.name, email: order.user.email } : null,
      paymentStatus: payment?.paymentStatus || 'NOT_FOUND',
      paymentMethod: payment?.paymentMethod || order.paymentMethod,
      transactionReference: payment?.transactionReference || ''
    };
  }));

  res.json(requests);
}));

router.patch('/admin/orders/:orderId/cancellation', adminOnly, asyncHandler(async (req, res) => {
  const decision = String(req.body.decision || '').toUpperCase();
  const adminNote = String(req.body.adminNote || '').trim().slice(0, 500);

  if (!['APPROVE', 'REJECT'].includes(decision)) {
    return res.status(400).json({ message: 'Choose APPROVE or REJECT' });
  }

  const order = await Order.findById(req.params.orderId);
  if (!order) return res.status(404).json({ message: 'Order not found' });

  if (order.cancellationRequestStatus !== 'PENDING') {
    return res.status(409).json({ message: 'This cancellation request has already been reviewed' });
  }

  order.cancellationReviewedAt = new Date();
  order.cancellationReviewedBy = req.user._id;
  order.cancellationAdminNote = adminNote;

  const customer = await User.findById(order.user);

  if (decision === 'REJECT') {
    order.cancellationRequestStatus = 'REJECTED';
    await order.save();

    if (customer?.email) {
      sendOrderStatusEmail(customer.email, customer.name, order, 'CANCELLATION REQUEST REJECTED')
        .catch(error => console.error('Cancellation rejection email failed:', error));
    }

    return res.json({ success: true, message: 'Cancellation request rejected', order: orderDto(order) });
  }

  if (['SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'].includes(order.status)) {
    return res.status(409).json({ message: 'This order can no longer be cancelled' });
  }

  const payment = await Payment.findOne({ order: order._id, user: order.user });

  if (payment?.paymentMethod === 'UPI' && ['PENDING', 'PENDING_VERIFICATION'].includes(payment.paymentStatus)) {
    return res.status(409).json({ message: 'Review the UPI payment before approving this cancellation' });
  }

  order.status = 'CANCELLED';
  order.cancellationRequestStatus = 'APPROVED';
  order.refundStatus = payment?.paymentMethod === 'UPI' && payment.paymentStatus === 'SUCCESS'
    ? 'PENDING'
    : 'NOT_REQUIRED';

  order.statusHistory.push({
    status: 'CANCELLED',
    at: new Date(),
    note: `Cancellation approved by admin. Reason: ${order.cancellationReason}`
  });

  await order.save();

  // Restore stock once, only when a pending request is approved.
  for (const item of order.items) {
    if (item.product) {
      await Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } });
    }
  }

  if (customer?.email) {
    const verifiedUpi = payment?.paymentMethod === 'UPI' && payment.paymentStatus === 'SUCCESS';
    sendOrderCancellationEmail(
      customer.email,
      customer.name,
      order,
      order.cancellationReason,
      order.cancellationDetails,
      verifiedUpi
    ).catch(error => console.error('Cancellation approval email failed:', error));
  }

  res.json({
    success: true,
    message: order.refundStatus === 'PENDING'
      ? 'Cancellation approved. UPI refund is awaiting manual processing.'
      : 'Cancellation approved successfully.',
    order: orderDto(order)
  });
}));

router.patch('/admin/orders/:orderId/refund', adminOnly, asyncHandler(async (req, res) => {
  const refundReference = String(req.body.refundReference || '').trim();

  if (!refundReference) {
    return res.status(400).json({ message: 'Enter the UPI refund transaction reference' });
  }

  const order = await Order.findById(req.params.orderId);
  if (!order) return res.status(404).json({ message: 'Order not found' });

  if (order.status !== 'CANCELLED' || order.cancellationRequestStatus !== 'APPROVED') {
    return res.status(409).json({ message: 'Only approved cancelled orders can be refunded' });
  }

  if (order.paymentMethod !== 'UPI' || order.refundStatus !== 'PENDING') {
    return res.status(409).json({ message: 'This order is not awaiting a UPI refund' });
  }

  order.refundStatus = 'REFUNDED';
  order.refundReference = refundReference.slice(0, 100);
  order.refundedAt = new Date();
  await order.save();

  res.json({ success: true, message: 'Refund marked as completed', order: orderDto(order) });
}));

router.patch('/admin/orders/:orderId/status', adminOnly, asyncHandler(async (req, res) => {
  const allowed = [
    'CONFIRMED',
    'PROCESSING',
    'SHIPPED',
    'OUT_FOR_DELIVERY',
    'DELIVERED'
  ];

  const status = String(
    req.body.status || ''
  ).toUpperCase();

  if (!allowed.includes(status)) {
    return res.status(400).json({
      message: 'Invalid order status'
    });
  }

  const order = await Order.findById(req.params.orderId);

  if (!order) {
    return res.status(404).json({
      message: 'Order not found'
    });
  }

  if (
    order.status === 'CANCELLED' &&
    status !== 'CANCELLED'
  ) {
    return res.status(409).json({
      message: 'Cancelled orders cannot be reopened'
    });
  }

  const wasCancelled = order.status === 'CANCELLED';

  order.status = status;
  order.statusHistory = order.statusHistory || [];

  if (status === 'CANCELLED' && !wasCancelled) {
    for (const item of order.items) {
      if (item.product) {
        await Product.updateOne(
          { _id: item.product },
          { $inc: { stock: item.quantity } }
        );
      }
    }
  }

  order.statusHistory.push({
    status,
    at: new Date(),
    note: String(req.body.note || '').slice(0, 250)
  });

  if (status === 'SHIPPED' && req.body.trackingNumber) {
    order.trackingNumber = String(
      req.body.trackingNumber
    ).slice(0, 100);
  }

  if (
    status === 'CONFIRMED' &&
    !order.estimatedDelivery
  ) {
    order.estimatedDelivery = new Date(
      Date.now() + 5 * 86400000
    );
  }

  await order.save();

  const customer = await User.findById(order.user);

  if (customer?.email) {
    sendOrderStatusEmail(
      customer.email,
      customer.name,
      order,
      status
    ).catch(err => {
      console.error('Order status email failed:', err);
    });
  }

  res.json(orderDto(order));
}));

// ==========================================
// INVOICE ROUTE
// ==========================================

router.get('/orders/:orderId/invoice', asyncHandler(async (req, res) => {
  const o = await Order.findOne({
    _id: req.params.orderId,
    user: req.user._id
  });

  if (!o) {
    return res.status(404).json({
      message: 'Order not found'
    });
  }

  const user = await User.findById(req.user._id)
    .select('name email');

  res.json({
    invoiceNumber: `SS-${o.createdAt.getFullYear()}-${String(o._id).slice(-8).toUpperCase()}`,
    order: orderDto(o),
    customer: user,
    issuedAt: o.createdAt,
    taxIncluded: true
  });
}));

// ==========================================
// PAYMENT ROUTES
// ==========================================

router.get('/payments/order/:orderId', asyncHandler(async (req, res) => {
  const payment = await Payment.findOne({
    order: req.params.orderId,
    user: req.user._id
  }).select(
    'proofDataUrl paymentMethod paymentStatus transactionId transactionReference'
  );

  if (!payment) {
    return res.status(404).json({
      message: 'Payment not found'
    });
  }

  res.json({
    paymentId: payment._id,
    paymentMethod: payment.paymentMethod,
    paymentStatus: payment.paymentStatus,
    transactionId: payment.transactionId,
    transactionReference: payment.transactionReference,
    proofSubmitted: Boolean(payment.proofDataUrl)
  });
}));

router.post('/payments', asyncHandler(async (req, res) => {
  const { orderId, paymentMethod } = req.body;

  if (!['UPI', 'CASH_ON_DELIVERY'].includes(paymentMethod)) {
    return res.status(400).json({
      message: 'Card and Net Banking are temporarily unavailable. Please choose UPI or Cash on Delivery.'
    });
  }

  const order = await Order.findOne({
    _id: orderId,
    user: req.user._id
  });

  if (!order) {
    return res.status(404).json({
      message: 'Order not found'
    });
  }

  let payment = await Payment.findOne({
    order: order._id
  });

  const transactionId =
    `SS-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  const status = 'PENDING';

  if (payment) {
    if (
      payment.paymentMethod !== 'UPI' ||
      payment.paymentStatus !== 'FAILED' ||
      paymentMethod !== 'UPI'
    ) {
      return res.status(409).json({
        message: 'A payment record already exists for this order'
      });
    }

    payment.paymentStatus = status;
    payment.transactionId = transactionId;
    payment.transactionReference = '';
    payment.proofDataUrl = '';
    payment.reviewedAt = undefined;
    payment.reviewedBy = undefined;

    await payment.save();
  } else {
    payment = await Payment.create({
      order: order._id,
      user: req.user._id,
      amount: order.totalAmount,
      paymentMethod,
      paymentStatus: status,
      transactionId
    });
  }

  order.paymentMethod = paymentMethod;

  if (paymentMethod === 'CASH_ON_DELIVERY') {
    order.status = 'CONFIRMED';

    order.statusHistory.push({
      status: 'CONFIRMED',
      at: new Date(),
      note: 'Cash on Delivery selected'
    });
  }

  await order.save();

  const user = await User.findById(req.user._id);

  if (paymentMethod === 'CASH_ON_DELIVERY') {
    sendOrderEmail(
      user.email,
      user.name,
      order,
      'Cash on Delivery'
    ).catch(err => {
      console.error('Order email failed:', err);
    });
  }

  res.status(201).json({
    paymentId: payment._id,
    orderId: order._id,
    amount: payment.amount,
    paymentMethod,
    paymentStatus: payment.paymentStatus,
    transactionId,
    message:
      paymentMethod === 'CASH_ON_DELIVERY'
        ? 'Order placed. Pay the delivery executive when your order arrives.'
        : 'Upload your UPI transaction screenshot for verification.'
  });
}));

// ==========================================
// UPI PAYMENT PROOF
// ==========================================

router.post('/payments/upi-proof-signature', asyncHandler(async (req, res) => {
  const { orderId } = req.body;
  if (!mongoose.isValidObjectId(orderId)) {
    return res.status(400).json({ message: 'Invalid order ID' });
  }
  if (!cloudinaryConfigured()) {
    return res.status(503).json({ message: 'Payment screenshot storage is not configured' });
  }
  const payment = await Payment.findOne({
    order: orderId, user: req.user._id, paymentMethod: 'UPI'
  });
  if (!payment) return res.status(404).json({ message: 'UPI payment record not found' });
  if (!['PENDING', 'FAILED'].includes(payment.paymentStatus)) {
    return res.status(409).json({ message: 'This payment has already been submitted' });
  }
  const timestamp = Math.floor(Date.now() / 1000);
  const publicId = `shopsphere/payment-proofs/${payment._id}-${crypto.randomUUID()}`;
  const paramsToSign = { timestamp, public_id: publicId };
  const signature = signCloudinaryUpload(paramsToSign);
  res.json({
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    timestamp,
    publicId,
    signature
  });
}));

router.post('/payments/upi-proof', asyncHandler(async (req, res) => {
  const { orderId, proofUrl, proofPublicId, transactionReference = '' } = req.body;
  if (
    typeof proofUrl !== 'string' ||
    !/^https:\/\/res\.cloudinary\.com\/[a-zA-Z0-9_-]+\/image\/upload\//.test(proofUrl) ||
    typeof proofPublicId !== 'string' ||
    !proofPublicId.startsWith('shopsphere/payment-proofs/')
  ) {
    return res.status(400).json({ message: 'Upload a valid payment screenshot first' });
  }
  const payment = await Payment.findOne({
    order: orderId, user: req.user._id, paymentMethod: 'UPI'
  });
  if (!payment) return res.status(404).json({ message: 'UPI payment record not found' });
  if (!['PENDING', 'FAILED'].includes(payment.paymentStatus)) {
    return res.status(409).json({ message: 'This payment has already been submitted' });
  }
  payment.paymentStatus = 'PENDING_VERIFICATION';
  payment.proofDataUrl = proofUrl;
  payment.proofPublicId = proofPublicId;
  payment.transactionReference = String(transactionReference).slice(0, 100);
  await payment.save();

  const order = await Order.findById(orderId);
  const user = await User.findById(req.user._id);
  if (order && user) {
    sendPaymentSubmittedEmail(user.email, user.name, order).catch(err => {
      console.error('Payment submission email failed:', err);
    });
  }
  res.json({
    success: true,
    message: 'Payment screenshot submitted. We will verify it and email you with an update.'
  });
}));

// ==========================================
// ADMIN PAYMENT ROUTES
// ==========================================

router.get('/admin/payments', adminOnly, asyncHandler(async (req, res) => {
  const rows = await Payment.find({
    paymentMethod: 'UPI'
  })
    .populate('user', 'name email')
    .populate('order', 'totalAmount status createdAt')
    .sort({ createdAt: -1 });

  res.json(rows.map(p => ({
    id: p._id,
    orderId: p.order?._id,
    amount: p.amount,
    paymentStatus: p.paymentStatus,
    transactionId: p.transactionId,
    transactionReference: p.transactionReference,
    proofDataUrl: p.proofDataUrl,
    proofPublicId: p.proofPublicId,
    user: p.user,
    createdAt: p.createdAt
  })));
}));

router.patch('/admin/payments/:id/review', adminOnly, asyncHandler(async (req, res) => {
  const decision = req.body.decision;

  if (!['APPROVE', 'REJECT'].includes(decision)) {
    return res.status(400).json({
      message: 'Choose APPROVE or REJECT'
    });
  }

  const payment = await Payment.findById(req.params.id)
    .populate('user', 'name email')
    .populate('order');

  if (!payment || payment.paymentMethod !== 'UPI') {
    return res.status(404).json({
      message: 'UPI payment not found'
    });
  }

  if (payment.paymentStatus !== 'PENDING_VERIFICATION') {
    return res.status(409).json({
      message: 'This payment has already been reviewed'
    });
  }

  payment.paymentStatus =
    decision === 'APPROVE' ? 'SUCCESS' : 'FAILED';

  payment.reviewedAt = new Date();
  payment.reviewedBy = req.user._id;

  await payment.save();

  if (payment.order) {
    // Payment review must not overwrite an order awaiting cancellation
    // or an order that has already been cancelled.
    if (
      payment.order.cancellationRequestStatus !== 'PENDING' &&
      payment.order.status !== 'CANCELLED'
    ) {
      if (decision === 'APPROVE') {
        payment.order.status = 'CONFIRMED';
        payment.order.statusHistory.push({
          status: 'CONFIRMED',
          at: new Date(),
          note: 'UPI payment verified by admin'
        });
      } else {
        payment.order.status = 'PLACED';
      }
      await payment.order.save();
    }

    sendPaymentStatusEmail(
      payment.user.email,
      payment.user.name,
      payment.order,
      decision === 'APPROVE' ? 'APPROVED' : 'REJECTED'
    ).catch(err => {
      console.error('Payment email failed:', err);
    });
  }

  res.json({
    success: true,
    paymentStatus: payment.paymentStatus
  });
}));

export default router;
