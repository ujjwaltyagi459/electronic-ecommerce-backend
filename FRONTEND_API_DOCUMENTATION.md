# Electronic Ecommerce — Frontend API Documentation

**Base URL:** `http://localhost:5000/api/v1`  
**Total Implemented Endpoints:** `58`

---

## Response Envelope
All endpoints return JSON in a consistent envelope:
- **Success:** `{ "status": "ok", "data": ... }` (list endpoints may also include `count`, `page`, `limit`, `total`, `totalPages`).
- **Error:** `{ "status": "error", "message": "...", "errors": [...] }` (with HTTP status `400`, `401`, `403`, `404`, `409`, `500`, `502`).

---

## 1. Health Check (1)
### `GET /api/v1/health`
- **Access:** Public
- **Response (`200`):**
```json
{
  "status": "ok",
  "server": "running",
  "database": "connected",
  "timestamp": "2026-12-28T06:22:15.563Z"
}
```

---

## 2. Customer Authentication (`/api/v1/auth`) (7)
### `POST /api/v1/auth/register`
- **Access:** Public (always assigns `role: "customer"`)
- **Validation:** `name` (non-empty string), `email` (valid email), `password` (min 6 chars)
- **Request:**
```json
{ "name": "John Doe", "email": "john@example.com", "password": "Password123!" }
```
- **Response (`201`):**
```json
{
  "status": "ok",
  "accessToken": "<jwt>",
  "refreshToken": "<jwt>",
  "data": { "id": "...", "name": "John Doe", "email": "john@example.com", "role": "customer", "isActive": true }
}
```

### `POST /api/v1/auth/login`
- **Access:** Public (rejects `admin` accounts with `403`)
- **Request:** `{ "email": "john@example.com", "password": "Password123!" }`
- **Response (`200`):** Same structure as register.

### `POST /api/v1/auth/logout`
- **Access:** Public (clears `refreshToken` cookie & DB token)
- **Response (`200`):** `{ "status": "ok", "message": "Logged out successfully" }`

### `POST /api/v1/auth/refresh-token`
- **Access:** Public (reads `refreshToken` cookie or body `{ "refreshToken": "..." }`)
- **Response (`200`):** `{ "status": "ok", "accessToken": "<new_jwt>", "refreshToken": "<new_jwt>" }`

### `GET /api/v1/auth/profile`
- **Access:** Protected (Customer) — `Authorization: Bearer <accessToken>`
- **Response (`200`):** `{ "status": "ok", "data": { "id": "...", "name": "...", "email": "...", "role": "customer", "isActive": true, "createdAt": "..." } }`

### `PUT /api/v1/auth/profile`
- **Access:** Protected (Customer)
- **Request:** `{ "name": "John Updated", "email": "john.new@example.com" }`
- **Response (`200`):** `{ "status": "ok", "data": { "id": "...", "name": "John Updated", "email": "john.new@example.com", "role": "customer", "isActive": true } }`

### `PUT /api/v1/auth/change-password`
- **Access:** Protected (Customer)
- **Request:** `{ "currentPassword": "Password123!", "newPassword": "NewPassword123!" }`
- **Response (`200`):** `{ "status": "ok", "message": "Password updated successfully" }`

---

## 3. Admin Authentication (`/api/v1/admin/auth`) (4)
### `POST /api/v1/admin/auth/login`
- **Access:** Public (`role === "admin"` only; `403` otherwise)
- **Request:** `{ "email": "admin@example.com", "password": "..." }`
- **Response (`200`):** `{ "status": "ok", "accessToken": "<admin_jwt>", "refreshToken": "<admin_jwt>", "data": { "id": "...", "name": "Store Admin", "email": "admin@example.com", "role": "admin", "isActive": true } }`

### `POST /api/v1/admin/auth/logout`
- **Access:** Public (clears `adminRefreshToken` cookie)
- **Response (`200`):** `{ "status": "ok", "message": "Admin logged out successfully" }`

