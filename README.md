# OFFSCRIPT — Wear Your Own Rules.

OFFSCRIPT is a fashion e-commerce website built as part of a Software Development Intern engineering assignment.

The idea was to create a modern online store for unisex fashion and accessories, with a bold visual identity and a smooth shopping experience. Users can browse products, choose variants, manage their shopping bag, apply coupons, complete a mock checkout and view their order confirmation.

**Live Website:** https://offscript-46ffe.web.app/  
**GitHub Repository:** https://github.com/arsiahullur/offscript

---

## A look at OFFSCRIPT

OFFSCRIPT is designed around a simple idea: fashion should be a way to express yourself.

The interface uses bold typography, contrasting colours and product-focused layouts to give the store a contemporary streetwear feel.

## Features

- Browse fashion and accessories across different categories.
- Search, filter and sort products.
- Select product variants such as size and colour.
- Add, update and remove items from the shopping bag.
- Apply discount coupons and view updated prices.
- Create an account and log in using email and password.
- Save cart data and orders using Firebase.
- Choose between UPI, card, net banking and cash on delivery.
- Complete a simulated checkout and view order confirmation.
- Responsive layouts for mobile and desktop.

## Tech Stack

**Frontend**
- React
- JavaScript
- Vite
- HTML
- CSS
- React Router

**Firebase**
- Firebase Authentication
- Cloud Firestore
- Firebase Storage
- Firebase Hosting

**Tools**
- Git and GitHub
- VS Code

## How the shopping flow works

The application is divided into five main shopping screens:

1. **Product Listing** – Browse products, explore categories and select variants.
2. **Shopping Bag** – Manage quantities, remove items and view the price breakdown.
3. **Coupons** – Check available offers and apply discount codes.
4. **Checkout** – Select an address and payment method.
5. **Order Success** – View order details after completing the mock payment.

Users can also register and log in through Firebase Authentication.

## Firebase Integration

Firebase is used for authentication and storing application data.

- **Authentication:** Handles email/password registration and login.
- **Cloud Firestore:** Stores user information, products, coupons, carts and orders.
- **Firebase Storage:** Supports product image uploads.
- **Firebase Hosting:** Hosts the deployed application.

The application also includes local mock data so the shopping experience can run without Firebase configuration. Authentication requires Firebase credentials.

Cloud Functions are not used in this project.

## Running the Project Locally

### 1. Clone the repository

```bash
git clone https://github.com/arsiahullur/offscript.git
cd offscript
```

### 2. Install dependencies

```bash
npm install
npm install --workspace client
```

### 3. Configure Firebase

Create a Firebase project and enable:

- Email/Password Authentication
- Cloud Firestore
- Firebase Storage (if using image uploads)

Create a `.env` file inside the `client` directory and add your Firebase web app configuration:

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

Use the values from your Firebase project settings. Do not commit your actual environment file.

### 4. Start the application

```bash
npm run dev
```

The application will be available at:

`http://localhost:5173`

If Firebase environment variables are not configured, the app can still run in local mock mode. Firebase authentication and cloud persistence will not be available in that mode.

## Build

To create a production build:

```bash
npm run build
```

## Deployment

The frontend is deployed using Firebase Hosting.

To deploy your own version:

1. Install Firebase CLI:

```bash
npm install -g firebase-tools
```

2. Sign in:

```bash
firebase login
```

3. Select your Firebase project:

```bash
firebase use your-firebase-project-id
```

4. Build and deploy:

```bash
npm run build
firebase deploy --only hosting
```

Firestore and Storage rules can be deployed separately when needed.

## Mock Payment

The checkout flow is implemented for demonstration purposes only.

It includes UPI, debit/credit card, net banking and cash on delivery options. Payment processing is simulated; no real transaction takes place and card details are not sent to a payment provider.

## Project Note

This project was built to explore how a complete e-commerce flow works, from product selection and pricing calculations to checkout and order management.

**Made with ❤️ by Arsia Hullur**