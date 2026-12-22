# Shopy

Shopy is a responsive ecommerce storefront with a static HTML/CSS/JavaScript frontend and an Express/MongoDB API. It includes customer shopping flows and an admin workspace for managing products, orders, customers, inventory, and reports.

## Features;

- Browse, search, filter, sort, and view products
- Create an account, sign in, and edit a customer profile
- Persistent server-side cart for signed-in users
- Checkout, order history, order details, and cancellation
- Admin product and order management, customer listing, inventory, and reports
- Browser-local wishlist
- Optional Cloudinary uploads for product and profile images
- Responsive pages for home, shop, product details, cart, checkout, account, orders, about, contact, and admin

## Repository layout

```text
.
├── Server/                  Express API and MongoDB models
│   ├── Controllers/         Request handlers
│   ├── Database/            MongoDB connection
│   ├── Middleware/          Authentication, authorization, uploads, errors
│   ├── Models/              Mongoose schemas
│   ├── Routes/              API routes
│   ├── index.js             Express app and local server entry point
│   └── package.json
├── shopy-frontend/          Static storefront pages and assets
│   ├── assets/              CSS and browser JavaScript
│   ├── *.html               Storefront pages
│   ├── netlify.toml         Netlify publish and API proxy configuration
│   └── _redirects           Netlify API proxy rule
├── START-BACKEND-WINDOWS.bat
└── CHECK-SHOPY-API-WINDOWS.bat
```

## Requirements

- Node.js 18 or later and npm
- MongoDB, either local or hosted
- A modern browser
- Cloudinary credentials only if image uploads are needed

## Run locally

### 1. Configure the backend

Create `Server/.env` (this repository does not include an environment template) with:

```dotenv
PORT=5000
MONGODB_URL=mongodb://127.0.0.1:27017/shopy
JWT_SECRET_KEY=replace-with-a-long-random-secret
COOKIE_EXPIRES_IN=7
NODE_ENV=development

# Optional for local frontend access. The backend also allows localhost and
# 127.0.0.1 origins in development.
CLIENT_URL=http://127.0.0.1:5500

# Required only for Cloudinary uploads
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

Start MongoDB, then install and run the server:

```powershell
cd Server
npm install
npm run dev
```

The API listens on `http://localhost:5000` by default. `npm start` runs the same server without nodemon. You can also launch `START-BACKEND-WINDOWS.bat` from the repository root after creating `Server/.env`.

Check the server at `http://127.0.0.1:5000/`. A successful response is JSON with `success: true`. The server connects to MongoDB before handling requests under `/api`; if MongoDB is unavailable, API requests return an error.

### 2. Serve the frontend

Use a local static web server such as the VS Code Live Server extension to open `shopy-frontend/index.html`. Do not open the HTML file with a `file://` URL. With Live Server, the frontend detects `localhost` or `127.0.0.1` and uses the corresponding host at port 5000 for the API.

The frontend configuration is in `shopy-frontend/assets/config.js`. For a custom local backend, set `window.APP_CONFIG.API_BASE_URL` to its `/api` URL. For non-local hosts the current configuration uses the same-origin `/api` path, which is proxied in the included Netlify configuration.

### 3. Use the application

Create an account through the sign-up page. Public signup creates a regular customer account; it does not accept an admin role. To use admin pages, provision an admin user securely in MongoDB by setting that user's `isAdmin` field to `true`, then sign in as that user.

## Backend API

