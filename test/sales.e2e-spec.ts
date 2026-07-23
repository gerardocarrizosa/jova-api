import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';

import { INestApplication } from '@nestjs/common';
import { DataSource } from 'typeorm';
import request from 'supertest';

import { ADMIN, EMPLOYEE, cleanupE2eData, createTestApp } from './setup-app';

describe('Sales flow (e2e)', () => {
  let app: INestApplication<Server>;
  let adminToken: string;
  let employeeToken: string;
  let categoryId: string;
  let productId: string;
  const createdOrderIds: string[] = [];

  const PRICE_CENTS = 4500;

  beforeAll(async () => {
    app = await createTestApp();
    const server = app.getHttpServer();

    adminToken = await login(server, ADMIN.email, ADMIN.password);
    employeeToken = await login(server, EMPLOYEE.email, EMPLOYEE.password);

    // Categoría con nombre único para no chocar con datos existentes.
    const categoryName = `E2E ${randomUUID().slice(0, 8)}`;
    const category = await request(server)
      .post('/api/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: categoryName })
      .expect(201);
    categoryId = category.body.id;

    const product = await request(server)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'E2E Latte',
        description: '',
        categoryId,
        priceCents: PRICE_CENTS,
      })
      .expect(201);
    productId = product.body.id;
  });

  afterAll(async () => {
    const dataSource = app.get(DataSource);
    await cleanupE2eData(dataSource, {
      orderIds: createdOrderIds,
      productIds: [productId],
      categoryIds: [categoryId],
      userEmails: [ADMIN.email, EMPLOYEE.email],
    });
    await app?.close();
  });

  it('rejects login with invalid credentials (401)', () => {
    return request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: ADMIN.email, password: 'wrong-password' })
      .expect(401);
  });

  it('confirms a cash sale and computes change', async () => {
    const orderId = randomUUID();
    const res = await request(app.getHttpServer())
      .post('/api/sales')
      .set('Authorization', `Bearer ${employeeToken}`)
      .send({
        id: orderId,
        items: [{ productId, quantity: 2 }],
        paymentMethod: 'cash',
        amountReceivedCents: 10000,
      })
      .expect(201);

    createdOrderIds.push(orderId);

    expect(res.body.totalCents).toBe(2 * PRICE_CENTS);
    expect(res.body.payment.method).toBe('cash');
    expect(res.body.payment.changeCents).toBe(10000 - 2 * PRICE_CENTS);
    expect(res.body.items[0].unitPriceCents).toBe(PRICE_CENTS);
  });

  it('is idempotent: re-posting the same id returns 200 with the same folio', async () => {
    const server = app.getHttpServer();
    const id = randomUUID();
    const body = {
      id,
      items: [{ productId, quantity: 1 }],
      paymentMethod: 'card',
    };

    const first = await request(server)
      .post('/api/sales')
      .set('Authorization', `Bearer ${employeeToken}`)
      .send(body)
      .expect(201);

    createdOrderIds.push(id);

    const second = await request(server)
      .post('/api/sales')
      .set('Authorization', `Bearer ${employeeToken}`)
      .send(body)
      .expect(200);

    expect(second.body.folio).toBe(first.body.folio);
    expect(second.body.id).toBe(first.body.id);
  });

  it('rejects a cash sale where amountReceived is below the total (400)', () => {
    return request(app.getHttpServer())
      .post('/api/sales')
      .set('Authorization', `Bearer ${employeeToken}`)
      .send({
        id: randomUUID(),
        items: [{ productId, quantity: 2 }],
        paymentMethod: 'cash',
        amountReceivedCents: 5000,
      })
      .expect(400);
  });

  it('freezes the item price snapshot when the product price later changes', async () => {
    const server = app.getHttpServer();
    const id = randomUUID();
    createdOrderIds.push(id);

    await request(server)
      .post('/api/sales')
      .set('Authorization', `Bearer ${employeeToken}`)
      .send({ id, items: [{ productId, quantity: 1 }], paymentMethod: 'card' })
      .expect(201);

    // Cambia el precio del producto.
    await request(server)
      .patch(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'E2E Latte',
        description: '',
        categoryId,
        priceCents: 9900,
      })
      .expect(200);

    // La venta previa conserva el precio original (snapshot).
    const detail = await request(server)
      .get(`/api/sales/${id}`)
      .set('Authorization', `Bearer ${employeeToken}`)
      .expect(200);
    expect(detail.body.items[0].unitPriceCents).toBe(PRICE_CENTS);

    // Restaura el precio para no afectar otras aserciones/orden.
    await request(server)
      .patch(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'E2E Latte',
        description: '',
        categoryId,
        priceCents: PRICE_CENTS,
      })
      .expect(200);
  });

  it('rejects a sale of an inactive product (400)', async () => {
    const server = app.getHttpServer();
    await request(server)
      .patch(`/api/products/${productId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ active: false })
      .expect(200);

    await request(server)
      .post('/api/sales')
      .set('Authorization', `Bearer ${employeeToken}`)
      .send({
        id: randomUUID(),
        items: [{ productId, quantity: 1 }],
        paymentMethod: 'card',
      })
      .expect(400);

    await request(server)
      .patch(`/api/products/${productId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ active: true })
      .expect(200);
  });

  it('forbids an employee from reading reports (403) but allows admin', async () => {
    const server = app.getHttpServer();
    await request(server)
      .get('/api/reports/today')
      .set('Authorization', `Bearer ${employeeToken}`)
      .expect(403);

    const res = await request(server)
      .get('/api/reports/today')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body.count).toBeGreaterThanOrEqual(1);
    expect(Array.isArray(res.body.byMethod)).toBe(true);
  });
});

async function login(
  server: Server,
  email: string,
  password: string,
): Promise<string> {
  const res = await request(server)
    .post('/api/auth/login')
    .send({ email, password })
    .expect(200);
  return res.body.accessToken as string;
}