### `POST /api/v1/admin/auth/refresh-token`
- **Access:** Public (reads `adminRefreshToken` cookie or body `{ "refreshToken": "..." }`)
- **Response (`200`):** `{ "status": "ok", "accessToken": "<new_admin_jwt>", "refreshToken": "<new_admin_jwt>" }`

### `GET /api/v1/admin/auth/profile`
- **Access:** Protected (Admin) — `Authorization: Bearer <adminAccessToken>`
- **Response (`200`):** `{ "status": "ok", "data": { "id": "...", "name": "Store Admin", "email": "admin@example.com", "role": "admin", "isActive": true, "createdAt": "..." } }`

---

## 4. Categories (`/api/v1/categories`) (6)
- `GET /api/v1/categories` (Public, optional `?isActive=true`)
- `GET /api/v1/categories/:id` (Public, accepts ObjectId or slug)
- `GET /api/v1/categories/:id/fields` (Public — returns `customFields` for the selected category)
- `POST /api/v1/categories` (Admin — supports `application/json` or `multipart/form-data` with optional `image` file + `customFields` JSON array)
- `PUT /api/v1/categories/:id` (Admin — supports `application/json` or `multipart/form-data` with optional `image` file + `customFields` JSON array)
- `DELETE /api/v1/categories/:id` (Admin)

---

## 5. Products & Images (`/api/v1/products`) (7)
- `GET /api/v1/products` (Public — returns `status: "active"` only)
  - Query: `page`, `limit`, `search`, `category` (ObjectId/slug/name), `minPrice`, `maxPrice`, `featured=true`, `sort` (`latest`, `bestselling`, `price`, `-price`, `-createdAt`)
- `GET /api/v1/products/:id` (Public — returns `status: "active"` only)
- `POST /api/v1/products` (Admin — supports `application/json` or `multipart/form-data` with multiple `images` files uploaded directly to Cloudinary, plus optional/custom `attributes` JSON)
- `PUT /api/v1/products/:id` (Admin — supports `application/json` or `multipart/form-data` with multiple `images` files)
- `DELETE /api/v1/products/:id` (Admin)
- `POST /api/v1/products/:id/images` (Admin — `multipart/form-data`, field `images`, max 10 files, 5MB each, JPEG/PNG/WEBP/GIF)
- `DELETE /api/v1/products/:id/images/:publicId` (Admin — URL-encode `publicId`)

---

## 6. Cart (`/api/v1/cart`) (5) — Protected (Customer)
- `GET /api/v1/cart`
- `POST /api/v1/cart` — Body: `{ "productId": "...", "quantity": 2 }`
- `PUT /api/v1/cart/:productId` — Body: `{ "quantity": 3 }`
- `DELETE /api/v1/cart/:productId`
- `DELETE /api/v1/cart`

---

## 7. Wishlist (`/api/v1/wishlist`) (3) — Protected (Customer)
- `GET /api/v1/wishlist`
- `POST /api/v1/wishlist` — Body: `{ "productId": "..." }`
- `DELETE /api/v1/wishlist/:productId`

---

## 8. Addresses (`/api/v1/addresses`) (4) — Protected (Customer)
- `GET /api/v1/addresses`
- `POST /api/v1/addresses` — Body: `{ "fullName", "phone", "street", "city", "state", "postalCode", "country", "isDefault": true }`
- `PUT /api/v1/addresses/:id`
- `DELETE /api/v1/addresses/:id`

---

## 9. Coupons (`/api/v1/coupons`) (6)
- `GET /api/v1/coupons/public` (Public — returns active, non-expired coupons for storefront UI)
- `POST /api/v1/coupons/apply` (Customer) — Body: `{ "code": "SAVE10", "orderAmount": 5000 }`
- `GET /api/v1/coupons` (Admin)
- `POST /api/v1/coupons` (Admin) — Body: `{ "code", "discountType": "percentage"|"fixed", "discountValue", "minOrderAmount", "maxDiscount", "usageLimit", "expiresAt" }`
- `PUT /api/v1/coupons/:id` (Admin)
- `DELETE /api/v1/coupons/:id` (Admin)

---

