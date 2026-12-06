import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[a-z]/, 'Password needs a lowercase letter')
  .regex(/[A-Z]/, 'Password needs an uppercase letter')
  .regex(/\d/, 'Password needs a number');

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password,
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
});

export const forgotSchema = z.object({ email: z.string().trim().toLowerCase().email('Enter a valid email address') });
export const resetSchema = z.object({ password });

export const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  phone: z.string().trim().regex(/^$|^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number').optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password'),
  newPassword: password,
});

export const addressSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter the recipient name'),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
  line1: z.string().trim().min(3, 'Enter the address line'),
  line2: z.string().trim().optional().default(''),
  city: z.string().trim().min(2, 'Enter the city'),
  state: z.string().trim().min(2, 'Enter the state'),
  pincode: z.string().trim().regex(/^\d{6}$/, 'Pincode must be 6 digits'),
  isDefault: z.boolean().optional().default(false),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, 'Category name must be at least 2 characters').max(40),
  description: z.string().trim().max(300).optional().default(''),
});

export const productSchema = z.object({
  name: z.string().trim().min(2, 'Product name must be at least 2 characters').max(120),
  description: z.string().trim().min(10, 'Description must be at least 10 characters'),
  price: z.coerce.number().positive('Price must be greater than 0'),
  mrp: z.coerce.number().min(0).optional(),
  images: z.array(z.string().trim().url('Each image must be a valid URL')).min(1, 'Add at least one image').max(6),
  category: objectId,
  stock: z.coerce.number().int('Stock must be a whole number').min(0, 'Stock cannot be negative'),
  variants: z
    .array(z.object({ name: z.string().trim().min(1), options: z.array(z.string().trim().min(1)).min(1) }))
    .optional()
    .default([]),
  status: z.enum(['active', 'draft']).optional().default('active'),
  featured: z.boolean().optional().default(false),
});

export const cartAddSchema = z.object({
  productId: objectId,
  quantity: z.coerce.number().int().min(1).max(20).optional().default(1),
  variant: z.string().trim().optional().default(''),
});
export const cartUpdateSchema = z.object({ quantity: z.coerce.number().int().min(1).max(20) });

export const orderSchema = z.object({
  addressId: objectId,
  paymentMethod: z.enum(['COD', 'MOCK_CARD']),
  // Test-only switch so you can demo a failed payment. No card details are ever collected.
  simulate: z.enum(['success', 'fail']).optional().default('success'),
});

export const orderStatusSchema = z.object({ status: z.enum(['Confirmed', 'Shipped', 'Delivered', 'Cancelled']) });

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1, 'Choose a rating').max(5),
  comment: z.string().trim().max(1000).optional().default(''),
});
