import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model, QueryFilter, SortOrder } from 'mongoose';
import { sanitizeEmail } from '../../../common/utils/index.js';
import type {
  MigratedContactDocument,
  MigratedContactEntity,
  MigratedLeadDocument,
  MigratedLeadEntity,
  MigratedSpouseSkillAssessmentDocument,
  MigratedSpouseSkillAssessmentEntity,
  MigratedUserDocument,
  MigratedVisaApplicationDocument,
  MigratedVisaApplicationEntity,
  UnifiedEntry,
  UnifiedEntryDocument,
} from '../../../database/schema/index.js';
import type { QueryEnquiriesDto } from '../dto/index.js';
import type {
  IEnquiriesRepository,
  PaginatedEnquiryRecords,
  UserEmailName,
} from './enquiries.repository.interface.js';

@Injectable()
export class EnquiriesRepository implements IEnquiriesRepository {
  constructor(
    @InjectModel('MigratedLead')
    private readonly leadModel: Model<MigratedLeadDocument>,
    @InjectModel('MigratedContact')
    private readonly contactModel: Model<MigratedContactDocument>,
    @InjectModel('MigratedVisaApplication')
    private readonly visaAppModel: Model<MigratedVisaApplicationDocument>,
    @InjectModel('MigratedSpouseSkillAssessment')
    private readonly spouseSkillAssessmentModel: Model<MigratedSpouseSkillAssessmentDocument>,
    @InjectModel('UnifiedEntry')
    private readonly unifiedEntryModel: Model<UnifiedEntryDocument>,
    @InjectModel('MigratedUser')
    private readonly userModel: Model<MigratedUserDocument>,
  ) {}

  /**
   * Fetches paginated Leads or Contacts matching date filters, ordered oldest to newest by Created_Time.
   */
  async findEnquiries(query: QueryEnquiriesDto): Promise<PaginatedEnquiryRecords> {
    const filter: Record<string, unknown> = {};

    if (query.updatedSince) {
      filter['Modified_Time'] = { $gte: new Date(query.updatedSince) };
    } else if (query.from || query.to) {
      const dateFilter: Record<string, Date> = {};
      if (query.from) {
        dateFilter['$gte'] = new Date(query.from);
      }
      if (query.to) {
        dateFilter['$lte'] = new Date(query.to);
      }
      filter['Created_Time'] = dateFilter;
    }

    const sort: Record<string, SortOrder> = query.updatedSince
      ? { Modified_Time: 1, _id: 1 }
      : { Created_Time: 1, _id: 1 };

    const page = query.page ?? 1;
    const limit = query.limit ?? 200;
    const skip = (page - 1) * limit;

    if (query.type === 'leads') {
      const [records, total] = await Promise.all([
        this.leadModel
          .find(filter as QueryFilter<MigratedLeadDocument>)
          .sort(sort)
          .skip(skip)
          .limit(limit)
          .lean<MigratedLeadEntity[]>()
          .exec(),
        this.leadModel.countDocuments(filter as QueryFilter<MigratedLeadDocument>).exec(),
      ]);
      return { records, total };
    }

    const [records, total] = await Promise.all([
      this.contactModel
        .find(filter as QueryFilter<MigratedContactDocument>)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean<MigratedContactEntity[]>()
        .exec(),
      this.contactModel.countDocuments(filter as QueryFilter<MigratedContactDocument>).exec(),
    ]);
    return { records, total };
  }

  /**
   * Batch resolves staff user records (email, name) by Zoho User IDs.
   */
  async batchResolveUsers(zohoUserIds: string[]): Promise<Map<string, UserEmailName>> {
    const uniqueIds = [...new Set(zohoUserIds.filter(Boolean))];
    if (uniqueIds.length === 0) {
      return new Map();
    }

    const users = await this.userModel
      .find({ zoho_id: { $in: uniqueIds } })
      .select({ zoho_id: 1, email: 1, name: 1, first_name: 1, last_name: 1 })
      .lean<
        {
          zoho_id: string;
          email?: string | null;
          name?: string | null;
          first_name?: string | null;
          last_name?: string | null;
        }[]
      >()
      .exec();

    const userMap = new Map<string, UserEmailName>();
    for (const u of users) {
      if (u.zoho_id) {
        const cleanedEmail = sanitizeEmail(u.email);
        const fullName =
          u.name?.trim() || [u.first_name, u.last_name].filter(Boolean).join(' ').trim();
        userMap.set(u.zoho_id, {
          email: cleanedEmail || '',
          name: fullName || '',
        });
      }
    }

    return userMap;
  }

