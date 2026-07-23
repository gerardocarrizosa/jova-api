import type { Server } from 'node:http';

import { INestApplication } from '@nestjs/common';
import { DataSource } from 'typeorm';
import request from 'supertest';

import { ADMIN, EMPLOYEE, cleanupE2eData, createTestApp } from './setup-app';

describe('Health (e2e)', () => {
  let app: INestApplication<Server>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    const dataSource = app.get(DataSource);
    await cleanupE2eData(dataSource, {
      userEmails: [ADMIN.email, EMPLOYEE.email],
    });
    await app?.close();
  });

  it('GET /api/health → 200 ok', () => {
    return request(app.getHttpServer())
      .get('/api/health')
      .expect(200)
      .expect((res) => {
        expect(res.body.status).toBe('ok');
      });
  });
});
