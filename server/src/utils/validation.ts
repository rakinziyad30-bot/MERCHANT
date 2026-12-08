import { z } from "zod";

const optionalUrlOrPath = z
  .string()
  .trim()
  .max(500)
  .refine(
    (val) =>
      val === "" ||
      val.startsWith("/uploads/") ||
      val.startsWith("http://") ||
      val.startsWith("https://"),
    { message: "Must be a valid http(s) URL or /uploads/ path" }
  )
  .optional()
  .nullable();

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(120),
    email: z.string().trim().email("Please enter a valid email address").max(190),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(100, "Password is too long"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
    role: z.enum(["OWNER", "CUSTOMER"], {
      error: "Account type must be either OWNER or CUSTOMER",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const createStoreSchema = z.object({
  name: z.string().trim().min(2, "Store name must be at least 2 characters").max(150),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]*$/, "Slug may only contain lowercase letters, numbers, and hyphens")
    .max(160)
    .optional(),
  description: z.string().trim().max(2000).optional().nullable(),
  logoUrl: optionalUrlOrPath,
  bannerUrl: optionalUrlOrPath,
  isActive: z.boolean().optional(),
});

export const updateStoreSchema = createStoreSchema.partial().refine(
  (obj) => Object.keys(obj).length > 0,
  { message: "At least one field must be provided to update" }
);

export const createProductSchema = z.object({
  storeId: z.coerce.number().int().positive("Store selection is required"),
  categoryId: z.coerce.number().int().positive().optional().nullable(),
  name: z.string().trim().min(2, "Product name must be at least 2 characters").max(180),
  description: z.string().trim().max(5000).optional().nullable(),
  price: z.coerce.number().positive("Price must be greater than zero").max(9999999.99),
  stock: z.coerce.number().int().min(0, "Stock cannot be negative").max(1000000),
  status: z.enum(["ACTIVE", "DRAFT", "ARCHIVED"]).optional().default("ACTIVE"),
  imageUrl: optionalUrlOrPath,
  galleryUrls: z.array(z.string().trim().max(500)).max(6).optional(),
  isFeatured: z.boolean().optional().default(false),
});

export const updateProductSchema = createProductSchema
  .omit({ storeId: true })
  .partial()
  .extend({
    storeId: z.coerce.number().int().positive().optional(),
  });

export const addToCartSchema = z.object({
  productId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().min(1).max(99).default(1),
});

export const updateCartItemSchema = z.object({
  quantity: z.coerce.number().int().min(0).max(99),
});

export const addressSchema = z.object({
  recipientName: z.string().trim().min(2, "Recipient name is required").max(120),
  phone: z.string().trim().min(6, "Phone number is required").max(40),
  addressLine1: z.string().trim().min(4, "Street address is required").max(255),
  addressLine2: z.string().trim().max(255).optional().nullable(),
  city: z.string().trim().min(2, "City is required").max(100),
  province: z.string().trim().min(2, "State / Province is required").max(100),
  postalCode: z.string().trim().min(3, "Postal code is required").max(20),
  country: z.string().trim().min(2).max(100).default("United States"),
  isDefault: z.boolean().optional().default(false),
});

export const checkoutSchema = z.object({
  addressId: z.coerce.number().int().positive().optional(),
  shippingAddress: addressSchema.omit({ isDefault: true }).optional(),
  saveAddress: z.boolean().optional().default(false),
  paymentMethod: z.enum([
    "BANK_TRANSFER",
    "EWALLET_MANUAL",
    "VIRTUAL_ACCOUNT",
  ]),
  notes: z.string().trim().max(500).optional().nullable(),
});

export const submitPaymentProofSchema = z.object({
  notes: z.string().trim().max(500).optional().nullable(),
});

export const rejectPaymentSchema = z.object({
  rejectionReason: z
    .string()
    .trim()
    .min(3, "Please provide a clear rejection reason (min 3 characters)")
    .max(1000, "Rejection reason is too long"),
});

export const updateStoreOrderStatusSchema = z.object({
  status: z.enum(["PENDING", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"]),
});
