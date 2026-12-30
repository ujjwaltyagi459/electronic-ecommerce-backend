import "dotenv/config";
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import mongoose from "mongoose";
import app from "../app.js";
import connectDB from "../config/db.js";
import User from "../models/User.js";
import Category from "../models/Category.js";
import Product from "../models/Product.js";
import Cart from "../models/Cart.js";
import Wishlist from "../models/Wishlist.js";
import Address from "../models/Address.js";
import Order from "../models/Order.js";
import Payment from "../models/Payment.js";
import Coupon from "../models/Coupon.js";
import Review from "../models/Review.js";

let server;
let baseUrl;
let adminToken;
let customerToken;
let customerRefreshToken;
let customerId;
let categoryId;
let productId;
let addressId;
let orderId;
let couponId;
let reviewId;

const testEmail = `e2e_customer_${Date.now()}@example.com`;

before(async () => {
  await connectDB();
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}/api/v1`;
      resolve();
    });
  });
});

after(async () => {
  if (orderId) await Order.findByIdAndDelete(orderId);
  if (orderId) await Payment.deleteMany({ order: orderId });
  if (reviewId) await Review.findByIdAndDelete(reviewId);
  if (couponId) await Coupon.findByIdAndDelete(couponId);
  if (addressId) await Address.findByIdAndDelete(addressId);
  if (customerId) {
    await Cart.deleteMany({ user: customerId });
    await Wishlist.deleteMany({ user: customerId });
    await User.findByIdAndDelete(customerId);
  }
  if (productId) await Product.findByIdAndDelete(productId);
  if (categoryId) await Category.findByIdAndDelete(categoryId);

  if (server) await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
});

describe("End-to-End Ecommerce Integration Flow", () => {
  it("1. Admin logs in and creates category, product, and coupon", async () => {
    const loginRes = await fetch(`${baseUrl}/admin/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: process.env.ADMIN_EMAIL,
        password: process.env.ADMIN_PASSWORD,
      }),
    });
    const loginData = await loginRes.json();
    assert.equal(loginRes.status, 200, `Admin login failed: ${loginData.message}`);
    adminToken = loginData.accessToken;
    assert.ok(adminToken);

    const catRes = await fetch(`${baseUrl}/categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ name: `E2E_Electronics_${Date.now()}` }),
    });
    assert.equal(catRes.status, 201);
    categoryId = (await catRes.json()).data._id;

    const prodRes = await fetch(`${baseUrl}/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: "E2E Laptop",
        description: "Integration test laptop",
        category: categoryId,
        price: 50000,
        salePrice: 45000,
        SKU: `E2E-LAP-${Date.now()}`,
        stock: 5,
        attributes: { ram: "16GB" },
      }),
    });
    assert.equal(prodRes.status, 201);
    productId = (await prodRes.json()).data._id;

    const couponRes = await fetch(`${baseUrl}/coupons`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        code: `E2ESAVE10_${Date.now()}`,
        discountType: "percentage",
        discountValue: 10,
        minOrderAmount: 1000,
        maxDiscount: 5000,
        expiresAt: new Date(Date.now() + 86400000).toISOString(),
      }),
    });
    assert.equal(couponRes.status, 201);
    couponId = (await couponRes.json()).data._id;
  });

  it("2. Customer registers, logs in, and refreshes token", async () => {
    const regRes = await fetch(`${baseUrl}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "E2E Customer", email: testEmail, password: "Password123!" }),
    });
    assert.equal(regRes.status, 201);
    const regData = await regRes.json();
    assert.equal(regData.data.role, "customer");
    customerId = regData.data.id;
    customerToken = regData.accessToken;
    customerRefreshToken = regData.refreshToken;

    const refRes = await fetch(`${baseUrl}/auth/refresh-token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: customerRefreshToken }),
    });
    assert.equal(refRes.status, 200);
    const refData = await refRes.json();
    customerToken = refData.accessToken;
    assert.ok(customerToken);

    const profRes = await fetch(`${baseUrl}/auth/profile`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert.equal(profRes.status, 200);
    const profData = await profRes.json();
    assert.equal(profData.data.email, testEmail);
  });

  it("3. Customer manages cart, wishlist, address, and applies coupon", async () => {
    const cartRes = await fetch(`${baseUrl}/cart`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ productId, quantity: 2 }),
    });
    assert.equal(cartRes.status, 200);

    const wishRes = await fetch(`${baseUrl}/wishlist`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ productId }),
    });
    assert.equal(wishRes.status, 200);

    const addrRes = await fetch(`${baseUrl}/addresses`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        fullName: "E2E Customer",
        phone: "9876543210",
        street: "123 Test St",
        city: "Mumbai",
        state: "MH",
        postalCode: "400001",
        country: "India",
        isDefault: true,
      }),
    });
    assert.equal(addrRes.status, 201);
    addressId = (await addrRes.json()).data._id;

    const couponDoc = await Coupon.findById(couponId);
    const applyRes = await fetch(`${baseUrl}/coupons/apply`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ code: couponDoc.code, orderAmount: 90000 }),
    });
    assert.equal(applyRes.status, 200);
    const applyData = await applyRes.json();
    assert.equal(applyData.data.discount, 5000);
    assert.equal(applyData.data.finalAmount, 85000);
  });

  it("4. Checkout, Order creation, Stock decrement, COD, and Delivery", async () => {
    const chkRes = await fetch(`${baseUrl}/orders/checkout`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ addressId }),
    });
    assert.equal(chkRes.status, 200);
    const chkData = await chkRes.json();
    assert.equal(chkData.data.totalAmount, 90000);

    const ordRes = await fetch(`${baseUrl}/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ addressId, paymentMethod: "COD" }),
    });
    assert.equal(ordRes.status, 201);
    const ordData = await ordRes.json();
    orderId = ordData.data._id;

    const prodAfterOrder = await Product.findById(productId);
    assert.equal(prodAfterOrder.stock, 3);

    const codRes = await fetch(`${baseUrl}/payments/cod`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ orderId }),
    });
    assert.equal(codRes.status, 200);

    const shipRes = await fetch(`${baseUrl}/orders/admin/${orderId}/status`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: "delivered" }),
    });
    assert.equal(shipRes.status, 200);
    assert.equal((await shipRes.json()).data.status, "delivered");
  });

  it("5. Customer adds review and prevents duplicate review", async () => {
    const revRes = await fetch(`${baseUrl}/reviews/product/${productId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ rating: 5, comment: "Excellent!" }),
    });
    assert.equal(revRes.status, 201);
    reviewId = (await revRes.json()).data._id;

    const dupRes = await fetch(`${baseUrl}/reviews/product/${productId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ rating: 4, comment: "Duplicate" }),
    });
    assert.equal(dupRes.status, 409);
  });

  it("6. Admin dashboard and inventory update", async () => {
    const dashRes = await fetch(`${baseUrl}/admin/dashboard`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(dashRes.status, 200);

    const invRes = await fetch(`${baseUrl}/admin/inventory/${productId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ stock: 10 }),
    });
    assert.equal(invRes.status, 200);
    assert.equal((await invRes.json()).data.stock, 10);
  });

  it("7. Admin creates team member with image, updates without image, and replaces image", async () => {
    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
      "base64"
    );

    const createForm = new FormData();
    createForm.append("name", "E2E Member");
    createForm.append("designation", "Engineer");
    createForm.append("image", new Blob([png], { type: "image/png" }), "m1.png");

    const createRes = await fetch(`${baseUrl}/teams`, {
      method: "POST",
      headers: { Authorization: `Bearer ${adminToken}` },
      body: createForm,
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()).data;
    assert.ok(created.image?.url);
    const firstPublicId = created.image.publicId;

    const updateNoImgRes = await fetch(`${baseUrl}/teams/${created._id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ designation: "Senior Engineer" }),
    });
    assert.equal(updateNoImgRes.status, 200);
    const updatedNoImg = (await updateNoImgRes.json()).data;
    assert.equal(updatedNoImg.designation, "Senior Engineer");
    assert.equal(updatedNoImg.image.publicId, firstPublicId);

    const updateImgForm = new FormData();
    updateImgForm.append("name", "E2E Member Updated");
    updateImgForm.append("image", new Blob([png], { type: "image/png" }), "m2.png");

    const updateImgRes = await fetch(`${baseUrl}/teams/${created._id}`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${adminToken}` },
      body: updateImgForm,
    });
    assert.equal(updateImgRes.status, 200);
    const updatedImg = (await updateImgRes.json()).data;
    assert.equal(updatedImg.name, "E2E Member Updated");
    assert.notEqual(updatedImg.image.publicId, firstPublicId);

    const delRes = await fetch(`${baseUrl}/teams/${created._id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(delRes.status, 200);
  });

  it("8. Admin creates banner with image, lists public/admin, updates, and deletes", async () => {
    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
      "base64"
    );

    const createForm = new FormData();
    createForm.append("displayOrder", "1");
    createForm.append("isActive", "true");
    createForm.append("image", new Blob([png], { type: "image/png" }), "b1.png");

    const createRes = await fetch(`${baseUrl}/banners`, {
      method: "POST",
      headers: { Authorization: `Bearer ${adminToken}` },
      body: createForm,
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()).data;
    assert.ok(created.image?.url);

    const pubRes = await fetch(`${baseUrl}/banners`);
    assert.equal(pubRes.status, 200);
    const pubData = await pubRes.json();
    assert.ok(pubData.data.some((b) => b._id === created._id));

    const adminListRes = await fetch(`${baseUrl}/banners/admin/all`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminListRes.status, 200);

    const updateRes = await fetch(`${baseUrl}/banners/${created._id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ displayOrder: 2 }),
    });
    assert.equal(updateRes.status, 200);
    assert.equal((await updateRes.json()).data.displayOrder, 2);

    const delRes = await fetch(`${baseUrl}/banners/${created._id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(delRes.status, 200);
  });

  it("9. Admin creates subcategory, links product, and filters products by subcategory", async () => {
    const subRes = await fetch(`${baseUrl}/subcategories`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: `E2E_Sub_${Date.now()}`,
        parentCategory: categoryId,
      }),
    });
    assert.equal(subRes.status, 201);
    const subData = (await subRes.json()).data;

    const byCatRes = await fetch(`${baseUrl}/subcategories/category/${categoryId}`);
    assert.equal(byCatRes.status, 200);
    assert.ok((await byCatRes.json()).data.some((s) => s._id === subData._id));

    const prodUpdateRes = await fetch(`${baseUrl}/products/${productId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ subcategory: subData._id }),
    });
    assert.equal(prodUpdateRes.status, 200);

    const filterRes = await fetch(`${baseUrl}/products?subcategory=${subData._id}`);
    assert.equal(filterRes.status, 200);
    const filterData = await filterRes.json();
    assert.ok(filterData.data.some((p) => p._id === productId));

    const delSubRes = await fetch(`${baseUrl}/subcategories/${subData._id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(delSubRes.status, 200);
  });
});
