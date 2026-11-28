# ShopSphere React Storefront

A responsive Flipkart-inspired storefront for the supplied ShopSphere Spring Boot backend. The visual system uses forest green, warm neutrals and restrained terracotta accents — no violet, cyberpunk or neon gradients.

## Run locally

1. Start the ShopSphere Spring Boot API (default `http://localhost:8080`).
2. Copy `.env.example` to `.env` and set `VITE_API_BASE_URL` to the backend origin.
3. Install and run:

```bash
npm install
npm run dev
```

Production build: `npm run build`.

## Implemented screens

- Home / featured products and category discovery
- Product catalogue with backend pagination, keyword, category, brand, price-range and sorting filters
- Product details and stock-aware add-to-cart
- Register / login with JWT bearer token
- Cart: read, add, update quantity, remove item and clear cart
- Checkout using the backend shipping-address contract
- My orders, order detail and cancellation
- Payment request using backend payment methods
- Admin product create/update/delete and category create
- Responsive desktop, tablet and mobile layouts
- Toast notifications for API feedback

## API contract used

| Feature | Backend endpoint |
|---|---|
| Register | `POST /api/auth/register` |
| Login | `POST /api/auth/login` |
| Products | `GET /api/products` |
| Product detail | `GET /api/products/{id}` |
| Product create/update/delete | `POST/PUT/DELETE /api/products[/{id}]` |
| Categories | `GET /api/categories`, `GET /api/categories/{id}` |
| Category create/update/delete | `POST/PUT/DELETE /api/categories[/{id}]` |
| Cart | `GET /api/cart`, `POST /api/cart/add` |
| Cart item | `PUT/DELETE /api/cart/items/{itemId}` |
| Clear cart | `DELETE /api/cart` |
| Checkout | `POST /api/orders/checkout` |
| Orders | `GET /api/orders`, `GET /api/orders/{orderId}` |
| Cancel order | `PUT /api/orders/{orderId}/cancel` |
| Payment | `POST /api/payments` |

## Important backend integration notes

- Product list query parameters: `page`, `size`, `sortBy`, `direction`, `category`, `brand`, `minPrice`, `maxPrice`, `keyword`.
- Login response is expected to contain `{ "token": "..." }`; the token is sent as `Authorization: Bearer <token>`.
- Registration fields: `name`, `email`, `password`.
- Checkout field: `shippingAddress`.
- Payment fields: `orderId`, `paymentMethod`.
- Cart item update uses the cart item's identifier returned by the backend. The UI reads `itemId` (or `id` fallback); verify your `CartItemResponse` exposes this identifier. If it currently only returns `productId`, add a `cartItemId`/`itemId` field to the backend DTO and use it in the UI.
- Admin access: your JWT must expose a role/authority claim containing `ADMIN`. The backend remains the source of truth for authorization. If your JWT claim shape differs, adjust role extraction in `src/context/AuthContext.jsx`; protected admin routes are only a UI convenience.

## Not provided by the backend

The current controllers do not expose wishlist, product reviews/ratings, coupons, shipping-rate calculation, inventory analytics, address book, order returns, or admin order management. These are not fabricated in this frontend. Payment UI submits the payment request and displays the backend response; it does not simulate a card gateway or UPI collection.

## Project structure

```text
src/
  api/client.js
  context/AuthContext.jsx
  context/CartContext.jsx
  components/Layout.jsx
  components/ProductCard.jsx
  pages/
    Home.jsx
    Products.jsx
    ProductDetail.jsx
    Auth.jsx
    Cart.jsx
    Checkout.jsx
    Orders.jsx
    OrderDetail.jsx
    Admin.jsx
  App.jsx
  main.jsx
  styles.css
```


## Dedicated UPI payment flow

After email OTP checkout creates an order, open the order details and choose **Continue to UPI payment**. The dedicated route is `/orders/:id/payment`; the order details page no longer embeds the QR code or payment proof form. Configure `VITE_UPI_ID` in the client environment. UPI screenshots remain pending until an administrator verifies them in the admin payment review area. A screenshot upload is not treated as proof of a successful bank transfer.

Product filters are collapsed by default and can be opened from the Filters control on desktop and mobile. Password visibility controls are positioned inside the password fields.