All routes below are prefixed with `/api`. Authentication uses an HTTP-only `access_token` JWT cookie. Browser requests need credentials enabled (the frontend API helper handles this). Admin routes additionally require an authenticated admin user.

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/auth/signup` | Public | Register with `username`, `email`, and `password` |
| POST | `/auth/signin` | Public | Sign in with `email` and `password` |
| POST | `/auth/google` | Public | Google-style account lookup/create using posted identity fields |
| GET | `/user/test` | Public | Basic route check |
| GET | `/user/:userId` | Public | Fetch a user profile (password omitted) |
| PUT | `/user/update/:userId` | Owner | Update profile; optional multipart `profilePicture` |
| DELETE | `/user/delete/:userId` | Owner or admin | Delete a user |
| POST | `/user/signout` | Signed in | Clear the auth cookie |
| GET | `/user/getusers` | Admin | List users; supports `startIndex`, `limit`, and `sort` |
| GET | `/product` | Public | List products; supports `search`, `category`, `minPrice`, `maxPrice`, `sort`, `page`, `limit` |
| GET | `/product/categories/list` | Public | List distinct categories |
| GET | `/product/:productId` | Public | Get product details |
| POST | `/product` | Admin | Create product; multipart images field `images` (up to 5) |
| PUT | `/product/:productId` | Admin | Update product; accepts product fields and optional images |
| DELETE | `/product/:productId` | Admin | Delete product |
| GET | `/cart` | Signed in | Get current user's cart and totals |
| POST | `/cart/add` | Signed in | Add a product to the cart |
| PUT | `/cart/update` | Signed in | Change a cart item quantity |
| DELETE | `/cart/remove/:productId` | Signed in | Remove a cart item |
| DELETE | `/cart/clear` | Signed in | Empty the cart |
| POST | `/order` | Signed in | Place an order from the cart |
| GET | `/order/my-orders` | Signed in | List current user's orders |
| GET | `/order/:orderId` | Owner or admin | Get an order |
| PUT | `/order/cancel/:orderId` | Owner or admin | Cancel an eligible order |
| GET | `/order` | Admin | List orders; supports `status`, `startIndex`, and `limit` |
| PUT | `/order/status/:orderId` | Admin | Set order status |

Product list sorting values are `newest`, `oldest`, `price_asc`, and `price_desc`. Order status values are `Pending`, `Processing`, `Shipped`, `Delivered`, and `Cancelled`. Order creation checks and reserves available stock, calculates shipping and tax on the server, and clears the cart after success.

## Frontend behavior and integrations

- Wishlist data is stored in the browser because the backend has no wishlist endpoints.
- Inventory and reports are derived from the product and order APIs.
- The contact page is a frontend form; no contact or email endpoint is included.
- COD, UPI, and Card are payment method selections recorded with an order. No payment gateway is integrated; selecting a method does not process a payment.
- Product image uploads and profile picture uploads use Cloudinary and require the three `CLOUDINARY_*` settings. Uploaded files are limited by the server upload middleware.
- The frontend includes a Google client ID placeholder, but the server's `/auth/google` route trusts posted identity fields and does not verify Google ID tokens. Do not enable this as production Google sign-in without implementing server-side token verification.

## Deployment

The backend contains `Server/vercel.json` for Vercel deployment. Set the backend environment variables in the hosting provider, including `MONGODB_URL` and a strong `JWT_SECRET_KEY`. Set `NODE_ENV=production` and `CLIENT_URL` to the deployed frontend origin so CORS permits it. The backend also includes the configured Netlify frontend origin in its allowlist.

The frontend's `shopy-frontend/netlify.toml` publishes the static directory and proxies `/api/*` to the configured Shopy Vercel API host. Update that proxy target and the backend CORS origins if deploying under different domains. Use HTTPS for deployed frontend and backend so the secure, `SameSite=None` auth cookie can be sent by browsers.

## Troubleshooting

- **Cannot connect to backend:** confirm the server is running at port 5000 and visit `http://127.0.0.1:5000/`. Start MongoDB and check the server terminal if the root endpoint works but API calls fail.
- **Frontend API calls fail locally:** serve the site over HTTP, check that its hostname is `localhost` or `127.0.0.1`, and confirm `API_BASE_URL` matches that host and the backend port.
- **Sign-in works but later requests are unauthorized:** use the same browser host consistently (`localhost` versus `127.0.0.1`) and ensure requests send cookies. The cookie is marked `secure` and `SameSite=None`, which may affect some local browser setups.
- **Image upload fails:** check Cloudinary settings and confirm the server can reach Cloudinary. Product uploads accept up to five files under the `images` field; profile updates use `profilePicture`.
- **No products appear:** confirm the API returns products at `/api/product`; add products using an admin account or the database.

## Security and operational notes

- Keep `.env` files and credentials out of source control. Use separate, strong secrets and managed environment variables in production.
- Review CORS origins, cookie settings, database access, and upload behavior before production use.
- Public user profile reads and the Google auth route are permissive in the current backend. Harden these routes and verify third-party identity tokens before using the service for sensitive production data.
- The `npm test` script is a placeholder and exits with an error; no automated test suite is currently configured.
