# Ecommerce Backend API Documentation

Base URL: `http://localhost:5000/api/v1`

Authentication: Include `Authorization: Bearer <accessToken>` header for protected routes.

---

## 1. Health Check
- **GET** `/health` (Public)
  - Response: `{ "status": "ok", "server": "running", "database": "connected", "timestamp": "..." }`

---

## 2. Customer Authentication (`/auth`)
- **POST** `/auth/register` (Public — always creates `customer` role)
  - Body: `{ "name": "John Doe", "email": "john@example.com", "password": "password123" }`
- **POST** `/auth/login` (Public — rejects `admin` accounts)
  - Body: `{ "email": "john@example.com", "password": "password123" }`
- **POST** `/auth/logout` (Public)
- **POST** `/auth/refresh-token` (Public — uses `refreshToken` cookie or body `{ "refreshToken": "..." }`)
- **GET** `/auth/profile` (Protected)
- **PUT** `/auth/profile` (Protected)
  - Body: `{ "name": "John Updated", "email": "john.new@example.com" }`
- **PUT** `/auth/change-password` (Protected)
  - Body: `{ "currentPassword": "password123", "newPassword": "newpassword123" }`

## 2b. Admin Authentication (`/admin/auth`)
- **POST** `/admin/auth/login` (Public — `role === "admin"` only)
  - Body: `{ "email": "admin@example.com", "password": "..." }`
- **POST** `/admin/auth/logout` (Public)
- **POST** `/admin/auth/refresh-token` (Public — `role === "admin"` only)
- **GET** `/admin/auth/profile` (Admin Protected)

---

## 3. Categories (`/categories`)
- **GET** `/categories` (Public) — Optional query: `?isActive=true`
- **GET** `/categories/:id` (Public — accepts ObjectId or slug)
- **POST** `/categories` (Admin)
  - Body: `{ "name": "Electronics", "description": "Electronic devices" }`
- **PUT** `/categories/:id` (Admin)
- **DELETE** `/categories/:id` (Admin)

---

## 4. Products (`/products`)
- **GET** `/products` (Public)
  - Query params: `page`, `limit`, `search`, `category`, `minPrice`, `maxPrice`, `status`, `sort` (e.g. `-createdAt`, `price`, `-price`)
- **GET** `/products/:id` (Public)
- **POST** `/products` (Admin)
  - Body:
    ```json
    {
      "name": "Smart LED TV",
      "description": "55-inch 4K UHD TV",
      "category": "<categoryId>",
      "price": 49999,
      "salePrice": 44999,
      "images": ["https://example.com/tv.jpg"],
      "SKU": "ELEC-TV-001",
      "stock": 25,
      "status": "active",
      "attributes": { "brand": "Sony", "warranty": "2 years" }
    }
    ```
  - Note: `attributes` is optional and may be `{}` or contain any custom key-value pairs.
- **PUT** `/products/:id` (Admin)
- **DELETE** `/products/:id` (Admin)
- **POST** `/products/:id/images` (Admin — Multipart `form-data` with field `images`, up to 10 files, max 5MB each, JPEG/PNG/WEBP/GIF)
  - Response: `{ "status": "ok", "data": [{ "url": "https://res.cloudinary.com/...", "publicId": "ecommerce/products/..." }] }`
- **DELETE** `/products/:id/images/:publicId` (Admin — URL-encode `publicId` if it contains `/`)

---

## 5. Cart (`/cart`) — Protected (Customer)
- **GET** `/cart`
- **POST** `/cart` — Body: `{ "productId": "<productId>", "quantity": 2 }`
- **PUT** `/cart/:productId` — Body: `{ "quantity": 3 }`
- **DELETE** `/cart/:productId`
- **DELETE** `/cart` (Clears cart)

---

## 6. Wishlist (`/wishlist`) — Protected (Customer)
- **GET** `/wishlist`
- **POST** `/wishlist` — Body: `{ "productId": "<productId>" }`
- **DELETE** `/wishlist/:productId`

---

## 7. Addresses (`/addresses`) — Protected (Customer)
- **GET** `/addresses`
- **POST** `/addresses`
  - Body: `{ "fullName": "John Doe", "phone": "9876543210", "street": "123 Main St", "city": "Mumbai", "state": "MH", "postalCode": "400001", "country": "India", "isDefault": true }`
- **PUT** `/addresses/:id`
- **DELETE** `/addresses/:id`

---

## 8. Checkout & Orders (`/orders`) — Protected
- **POST** `/orders/checkout` (Customer) — Body: `{ "addressId": "<addressId>" }`
- **POST** `/orders` (Customer) — Body: `{ "addressId": "<addressId>", "paymentMethod": "COD" }`
- **GET** `/orders` (Customer — own orders)
- **GET** `/orders/:id` (Owner or Admin)
- **PUT** `/orders/:id/cancel` (Customer — cancels `pending` or `confirmed` order and restores stock)
- **GET** `/orders/admin/all` (Admin) — Optional query: `?status=pending`
- **PUT** `/orders/admin/:id/status` (Admin) — Body: `{ "status": "shipped" }` (`pending`, `confirmed`, `shipped`, `delivered`, `cancelled`)

---

## 9. Payments (`/payments`) — Protected (Customer)
- **POST** `/payments/razorpay/order` — Body: `{ "orderId": "<orderId>" }`
- **POST** `/payments/razorpay/verify` — Body: `{ "razorpay_order_id": "...", "razorpay_payment_id": "...", "razorpay_signature": "..." }`
- **POST** `/payments/razorpay/failed` — Body: `{ "razorpay_order_id": "..." }`
- **POST** `/payments/cod` — Body: `{ "orderId": "<orderId>" }`

---

## 10. Coupons (`/coupons`)
- **POST** `/coupons/apply` (Protected Customer) — Body: `{ "code": "SAVE10", "orderAmount": 5000 }`
- **GET** `/coupons` (Admin)
- **POST** `/coupons` (Admin) — Body: `{ "code": "SAVE10", "discountType": "percentage", "discountValue": 10, "minOrderAmount": 1000, "maxDiscount": 500, "usageLimit": 100, "expiresAt": "2027-12-31T23:59:59.000Z" }`
- **PUT** `/coupons/:id` (Admin)
- **DELETE** `/coupons/:id` (Admin)

---

## 11. Reviews (`/reviews`)
- **GET** `/reviews/product/:productId` (Public)
- **POST** `/reviews/product/:productId` (Protected) — Body: `{ "rating": 5, "comment": "Great product!" }`
- **PUT** `/reviews/:id` (Protected, Owner only)
- **DELETE** `/reviews/:id` (Protected, Owner only)

---

## 12. Admin Dashboard & Inventory (`/admin`) — Admin Only
- **GET** `/admin/dashboard` — Optional query: `?lowStockThreshold=10`
- **PUT** `/admin/inventory/:productId` — Body: `{ "stock": 50 }` or `{ "adjustment": -5 }`
