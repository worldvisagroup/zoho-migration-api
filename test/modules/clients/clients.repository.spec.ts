import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Model } from 'mongoose';
import type {
  MigratedBooksContactDocument,
  MigratedBooksInvoiceDocument,
  MigratedContactDocument,
  MigratedLeadDocument,
  MigratedVisaApplicationDocument,
} from '../../../src/database/schema/index.js';
import { ClientsRepository } from '../../../src/modules/clients/repositories/clients.repository.js';

describe('ClientsRepository', () => {
  let repository: ClientsRepository;
  let mockLeadModel: { find: ReturnType<typeof vi.fn>; countDocuments: ReturnType<typeof vi.fn> };
  let mockContactModel: { find: ReturnType<typeof vi.fn>; countDocuments: ReturnType<typeof vi.fn> };
  let mockInvoiceModel: { find: ReturnType<typeof vi.fn> };
  let mockBooksContactModel: { find: ReturnType<typeof vi.fn> };
  let mockVisaAppModel: { find: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockLeadModel = { find: vi.fn(), countDocuments: vi.fn() };
    mockContactModel = { find: vi.fn(), countDocuments: vi.fn() };
    mockInvoiceModel = { find: vi.fn() };
    mockBooksContactModel = { find: vi.fn() };
    mockVisaAppModel = { find: vi.fn() };

    repository = new ClientsRepository(
      mockLeadModel as unknown as Model<MigratedLeadDocument>,
      mockContactModel as unknown as Model<MigratedContactDocument>,
      mockInvoiceModel as unknown as Model<MigratedBooksInvoiceDocument>,
      mockBooksContactModel as unknown as Model<MigratedBooksContactDocument>,
      mockVisaAppModel as unknown as Model<MigratedVisaApplicationDocument>,
    );
  });

  describe('batchFindVisaApplications', () => {
    it('should return an empty map when zohoIds is empty', async () => {
      const result = await repository.batchFindVisaApplications([], 'contacts');
      expect(result.size).toBe(0);
      expect(mockVisaAppModel.find).not.toHaveBeenCalled();
    });

    it('should query strictly by _zoho_contact_id and deduplicate by zoho_id for contacts', async () => {
      mockVisaAppModel.find.mockReturnValue({
        select: vi.fn().mockReturnValue({
          sort: vi.fn().mockReturnValue({
            lean: vi.fn().mockReturnValue({
              exec: vi.fn().mockResolvedValue([
                {
                  zoho_id: 'va_2',
                  _zoho_contact_id: 'contact_1',
                  Email: 'new@example.com',
                  Phone: '9876543210',
                },
                {
                  zoho_id: 'va_2',
                  _zoho_contact_id: 'contact_1',
                  Email: 'dup@example.com',
                  Phone: '9876543210',
                },
                {
                  zoho_id: 'va_1',
                  _zoho_contact_id: 'contact_1',
                  Email: 'old@example.com',
                  Phone: '9876543211',
                },
              ]),
            }),
          }),
        }),
      });

      const result = await repository.batchFindVisaApplications(['contact_1'], 'contacts');

      expect(mockVisaAppModel.find).toHaveBeenCalledWith({
        _zoho_contact_id: { $in: ['contact_1'] },
      });
      expect(result.get('contact_1')?.map(v => v.zoho_id)).toEqual(['va_2', 'va_1']);
    });

    it('should query strictly by _zoho_lead_id for leads', async () => {
      mockVisaAppModel.find.mockReturnValue({
        select: vi.fn().mockReturnValue({
          sort: vi.fn().mockReturnValue({
            lean: vi.fn().mockReturnValue({
              exec: vi.fn().mockResolvedValue([
                {
                  zoho_id: 'va_lead_1',
                  _zoho_lead_id: 'lead_1',
                  Email: 'lead@example.com',
                  Phone: '9876500001',
                },
              ]),
            }),
          }),
        }),
      });

      const result = await repository.batchFindVisaApplications(['lead_1'], 'leads');

      expect(mockVisaAppModel.find).toHaveBeenCalledWith({
        _zoho_lead_id: { $in: ['lead_1'] },
      });
      expect(result.get('lead_1')?.map(v => v.zoho_id)).toEqual(['va_lead_1']);
    });
  });
});
