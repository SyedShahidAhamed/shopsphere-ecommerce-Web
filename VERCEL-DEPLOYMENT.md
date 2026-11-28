# ShopSphere Vercel deployment

## Vercel project
- Framework preset: Other
- Root directory: repository root
- Build command: `npm run build --prefix client`
- Output directory: `client/dist`
- Install command: `npm install`

The repository-level `vercel.json` builds the React client and routes API requests to `api/[...path].js`.

## Required Vercel environment variables
Set these for Production (and Preview if needed):
- `MONGODB_URI`
- `JWT_SECRET`
- `CLIENT_URL` (your deployed frontend origin, e.g. `https://your-project.vercel.app`)
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

Optional:
- `REDIS_URL` (this project's current Redis client uses a Redis TCP URL; omit it on Vercel unless you have a compatible TCP Redis service)
- existing SMTP/email variables
- `GEMINI_API_KEY`
- `GEMINI_MODEL`

## Cloudinary payment proof flow
1. Authenticated customer requests a short-lived signed upload parameter set from `/api/payments/upi-proof-signature`.
2. Browser uploads the image directly to Cloudinary (5 MB client-side limit).
3. Browser submits the returned `secure_url` and `public_id` to `/api/payments/upi-proof`.
4. MongoDB stores the URL and public ID; admin UI continues to render the URL through its existing preview.

Important: this implementation uses Cloudinary's standard `image/upload` delivery type. The URL is not private; anyone who obtains it can view the image. Use Cloudinary authenticated delivery plus a protected image-proxy/signing endpoint before storing real sensitive payment evidence in production.

## Notes
- Vercel Functions are serverless. Do not rely on in-memory state or long-running background jobs.
- Redis is optional; the app gracefully operates without it.
- Verify email sending and Gemini integrations in the deployed environment.
- Confirm your Vercel plan limits and current platform runtime limits before production use.