## 10. Checkout & Orders (`/api/v1/orders`) (7) — Protected
- `POST /api/v1/orders/checkout` (Customer) — Body: `{ "addressId": "..." }`
- `POST /api/v1/orders` (Customer) — Body: `{ "addressId": "...", "paymentMethod": "COD"|"RAZORPAY" }`
- `GET /api/v1/orders` (Customer — own orders)
- `GET /api/v1/orders/:id` (Owner or Admin)
- `PUT /api/v1/orders/:id/cancel` (Customer — `pending` or `confirmed` only, restores stock)
- `GET /api/v1/orders/admin/all` (Admin — optional `?status=pending`)
- `PUT /api/v1/orders/admin/:id/status` (Admin) — Body: `{ "status": "pending"|"confirmed"|"shipped"|"delivered"|"cancelled" }`

---

## 11. Payments (`/api/v1/payments`) (4) — Protected (Customer)
- `POST /api/v1/payments/razorpay/order` — Body: `{ "orderId": "..." }` -> returns `{ razorpayOrderId, amount, currency, keyId }`
- `POST /api/v1/payments/razorpay/verify` — Body: `{ "razorpay_order_id", "razorpay_payment_id", "razorpay_signature" }`
- `POST /api/v1/payments/razorpay/failed` — Body: `{ "razorpay_order_id": "..." }`
- `POST /api/v1/payments/cod` — Body: `{ "orderId": "..." }`

---

## 12. Reviews (`/api/v1/reviews`) (4)
- `GET /api/v1/reviews/product/:productId` (Public)
- `POST /api/v1/reviews/product/:productId` (Customer) — Body: `{ "rating": 5, "comment": "..." }`
- `PUT /api/v1/reviews/:id` (Owner only)
- `DELETE /api/v1/reviews/:id` (Owner only)

---

## 13. Admin Dashboard, Customers & Inventory (`/api/v1/admin`) (4) — Protected (Admin)
- `GET /api/v1/admin/dashboard` — Optional `?lowStockThreshold=10`
- `GET /api/v1/admin/customers` — Optional `?page=1&limit=20&search=...`
- `PUT /api/v1/admin/customers/:id/status` — Body: `{ "isActive": false }` (block) or `{ "isActive": true }` (activate)
- `PUT /api/v1/admin/inventory/:productId` — Body: `{ "stock": 50 }` or `{ "adjustment": -5 }`

---

## 14. Teams (`/api/v1/teams`) (5)
- `GET /api/v1/teams` (Public — returns active team members)
- `GET /api/v1/teams/admin/all` (Admin — returns all team members)
- `POST /api/v1/teams` (Admin — `multipart/form-data` with `name`, `designation`, optional `image` file, optional `isActive`)
- `PUT /api/v1/teams/:id` (Admin — `multipart/form-data` or JSON)
- `DELETE /api/v1/teams/:id` (Admin)

---

## 15. Hero Banners (`/api/v1/banners`) (5)
- `GET /api/v1/banners` (Public — returns active banners sorted by `displayOrder`)
- `GET /api/v1/banners/admin/all` (Admin — returns all banners)
- `POST /api/v1/banners` (Admin — `multipart/form-data` with `image` file, `displayOrder`, `isActive`)
- `PUT /api/v1/banners/:id` (Admin — `multipart/form-data` or JSON with `image`, `displayOrder`, `isActive`; replaces Cloudinary image if new `image` file is provided)
- `DELETE /api/v1/banners/:id` (Admin — deletes banner and Cloudinary image)

---

## 16. Subcategories (`/api/v1/subcategories`) (5)
- `GET /api/v1/subcategories` (Public — list subcategories, optional `?category=<id>&isActive=true`)
- `GET /api/v1/subcategories/category/:categoryId` (Public — active subcategories for a parent category)
- `POST /api/v1/subcategories` (Admin — `multipart/form-data` with `name`, `parentCategory`, optional `image` file, optional `isActive`)
- `PUT /api/v1/subcategories/:id` (Admin — `multipart/form-data` or JSON)
- `DELETE /api/v1/subcategories/:id` (Admin — deletes subcategory and Cloudinary image)
