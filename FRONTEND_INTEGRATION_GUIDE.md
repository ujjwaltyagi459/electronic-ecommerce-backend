# Frontend Integration Guide

## 1. Base URL & Axios/Fetch Setup
- **Local Base URL:** `http://localhost:5000/api/v1`
- Include `credentials: "include"` (Fetch) or `withCredentials: true` (Axios) so `httpOnly` refresh token cookies are sent automatically.

```js
import axios from "axios";

export const api = axios.create({
  baseURL: "http://localhost:5000/api/v1",
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("accessToken");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
```

## 2. Customer vs Admin Authentication
- **Customer:** Use `/auth/register`, `/auth/login`, `/auth/refresh-token`, `/auth/logout`.
- **Admin:** Use `/admin/auth/login`, `/admin/auth/refresh-token`, `/admin/auth/logout`.
- Admin accounts are rejected on `/auth/login` (`403`), and customer accounts are rejected on `/admin/auth/*` (`403`).

## 3. Razorpay Payment Flow
1. Create order: `POST /orders` with `{ addressId, paymentMethod: "RAZORPAY" }`.
2. Create Razorpay order: `POST /payments/razorpay/order` with `{ orderId }`.
3. Open Razorpay Checkout modal using `{ key: keyId, order_id: razorpayOrderId, amount, currency }`.
4. On success handler, call `POST /payments/razorpay/verify` with `{ razorpay_order_id, razorpay_payment_id, razorpay_signature }`.
5. On failure/dismissal, call `POST /payments/razorpay/failed` with `{ razorpay_order_id }`.

## 4. Cloudinary Image Upload (Admin)
- Send `multipart/form-data` to `POST /products/:id/images` with field name `images` (do **not** manually set `Content-Type`; let the browser/Axios set the multipart boundary).
- To delete an image, URL-encode `publicId` (e.g. `encodeURIComponent(img.publicId)`) and call `DELETE /products/:id/images/:encodedPublicId`.
