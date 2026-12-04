import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { getConnectionToken, getModelToken } from '@nestjs/mongoose';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';

describe('EnquiriesController (e2e)', () => {
  let app: INestApplication;

  const mockLeadsData = [
    {
      zoho_id: 'lead_001',
      First_Name: 'Jane',
      Last_Name: 'Doe',
      Full_Name: 'Jane Doe',
      Email: 'jane.doe@example.com',
      Phone: '9876543210',
      Country_Code: 'IN',
      country_addressed: 'Australia',
      intended_country: ['Canada'],
      Service_Required1: 'Australia PR',
      Lead_Source: 'Meta Ads',
      education: 'Masters Degree',
      Lead_Status: 'Qualified',
      facebookadvertmanager__Facebook_Ad: { name: 'Leslie Testimonial Ad' },
      Created_Time: new Date('2024-03-01T10:00:00.000Z'),
      Modified_Time: new Date('2024-03-02T10:00:00.000Z'),
      _zoho_owner_id: 'user_001',
      _zoho_created_by_id: 'user_001',
      _zoho_modified_by_id: 'user_001',
    },
    {
      zoho_id: 'lead_002',
      First_Name: 'Bob',
      Last_Name: 'Brown',
      Full_Name: 'Bob Brown',
      Email: 'bob.brown@example.com',
      Phone: '9876543211',
      Country_Code: 'IN',
      country_addressed: null,
      intended_country: [],
      Service_Required1: null,
      Lead_Source: 'Google Ads',
      Created_Time: new Date('2024-03-05T10:00:00.000Z'),
      Modified_Time: new Date('2024-03-05T10:00:00.000Z'),
      _zoho_owner_id: 'user_001',
    },
  ];

  const mockContactsData = [
    {
      zoho_id: 'contact_001',
      First_Name: 'John',
      Last_Name: 'Smith',
      Full_Name: 'John Smith',
      Email: 'john.smith@example.com',
      Phone: '9876543212',
      Country_Code: 'IN',
      country_finalised: 'Canada',
      Country_Qualified_for: 'Australia',
      Service_Finalized: 'Canada PR',
      Lead_Source: 'Website Visit',
      Contact_Status: 'Registered',
      education: 'Bachelor Degree',
      Created_Time: new Date('2024-02-01T10:00:00.000Z'),
      Modified_Time: new Date('2024-02-02T10:00:00.000Z'),
      _zoho_owner_id: 'user_001',
      _zoho_created_by_id: 'user_001',
      _zoho_modified_by_id: 'user_001',
    },
  ];

  const mockUsersData = [
    {
      zoho_id: 'user_001',
      email: 'asha@worldvisa.in',
      name: 'Asha K',
    },
  ];

  const mockUnifiedEntriesData = [
    {
      entryId: 'entry_001',
      fullName: 'Jane Doe',
      email: 'jane.doe@example.com',
      phone: '+919876543210',
      consent: true,
      destinationCountry: 'Australia',
      interestedService: 'permanent_residency',
      attribution: {
        campaignName: 'AU PR Campaign',
        adGroupName: 'General Migration',
        utmSource: 'meta_ads',
        utmMedium: 'cpc',
      },
      zohoMetadata: {
        addedTime: new Date('2024-03-01T10:05:00.000Z'),
      },
    },
    {
      entryId: 'entry_002',
      fullName: 'Bob Brown',
      email: 'bob.brown@example.com',
      phone: '+919876543211',
      highestQualification: 'Three Year Diploma',
      consent: true,
      destinationCountry: 'United Kingdom',
      interestedService: 'work_permit',
      attribution: {
        campaignName: 'UK Skilled Worker',
        utmSource: 'google_ads',
      },
      zohoMetadata: {
        addedTime: new Date('2024-03-05T10:02:00.000Z'),
      },
    },
  ];

  const mockVisaApplicationsData = [
    {
      zoho_id: 'va_001',
      _zoho_contact_id: 'contact_001',
      Email: 'john.smith@example.com',
      Qualified_Country: 'Canada',
      Created_Time: new Date('2024-02-05T10:00:00.000Z'),
    },
  ];

  const mockSpouseAssessmentsData = [
    {
      zoho_id: 'ssa_001',
      _zoho_visa_application_id: 'va_001',
      Name: 'Jane Smith',
      Email: 'jane.smith@example.com',
      Secondary_Email: 'jane.alt@example.com',
      Phone: '9876543213',
    },
  ];

  const mockLeadModel = {
    find: vi.fn().mockImplementation((filter: Record<string, unknown> = {}) => {
      let filtered = [...mockLeadsData];
      if (filter['Created_Time']) {
        const dateFilter = filter['Created_Time'] as Record<string, Date>;
        if (dateFilter['$gte']) {
          filtered = filtered.filter(l => l.Created_Time >= dateFilter['$gte']!);
        }
        if (dateFilter['$lte']) {
          filtered = filtered.filter(l => l.Created_Time <= dateFilter['$lte']!);
        }
      }
      return {
        sort: vi.fn().mockReturnValue({
          skip: vi.fn().mockImplementation((skipNum: number) => ({
            limit: vi.fn().mockImplementation((limitNum: number) => ({
              lean: vi.fn().mockReturnValue({
                exec: vi.fn().mockResolvedValue(filtered.slice(skipNum, skipNum + limitNum)),
              }),
            })),
          })),
        }),
      };
    }),
    countDocuments: vi.fn().mockImplementation((filter: Record<string, unknown> = {}) => {
      let filtered = [...mockLeadsData];
      if (filter['Created_Time']) {
        const dateFilter = filter['Created_Time'] as Record<string, Date>;
        if (dateFilter['$gte']) {
          filtered = filtered.filter(l => l.Created_Time >= dateFilter['$gte']!);
        }
        if (dateFilter['$lte']) {
          filtered = filtered.filter(l => l.Created_Time <= dateFilter['$lte']!);
        }
      }
      return {
        exec: vi.fn().mockResolvedValue(filtered.length),
      };
    }),
  };

  const mockContactModel = {
    find: vi.fn().mockImplementation(() => ({
      sort: vi.fn().mockReturnValue({
        skip: vi.fn().mockReturnValue({
          limit: vi.fn().mockReturnValue({
            lean: vi.fn().mockReturnValue({
              exec: vi.fn().mockResolvedValue(mockContactsData),
            }),
          }),
        }),
      }),
    })),
    countDocuments: vi.fn().mockReturnValue({
      exec: vi.fn().mockResolvedValue(mockContactsData.length),
    }),
  };

  const mockUserModel = {
    find: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        lean: vi.fn().mockReturnValue({
          exec: vi.fn().mockResolvedValue(mockUsersData),
        }),
      }),
    }),
  };

  const mockUnifiedEntryModel = {
    find: vi.fn().mockReturnValue({
      lean: vi.fn().mockReturnValue({
        exec: vi.fn().mockResolvedValue(mockUnifiedEntriesData),
      }),
    }),
  };

  const mockVisaApplicationModel = {
    find: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        sort: vi.fn().mockReturnValue({
          lean: vi.fn().mockReturnValue({
            exec: vi.fn().mockResolvedValue(mockVisaApplicationsData),
          }),
        }),
      }),
    }),
  };

  const mockSpouseAssessmentModel = {
    find: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        sort: vi.fn().mockReturnValue({
          lean: vi.fn().mockReturnValue({
            exec: vi.fn().mockResolvedValue(mockSpouseAssessmentsData),
          }),
        }),
      }),
    }),
  };

  const mockEmptyModel = {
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
      select: vi.fn().mockReturnValue({
        sort: vi.fn().mockReturnValue({
          lean: vi.fn().mockReturnValue({
            exec: vi.fn().mockResolvedValue([]),
          }),
        }),
        lean: vi.fn().mockReturnValue({
          exec: vi.fn().mockResolvedValue([]),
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
      .overrideProvider(getModelToken('MigratedUser'))
      .useValue(mockUserModel)
      .overrideProvider(getModelToken('UnifiedEntry'))
      .useValue(mockUnifiedEntryModel)
      .overrideProvider(getModelToken('MigratedVisaApplication'))
      .useValue(mockVisaApplicationModel)
      .overrideProvider(getModelToken('MigratedSpouseSkillAssessment'))
      .useValue(mockSpouseAssessmentModel)
      .overrideProvider(getModelToken('MigratedNote'))
      .useValue(mockEmptyModel)
      .overrideProvider(getModelToken('MigratedCall'))
      .useValue(mockEmptyModel)
      .overrideProvider(getModelToken('MigratedTask'))
      .useValue(mockEmptyModel)
      .overrideProvider(getModelToken('MigratedEvent'))
      .useValue(mockEmptyModel)
      .overrideProvider(getModelToken('MigratedAttachment'))
      .useValue(mockEmptyModel)
      .overrideProvider(getModelToken('MigratedDeal'))
      .useValue(mockEmptyModel)
      .overrideProvider(getModelToken('MigratedMeetingRecording'))
      .useValue(mockEmptyModel)
      .overrideProvider(getModelToken('MigratedBooksInvoice'))
      .useValue(mockEmptyModel)
      .overrideProvider(getModelToken('MigratedBooksContact'))
      .useValue(mockEmptyModel)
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

  describe('GET /api/v1/enquiries', () => {
    it('should reject request without valid x-api-key with 401 Unauthorized', async () => {
      await request(app.getHttpServer()).get('/api/v1/enquiries?type=leads').expect(401);
      await request(app.getHttpServer())
        .get('/api/v1/enquiries?type=leads')
        .set('x-api-key', 'wrong_key')
        .expect(401);
    });

    it('should return 200 with transformed leads, flattened attribution, and no activity arrays', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/enquiries?type=leads')
        .set('x-api-key', apiKey)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('total', 2);
      expect(response.body).toHaveProperty('page', 1);
      expect(response.body).toHaveProperty('pageSize', 200);
      expect(response.body).toHaveProperty('hasMore', false);

      const [lead1, lead2] = response.body.data;
      expect(lead1.externalId).toBe('lead_001');
      expect(lead1.externalType).toBe('Leads');
      expect(lead1.firstName).toBe('Jane');
      expect(lead1.lastName).toBe('Doe');
      expect(lead1.email).toBe('jane.doe@example.com');
      expect(lead1.phone).toBe('+919876543210');
      expect(lead1.ownerEmail).toBe('asha@worldvisa.in');
      expect(lead1.zohoCountry).toBe('Australia');
      expect(lead1.zohoService).toBe('permanent_residency');
      expect(lead1.client).toBeUndefined();
      expect(lead1.source).toBeUndefined();
      expect(lead1.sourceDetails).toBeUndefined();
      expect(lead1.zohoFields.education).toBe('Masters Degree');
      expect(lead1.zohoFields.Lead_Status).toBe('Qualified');
      expect(lead1.zohoFields.Campaign_Name).toBe('AU PR Campaign');
      expect(lead1.zohoFields.facebookadvertmanager__Facebook_Ad).toBe('Leslie Testimonial Ad');
      expect(lead1.attribution).toBeUndefined();
      expect(lead1.stage).toBeUndefined();
      expect(lead1.status).toBeUndefined();
      expect(lead1.closure).toBeUndefined();
      expect(lead1.notes).toBeUndefined();
      expect(lead1.calls).toBeUndefined();
      expect(lead1.tasks).toBeUndefined();
      expect(lead1.meetings).toBeUndefined();
      expect(lead1.attachments).toBeUndefined();
      expect(lead1.invoices).toBeUndefined();
      expect(lead1.visaApplications).toBeUndefined();

      expect(lead2.externalId).toBe('lead_002');
      expect(lead2.zohoCountry).toBe('United Kingdom');
      expect(lead2.zohoService).toBe('work_permit');
      expect(lead2.zohoFields.education).toBe('Three Year Diploma');
    });

    it('should return 200 with transformed contacts, visaApplications, and spouseSkillAssessments', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/enquiries?type=contacts')
        .set('x-api-key', apiKey)
        .expect(200);

      expect(response.body.data.length).toBe(1);
      const contact = response.body.data[0];
      expect(contact.externalId).toBe('contact_001');
      expect(contact.externalType).toBe('Contacts');
      expect(contact.firstName).toBe('John');
      expect(contact.lastName).toBe('Smith');
      expect(contact.email).toBe('john.smith@example.com');
      expect(contact.phone).toBe('+919876543212');
      expect(contact.zohoCountry).toBe('Canada');
      expect(contact.zohoService).toBe('permanent_residency');
      expect(contact.client).toBeUndefined();
      expect(contact.source).toBeUndefined();
      expect(contact.sourceDetails).toBeUndefined();
      expect(contact.zohoFields.Contact_Status).toBe('Registered');
      expect(contact.visaApplications).toEqual([
        {
          zohoId: 'va_001',
          spouseSkillAssessments: [
            {
              zohoId: 'ssa_001',
              name: 'Jane Smith',
              relationship: 'Spouse',
              email: 'jane.smith@example.com',
              secondaryEmail: 'jane.alt@example.com',
              phone: '+919876543213',
            },
          ],
        },
      ]);
      expect(contact.zohoFields.Lead_Status).toBeUndefined();
    });

    it('should support pagination parameters', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/enquiries?type=leads&page=2&limit=1')
        .set('x-api-key', apiKey)
        .expect(200);

      expect(response.body.page).toBe(2);
      expect(response.body.pageSize).toBe(1);
      expect(response.body.total).toBe(2);
      expect(response.body.hasMore).toBe(false);
      expect(response.body.data.length).toBe(1);
      expect(response.body.data[0].externalId).toBe('lead_002');
    });

    it('should filter by from and to dates', async () => {
      const response = await request(app.getHttpServer())
        .get(
          '/api/v1/enquiries?type=leads&from=2024-03-03T00:00:00.000Z&to=2024-03-06T00:00:00.000Z',
        )
        .set('x-api-key', apiKey)
        .expect(200);

      expect(response.body.total).toBe(1);
      expect(response.body.data[0].externalId).toBe('lead_002');
    });

    it('should return 400 Bad Request when type parameter is missing', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/enquiries')
        .set('x-api-key', apiKey)
        .expect(400);

      expect(response.body.message).toEqual(
        expect.arrayContaining([expect.stringContaining('type')]),
      );
    });

    it('should return 400 Bad Request when type parameter is invalid', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/enquiries?type=invalid')
        .set('x-api-key', apiKey)
        .expect(400);

      expect(response.body.message).toEqual(
        expect.arrayContaining([expect.stringContaining('type')]),
      );
    });

    it('should return 400 Bad Request when page is less than 1', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/enquiries?type=leads&page=0')
        .set('x-api-key', apiKey)
        .expect(400);
    });

    it('should return 400 Bad Request when limit exceeds 1000', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/enquiries?type=leads&limit=1001')
        .set('x-api-key', apiKey)
        .expect(400);
    });

    it('should return 400 Bad Request when from is not a valid ISO date', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/enquiries?type=leads&from=invalid-date')
        .set('x-api-key', apiKey)
        .expect(400);
    });

    it('should filter by updatedSince and return 200 OK', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/enquiries?type=leads&updatedSince=2024-01-01T00:00:00Z')
        .set('x-api-key', apiKey)
        .expect(200);

      expect(response.body.data).toBeInstanceOf(Array);
      expect(response.body.page).toBe(1);
    });

    it('should return 400 Bad Request when updatedSince and from are both supplied (collision)', async () => {
      const response = await request(app.getHttpServer())
        .get(
          '/api/v1/enquiries?type=leads&updatedSince=2024-01-01T00:00:00Z&from=2023-01-01T00:00:00Z',
        )
        .set('x-api-key', apiKey)
        .expect(400);

      expect(response.body.message).toContain(
        "Cannot specify both 'updatedSince' (modification filter) and 'from'/'to' (creation filters) simultaneously",
      );
    });

    it('should return 400 Bad Request when updatedSince and to are both supplied (collision)', async () => {
      const response = await request(app.getHttpServer())
        .get(
          '/api/v1/enquiries?type=leads&updatedSince=2024-01-01T00:00:00Z&to=2024-12-31T23:59:59Z',
        )
        .set('x-api-key', apiKey)
        .expect(400);

      expect(response.body.message).toContain(
        "Cannot specify both 'updatedSince' (modification filter) and 'from'/'to' (creation filters) simultaneously",
      );
    });

    it('should return 400 Bad Request when updatedSince is not a valid ISO 8601 string', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/enquiries?type=leads&updatedSince=invalid-iso')
        .set('x-api-key', apiKey)
        .expect(400);

      expect(response.body.message).toEqual(
        expect.arrayContaining([
          expect.stringContaining('updatedSince must be a valid ISO 8601 date string'),
        ]),
      );
    });
  });
});
