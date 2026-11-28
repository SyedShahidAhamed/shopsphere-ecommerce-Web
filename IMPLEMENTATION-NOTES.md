# ShopSphere improvement update

Implemented in this source package:
- Wishlist heart state is loaded from the signed-in user's server-side wishlist and toggles add/remove on product cards and product detail.
- Checkout now lets the customer choose UPI or COD. After email OTP order creation, the selected method is initialized on the order page; UPI routes to the dedicated payment page.
- Successful UPI proof submission shows a toast and returns to the matching order detail page. The order remains pending verification until an admin approves it.
- Order cancellation now requires a reason (and a note for Other), stores it on the order, and exposes it in the order DTO and detail page.
- Order pages have additional narrow-screen layout rules for wrapping IDs/statuses and stacking content.
- A floating Gemini-powered customer assistant is included. It can answer catalogue questions using active product data. It does not access private order records or claim payment/order events it cannot verify.

## Gemini configuration
Add these variables to the backend `.env` (not the Vite/client environment):
GEMINI_API_KEY=your Google AI Studio key
GEMINI_MODEL=gemini-2.5-flash

Get a key from https://aistudio.google.com/apikey. Keep it private. Free-tier quota and model availability depend on Google's current terms and region. The assistant endpoint is rate-limited; catalogue data is sent to Gemini as prompt context, so do not add sensitive customer data to that prompt.

## Important deployment note
The backend now includes `POST /api/chat`; redeploy the backend and set the Gemini environment variables there. Frontend deployment must include the updated client bundle. Existing MongoDB records are retained; new cancellation fields are optional.