  /**
   * Batch finds all related Visa Applications sorted latest first, grouped by contact ID and email.
   */
  async batchFindVisaApplications(
    zohoIds: string[],
    emails: string[],
    type: 'leads' | 'contacts',
  ): Promise<Map<string, MigratedVisaApplicationEntity[]>> {
    const conditions: Record<string, unknown>[] = [];

    if (type === 'contacts' && zohoIds.length > 0) {
      conditions.push({ _zoho_contact_id: { $in: zohoIds } });
    }

    const cleanEmails = [...new Set(emails.filter(Boolean).map(e => e.toLowerCase().trim()))];
    if (cleanEmails.length > 0) {
      conditions.push({ Email: { $in: cleanEmails } });
    }

    if (conditions.length === 0) {
      return new Map();
    }

    const visaApps = await this.visaAppModel
      .find({ $or: conditions })
      .select({
        zoho_id: 1,
        Name: 1,
        Email: 1,
        Qualified_Country: 1,
        Application_Stage: 1,
        Selected_Visa_Type: 1,
        _zoho_contact_id: 1,
        Created_Time: 1,
      })
      .sort({ Created_Time: -1 })
      .lean<MigratedVisaApplicationEntity[]>()
      .exec();

    const visaMap = new Map<string, MigratedVisaApplicationEntity[]>();
    const appendUnique = (key: string, app: MigratedVisaApplicationEntity) => {
      const list = visaMap.get(key) ?? [];
      if (!list.some(existing => existing.zoho_id && existing.zoho_id === app.zoho_id)) {
        list.push(app);
        visaMap.set(key, list);
      }
    };

    for (const v of visaApps) {
      if (v._zoho_contact_id) {
        appendUnique(v._zoho_contact_id, v);
      }
      if (v.Email) {
        appendUnique(v.Email.toLowerCase().trim(), v);
      }
    }

    return visaMap;
  }

  /**
   * Batch finds Spouse Skill Assessments linked to a set of Visa Application Zoho IDs.
   */
  async batchFindSpouseSkillAssessments(
    visaAppZohoIds: string[],
  ): Promise<Map<string, MigratedSpouseSkillAssessmentEntity[]>> {
    const uniqueIds = [...new Set(visaAppZohoIds.filter(Boolean))];
    if (uniqueIds.length === 0) {
      return new Map();
    }

    const assessments = await this.spouseSkillAssessmentModel
      .find({ _zoho_visa_application_id: { $in: uniqueIds } })
      .select({
        zoho_id: 1,
        _zoho_visa_application_id: 1,
        Name: 1,
        Email: 1,
        Secondary_Email: 1,
        Phone: 1,
        Created_Time: 1,
      })
      .sort({ Created_Time: 1, _id: 1 })
      .lean<MigratedSpouseSkillAssessmentEntity[]>()
      .exec();

    const map = new Map<string, MigratedSpouseSkillAssessmentEntity[]>();
    for (const s of assessments) {
      const key = s._zoho_visa_application_id;
      if (key) {
        const list = map.get(key) ?? [];
        list.push(s);
        map.set(key, list);
      }
    }
    return map;
  }

  /**
   * Batch finds unified entries matching candidate emails or phones.
   */
  async batchFindUnifiedEntries(emails: string[], phones: string[]): Promise<UnifiedEntry[]> {
    const cleanEmails = [...new Set(emails.filter(Boolean).map(e => e.toLowerCase().trim()))];
    const cleanPhones = [...new Set(phones.filter(Boolean).map(p => p.trim()))];

    const conditions: Record<string, unknown>[] = [];
    if (cleanEmails.length > 0) {
      conditions.push({ email: { $in: cleanEmails } });
    }
    if (cleanPhones.length > 0) {
      conditions.push({ phone: { $in: cleanPhones } });
    }

    if (conditions.length === 0) {
      return [];
    }

    return this.unifiedEntryModel.find({ $or: conditions }).lean<UnifiedEntry[]>().exec();
  }
}
