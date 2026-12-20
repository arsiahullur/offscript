# OFFSCRIPT (Firebase-configured)

**OFFSCRIPT** is a complete mock fashion e-commerce shopping experience built as a Software Development Intern engineering assignment.

> **Tagline:** Wear your own rules.

OFFSCRIPT is a bold, contemporary unisex fashion-and-accessories brand for urban individuals. The app demonstrates a realistic end-to-end shopping flow with mock data, cart management, coupon validation, pricing logic, mock payment handling, and order confirmation. **No real payment gateway or real financial transaction is used.**

## Firebase services used (as requested)

1. **Firebase Authentication** – Email/password register, login, logout (client-side Firebase Auth SDK).
2. **Cloud Firestore** – Stores `users`, `products`, `coupons`, per-user `carts`, and `orders`.
3. **Firebase Storage** – Product image / asset upload support (`client/src/services/storage.js`) + Storage security rules.
4. **Firebase Hosting** – Frontend deployment via `firebase.json` (serves `client/dist` as SPA).
5. **Cloud Functions** – **Not used** (no server-side logic required for this mock app). This also avoids Blaze-only Functions deployment.

The app keeps the existing UI/flow and includes local fallbacks so the demo still works in local/mock mode if Firebase is not configured.

## Screens / Routes

1. `/` Product Listing
2. `/bag` Shopping Bag
3. `/coupons` Coupons
4. `/checkout` Checkout & Payment (mock)
5. `/success` Order Success
6. `/login` Sign in (Firebase Auth)
7. `/register` Create account (Firebase Auth)

## What changed for Firebase (without rewriting the app)

- Added Firebase client config (`client/src/services/firebase.js`) using **Vite env vars**.
- Added Firebase Auth context + login/register pages.
- Added Firestore service helpers for products/coupons/cart/orders.
- Updated shop context to:
  - load products/coupons from Firestore when configured (fallback to local seed/API)
  - persist cart in localStorage (guest) and sync cart to Firestore for signed-in users
  - create mock orders in Firestore for signed-in users (fallback to local/mock if needed)
- Added Storage helper + `storage.rules` for image/asset uploads.
- Added Firebase Hosting config (`firebase.json`, `.firebaserc`, Firestore/Storage rules).
- Replaced Render deployment instructions with Firebase instructions.

## Tech Stack

- **Frontend:** React, Vite, JavaScript, React Router, Context + useReducer
- **Firebase:** Auth, Cloud Firestore, Storage, Hosting
- **Legacy local mock backend (optional):** Node/Express/Mongo in `server/` (not required for Firebase Hosting)

## Project Structure (key files)

```text
client/
  src/
    context/AuthContext.jsx
    context/ShopContext.jsx
    services/firebase.js
    services/firestore.js
    services/storage.js
    services/api.js
    pages/Login.jsx
    pages/Register.jsx
firebase.json
.firebaserc
firestore.rules
firestore.indexes.json
storage.rules
.env.example
```

## Setup

### 1) Install dependencies
```bash
npm install
npm install --workspace client
```

### 2) Create Firebase project and enable services
In Firebase Console (https://console.firebase.google.com):

1. **Create project** (or use existing).
2. **Authentication** -> Sign-in method -> enable **Email/Password**.
3. **Firestore Database** -> Create database (Production mode recommended) -> apply `firestore.rules`.
4. **Storage** -> Get started / enable bucket -> apply `storage.rules`.
5. **Hosting** -> Get started (for deployment).
6. **Project settings** -> Your apps -> Web app -> copy Firebase config values.

**Cloud Functions:** not required. Do not enable/deploy.

### 3) Configure environment variables
Copy `.env.example` to `client/.env` (or root `.env` for local use) and fill values:

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_FIREBASE_MEASUREMENT_ID=   # optional
```

Also update `.firebaserc` default project ID:

```json
{
  "projects": { "default": "your-firebase-project-id" }
}
```

## Firestore data model

- `users/{uid}`: `{ uid, name, email, createdAt, updatedAt }`
- `products/{productId}`: product fields (`name`, `brand`, `category`, `price`, `mrp`, `image`/`imageUrl`, `variants`, etc.)
- `coupons/{CODE}`: coupon fields (`code`, `type`, `value`, `maxDiscount`, `minOrder`, `expiresOn`, ...)
- `carts/{uid}`: `{ uid, items: [...], appliedCoupon, updatedAt }`
- `orders/{autoId}`: `{ orderId, requestId, userId, items, totals, address, payment, status, createdAt }`

### Product images (Firebase Storage)
- Current product images are included locally in `client/public/images/products/` (so the UI works immediately).
- To use Firebase Storage images:
  1. Upload images to Storage path like `products/<filename>`.
  2. Save the download URL in Firestore product doc as `imageUrl`.
  3. The UI already supports `imageUrl` (falls back to local `image`).

## Security rules (included)

- `firestore.rules`
  - `users/{uid}`: owner read/write only
  - `carts/{uid}`: owner read/write only
  - `orders/{orderId}`: signed-in user can create/read only their own orders; no client update/delete
  - `products/*`, `coupons/*`: public read; client writes disabled
- `storage.rules`
  - `products/**`: public read; authenticated image uploads (size/type limited)
  - `users/{uid}/**`: owner-only read/write

**Important:** Never put Firebase Admin SDK credentials/private keys in frontend code. This project uses only Firebase Web SDK config values.

## Run locally

```bash
npm run dev
```
Frontend: http://localhost:5173

If Firebase env vars are missing, the app still runs in local/mock mode (local catalogue/cart + local mock orders). Login/register requires Firebase config.

## Build

```bash
npm run build
```

## Deploy to Firebase Hosting

Install Firebase CLI (once):
```bash
npm install -g firebase-tools
```

Login and deploy:
```bash
firebase login
firebase use your-firebase-project-id
npm run build
firebase deploy --only hosting,firestore:rules,storage
```

(You can deploy hosting only with `firebase deploy --only hosting`.)

## Free-tier / Blaze notes (flagged)

- **Should work on free Spark tier:** Auth (Email/Password), Firestore, Hosting, Firebase Web SDK.
- **Cloud Functions:** requires **Blaze** plan to deploy. Not used in this project.
- **Firebase Storage:** code/rules are included, but Storage availability can depend on project/console status. If Console asks to upgrade when enabling Storage, that feature requires **Blaze** for your project. In that case, keep using local/hosted images and Firestore product `image`/`imageUrl` URLs.
- No paid services are assumed.

## Mock payment note

Checkout is a mock/demo flow only. No real payment gateway or real financial transaction is used. Card details are not stored or sent to a real processor.

## Footer

Every screen includes: `Made with ❤️ by Arsia Hullur`
