
import nodemailer from 'nodemailer';

const ready = () =>
  Boolean(
    process.env.SMTP_HOST &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASS
  );

async function sendMail({ to, subject, html }) {
  if (!ready()) {
    console.log(`[LOCAL EMAIL] ${subject} -> ${to}`);
    return false;
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE) === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject,
    html
  });

  return true;
}

const safe = s =>
  String(s || '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));

export async function sendOtpEmail(email, name, otp) {
  return sendMail({
    to: email,
    subject: 'Verify your ShopSphere account',
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:32px;color:#24352c">
        <h1 style="color:#245b43">Welcome to ShopSphere</h1>
        <p>Hello ${safe(name)},</p>
        <p>Use this one-time verification code to activate your account:</p>
        <div style="font-size:32px;letter-spacing:10px;font-weight:bold;background:#f1f5f1;padding:20px;text-align:center;border-radius:12px">
          ${safe(otp)}
        </div>
        <p>This code expires in ${process.env.OTP_EXPIRES_MINUTES || 10} minutes.</p>
      </div>
    `
  });
}

export async function sendActionOtpEmail(email, name, otp, purpose) {
  const order = purpose === 'ORDER_CONFIRMATION';

  return sendMail({
    to: email,
    subject: order
      ? 'Confirm your ShopSphere order'
      : 'Reset your ShopSphere password',
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:32px;color:#24352c">
        <h1 style="color:#145f49">ShopSphere</h1>
        <h2>${order ? 'Confirm your order' : 'Password reset code'}</h2>
        <p>Hello ${safe(name)},</p>
        <p>
          ${order
            ? 'Enter this code to confirm your order. Your order is not placed until verification succeeds.'
            : 'Use this code to reset your password.'}
        </p>
        <div style="font-size:32px;letter-spacing:10px;font-weight:bold;background:#f1f5f1;padding:20px;text-align:center;border-radius:12px">
          ${safe(otp)}
        </div>
        <p>This code expires in ${process.env.OTP_EXPIRES_MINUTES || 10} minutes. If you did not request this, ignore this email.</p>
      </div>
    `
  });
}

export async function sendOrderEmail(
  email,
  name,
  order,
  paymentLabel = 'Cash on Delivery'
) {
  const rows = (order.items || []).map(i => `
    <tr>
      <td style="padding:10px;border-bottom:1px solid #eee">
        ${safe(i.productName)} × ${Number(i.quantity || 0)}
      </td>
      <td style="padding:10px;text-align:right;border-bottom:1px solid #eee">
        ₹${Number(i.priceAtPurchase * i.quantity).toLocaleString('en-IN')}
      </td>
    </tr>
  `).join('');

  return sendMail({
    to: email,
    subject: `ShopSphere order placed — ${String(order._id).slice(-8).toUpperCase()}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:620px;margin:auto;padding:28px;color:#24352c">
        <h1 style="color:#145f49">Thank you for your order!</h1>
        <p>Hello ${safe(name)}, your ShopSphere order has been placed.</p>
        <p><b>Order ID:</b> ${safe(order._id)}</p>
        <table style="width:100%;border-collapse:collapse">${rows}</table>
        <h2 style="text-align:right;color:#145f49">
          Total: ₹${Number(order.totalAmount || 0).toLocaleString('en-IN')}
        </h2>
        <p><b>Payment:</b> ${safe(paymentLabel)}</p>
        <p><b>Delivery address:</b> ${safe(order.shippingAddress)}</p>
        <p>Thank you for shopping with ShopSphere.</p>
      </div>
    `
  });
}

export async function sendPaymentStatusEmail(email, name, order, status) {
  return sendMail({
    to: email,
    subject: `ShopSphere payment ${String(status).toLowerCase()}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:30px;color:#24352c">
        <h1 style="color:#145f49">Payment update</h1>
        <p>Hello ${safe(name)}, your UPI payment for order ${safe(order._id)} has been <b>${safe(status)}</b>.</p>
        <p>Thank you for shopping with ShopSphere.</p>
      </div>
    `
  });
}

export async function sendOrderStatusEmail(email, name, order, status) {
  const readableStatus = String(status).replaceAll('_', ' ');

  return sendMail({
    to: email,
    subject: `ShopSphere order update — ${readableStatus}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:30px;color:#24352c">
        <h1 style="color:#145f49">Your order has an update</h1>
        <p>Hello ${safe(name)}, the status of your ShopSphere order <b>${safe(order._id)}</b> is now <b>${safe(readableStatus)}</b>.</p>
        ${order.trackingNumber
          ? `<p><b>Tracking reference:</b> ${safe(order.trackingNumber)}</p>`
          : ''}
        ${order.estimatedDelivery
          ? `<p><b>Estimated delivery:</b> ${new Date(order.estimatedDelivery).toLocaleDateString('en-IN')}</p>`
          : ''}
        <p>Thank you for shopping with ShopSphere.</p>
      </div>
    `
  });
}

export async function sendPaymentSubmittedEmail(email, name, order) {
  return sendMail({
    to: email,
    subject: `ShopSphere payment received for review — ${String(order._id).slice(-8).toUpperCase()}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:30px;color:#24352c">
        <h1 style="color:#145f49">Payment proof received</h1>
        <p>Hello ${safe(name)}, we received your UPI payment screenshot for order <b>${safe(order._id)}</b>.</p>
        <p>Your payment is <b>pending verification</b>. We will email you again after our team reviews it. Your order is not marked paid until verification is complete.</p>
        <p>ShopSphere Customer Care</p>
      </div>
    `
  });
}

// NEW: Order cancellation email
export async function sendOrderCancellationEmail(
  email,
  name,
  order,
  reason,
  details = '',
  paymentVerified = false
) {
  const isUpi = order.paymentMethod === 'UPI';
  const shortId = String(order._id).slice(-8).toUpperCase();

  const refundSection = isUpi && paymentVerified
    ? `
      <div style="
        margin:24px 0;
        padding:20px;
        background:#ecfdf5;
        border:1px solid #a7f3d0;
        border-radius:12px;
        color:#065f46;
      ">
        <h3 style="margin-top:0;color:#047857">
          UPI Refund Information
        </h3>
        <p style="line-height:1.7;margin-bottom:0">
          Your UPI payment was successfully verified. Your refund
          is expected to be credited to your original payment
          account within <b>3–4 business days</b>, subject to
          refund processing.
        </p>
      </div>
    `
    : isUpi
      ? `
        <div style="
          margin:24px 0;
          padding:20px;
          background:#fffbeb;
          border:1px solid #fde68a;
          border-radius:12px;
          color:#92400e;
        ">
          <h3 style="margin-top:0">UPI Payment Verification</h3>
          <p style="margin-bottom:0">
            Your UPI payment is pending verification. Please
            contact our support team for assistance regarding
            your payment.
          </p>
        </div>
      `
      : '';

  const html = `
    <div style="
      font-family:Arial,sans-serif;
      max-width:600px;
      margin:auto;
      padding:30px;
      color:#24352c;
      line-height:1.6;
    ">
      <h1 style="color:#145f49">ShopSphere</h1>

      <div style="
        background:#fef2f2;
        border:1px solid #fecaca;
        padding:16px;
        border-radius:10px;
        margin:20px 0;
      ">
        <h2 style="color:#b91c1c;margin:0">
          Your order has been cancelled
        </h2>
      </div>

      <p>Hello ${safe(name)},</p>

      <p>
        Your ShopSphere order has been successfully cancelled.
        We are sorry to see you go!
      </p>

      <div style="
        background:#f8faf9;
        padding:18px;
        border-radius:10px;
        margin:20px 0;
      ">
        <p><b>Order ID:</b> ${safe(shortId)}</p>
        <p><b>Order amount:</b> ₹${Number(order.totalAmount || 0).toLocaleString('en-IN')}</p>
        <p><b>Payment method:</b> ${safe(order.paymentMethod || 'Not specified')}</p>
        <p><b>Cancellation reason:</b> ${safe(reason)}</p>
        ${details
          ? `<p><b>Additional details:</b> ${safe(details)}</p>`
          : ''}
      </div>

      ${refundSection}

      <p>
        If you need any assistance, please contact our customer
        support team.
      </p>

      <p>Thank you for choosing ShopSphere.</p>

      <p style="color:#145f49;font-weight:bold">
        ShopSphere Customer Support
      </p>
    </div>
  `;

  return sendMail({
    to: email,
    subject: `ShopSphere order cancelled — ${shortId}`,
    html
  });
}
