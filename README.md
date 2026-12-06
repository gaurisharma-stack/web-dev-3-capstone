# Kaarigar: E-Commerce Platform

Full-stack capstone project (Project 3, E-Commerce). Kaarigar is an online store for handmade goods where customers browse, save, buy and track orders, and an admin runs the catalogue, stock and fulfilment.

## Features

**Customer**
- Register, log in, log out, forgot/reset password, change password, edit profile
- Saved addresses (add, edit, delete, default)
- Catalogue with search, category filter, price range, in-stock filter, sorting and pagination
- Product page with image gallery, variants (size, cover…), live stock status and reviews
- Cart (add, change quantity, remove) saved per user in the database
- Wishlist
- Checkout with address selection, shipping and tax, stock validation, **mock payment** (success/fail switch) or cash on delivery
- Order history, order detail with status tracker, cancel while "Placed"
- Reviews from verified buyers (after delivery), one per product

**Admin** (`/admin`)
- Dashboard: revenue, orders, customers, 7-day revenue chart, orders by status, low stock, best sellers
- Product CRUD (images, variants, draft/active, featured), category CRUD
- Order management: filter by status, move orders through Placed → Confirmed → Shipped → Delivered, or cancel
- Customer list with deactivate/reactivate

**Security and quality**
- bcrypt-hashed passwords (`bcryptjs`, cost 12), JWT auth, no secrets in the repo
- Role checks enforced on the **server** (`protect` + `authorize('admin')` middleware), not just hidden in the UI
- Ownership checks: customers can only read their own cart, addresses and orders
- Validation on both sides (zod on the server, form checks in React), duplicate-email and duplicate-review handling
- Atomic stock reservation at checkout so the last item cannot be oversold
- Helmet, CORS allow-list, rate-limited auth routes, central error handler, consistent JSON errors
- Loading, empty and error states; confirm dialogs before every delete

## Tech stack

| Layer | Used |
|---|---|
| Frontend | React 18, Vite, React Router 6, Tailwind CSS, axios, react-hot-toast, lucide-react |
| Backend | Node.js, Express 4, express-rate-limit, helmet, morgan, zod |
| Database | MongoDB with Mongoose 8 |
| Auth | JWT access token, bcrypt (bcryptjs) |

## Run it locally

You need Node 18+ and MongoDB (local install or a free MongoDB Atlas cluster).

```bash
# 1. API
cd server
npm install
cp .env.example .env        # then edit MONGO_URI and JWT_SECRET
npm run seed                # demo data (use "npm run seed:reset" to wipe and re-seed)
npm run dev                 # http://localhost:5000

# 2. Web app (new terminal)
cd client
npm install
npm run dev                 # http://localhost:5173  (proxies /api to :5000)
```

### Environment variables

`server/.env` (see `server/.env.example`)

| Name | Purpose |
|---|---|
| `PORT` | API port (default 5000) |
| `NODE_ENV` | `development` or `production` |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Long random string used to sign tokens |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` |
| `CLIENT_URL` | Allowed web origin(s) for CORS, comma separated |

`client/.env` (only for production builds): `VITE_API_URL`, the full API URL such as `https://your-api.onrender.com/api`.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | admin@kaarigar.test | Admin@123 |
| Customer | customer@kaarigar.test | Customer@123 |
| Customer | rahul@kaarigar.test | Customer@123 |

The seed also creates 4 categories, 16 products (one out of stock, one low on stock), a saved address, one **Delivered** order for Asha (so she can post a review on the Blue Pottery Vase or Notebook) and one **Placed** order for the admin to process.

## Demo script (complete workflow)

1. Log in as **admin**: open Products, add a product in a category, open Orders.
2. Log out. Register a new customer account.
3. Search, filter, open a product, choose a variant, add to cart, save another to the wishlist.
4. Cart → Checkout → add an address → pay with the test card and pick "Payment fails" once (cart and stock stay unchanged), then succeed.
5. Open the order, see the tracker. Log in as admin: mark it Confirmed → Shipped → Delivered.
6. Back as the customer: the order shows Delivered, so you can review the product.
7. Refresh any page to show that everything persists in MongoDB.
8. Show authorisation: as a customer, a request to `GET /api/admin/stats` returns `403`; another user's order id returns `404`.

## Deployment (optional)

- Database: MongoDB Atlas. Put the connection string in `MONGO_URI`.
- API: Render or Railway, root `server`, start command `npm start`, set the env vars above (`NODE_ENV=production`, `CLIENT_URL` = your frontend URL).
- Web: Vercel or Netlify, root `client`, build `npm run build`, output `dist`, set `VITE_API_URL`. Add a rewrite of all paths to `/index.html` so React Router deep links work.
- Run `npm run seed` once against the production database to load the demo data.

## Documentation

- [API endpoints and database schema](docs/API_AND_SCHEMA.md)
- [Viva preparation guide](docs/VIVA_GUIDE.md)

## Project structure

```
server/src
  config/db.js            MongoDB connection
  models/                 User, Address, Category, Product, Cart, Wishlist, Order, Review
  controllers/            business logic (auth, products, cart, orders, admin …)
  routes/index.js         every endpoint and its middleware chain
  middleware/             auth (protect, authorize), validate, error
  validators.js           zod schemas for request bodies
  utils/                  ApiError, asyncHandler, pricing, helpers, token
  seed.js                 demo data
client/src
  pages/ (+ admin/)       one file per screen
  components/             Navbar, ProductCard, ProtectedRoute, AdminLayout, ui helpers
  context/                AuthContext (user + token), ShopContext (cart + wishlist)
  services/api.js         axios instance, attaches the JWT
```

## Credits

Libraries: React, Vite, Tailwind CSS, Express, Mongoose, zod, bcryptjs, jsonwebtoken, helmet, axios, react-hot-toast, lucide-react. Product photos are placeholders from picsum.photos. Fonts: Bricolage Grotesque and Source Sans 3 (Google Fonts).
