# Buduras Maala Shop — Full-stack e-commerce starter

A modern responsive store and separate admin dashboard for **Buduras Maala, LED Bulbs, and Digital Pahan**. Built with React + Vite, Framer Motion, Node.js/Express, MongoDB, and JWT authentication.

## Features included

- Modern sticky top navigation, animated hero, category filters, search, responsive product cards, and page transitions.
- Customer cart saved in the browser and checkout form.
- Product images uploaded from the admin dashboard; images are stored in `server/uploads` and automatically displayed in the customer storefront.
- Admin login, product create/edit/delete, category, price, stock and featured-product controls.
- Customer order creation, inventory decrement on order, order status management, sales summary and recent orders.
- Customer registration and login (admin area is role-protected).
- Mobile responsive layout.

## Requirements

- Node.js 20+ recommended
- MongoDB Community Server running locally, or a MongoDB Atlas connection string
- IntelliJ IDEA (JavaScript/Node.js support) or another IDE

## Run it in IntelliJ IDEA (Windows)

1. Extract `buduras-maala-shop.zip` to a folder.
2. Open IntelliJ IDEA → **Open** → select the extracted `buduras-maala-shop` folder.
3. Install Node.js if it is not installed. In the IntelliJ terminal, check:
   ```bash
   node -v
   npm -v
   ```
4. Start MongoDB locally. The default connection is `mongodb://127.0.0.1:27017/buduras_maala_shop`. If you use MongoDB Atlas, replace it in `server/.env`.
5. Copy `server/.env.example` to a new file named `server/.env`. Update the admin password and JWT secret before using the site.
6. In the root terminal, install dependencies:
   ```bash
   npm install
   npm run install:all
   ```
7. Run both the backend and frontend from the root terminal:
   ```bash
   npm run dev
   ```
8. Open the frontend at **http://localhost:5173**. The API runs at **http://localhost:5000**.

### Run each part separately

Terminal 1:
```bash
cd server
npm install
npm run dev
```

Terminal 2:
```bash
cd client
npm install
npm run dev
```

## Admin login

The first server startup creates the admin account from `server/.env` (only if the email does not already exist).

Default values in `.env.example`:
- Email: `admin@budurasmaala.lk`
- Password: `ChangeMe123!`

**Change these values in `server/.env` before using this outside local development.** If you change the admin password after the account has already been created, update that account in MongoDB or use a new admin email; the seed only runs when the email is not found.

Sign in at **http://localhost:5173/login** and open **Admin Dashboard** after login.

## Adding products and images

1. Sign in as admin.
2. Open **Products → Add product**.
3. Enter product name, category, price in LKR, stock quantity, and description.
4. Choose an image file (JPG, PNG or WEBP, up to 5 MB).
5. Save. The product and uploaded image will show on the customer storefront automatically.
6. Use **Featured product** to show it near the top of the home catalogue.

Images are stored locally in `server/uploads`. Back up this folder along with the database. For a production deployment, consider using Cloudinary or S3 for image storage.

## Notes before public launch

- Checkout currently creates an order for shop confirmation; it does **not** charge a card or integrate a payment gateway.
- Delivery fee is confirmed by the shop rather than automatically calculated.
- Add your real shop phone/email/address in `client/src/App.jsx` before launch.
- Configure production CORS, HTTPS, backups, rate limiting, stronger validation, and cloud image storage before deploying publicly.
- This is a starter project and has not been security-audited.
