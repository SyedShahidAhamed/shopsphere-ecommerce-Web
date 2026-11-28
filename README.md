# ShopSphere — MERN Stack

A MERN reimplementation of the supplied ShopSphere Spring Boot project. The supplied React storefront is retained and connected to the Express API; registration now includes email OTP verification.

## Stack
- Frontend: original React 19 + Vite ShopSphere UI (visual design retained)
- Backend: Node.js 20, Express 4, Mongoose 8
- Database: MongoDB 7
- Security: JWT, bcrypt password hashing, USER/ADMIN roles, rate-limited auth endpoints
- Email: Nodemailer SMTP for registration OTP
- Redis 7: optional product/category response caching with TTL and cache invalidation
- Containers: Docker + Docker Compose

## Included features
- Email/password registration and password reset with six-digit OTP, expiry, resend cooldown and attempt limit
- Login with JWT; verified users only
- Role-based admin authorization
- Product CRUD, pagination, sorting, keyword/category/brand/price filters
- Category CRUD
- User cart: add, update, remove, clear and calculated totals
- Persistent per-user wishlist with add/remove/clear operations
- Product reviews, ratings, duplicate-review prevention and owner edit/delete
- Order tracking timeline, admin fulfilment status updates and customer email notifications
- Print-ready invoice page with browser Save as PDF
- Email-OTP-confirmed checkout, stock checks/decrement, order history/details/cancellation and stock restoration
- UPI screenshot proof with manual admin verification and Cash on Delivery; Card and Net Banking are disabled
- Health endpoint and centralized API errors

## Run locally
1. Install Node.js 20+ and MongoDB 7+ (or run MongoDB through Docker).
2. Copy `.env.example` to `.env`; set `JWT_SECRET` to a long random value.
3. Install and start the API: `npm install` then `npm run dev`.
4. In another terminal: `cd client`, copy `.env.example` to `.env`, run `npm install` then `npm run dev`.
5. Open `http://localhost:5173`. API health: `http://localhost:5000/api/health`.

### OTP email
Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM` to send real verification emails. If SMTP is not configured, the OTP is printed to the backend console for local development only. Do not use console OTP mode in production.

### Create an administrator
Set `ADMIN_EMAIL` and a strong `ADMIN_PASSWORD` in `.env`, then run `npm run seed:admin`. Sign in with that account to access `/admin`. Change the sample credentials before using the app.

## Docker Compose
Copy `.env.example` to `.env`, set `JWT_SECRET`, configure SMTP, then run `docker compose up --build -d`.
- Frontend: `http://localhost:8081`
- API: `http://localhost:5000`
- MongoDB: `localhost:27017`
- Mongo data persists in `mongodb_data`; Redis data persists in `redis_data`.

## API contract
### Auth
- `POST /api/auth/register/request-otp` — `{name,email,password}`
- `POST /api/auth/register/verify-otp` — `{email,otp}`; returns `{token,user}`
- `POST /api/auth/register/resend-otp` — `{email}`
- `POST /api/auth/login` — `{email,password}`; returns `{token,user}`

### Catalogue
- `GET /api/products?page=0&size=10&sortBy=price&direction=asc&category=&brand=&minPrice=&maxPrice=&keyword=`
- `GET /api/products/:id`
- `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id` (ADMIN)
- `GET /api/categories`, `GET /api/categories/:id`
- `POST /api/categories`, `PUT /api/categories/:id`, `DELETE /api/categories/:id` (ADMIN)

Product payload:
```json
{"name":"Product name","description":"Description","price":1499,"stock":25,"brand":"Brand","imageUrl":"https://example.com/product.jpg","categoryId":"MongoDB category id"}
```

### Cart, orders, payments (JWT required)
- `GET /api/cart`; `POST /api/cart/add` — `{productId,quantity}`
- `PUT /api/cart/items/:itemId` — `{quantity}`; `DELETE /api/cart/items/:itemId`; `DELETE /api/cart`
- `POST /api/orders/checkout` — `{shippingAddress}`; `GET /api/orders`; `GET /api/orders/:orderId`; `PUT /api/orders/:orderId/cancel`
- `POST /api/payments` — `{orderId,paymentMethod}`

## Important notes
- The original frontend pages, components and styling are retained. API configuration and registration/OTP flow are updated.
- MongoDB ObjectId strings are returned as `id`/`orderId`; product pagination matches the existing UI.
- The payment endpoint creates a payment record only. It does **not** charge a card, process UPI, or connect to a payment gateway. Integrate Razorpay or another provider before accepting real payments.
- For production, use managed MongoDB, real SMTP, HTTPS, strong secrets, restricted CORS, backups and a payment gateway. Review inventory concurrency and use transactional stock reservation at scale.


## Recent ShopSphere enhancements

- Password reset by email OTP and show/hide password controls.
- Category navigation/filter synchronization, including Home & Living → Home & Kitchen.
- Product reviews and star ratings.
- Cart product thumbnails.
- Email OTP confirmation before an order is created.
- UPI screenshot submission for admin verification and Cash on Delivery.
- Card and Net Banking are shown as temporarily unavailable.
- Order/payment email notifications through the configured SMTP account.
- Admin UPI payment review queue.
- Case-insensitive duplicate product checks by product name, brand and category.
- Responsive layouts for desktop, tablet and mobile.
- Wishlist, order fulfilment tracking and print-ready invoices.

### UPI QR and payment proof

The UPI screen creates a dynamic QR image from the UPI intent URL using the configured `VITE_UPI_ID` (default `9100882336@ybl`) and exact order amount. It also provides an Open UPI app link. The QR image is fetched from a third-party QR rendering service, so the browser needs internet access. Payment proof is still manually verified by an administrator; screenshot upload is never treated as payment success.

### Payment workflow

UPI starts in `PENDING`; after a screenshot is submitted it changes to `PENDING_VERIFICATION`. Admin approval changes it to `SUCCESS`, while rejection changes it to `FAILED`. UPI screenshot submission is a manual proof workflow, not automatic bank verification. The order remains awaiting verification until an administrator checks the screenshot and approves or rejects it. Cash on Delivery is confirmed immediately and is payable to the delivery executive.

### Email setup

Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM` in the root `.env`. Email is logged to the API console in local mode when SMTP is not configured.
