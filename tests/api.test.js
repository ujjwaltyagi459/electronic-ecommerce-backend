import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import app from "../app.js";

let server;
let baseUrl;

before(async () => {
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
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

describe("Health & Routing", () => {
  it("GET /api/v1/health returns server status, database status, and timestamp", async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, "ok");
    assert.equal(body.server, "running");
    assert.ok(["connected", "disconnected", "connecting", "disconnecting"].includes(body.database));
    assert.ok(body.timestamp);
  });

  it("GET /api/v1/unknown returns 404", async () => {
    const res = await fetch(`${baseUrl}/unknown-route`);
    assert.equal(res.status, 404);
    const body = await res.json();
    assert.equal(body.status, "error");
  });
});

describe("Auth & Validation", () => {
  it("POST /api/v1/auth/register rejects invalid payload with 400", async () => {
    const res = await fetch(`${baseUrl}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "", email: "bad-email", password: "123" }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.status, "error");
    assert.ok(Array.isArray(body.errors) && body.errors.length >= 3);
  });

  it("GET /api/v1/auth/profile requires authentication (401)", async () => {
    const res = await fetch(`${baseUrl}/auth/profile`);
    assert.equal(res.status, 401);
  });
});

describe("Protected Customer & Admin Routes", () => {
  it("POST /api/v1/categories requires authentication (401)", async () => {
    const res = await fetch(`${baseUrl}/categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Electronics" }),
    });
    assert.equal(res.status, 401);
  });

  it("POST /api/v1/products requires authentication (401)", async () => {
    const res = await fetch(`${baseUrl}/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Laptop" }),
    });
    assert.equal(res.status, 401);
  });

  it("GET /api/v1/cart requires authentication (401)", async () => {
    const res = await fetch(`${baseUrl}/cart`);
    assert.equal(res.status, 401);
  });

  it("GET /api/v1/wishlist requires authentication (401)", async () => {
    const res = await fetch(`${baseUrl}/wishlist`);
    assert.equal(res.status, 401);
  });

  it("GET /api/v1/addresses requires authentication (401)", async () => {
    const res = await fetch(`${baseUrl}/addresses`);
    assert.equal(res.status, 401);
  });

  it("GET /api/v1/orders requires authentication (401)", async () => {
    const res = await fetch(`${baseUrl}/orders`);
    assert.equal(res.status, 401);
  });

  it("POST /api/v1/payments/cod requires authentication (401)", async () => {
    const res = await fetch(`${baseUrl}/payments/cod`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: "507f1f77bcf86cd799439011" }),
    });
    assert.equal(res.status, 401);
  });

  it("GET /api/v1/admin/dashboard requires authentication (401)", async () => {
    const res = await fetch(`${baseUrl}/admin/dashboard`);
    assert.equal(res.status, 401);
  });
});
