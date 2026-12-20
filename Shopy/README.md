# Shopy

Shopy is a full-stack shopping application with a static HTML/CSS/JavaScript
client and an Express/MongoDB API. The project includes product browsing,
authentication, cart and wishlist flows, checkout, orders, and an admin area.

## Project structure

```text
Shopy/
├── client/                  # Static browser application
│   └── assets/              # Shared JavaScript, API config, and styles
├── Server/
│   ├── Controllers/         # Route handlers
│   ├── Database/            # MongoDB connection
│   ├── Middleware/          # Authentication, authorization, and uploads
│   ├── Models/              # Mongoose models
│   ├── Routes/              # Express route definitions
│   ├── cloudinary.js        # Cloudinary configuration
│   └── index.js             # API entry point
├── START-BACKEND-WINDOWS.bat
└── CHECK-SHOPY-API-WINDOWS.bat
```

## Requirements

- Node.js and npm
- MongoDB (local instance or a MongoDB Atlas connection)
- A Cloudinary account (required for product image uploads)
- A static-file server for the client, such as VS Code Live Server

## Backend setup

1. Open `Server` and create a `.env` file:

```dotenv
MONGODB_URL=mongodb://127.0.0.1:27017/shopy
JWT_SECRET_KEY=replace_with_a_long_random_secret
COOKIE_EXPIRES_IN=7
PORT=5000

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

2. Install and start the API:

```powershell
cd Server
npm install
npm run dev
```

On Windows, `START-BACKEND-WINDOWS.bat` from the project root can perform the
dependency check and start the API. The backend listens on port `5000` by
default.

Verify the API directly in a browser or with PowerShell:

```text
http://127.0.0.1:5000/
```

The root endpoint should return `{"message":"Backend running successfully ✅"}`.

## Frontend setup

The `client` directory is served as static files; it does not have a separate
package/build step.

1. Set [client/assets/config.js](client/assets/config.js) if the API host or port
   differs from the defaults.
2. Serve the `client` directory with Live Server or another static server.
3. Open `http://127.0.0.1:5500` or `http://localhost:5500` (depending on the
   static server configuration).

The API CORS allowlist includes both localhost and 127.0.0.1 on ports `5500`
and `5502`. If the client runs on another origin, add it to `allowedOrigins`
in `Server/index.js`.

## API overview

| Area | Base path |
| --- | --- |
| Authentication | `/api/auth` |
| Users | `/api/user` |
| Products | `/api/product` |
| Cart | `/api/cart` |
| Orders | `/api/order` |

The API also has product, category, cart, order, and admin functionality behind
the routes declared in `Server/Routes`.

## Google sign-in

Set `GOOGLE_CLIENT_ID` in `client/assets/config.js` (currently named
`GOOGLE_CLIENT_ID`) to a Google OAuth Web client ID. Configure the corresponding
Google authorized JavaScript origins for the address used to serve the client.

## Windows API check

Run `CHECK-SHOPY-API-WINDOWS.bat` to check whether the API is reachable.
The backend currently exposes its basic status check at `/`; the batch file
checks `/api/health`, so update that URL in the batch file or add a matching
`/api/health` route if the check should pass against the current server.
