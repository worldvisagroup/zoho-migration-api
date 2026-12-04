import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  MigratedContactEntity,
  MigratedLeadEntity,
  MigratedSpouseSkillAssessmentEntity,
  MigratedVisaApplicationEntity,
  UnifiedEntry,
} from '../../../database/schema/index.js';
import { EnquiryType } from '../dto/index.js';
import type { EnquiriesRepository } from '../repositories/enquiries.repository.js';
import { EnquiriesService } from './enquiries.service.js';

describe('EnquiriesService', () => {
  let service: EnquiriesService;
  let mockRepository: {
    findEnquiries: ReturnType<typeof vi.fn>;
    batchResolveUsers: ReturnType<typeof vi.fn>;
    batchFindVisaApplications: ReturnType<typeof vi.fn>;
    batchFindSpouseSkillAssessments: ReturnType<typeof vi.fn>;
    batchFindUnifiedEntries: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    mockRepository = {
      findEnquiries: vi.fn(),
      batchResolveUsers: vi.fn(),
      batchFindVisaApplications: vi.fn(),
      batchFindSpouseSkillAssessments: vi.fn(),
      batchFindUnifiedEntries: vi.fn(),
    };

    service = new EnquiriesService(mockRepository as unknown as EnquiriesRepository);
  });

  describe('getEnquiries', () => {
    it('should return empty list when no records match query', async () => {
      mockRepository.findEnquiries.mockResolvedValue({ records: [], total: 0 });

      const result = await service.getEnquiries({ type: EnquiryType.LEADS, page: 1, limit: 200 });

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(200);
      expect(result.hasMore).toBe(false);
      expect(mockRepository.batchResolveUsers).not.toHaveBeenCalled();
      expect(mockRepository.batchFindUnifiedEntries).not.toHaveBeenCalled();
    });

    it('should transform lead enquiries with flattened attribution, lead fields, and education fallback', async () => {
      const createdDate = new Date('2024-03-01T10:00:00.000Z');
      const mockLead: MigratedLeadEntity = {
        zoho_id: 'lead_100',
        First_Name: 'Jane',
        Last_Name: 'Doe',
        Email: 'jane@example.com',
        Phone: '9876543210',
        Country_Code: 'IN',
        Owner: { id: 'user_owner_1', name: 'Asha K', email: 'asha@example.com' },
        Created_By: { id: 'user_owner_1', name: 'Asha K', email: 'asha@example.com' },
        Modified_By: { id: 'user_owner_1', name: 'Asha K', email: 'asha@example.com' },
        country_addressed: 'Australia',
        intended_country: ['Canada'],
        Service_Required1: 'Australia PR',
        Lead_Source: 'Meta Ads',
        education: '-None-',
        spouse_education: 'Bachelor Degree',
        Total_work_experience: 0,
        Lead_Status: 'Nurture',
        Reason_For_Nurture: 'Deffered',
        Designation: 'Engineer',
        Company: 'Acme Corp',
        Languages_known: ['English', 'Hindi'],
        Spouse_s_Name: 'XXX',
        Spouse_s_Mobile_Number: 'xxxxxx',
        Spouse_s_DOB: '1992-05-10',
        GCLID: 'UniqueGCLID',
        UTM_Lead_Source: '{{campign.id}}',
        facebookadvertmanager__Facebook_Ad: { name: 'Leslie Testimonial Ad' },
        Ad_ID: '6622647932867',
        Lead_Form_ID: '439709292127324',
        Lead_ID: '1398753327495923',
        Cost_per_Click: 0,
        Cost_per_Conversion: 0,
        Created_Time: createdDate,
        Modified_Time: new Date('2024-03-02T10:00:00.000Z'),
      };

      const mockUnifiedEntry: UnifiedEntry = {
        entryId: 'entry_abc',
        fullName: 'Jane Doe',
        email: 'jane@example.com',
        phone: '+919876543210',
        highestQualification: 'Masters Degree',
        consent: true,
        destinationCountry: 'Australia',
        interestedService: 'permanent_residency',
        attribution: {
          campaignName: 'AU PR Campaign',
          adGroupName: 'Skilled Group',
          utmSource: 'meta_ads',
          utmMedium: 'cpc',
          gclid: 'gclid_from_unified',
        },
        zohoMetadata: {
          addedTime: new Date('2024-03-01T10:05:00.000Z'),
        },
      };

      mockRepository.findEnquiries.mockResolvedValue({ records: [mockLead], total: 1 });
      mockRepository.batchResolveUsers.mockResolvedValue(
        new Map([['user_owner_1', { email: 'asha@example.com', name: 'Asha K' }]]),
      );
      mockRepository.batchFindVisaApplications.mockResolvedValue(new Map());
      mockRepository.batchFindUnifiedEntries.mockResolvedValue([mockUnifiedEntry]);

      const result = await service.getEnquiries({ type: EnquiryType.LEADS, page: 1, limit: 10 });

      expect(result.data.length).toBe(1);
      const enquiry = result.data[0];
      expect(enquiry.externalId).toBe('lead_100');
      expect(enquiry.externalType).toBe('Leads');
      expect(enquiry.firstName).toBe('Jane');
      expect(enquiry.lastName).toBe('Doe');
      expect(enquiry.email).toBe('jane@example.com');
      expect(enquiry.phone).toBe('+919876543210');
      expect(enquiry.ownerEmail).toBe('asha@example.com');
      expect(enquiry.zohoCountry).toBe('Australia');
      expect(enquiry.zohoService).toBe('permanent_residency');
      expect(enquiry).not.toHaveProperty('client');
      expect(enquiry).not.toHaveProperty('source');
      expect(enquiry).not.toHaveProperty('sourceDetails');
      expect(enquiry.zohoFields.Lead_Source).toBe('Meta Ads');
      expect(enquiry.zohoFields.education).toBe('Masters Degree');
      expect(enquiry.zohoFields.spouse_education).toBe('Bachelor Degree');
      expect(enquiry.zohoFields.Total_work_experience).toBe(0);
      expect(enquiry.zohoFields.Spouse_s_Name).toBeNull();
      expect(enquiry.zohoFields.Spouse_s_Mobile_Number).toBeNull();
      expect(enquiry.zohoFields.Spouse_s_DOB).toBe('1992-05-10T00:00:00.000Z');
      expect(enquiry.zohoFields.Lead_Status).toBe('Nurture');
      expect(enquiry.zohoFields.Designation).toBe('Engineer');
      expect(enquiry.zohoFields.Languages_known).toEqual(['English', 'Hindi']);
      expect(enquiry.zohoFields.GCLID).toBe('gclid_from_unified');
      expect(enquiry.zohoFields.UTM_Lead_Source).toBe('meta_ads');
      expect(enquiry.zohoFields.Campaign_Name).toBe('AU PR Campaign');
      expect(enquiry.zohoFields.AdGroup_Name).toBe('Skilled Group');
      expect(enquiry.zohoFields.facebookadvertmanager__Facebook_Ad).toBe('Leslie Testimonial Ad');
      expect(enquiry.zohoFields.Ad_ID).toBe('6622647932867');
      expect(enquiry.zohoFields.Cost_per_Click).toBe(0);
      expect(enquiry).not.toHaveProperty('attribution');
      expect(enquiry).not.toHaveProperty('stage');
      expect(enquiry).not.toHaveProperty('status');
      expect(enquiry).not.toHaveProperty('closure');
      expect(enquiry).not.toHaveProperty('notes');
      expect(enquiry).not.toHaveProperty('calls');
      expect(enquiry).not.toHaveProperty('tasks');
      expect(enquiry).not.toHaveProperty('meetings');
      expect(enquiry).not.toHaveProperty('attachments');
      expect(enquiry).not.toHaveProperty('invoices');
      expect(enquiry).not.toHaveProperty('visaApplications');
      expect(enquiry.zohoFields).not.toHaveProperty('Contact_Status');
    });

    it('should transform contact enquiries with contact fields, visaApplications, and spouseSkillAssessments', async () => {
      const mockContact: MigratedContactEntity = {
        zoho_id: 'contact_200',
        Full_Name: 'Alex Johnson',
        Email: 'alex@example.com',
        Phone: '9876543211',
        Country_Code: 'IN',
        country_finalised: 'Canada',
        Country_Qualified_for: 'Australia',
        Service_Finalized: 'Canada PR',
        Lead_Source: 'Google Ads',
        Contact_Status: 'Registered',
        Current_Designation: 'Software Engineer',
        Current_Company_Name: 'Deloitte',
        education: 'Masters Degree',
        spouse_education: null,
        Spouse_Education1: 'Bachelor Degree',
        Spouse_s_Email: 'SPOUSE@example.com',
        Spouse_s_Phone: '000000000',
        Complete_professional_year_in_Australia: false,
        Nauthi_Points: true,
        Suggest_ANZSCO: ['Software Engineer'],
        Created_Time: new Date('2024-02-01T10:00:00.000Z'),
        Modified_Time: new Date('2024-02-01T10:00:00.000Z'),
        Owner: { id: 'user_owner_2', name: 'Bob M', email: 'bob@example.com' },
      };

      const mockVisaApp: MigratedVisaApplicationEntity = {
        _id: 'va_200',
        zoho_id: 'va_zoho_200',
        _zoho_contact_id: 'contact_200',
        Qualified_Country: 'Germany',
        Selected_Visa_Type: 'Job Seeker Visa',
      };

      const mockSpouseAssessment: MigratedSpouseSkillAssessmentEntity = {
        zoho_id: 'ssa_501',
        _zoho_visa_application_id: 'va_zoho_200',
        Name: 'Sample Spouse',
        Email: 'Spouse@Example.com',
        Secondary_Email: 'spouse@example.com',
        Phone: '8088659101',
      };

      mockRepository.findEnquiries.mockResolvedValue({ records: [mockContact], total: 1 });
      mockRepository.batchResolveUsers.mockResolvedValue(
        new Map([['user_owner_2', { email: 'bob@example.com', name: 'Bob M' }]]),
      );
      mockRepository.batchFindVisaApplications.mockResolvedValue(
        new Map([['contact_200', [mockVisaApp]]]),
      );
      mockRepository.batchFindSpouseSkillAssessments.mockResolvedValue(
        new Map([['va_zoho_200', [mockSpouseAssessment]]]),
      );
      mockRepository.batchFindUnifiedEntries.mockResolvedValue([]);

      const result = await service.getEnquiries({
        type: EnquiryType.CONTACTS,
        page: 1,
        limit: 10,
      });

      expect(result.data.length).toBe(1);
      const enquiry = result.data[0];
      expect(enquiry.externalId).toBe('contact_200');
      expect(enquiry.externalType).toBe('Contacts');
      expect(enquiry.firstName).toBe('Alex');
      expect(enquiry.lastName).toBe('Johnson');
      expect(enquiry.email).toBe('alex@example.com');
      expect(enquiry.phone).toBe('+919876543211');
      expect(enquiry.zohoCountry).toBe('Canada');
      expect(enquiry.zohoService).toBe('permanent_residency');
      expect(enquiry).not.toHaveProperty('client');
      expect(enquiry).not.toHaveProperty('source');
      expect(enquiry).not.toHaveProperty('sourceDetails');
      expect(mockRepository.batchFindVisaApplications).toHaveBeenCalledWith(
        ['contact_200'],
        EnquiryType.CONTACTS,
      );
      expect(enquiry.zohoFields.Contact_Status).toBe('Registered');
      expect(enquiry.zohoFields.Current_Designation).toBe('Software Engineer');
      expect(enquiry.zohoFields.spouse_education).toBe('Bachelor Degree');
      expect(enquiry.zohoFields.Spouse_Education1).toBe('Bachelor Degree');
      expect(enquiry.zohoFields.Spouse_s_Email).toBe('spouse@example.com');
      expect(enquiry.zohoFields.Spouse_s_Phone).toBeNull();
      expect(enquiry.zohoFields.Complete_professional_year_in_Australia).toBe(false);
      expect(enquiry.zohoFields.Nauthi_Points).toBe(true);
      expect(enquiry.zohoFields.Suggest_ANZSCO).toEqual(['Software Engineer']);
      expect(enquiry.visaApplications).toEqual([
        {
          zohoId: 'va_zoho_200',
          spouseSkillAssessments: [
            {
              zohoId: 'ssa_501',
              name: 'Sample Spouse',
              relationship: 'Spouse',
              email: 'spouse@example.com',
              secondaryEmail: null,
              phone: '+918088659101',
            },
          ],
        },
      ]);
      expect(enquiry.zohoFields).not.toHaveProperty('Lead_Status');
      expect(enquiry.zohoFields).not.toHaveProperty('Ad_ID');
    });

    it('should select unified entry that minimizes delta t to Created_Time', async () => {
      const createdTime = new Date('2024-03-01T12:00:00.000Z');
      const mockLead: MigratedLeadEntity = {
        zoho_id: 'lead_300',
        Email: 'multi@example.com',
        Phone: '9888888888',
        Created_Time: createdTime,
      };

      const farEntry: UnifiedEntry = {
        entryId: 'entry_far',
        fullName: 'Multi Submission',
        email: 'multi@example.com',
        phone: '+919888888888',
        consent: true,
        destinationCountry: 'United Kingdom',
        zohoMetadata: { addedTime: new Date('2024-02-01T12:00:00.000Z') },
      };

      const closeEntry: UnifiedEntry = {
        entryId: 'entry_close',
        fullName: 'Multi Submission',
        email: 'multi@example.com',
        phone: '+919888888888',
        consent: true,
        destinationCountry: 'Australia',
        zohoMetadata: { addedTime: new Date('2024-03-01T12:02:00.000Z') },
      };

      mockRepository.findEnquiries.mockResolvedValue({ records: [mockLead], total: 1 });
      mockRepository.batchResolveUsers.mockResolvedValue(new Map());
      mockRepository.batchFindVisaApplications.mockResolvedValue(new Map());
      mockRepository.batchFindUnifiedEntries.mockResolvedValue([farEntry, closeEntry]);

      const result = await service.getEnquiries({ type: EnquiryType.LEADS, page: 1, limit: 10 });
      expect(result.data[0].zohoCountry).toBe('Australia');
    });

    it('should return null when phone or email is missing or unparseable', async () => {
      const mockLead: MigratedLeadEntity = {
        zoho_id: 'lead_no_phone',
        Email: null,
        Phone: null,
        Mobile: null,
        Created_Time: new Date('2024-01-01T00:00:00.000Z'),
      };

      mockRepository.findEnquiries.mockResolvedValue({ records: [mockLead], total: 1 });
      mockRepository.batchResolveUsers.mockResolvedValue(new Map());
      mockRepository.batchFindVisaApplications.mockResolvedValue(new Map());
      mockRepository.batchFindUnifiedEntries.mockResolvedValue([]);

      const result = await service.getEnquiries({ type: EnquiryType.LEADS });
      expect(result.data[0].firstName).toBe('');
      expect(result.data[0].lastName).toBe('');
      expect(result.data[0].phone).toBeNull();
      expect(result.data[0].email).toBeNull();
    });

    it('should fall back to linked visa application Email/Secondary_Email and Phone when missing on enquiry', async () => {
      const mockContact: MigratedContactEntity = {
        zoho_id: 'contact_fallback',
        Full_Name: 'Priya Nair',
        Email: null,
        Phone: null,
        Mobile: null,
        Country_Code: 'IN',
        Created_Time: new Date('2024-04-01T10:00:00.000Z'),
        Modified_Time: new Date('2024-04-01T10:00:00.000Z'),
      };

      const mockVisaApp: MigratedVisaApplicationEntity = {
        _id: 'va_fallback',
        zoho_id: 'va_zoho_fallback',
        _zoho_contact_id: 'contact_fallback',
        Email: null,
        Secondary_Email: 'Priya.Nair@Example.com',
        Phone: '9876500001',
      };

      mockRepository.findEnquiries.mockResolvedValue({ records: [mockContact], total: 1 });
      mockRepository.batchResolveUsers.mockResolvedValue(new Map());
      mockRepository.batchFindVisaApplications.mockResolvedValue(
        new Map([['contact_fallback', [mockVisaApp]]]),
      );
      mockRepository.batchFindSpouseSkillAssessments.mockResolvedValue(new Map());
      mockRepository.batchFindUnifiedEntries.mockResolvedValue([]);

      const result = await service.getEnquiries({ type: EnquiryType.CONTACTS });

      expect(result.data).toHaveLength(1);
      const enquiry = result.data[0];
      expect(enquiry.firstName).toBe('Priya');
      expect(enquiry.lastName).toBe('Nair');
      expect(enquiry.email).toBe('priya.nair@example.com');
      expect(enquiry.phone).toBe('+919876500001');
      expect(mockRepository.batchFindUnifiedEntries).toHaveBeenCalledWith(
        ['priya.nair@example.com'],
        ['+919876500001'],
      );
    });
  });
});
