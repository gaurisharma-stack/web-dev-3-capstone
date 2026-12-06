## 1. The overview
"Kaarigar is a MERN store. React talks to an Express REST API with JWT authentication. MongoDB stores users, products, carts, wishlists, orders and reviews. Customers browse and buy; admins manage products, categories, orders and users. Roles are enforced on the server."

## 2. Authentication (`controllers/authController.js`, `middleware/auth.js`)
- **Register**: zod validates input, we check the email is not taken, hash the password with bcrypt (cost 12) in `setPassword`, save, and return a JWT.
- **Login**: find the user including the hidden `passwordHash`, compare with bcrypt, return the same error for a wrong email or wrong password so attackers cannot discover which emails exist.
- **JWT**: signed with `JWT_SECRET`, contains only the user id, expires in 7 days. The React app stores it and an axios interceptor sends it as `Authorization: Bearer`.
- **`protect` middleware**: reads the header, verifies the token, loads the user from the database and rejects deactivated accounts. So deactivating a user takes effect immediately.
- **Logout**: JWTs are stateless, so the client deletes the token. (A production upgrade would be refresh tokens or a denylist.)

## 3. Authorization (`middleware/auth.js`, `routes/index.js`)
- `authorize('admin')` checks `req.user.role`. The whole admin router uses `protect` then `authorize('admin')`, so a customer calling `/api/admin/...` gets `403` even if they bypass the UI.
- The React `ProtectedRoute` only improves UX. Say this clearly: **hiding a button is not security**.
- Ownership: cart, wishlist and address queries filter by `req.user._id`. `getOrder` returns `404` for someone else's order.

## 4. Three routes to know in depth

**A. `POST /api/orders`** (`orderController.createOrder`), the most important one
1. Validate the address belongs to the user and the cart is not empty.
2. Check each product is active and has enough stock.
3. Reserve stock with `Product.updateOne({ _id, stock: { $gte: qty } }, { $inc: { stock: -qty } })`. The condition and decrement happen in one atomic operation, so two people cannot buy the last item. If any item fails, stock already taken is put back.
4. Mock payment: if the test outcome is "fail", restore stock and return `402`.
5. Create the order with **snapshots** of items and address (so later product price edits do not change old orders), then clear the cart.

**B. `POST /api/cart/items`** (`cartController.addItem`)
Validates the product is active, in stock and that the chosen variant is valid; merges with an existing line for the same product and variant; refuses quantities above stock. Prices are never stored in the cart, they are read live when the cart is fetched, so the customer never pays a stale price.

**C. `PATCH /api/admin/orders/:id/status`** (`orderController.adminUpdateStatus`)
A small state machine (`NEXT` map) allows only valid moves. Cancelling restores stock and marks paid orders refunded. This is a good example of business logic living in the backend.

Other good ones to mention: `GET /api/products` (dynamic filter built safely from query params, pagination, sorting) and `POST /api/products/:id/reviews` (only verified buyers).

## 5. Database design (`models/`)
- References (`ObjectId` + `ref`) for relationships: Product → Category, Cart/Order/Review → User.
- **Why snapshots in Order?** Orders are historical records. If an admin renames or reprices a product, past orders must not change.
- **Why one Cart per user?** Unique index on `user`; it persists across devices and sessions, which is why the handbook says not to use localStorage as the database.
- Unique indexes: email, slugs, order number, and (user, product) on Review to stop duplicate reviews. Duplicate-key errors (`11000`) are translated into a friendly `409` by the error handler.

## 6. Validation and error handling
- Server: zod schemas in `validators.js` run through the `validate` middleware; the central handler in `middleware/error.js` turns zod, Mongoose, cast, duplicate-key and JWT errors into consistent JSON.
- Client: forms check fields before sending and show the server's message if the API still rejects.
- Query-string input is coerced to strings and numbers, and search text is regex-escaped, so users cannot inject Mongo operators.

## 7. Frontend structure
- `AuthContext` holds the user and token; `ShopContext` holds the cart summary and wishlist ids so the navbar badge and hearts stay in sync.
- `useFetch` is a small hook for loading, error and retry states.
- Pages are one file per screen; shared UI (spinner, empty state, pagination, confirm dialog) is in `components/ui.jsx`.


## 9. 
- [ ] `npm run seed:reset`, then walk through the demo script in the README
- [ ] Open Postman and try `GET /api/admin/stats` with a customer token (expect `403`)
- [ ] Make sure no `.env` file is committed to GitHub
- [ ] Be able to say which parts you changed or extended, and cite any tutorials or templates you used
