
import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product'
  },
  productName: String,
  imageUrl: String,
  quantity: {
    type: Number,
    min: 1
  },
  priceAtPurchase: {
    type: Number,
    min: 0
  }
}, { _id: true });

const schema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  items: [itemSchema],

  totalAmount: {
    type: Number,
    required: true,
    min: 0
  },

  status: {
    type: String,
    enum: [
      'PENDING',
      'PLACED',
      'CONFIRMED',
      'PROCESSING',
      'SHIPPED',
      'OUT_FOR_DELIVERY',
      'DELIVERED',
      'CANCELLED'
    ],
    default: 'PENDING'
  },

  shippingAddress: {
    type: String,
    required: true,
    maxlength: 500
  },

  paymentMethod: {
    type: String,
    enum: ['UPI', 'CASH_ON_DELIVERY'],
    default: null
  },

  trackingNumber: {
    type: String,
    default: ''
  },

  estimatedDelivery: Date,

  // Customer cancellation information
  cancellationReason: {
    type: String,
    default: ''
  },

  cancellationDetails: {
    type: String,
    default: ''
  },

  // Admin cancellation decision
  cancellationRequestStatus: {
    type: String,
    enum: ['NONE', 'PENDING', 'APPROVED', 'REJECTED'],
    default: 'NONE'
  },

  cancellationRequestedAt: {
    type: Date,
    default: null
  },

  cancellationReviewedAt: {
    type: Date,
    default: null
  },

  cancellationReviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },

  cancellationAdminNote: {
    type: String,
    default: ''
  },

  // Refund tracking
  refundStatus: {
    type: String,
    enum: [
      'NOT_REQUIRED',
      'PENDING',
      'PROCESSING',
      'REFUNDED',
      'FAILED'
    ],
    default: 'NOT_REQUIRED'
  },

  refundReference: {
    type: String,
    default: ''
  },

  refundedAt: {
    type: Date,
    default: null
  },

  statusHistory: [{
    status: String,
    at: {
      type: Date,
      default: Date.now
    },
    note: {
      type: String,
      default: ''
    }
  }]

}, { timestamps: true });

export default mongoose.model('Order', schema);
