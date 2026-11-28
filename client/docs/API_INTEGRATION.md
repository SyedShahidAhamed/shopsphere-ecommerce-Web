# API integration reference

This document reflects the controllers and DTOs in the supplied ShopSphere backend archive.

## Authentication

`POST /api/auth/register`

```json
{"name":"Customer Name","email":"customer@example.com","password":"password123"}
```

`POST /api/auth/login`

```json
{"email":"customer@example.com","password":"password123"}
```

Expected login response:

```json
{"token":"<JWT>"}
```

## Product catalogue

`GET /api/products` supports paging, sorting and filtering:

- `page` (zero-based), `size`
- `sortBy`, `direction`
- `category`, `brand`
- `minPrice`, `maxPrice`
- `keyword`

The response is `PageResponse<ProductResponse>` with `content`, `page`, `size`, `totalElements`, `totalPages`, `first`, and `last`.

Product create/update payload:

```json
{
  "name":"Product name",
  "description":"Description",
  "price":1499.00,
  "stock":25,
  "brand":"Brand",
  "imageUrl":"https://example.com/product.jpg",
  "categoryId":1
}
```

## Cart

- Add: `POST /api/cart/add` with `{ "productId": 1, "quantity": 1 }`
- Read: `GET /api/cart`
- Update: `PUT /api/cart/items/{itemId}` with `{ "quantity": 2 }`
- Remove: `DELETE /api/cart/items/{itemId}`
- Clear: `DELETE /api/cart`

Cart response contains `cartId`, `items`, `totalAmount`. Cart item DTO in the supplied source contains `productId`, `productName`, `unitPrice`, `quantity`, `subtotal`; inspect the actual response/mapper for the cart-item identifier used by `{itemId}`.

## Orders

- Checkout: `POST /api/orders/checkout` with `{ "shippingAddress": "..." }`
- List: `GET /api/orders`
- Detail: `GET /api/orders/{orderId}`
- Cancel: `PUT /api/orders/{orderId}/cancel`

Order response contains `orderId`, `status`, `totalAmount`, `shippingAddress`, `createdAt`, and `items`.

## Payments

`POST /api/payments` with:

```json
{"orderId":1,"paymentMethod":"UPI"}
```

The backend `PaymentMethod` enum in the supplied source is `CARD`, `UPI`, `NET_BANKING`, and `CASH_ON_DELIVERY`; the payment selector uses those exact constants.

## Admin

Product create/update/delete and category create/update/delete are protected by `hasRole('ADMIN')`. The UI includes product create/update/delete and category create; category update/delete are not surfaced in the current admin screen.

## Contract gaps to validate before production

1. Ensure `CartItemResponse` exposes the cart item database ID. `productId` is not necessarily the `itemId` required by update/delete endpoints.
2. Confirm JWT role claim naming/shape. Update the UI's `isAdmin` derivation if the claim is not represented by `roles` or `authorities`.
3. Confirm payment enum constants in `PaymentMethod`.
4. Confirm product list endpoint returns `PageResponse` directly rather than wrapped inside a standard response envelope.


## Additional endpoints

- `POST /api/auth/forgot-password/request-otp`
- `POST /api/auth/forgot-password/verify-otp`
- `POST /api/auth/forgot-password/reset`
- `POST /api/orders/checkout/request-otp`
- `POST /api/orders/checkout/verify-otp`
- `GET /api/products/:id/reviews`
- `POST /api/products/:id/reviews`
- `PUT /api/reviews/:id`
- `DELETE /api/reviews/:id`
- `GET /api/payments/order/:orderId`
- `POST /api/payments` (UPI or COD only)
- `POST /api/payments/upi-proof`
- `GET /api/admin/payments` (admin)
- `PATCH /api/admin/payments/:id/review` (admin)
