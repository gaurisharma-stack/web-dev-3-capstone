# API endpoints and database schema

Base URL: `/api`. Send `Authorization: Bearer <token>` for protected routes. Errors are always JSON: `{ "message": "...", "errors": [{ "field", "message" }] }`.

Status codes used: `200/201` success, `400` invalid input, `401` not logged in / bad token, `402` test payment failed, `403` not allowed, `404` not found, `409` conflict (duplicate, out of stock, invalid status change), `429` rate limited.

## Auth
| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | public | Create customer account, returns `{ token, user }` |
| POST | `/auth/login` | public | Log in, returns `{ token, user }` |
| POST | `/auth/logout` | public | Client discards the token |
| GET | `/auth/me` | user | Current user |
| PUT | `/auth/me` | user | Update name and phone |
| PUT | `/auth/change-password` | user | Needs current password |
| POST | `/auth/forgot-password` | public | Creates a 30-minute reset token (link returned in dev, no email service) |
| POST | `/auth/reset-password/:token` | public | Set a new password |

## Catalogue (public)
| Method | Path | Purpose |
|---|---|---|
| GET | `/categories` | All categories with active product counts |
| GET | `/products` | Query: `q, category (slug), minPrice, maxPrice, inStock, featured, sort (newest/popular/rating/price_asc/price_desc), page, limit` |
| GET | `/products/:idOrSlug` | One active product |
| GET | `/products/:id/reviews` | Paginated reviews |

## Customer (login required)
| Method | Path | Purpose |
|---|---|---|
| POST | `/products/:id/reviews` | Review a product (only after a Delivered order, one per product) |
| DELETE | `/reviews/:id` | Delete own review (admin can delete any) |
| GET | `/cart` | Cart with live prices, stock flags and totals |
| POST | `/cart/items` | `{ productId, quantity, variant }` |
| PATCH | `/cart/items/:itemId` | `{ quantity }` |
| DELETE | `/cart/items/:itemId` | Remove one item |
| DELETE | `/cart` | Empty the cart |
| GET / POST / DELETE | `/wishlist`, `/wishlist/:productId` | List, add, remove |
| GET / POST | `/addresses` | List, create |
| PUT / DELETE | `/addresses/:id` | Update, delete (own only) |
| POST | `/orders` | Checkout: `{ addressId, paymentMethod: COD or MOCK_CARD, simulate: success or fail }` |
| GET | `/orders` | My orders (paginated) |
| GET | `/orders/:id` | One order (owner or admin; otherwise 404) |
| PATCH | `/orders/:id/cancel` | Cancel while status is Placed |

## Admin (`protect` + `authorize('admin')` on every route)
| Method | Path | Purpose |
|---|---|---|
| GET | `/admin/stats` | Dashboard numbers |
| GET | `/admin/products`, `/admin/products/:id` | List (includes drafts), read |
| POST / PUT / DELETE | `/admin/products`, `/admin/products/:id` | Create, update, delete |
| POST / PUT / DELETE | `/admin/categories`, `/admin/categories/:id` | CRUD (delete blocked if products exist) |
| GET | `/admin/orders` | Filter by `status`, search `q`, paginate |
| PATCH | `/admin/orders/:id/status` | `{ status }`, validated against the status machine |
| GET | `/admin/users` | List and search |
| PATCH | `/admin/users/:id/active` | Deactivate / reactivate a customer |

## Order status rules
`Placed → Confirmed | Cancelled`, `Confirmed → Shipped | Cancelled`, `Shipped → Delivered`. Delivered and Cancelled are final. Cancelling restores stock and marks paid orders `refunded`. Delivering a COD order marks it `paid`.

## Database schema (MongoDB / Mongoose)

| Collection | Fields | Notes |
|---|---|---|
| **User** | name, email (unique), passwordHash (hidden), role (`customer`/`admin`), phone, isActive, resetTokenHash, resetTokenExpires | Password never returned in JSON |
| **Address** | user → User, fullName, phone, line1, line2, city, state, pincode, isDefault | Always queried by owner |
| **Category** | name (unique), slug (unique), description | |
| **Product** | name, slug (unique), description, price, mrp, images[], category → Category, stock, variants[{name, options[]}], status (`active`/`draft`), featured, ratingAvg, ratingCount, soldCount | |
| **Cart** | user → User (unique), items[{product → Product, quantity, variant}] | One cart per user, stored in the database |
| **Wishlist** | user → User (unique), products[] → Product | |
| **Order** | orderNumber (unique), user → User, items[] snapshot (name, image, price, quantity, variant), addressSnapshot, subtotal, shipping, tax, total, paymentMethod, paymentStatus, orderStatus, statusHistory[] | Snapshots keep history correct if products or addresses change later |
| **Review** | user → User, product → Product, rating 1-5, comment | Unique index on (user, product) |

Relationships: User 1—N Address, Order, Review; User 1—1 Cart, Wishlist; Category 1—N Product; Product 1—N Review; Order embeds item and address snapshots.

Pricing rules (`server/src/utils/pricing.js`): tax 5%; shipping ₹99, free when subtotal ≥ ₹999.
