import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as V from '../validators.js';
import * as auth from '../controllers/authController.js';
import * as products from '../controllers/productController.js';
import * as categories from '../controllers/categoryController.js';
import * as reviews from '../controllers/reviewController.js';
import * as cart from '../controllers/cartController.js';
import * as wishlist from '../controllers/wishlistController.js';
import * as addresses from '../controllers/addressController.js';
import * as orders from '../controllers/orderController.js';
import * as admin from '../controllers/adminController.js';

const router = Router();

// Throttle credential endpoints to slow down brute-force attempts.
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 50, standardHeaders: true, legacyHeaders: false,
  message: { message: 'Too many attempts. Please try again in a few minutes.' } });

// ---------- Auth ----------
router.post('/auth/register', authLimiter, validate(V.registerSchema), auth.register);
router.post('/auth/login', authLimiter, validate(V.loginSchema), auth.login);
router.post('/auth/logout', auth.logout);
router.post('/auth/forgot-password', authLimiter, validate(V.forgotSchema), auth.forgotPassword);
router.post('/auth/reset-password/:token', authLimiter, validate(V.resetSchema), auth.resetPassword);
router.get('/auth/me', protect, auth.me);
router.put('/auth/me', protect, validate(V.profileSchema), auth.updateMe);
router.put('/auth/change-password', protect, validate(V.changePasswordSchema), auth.changePassword);

// ---------- Public catalogue ----------
router.get('/categories', categories.listCategories);
router.get('/products', products.listProducts);
router.get('/products/:idOrSlug', products.getProduct);
router.get('/products/:id/reviews', reviews.listReviews);

// ---------- Customer (login required) ----------
router.post('/products/:id/reviews', protect, validate(V.reviewSchema), reviews.addReview);
router.delete('/reviews/:id', protect, reviews.deleteReview);

router.get('/cart', protect, cart.getCart);
router.post('/cart/items', protect, validate(V.cartAddSchema), cart.addItem);
router.patch('/cart/items/:itemId', protect, validate(V.cartUpdateSchema), cart.updateItem);
router.delete('/cart/items/:itemId', protect, cart.removeItem);
router.delete('/cart', protect, cart.clearCart);

router.get('/wishlist', protect, wishlist.getWishlist);
router.post('/wishlist/:productId', protect, wishlist.addToWishlist);
router.delete('/wishlist/:productId', protect, wishlist.removeFromWishlist);

router.get('/addresses', protect, addresses.listAddresses);
router.post('/addresses', protect, validate(V.addressSchema), addresses.createAddress);
router.put('/addresses/:id', protect, validate(V.addressSchema), addresses.updateAddress);
router.delete('/addresses/:id', protect, addresses.deleteAddress);

router.post('/orders', protect, validate(V.orderSchema), orders.createOrder);
router.get('/orders', protect, orders.myOrders);
router.get('/orders/:id', protect, orders.getOrder);
router.patch('/orders/:id/cancel', protect, orders.cancelMyOrder);

// ---------- Admin only: every route below passes protect + authorize('admin') ----------
const adminRouter = Router();
adminRouter.use(protect, authorize('admin'));
adminRouter.get('/stats', admin.stats);

adminRouter.get('/products', products.adminListProducts);
adminRouter.get('/products/:id', products.adminGetProduct);
adminRouter.post('/products', validate(V.productSchema), products.createProduct);
adminRouter.put('/products/:id', validate(V.productSchema), products.updateProduct);
adminRouter.delete('/products/:id', products.deleteProduct);

adminRouter.post('/categories', validate(V.categorySchema), categories.createCategory);
adminRouter.put('/categories/:id', validate(V.categorySchema), categories.updateCategory);
adminRouter.delete('/categories/:id', categories.deleteCategory);

adminRouter.get('/orders', orders.adminListOrders);
adminRouter.patch('/orders/:id/status', validate(V.orderStatusSchema), orders.adminUpdateStatus);

adminRouter.get('/users', admin.listUsers);
adminRouter.patch('/users/:id/active', admin.toggleUserActive);

router.use('/admin', adminRouter);

export default router;
