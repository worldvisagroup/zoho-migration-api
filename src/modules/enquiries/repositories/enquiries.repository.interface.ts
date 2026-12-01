import type {
  MigratedContactEntity,
  MigratedLeadEntity,
  MigratedSpouseSkillAssessmentEntity,
  MigratedVisaApplicationEntity,
  UnifiedEntry,
} from '../../../database/schema/index.js';
import type { QueryEnquiriesDto } from '../dto/index.js';

export interface PaginatedEnquiryRecords {
  records: (MigratedLeadEntity | MigratedContactEntity)[];
  total: number;
}

export interface UserEmailName {
  email: string;
  name: string;
}

export interface IEnquiriesRepository {
  findEnquiries(query: QueryEnquiriesDto): Promise<PaginatedEnquiryRecords>;
  batchResolveUsers(zohoUserIds: string[]): Promise<Map<string, UserEmailName>>;
  batchFindVisaApplications(
    zohoIds: string[],
    emails: string[],
    type: 'leads' | 'contacts',
  ): Promise<Map<string, MigratedVisaApplicationEntity[]>>;
  batchFindSpouseSkillAssessments(
    visaAppZohoIds: string[],
  ): Promise<Map<string, MigratedSpouseSkillAssessmentEntity[]>>;
  batchFindUnifiedEntries(emails: string[], phones: string[]): Promise<UnifiedEntry[]>;
}
