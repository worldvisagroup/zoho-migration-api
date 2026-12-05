import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { getConnectionToken, getModelToken } from '@nestjs/mongoose';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';

describe('ClientsController (e2e)', () => {
  let app: INestApplication<App>;

  const mockLeadData = [
    {
      zoho_id: 'lead_001',
      First_Name: 'Priya',
      Last_Name: 'Sharma',
      Full_Name: 'Priya Sharma',
      Email: 'priya.sharma@example.com',
      Phone: '9876543210',
      Country_Code: '+91 - India',
      Dob: '1995-06-15',
      marital_status: 'Married',
      Created_Time: new Date('2023-01-01T10:00:00Z'),
      Modified_Time: new Date('2023-01-05T12:00:00Z'),
      Street: 'Park Avenue',
      City: 'Pune',
      State: 'Maharashtra',
      Country: 'India',
      Zip_Code: '411001',
    },
  ];

  const mockLeadModel = {
    find: vi.fn().mockReturnValue({
      sort: vi.fn().mockReturnValue({
        skip: vi.fn().mockReturnValue({
          limit: vi.fn().mockReturnValue({
            lean: vi.fn().mockReturnValue({
              exec: vi.fn().mockResolvedValue(mockLeadData),
            }),
          }),
        }),
      }),
    }),
    countDocuments: vi.fn().mockReturnValue({
      exec: vi.fn().mockResolvedValue(1),
    }),
  };

  const mockContactData = [
    {
      zoho_id: 'contact_001',
      First_Name: 'Rahul',
      Last_Name: 'Dravid',
      Email: 'rahul@example.com',
      Phone: '9876543210',
      Mobile: '9876543211',
      Country_Code: '+91 - India',
      DOB: '1973-01-11',
      Created_Time: new Date('2023-01-01T10:00:00Z'),
      Modified_Time: new Date('2023-01-05T12:00:00Z'),
    },
  ];

  const mockContactModel = {
    find: vi.fn().mockReturnValue({
      sort: vi.fn().mockReturnValue({
        skip: vi.fn().mockReturnValue({
          limit: vi.fn().mockReturnValue({
            lean: vi.fn().mockReturnValue({
              exec: vi.fn().mockResolvedValue(mockContactData),
            }),
          }),
        }),
      }),
    }),
    countDocuments: vi.fn().mockReturnValue({
      exec: vi.fn().mockResolvedValue(1),
    }),
  };

  const mockInvoiceModel = {
    find: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        sort: vi.fn().mockReturnValue({
          lean: vi.fn().mockReturnValue({
            exec: vi.fn().mockResolvedValue([]),
          }),
        }),
      }),
    }),
  };

  const mockBooksContactModel = {
    find: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        lean: vi.fn().mockReturnValue({
          exec: vi.fn().mockResolvedValue([]),
        }),
      }),
    }),
  };

  const mockVisaApplicationModel = {
    find: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        sort: vi.fn().mockReturnValue({
          lean: vi.fn().mockReturnValue({
            exec: vi.fn().mockResolvedValue([]),
          }),
        }),
      }),
    }),
  };

  const mockUserModel = {
    find: vi.fn().mockReturnValue({
      sort: vi.fn().mockReturnValue({
        skip: vi.fn().mockReturnValue({
          limit: vi.fn().mockReturnValue({
            lean: vi.fn().mockReturnValue({
              exec: vi.fn().mockResolvedValue([]),
            }),
          }),
        }),
      }),
    }),
    countDocuments: vi.fn().mockReturnValue({
      exec: vi.fn().mockResolvedValue(0),
    }),
  };

  const mockNoteModel = {
    find: vi.fn().mockReturnValue({
      sort: vi.fn().mockReturnValue({
        skip: vi.fn().mockReturnValue({
          limit: vi.fn().mockReturnValue({
            lean: vi.fn().mockReturnValue({
              exec: vi.fn().mockResolvedValue([]),
            }),
          }),
        }),
      }),
    }),
    countDocuments: vi.fn().mockReturnValue({
      exec: vi.fn().mockResolvedValue(0),
    }),
  };

  beforeAll(async () => {
    const mockConnection = {
      readyState: 1,
      on: () => mockConnection,
      close: vi.fn().mockResolvedValue(undefined),
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(getConnectionToken())
      .useValue(mockConnection)
      .overrideProvider(getModelToken('MigratedLead'))
      .useValue(mockLeadModel)
      .overrideProvider(getModelToken('MigratedContact'))
      .useValue(mockContactModel)
      .overrideProvider(getModelToken('MigratedBooksInvoice'))
      .useValue(mockInvoiceModel)
      .overrideProvider(getModelToken('MigratedBooksContact'))
      .useValue(mockBooksContactModel)
      .overrideProvider(getModelToken('MigratedUser'))
      .useValue(mockUserModel)
      .overrideProvider(getModelToken('MigratedNote'))
      .useValue(mockNoteModel)
      .overrideProvider(getModelToken('MigratedCall'))
      .useValue(mockNoteModel)
      .overrideProvider(getModelToken('MigratedDeal'))
      .useValue(mockNoteModel)
      .overrideProvider(getModelToken('MigratedVisaApplication'))
      .useValue(mockVisaApplicationModel)
      .overrideProvider(getModelToken('MigratedSpouseSkillAssessment'))
      .useValue(mockNoteModel)
      .overrideProvider(getModelToken('MigratedAttachment'))
      .useValue(mockNoteModel)
      .overrideProvider(getModelToken('MigratedTask'))
      .useValue(mockNoteModel)
      .overrideProvider(getModelToken('MigratedEvent'))
      .useValue(mockNoteModel)
      .overrideProvider(getModelToken('MigratedMeetingRecording'))
      .useValue(mockNoteModel)
      .overrideProvider(getModelToken('UnifiedEntry'))
      .useValue(mockNoteModel)
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const apiKey = 'wv_sec_api_key_migration_2026';

  describe('GET /api/v1/clients', () => {
    it('should reject request without valid x-api-key with 401 Unauthorized', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/clients?page=1&limit=200&type=leads')
        .expect(401);

      await request(app.getHttpServer())
        .get('/api/v1/clients?page=1&limit=200&type=leads')
        .set('x-api-key', 'wrong_key')
        .expect(401);
    });

    it('should return 200 with transformed clients and pagination when type=leads', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/clients?page=1&limit=200&type=leads')
        .set('x-api-key', apiKey)
        .expect(200);

      expect(res.body).toHaveProperty('data');
      expect(res.body).toHaveProperty('total', 1);
      expect(res.body).toHaveProperty('page', 1);
      expect(res.body).toHaveProperty('pageSize', 200);
      expect(res.body).toHaveProperty('hasMore', false);

      const record = res.body.data[0];
      expect(record.externalId).toBe('lead_001');
      expect(record.firstName).toBe('Priya');
      expect(record.lastName).toBe('Sharma');
      expect(record.email).toBe('priya.sharma@example.com');
      expect(record.phone).toBe('+919876543210');
      expect(record.secondaryPhone).toBeNull();
      expect(record.dob).toBe('1995-06-15T00:00:00.000Z');
      expect(record.maritalStatus).toBe('married');
      expect(record.address).toEqual({
        street: 'Park Avenue',
        city: 'Pune',
        state: 'Maharashtra',
        country: 'India',
        zipCode: '411001',
      });
      expect(record.createdAt).toBe('2023-01-01T10:00:00.000Z');
      expect(record.updatedAt).toBe('2023-01-05T12:00:00.000Z');
    });

    it('should return 200 with secondaryPhone when type=contacts and both phones are present', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/clients?page=1&limit=200&type=contacts')
        .set('x-api-key', apiKey)
        .expect(200);

      expect(res.body.data).toHaveLength(1);
      const contact = res.body.data[0];
      expect(contact.externalId).toBe('contact_001');
      expect(contact.phone).toBe('+919876543210');
      expect(contact.secondaryPhone).toBe('+919876543211');
    });

    it('should return 400 Bad Request when type parameter is missing', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/clients?page=1&limit=200')
        .set('x-api-key', apiKey)
        .expect(400);

      expect(res.body.message).toEqual(
        expect.arrayContaining(["type must be either 'leads' or 'contacts'"]),
      );
    });

    it('should return 400 Bad Request when type parameter is invalid', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/clients?type=invalidType')
        .set('x-api-key', apiKey)
        .expect(400);

      expect(res.body.message).toEqual(
        expect.arrayContaining(["type must be either 'leads' or 'contacts'"]),
      );
    });

    it('should return 400 Bad Request when page is less than 1', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/clients?type=leads&page=0')
        .set('x-api-key', apiKey)
        .expect(400);

      expect(res.body.message).toEqual(
        expect.arrayContaining(['page must be greater than or equal to 1']),
      );
    });

    it('should return 400 Bad Request when from is not a valid ISO 8601 string', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/clients?type=leads&from=invalid-date')
        .set('x-api-key', apiKey)
        .expect(400);

      expect(res.body.message).toEqual(
        expect.arrayContaining([
          expect.stringContaining('from must be a valid ISO 8601 date string'),
        ]),
      );
    });

    it('should filter by updatedSince and return 200 OK', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/clients?type=leads&updatedSince=2024-01-01T00:00:00Z')
        .set('x-api-key', apiKey)
        .expect(200);

      expect(res.body.data).toBeInstanceOf(Array);
      expect(res.body.page).toBe(1);
    });

    it('should return 400 Bad Request when updatedSince and from are both supplied (collision)', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/clients?type=leads&updatedSince=2024-01-01T00:00:00Z&from=2023-01-01T00:00:00Z')
        .set('x-api-key', apiKey)
        .expect(400);

      expect(res.body.message).toContain(
        "Cannot specify both 'updatedSince' (modification filter) and 'from'/'to' (creation filters) simultaneously",
      );
    });

    it('should return 400 Bad Request when updatedSince and to are both supplied (collision)', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/clients?type=leads&updatedSince=2024-01-01T00:00:00Z&to=2024-12-31T23:59:59Z')
        .set('x-api-key', apiKey)
        .expect(400);

      expect(res.body.message).toContain(
        "Cannot specify both 'updatedSince' (modification filter) and 'from'/'to' (creation filters) simultaneously",
      );
    });

    it('should return 400 Bad Request when updatedSince is not a valid ISO 8601 string', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/clients?type=leads&updatedSince=invalid-iso')
        .set('x-api-key', apiKey)
        .expect(400);

      expect(res.body.message).toEqual(
        expect.arrayContaining([
          expect.stringContaining('updatedSince must be a valid ISO 8601 date string'),
        ]),
      );
    });

    it('should fall back to linked Visa Application Email and Phone when missing on contact', async () => {
      mockContactModel.find.mockReturnValueOnce({
        sort: vi.fn().mockReturnValue({
          skip: vi.fn().mockReturnValue({
            limit: vi.fn().mockReturnValue({
              lean: vi.fn().mockReturnValue({
                exec: vi.fn().mockResolvedValue([
                  {
                    zoho_id: 'contact_va_e2e',
                    First_Name: 'Meera',
                    Last_Name: 'Iyer',
                    Email: null,
                    Phone: null,
                    Mobile: null,
                    Country_Code: 'IN',
                    Created_Time: new Date('2024-05-01T10:00:00Z'),
                    Modified_Time: new Date('2024-05-02T10:00:00Z'),
                  },
                ]),
              }),
            }),
          }),
        }),
      });
      mockContactModel.countDocuments.mockReturnValueOnce({
        exec: vi.fn().mockResolvedValue(1),
      });
      mockVisaApplicationModel.find.mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          sort: vi.fn().mockReturnValue({
            lean: vi.fn().mockReturnValue({
              exec: vi.fn().mockResolvedValue([
                {
                  zoho_id: 'va_e2e_1',
                  _zoho_contact_id: 'contact_va_e2e',
                  Email: 'meera.iyer@example.com',
                  Phone: '9876543218',
                },
              ]),
            }),
          }),
        }),
      });

      const res = await request(app.getHttpServer())
        .get('/api/v1/clients?page=1&limit=200&type=contacts')
        .set('x-api-key', apiKey)
        .expect(200);

      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].externalId).toBe('contact_va_e2e');
      expect(res.body.data[0].email).toBe('meera.iyer@example.com');
      expect(res.body.data[0].phone).toBe('+919876543218');
      expect(res.body.data[0].secondaryPhone).toBeNull();
    });
  });
});
