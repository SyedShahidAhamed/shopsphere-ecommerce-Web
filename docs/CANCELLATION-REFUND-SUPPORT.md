# Cancellation, refunds and customer support

## Customer cancellation flow

1. The customer opens **My orders** and submits a cancellation request with a reason.
2. The order remains in its current fulfilment status. Stock is not restored at this stage.
3. The request appears in Admin → Cancellation requests.
4. The admin can reject it (the order remains active) or approve it.
5. On approval, the order is marked `CANCELLED` and each ordered product's stock is restored.
6. A request cannot be approved twice because the endpoint accepts only `PENDING` requests.

## Refund flow

- Cash on Delivery: `refundStatus` is set to `NOT_REQUIRED`.
- UPI payment awaiting verification: cancellation approval is blocked until the UPI payment is reviewed.
- Verified UPI payment: cancellation approval sets `refundStatus` to `PENDING`.
- An admin must process the actual refund in the payment provider/UPI app, then enter its transaction reference in Admin → Cancellation requests → UPI refunds.
- The refund endpoint only records `REFUNDED`, the reference and completion timestamp. It does not transfer money or call a payment gateway.
- Customer order details show the refund state and reference.

Refund status values: `NOT_REQUIRED`, `PENDING`, `PROCESSING`, `REFUNDED`, `FAILED`.

## Customer support

The standalone `/support` page sends support requests to `POST /api/support/contact`. The existing global footer support form remains available. Order detail pages link to `/support?orderId=<id>` so the customer can include order context.

Configure these backend environment variables for email delivery:

```env
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
SUPPORT_EMAIL=
```

The support endpoint returns a service-unavailable response if the SMTP or `SUPPORT_EMAIL` settings are missing.

## Product images in orders

Each order item stores a snapshot of `productName` and `imageUrl` at checkout. The Orders list and Order details page render the saved `imageUrl`, not the current product catalogue image. This keeps the displayed item image associated with the purchased item even if the catalogue changes later.

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| PUT | `/api/orders/:orderId/cancel` | Customer submits cancellation request |
| GET | `/api/admin/cancellation-requests` | Admin lists pending requests |
| PATCH | `/api/admin/orders/:orderId/cancellation` | Admin approves or rejects |
| PATCH | `/api/admin/orders/:orderId/refund` | Admin records completed UPI refund |
| POST | `/api/support/contact` | Submit customer support request |

All `/api/admin/...` endpoints require the existing admin authentication middleware.
