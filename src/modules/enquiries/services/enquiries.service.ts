import { Injectable, Logger } from '@nestjs/common';
import {
  extractNames,
  normalizeDob,
  normalizeEmail,
  normalizePhoneNumber,
  normalizeZohoTimestamp,
  sanitizeEmail,
} from '../../../common/utils/index.js';
import type {
  MigratedContactEntity,
  MigratedLeadEntity,
  MigratedSpouseSkillAssessmentEntity,
  MigratedVisaApplicationEntity,
  UnifiedEntry,
} from '../../../database/schema/index.js';
import {
  EnquiriesResponseDto,
  EnquiryItemDto,
  EnquiryVisaApplicationDto,
  EnquiryZohoFieldsDto,
  SpouseSkillAssessmentDto,
  type QueryEnquiriesDto,
} from '../dto/index.js';
import { EnquiriesRepository } from '../repositories/enquiries.repository.js';
import type { UserEmailName } from '../repositories/enquiries.repository.interface.js';
import {
  resolveContactDestinationCountry,
  resolveLeadDestinationCountry,
} from '../utils/destination-country.util.js';
import {
  extractFacebookAdName,
  resolveSpouseEmails,
  sanitizeAndNormalizePhone,
  sanitizeAttributionString,
  sanitizeBoolean,
  sanitizeCrmString,
  sanitizeFbclid,
  sanitizeGclid,
  sanitizeMultiSelect,
  sanitizeNumber,
} from '../utils/enquiry-field-sanitizer.util.js';
import { resolveInterestedServiceCascade } from '../utils/enquiry-service.util.js';

@Injectable()
export class EnquiriesService {
  private readonly logger = new Logger(EnquiriesService.name);

  constructor(private readonly enquiriesRepository: EnquiriesRepository) {}

  /**
   * Fetches, normalizes, and transforms Leads or Contacts into standardized migration enquiries.
   */
  async getEnquiries(query: QueryEnquiriesDto): Promise<EnquiriesResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 200;

    // 1. Fetch primary page of Leads or Contacts
    const { records, total } = await this.enquiriesRepository.findEnquiries(query);

    if (records.length === 0) {
      return new EnquiriesResponseDto([], total, page, limit);
    }

    // 2. Extract batch identities
    const zohoIds: string[] = [];
    const clientEmailsSet = new Set<string>();
    const clientPhonesSet = new Set<string>();
    const userIdsSet = new Set<string>();

    for (const r of records) {
      if (r.zoho_id) zohoIds.push(r.zoho_id);

      const rRec = r as unknown as Record<string, unknown>;
      const ownerObj = rRec['Owner'] as { id?: string; email?: string } | undefined;
      const createdByObj = rRec['Created_By'] as { id?: string; email?: string } | undefined;
      const modifiedByObj = rRec['Modified_By'] as { id?: string; email?: string } | undefined;

      const oId = r._zoho_owner_id?.trim() || ownerObj?.id?.trim();
      const cId = r._zoho_created_by_id?.trim() || createdByObj?.id?.trim();
      const mId = r._zoho_modified_by_id?.trim() || modifiedByObj?.id?.trim();

      if (oId) userIdsSet.add(oId);
      if (cId) userIdsSet.add(cId);
      if (mId) userIdsSet.add(mId);

      const email = normalizeEmail(r.Email, r.Secondary_Email);
      if (email) {
        clientEmailsSet.add(email);
      }

      const phone = normalizePhoneNumber(r.Phone, r.Mobile, r.Country_Code);
      if (phone) {
        clientPhonesSet.add(phone);
      }
    }

    // 3. Batch resolve Users and Visa Applications strictly by Zoho ID (_zoho_contact_id / _zoho_lead_id)
    const [userMap, visaAppMap] = await Promise.all([
      this.enquiriesRepository.batchResolveUsers(Array.from(userIdsSet)),
      this.enquiriesRepository.batchFindVisaApplications(zohoIds, query.type),
    ]);

    // Enrich candidate emails/phones with Visa Application fallbacks before querying unified_entries
    const visaAppZohoIds = new Set<string>();
    for (const r of records) {
      const linkedApps = r.zoho_id ? (visaAppMap.get(r.zoho_id) ?? []) : [];
      if (linkedApps.length === 0) continue;

      for (const app of linkedApps) {
        if (query.type === 'contacts' && app.zoho_id) {
          visaAppZohoIds.add(app.zoho_id);
        }
        const vaEmail = normalizeEmail(app.Email, app.Secondary_Email);
        if (vaEmail) clientEmailsSet.add(vaEmail);

        const vaPhone = sanitizeAndNormalizePhone(app.Phone, r.Country_Code);
        if (vaPhone) clientPhonesSet.add(vaPhone);
      }
    }

    // 4. Parallel Batch Secondary Lookups for unified_entries and Spouse Skill Assessments
    const [unifiedEntries, spouseAssessmentsMap] = await Promise.all([
      this.enquiriesRepository.batchFindUnifiedEntries(
        Array.from(clientEmailsSet),
        Array.from(clientPhonesSet),
      ),
      query.type === 'contacts' && visaAppZohoIds.size > 0
        ? this.enquiriesRepository.batchFindSpouseSkillAssessments(Array.from(visaAppZohoIds))
        : Promise.resolve(new Map<string, MigratedSpouseSkillAssessmentEntity[]>()),
    ]);

    // 5. Transform records into standardized EnquiryItemDto list
    const data = records.map(record =>
      this.transformRecordToEnquiry(
        record,
        query.type,
        userMap,
        visaAppMap,
        spouseAssessmentsMap,
        unifiedEntries,
      ),
    );

    return new EnquiriesResponseDto(data, total, page, limit);
  }

  /**
   * Resolves email from the primary CRM record, falling back to linked Visa Applications.
   */
  private resolveEmailWithVisaFallback(
    record: MigratedLeadEntity | MigratedContactEntity,
    linkedVisaApps: MigratedVisaApplicationEntity[],
  ): string | null {
    const primary = normalizeEmail(record.Email, record.Secondary_Email);
    if (primary) {
      return primary;
    }

    for (const va of linkedVisaApps) {
      const fallback = normalizeEmail(va.Email, va.Secondary_Email);
      if (fallback) {
        return fallback;
      }
    }

    return null;
  }

  /**
   * Resolves E.164 phone from the primary CRM record, falling back to linked Visa Applications.
   */
  private resolvePhoneWithVisaFallback(
    record: MigratedLeadEntity | MigratedContactEntity,
    linkedVisaApps: MigratedVisaApplicationEntity[],
  ): string | null {
    const primary = normalizePhoneNumber(record.Phone, record.Mobile, record.Country_Code);
    if (primary) {
      return primary;
    }

    for (const va of linkedVisaApps) {
      const fallback = sanitizeAndNormalizePhone(va.Phone, record.Country_Code);
      if (fallback) {
        return fallback;
      }
    }

    return null;
  }

  /**
   * Selects best matching unified entry for a given enquiry by timestamp proximity.
   */
  private selectBestUnifiedEntry(
    unifiedEntries: UnifiedEntry[],
    cleanEmail: string | null,
    cleanPhone: string | null,
    recordCreatedTime?: Date | string | null,
  ): UnifiedEntry | null {
    const candidates = unifiedEntries.filter(u => {
      const uEmail = u.email ? u.email.toLowerCase().trim() : '';
      const uPhone = u.phone ? u.phone.trim() : '';
      return (
        (Boolean(cleanEmail) && uEmail === cleanEmail) ||
        (Boolean(cleanPhone) && uPhone === cleanPhone)
      );
    });

    if (candidates.length === 0) {
      return null;
    }
    if (candidates.length === 1) {
      return candidates[0];
    }

    const targetTime = recordCreatedTime ? new Date(recordCreatedTime).getTime() : 0;

    // Sort by minimum |addedTime - targetTime|
    candidates.sort((a, b) => {
      const timeA = a.zohoMetadata?.addedTime
        ? new Date(a.zohoMetadata.addedTime).getTime()
        : a.createdAt
          ? new Date(a.createdAt).getTime()
          : 0;
      const timeB = b.zohoMetadata?.addedTime
        ? new Date(b.zohoMetadata.addedTime).getTime()
        : b.createdAt
          ? new Date(b.createdAt).getTime()
          : 0;

      const diffA = Math.abs(timeA - targetTime);
      const diffB = Math.abs(timeB - targetTime);
      return diffA - diffB;
    });

    return candidates[0];
  }

  /**
   * Builds flattened attribution fields, prioritizing CRM fields over unified_entries fallback.
   */
  private buildFlattenedAttribution(
    record: MigratedLeadEntity | MigratedContactEntity,
    unified: UnifiedEntry | null,
    type: 'leads' | 'contacts',
  ) {
    const r = record as unknown as Record<string, unknown>;
    const uAttr = unified?.attribution;

    const common = {
      GCLID: sanitizeGclid(r['GCLID']) ?? sanitizeGclid(uAttr?.gclid),
      FBCLID: sanitizeFbclid(r['FBCLID']) ?? sanitizeFbclid(uAttr?.fbc),
      UTM_Lead_Source:
        sanitizeAttributionString(r['UTM_Lead_Source']) ??
        sanitizeAttributionString(uAttr?.utmSource),
      UTM_Medium:
        sanitizeAttributionString(r['UTM_Medium']) ?? sanitizeAttributionString(uAttr?.utmMedium),
      UTM_Campaign_Name:
        sanitizeAttributionString(r['UTM_Campaign_Name']) ??
        sanitizeAttributionString(uAttr?.utmCampaign),
      UTM_Term:
        sanitizeAttributionString(r['UTM_Term']) ?? sanitizeAttributionString(uAttr?.utmTerm),
      UTM_Content:
        sanitizeAttributionString(r['UTM_Content']) ?? sanitizeAttributionString(uAttr?.utmContent),
      Campaign_Name:
        sanitizeAttributionString(r['Campaign_Name']) ??
        sanitizeAttributionString(uAttr?.campaignName),
      Campaigns_Name:
        sanitizeAttributionString(r['Campaigns_Name']) ??
        sanitizeAttributionString(uAttr?.campaignName),
      Ad_Campaign_Name:
        sanitizeAttributionString(r['Ad_Campaign_Name']) ??
        sanitizeAttributionString(uAttr?.campaignName),
      AdGroup_Name:
        sanitizeAttributionString(r['AdGroup_Name']) ??
        sanitizeAttributionString(uAttr?.adGroupName),
      Ad_Set:
        sanitizeAttributionString(r['Ad_Set']) ?? sanitizeAttributionString(uAttr?.adGroupName),
      Ad: sanitizeAttributionString(r['Ad']) ?? sanitizeAttributionString(uAttr?.adName),
      Keyword: sanitizeAttributionString(r['Keyword']),
      Cost_per_Click: sanitizeNumber(r['Cost_per_Click']),
      Cost_per_Conversion: sanitizeNumber(r['Cost_per_Conversion']),
      leadchain0__Social_Lead_ID:
        sanitizeAttributionString(r['leadchain0__Social_Lead_ID']) ??
        sanitizeAttributionString(uAttr?.facebookLeadId),
    };

    if (type === 'leads') {
      return {
        ...common,
        Ad_ID: sanitizeAttributionString(r['Ad_ID']),
        Lead_Form_ID: sanitizeAttributionString(r['Lead_Form_ID']),
        Lead_ID:
          sanitizeAttributionString(r['Lead_ID']) ??
          sanitizeAttributionString(uAttr?.facebookLeadId),
        facebookadvertmanager__Facebook_Ad:
          extractFacebookAdName(r['facebookadvertmanager__Facebook_Ad']) ??
          sanitizeAttributionString(uAttr?.adName),
      };
    }

    return common;
  }

  /**
   * Maps Contact visa applications and their linked Spouse Skill Assessments.
   */
  private buildVisaApplications(
    linkedVisaApps: MigratedVisaApplicationEntity[],
    spouseAssessmentsMap: Map<string, MigratedSpouseSkillAssessmentEntity[]>,
  ): EnquiryVisaApplicationDto[] {
    return linkedVisaApps
      .filter(va => Boolean(va.zoho_id))
      .map(va => {
        const rawAssessments = spouseAssessmentsMap.get(va.zoho_id) ?? [];
        const spouseSkillAssessments = rawAssessments.map(s => {
          const { email, secondaryEmail } = resolveSpouseEmails(s.Email, s.Secondary_Email);
          return new SpouseSkillAssessmentDto({
            zohoId: s.zoho_id,
            name: sanitizeCrmString(s.Name),
            relationship: 'Spouse',
            email,
            secondaryEmail,
            phone: sanitizeAndNormalizePhone(s.Phone),
          });
        });

        return new EnquiryVisaApplicationDto({
          zohoId: va.zoho_id,
          spouseSkillAssessments,
        });
      });
  }

  /**
   * Transforms a single Lead or Contact record into an EnquiryItemDto.
   */
  private transformRecordToEnquiry(
    record: MigratedLeadEntity | MigratedContactEntity,
    type: 'leads' | 'contacts',
    userMap: Map<string, UserEmailName>,
    visaAppMap: Map<string, MigratedVisaApplicationEntity[]>,
    spouseAssessmentsMap: Map<string, MigratedSpouseSkillAssessmentEntity[]>,
    unifiedEntries: UnifiedEntry[],
  ): EnquiryItemDto {
    const names = extractNames(record.First_Name, record.Last_Name, record.Full_Name);

    // Matching Visa Applications strictly by _zoho_contact_id or _zoho_lead_id (latest first)
    const linkedVisaApps = record.zoho_id ? (visaAppMap.get(record.zoho_id) ?? []) : [];
    const latestVisaApp = linkedVisaApps[0] ?? null;

    const email = this.resolveEmailWithVisaFallback(record, linkedVisaApps);
    const phone = this.resolvePhoneWithVisaFallback(record, linkedVisaApps);

    const rRec = record as unknown as Record<string, unknown>;
    const ownerObj = rRec['Owner'] as { id?: string; email?: string } | undefined;
    const createdByObj = rRec['Created_By'] as { id?: string; email?: string } | undefined;
    const modifiedByObj = rRec['Modified_By'] as { id?: string; email?: string } | undefined;

    // Owner Email
    const ownerId = record._zoho_owner_id?.trim() || ownerObj?.id?.trim() || null;
    const ownerEmail =
      (ownerId ? userMap.get(ownerId)?.email : null) || sanitizeEmail(ownerObj?.email) || null;

    // Creator & Modifier
    const createdById = record._zoho_created_by_id?.trim() || createdByObj?.id?.trim() || null;
    const createdByEmail =
      (createdById ? userMap.get(createdById)?.email : null) ||
      sanitizeEmail(createdByObj?.email) ||
      null;
    const modifiedById = record._zoho_modified_by_id?.trim() || modifiedByObj?.id?.trim() || null;

    // Timestamps
    const createdAt = normalizeZohoTimestamp(record.Created_Time);
    const updatedAt = normalizeZohoTimestamp(record.Modified_Time, record.Created_Time);
    const modifiedAt = normalizeZohoTimestamp(record.Modified_Time, record.Created_Time);

    // Matching Unified Entry
    const bestUnified = this.selectBestUnifiedEntry(
      unifiedEntries,
      email,
      phone,
      record.Created_Time,
    );

    // Destination Country Resolution (zohoCountry)
    const zohoCountry =
      type === 'leads'
        ? resolveLeadDestinationCountry(
            (record as MigratedLeadEntity).country_addressed,
            (record as MigratedLeadEntity).intended_country,
            latestVisaApp?.Qualified_Country,
            bestUnified?.destinationCountry,
          )
        : resolveContactDestinationCountry(
            (record as MigratedContactEntity).country_finalised,
            (record as MigratedContactEntity).Country_Qualified_for,
            latestVisaApp?.Qualified_Country,
            bestUnified?.destinationCountry,
          );

    // Interested Service Resolution (zohoService)
    const zohoService =
      type === 'leads'
        ? resolveInterestedServiceCascade(
            (record as MigratedLeadEntity).Service_Required1,
            latestVisaApp?.Application_Stage,
            latestVisaApp?.Selected_Visa_Type,
            bestUnified?.interestedService,
          )
        : resolveInterestedServiceCascade(
            (record as MigratedContactEntity).Service_Finalized,
            (record as MigratedContactEntity).Service_Required,
            latestVisaApp?.Application_Stage,
            latestVisaApp?.Selected_Visa_Type,
            bestUnified?.interestedService,
          );

    // Education & Spouse Education
    const education =
      sanitizeCrmString(rRec['education']) ??
      sanitizeCrmString(bestUnified?.highestQualification) ??
      null;

    const spouse_education =
      type === 'leads'
        ? sanitizeCrmString(rRec['spouse_education'])
        : (sanitizeCrmString(rRec['spouse_education']) ??
          sanitizeCrmString(rRec['Spouse_Education1']));

    // Flattened Attribution
    const attributionFields = this.buildFlattenedAttribution(record, bestUnified, type);

    // Common CRM Fields (Leads & Contacts)
    const commonFields = {
      Lead_Source: sanitizeCrmString(record.Lead_Source),
      Total_work_experience: sanitizeNumber(rRec['Total_work_experience']),
      work_experience: sanitizeNumber(rRec['work_experience']),
      work_overseas_experience: sanitizeNumber(rRec['work_overseas_experience']),
      Job_Occupation: sanitizeCrmString(rRec['Job_Occupation'], { rejectZero: true }),
      Canadian_work_experience: sanitizeNumber(rRec['Canadian_work_experience']),
      english_language_ability: sanitizeCrmString(rRec['english_language_ability']),
      Language_Australia: sanitizeCrmString(rRec['Language_Australia']),
      PTE_Listening: sanitizeCrmString(rRec['PTE_Listening']),
      PTE_Reading: sanitizeCrmString(rRec['PTE_Reading']),
      PTE_Writing: sanitizeCrmString(rRec['PTE_Writing']),
      PTE_Speaking: sanitizeCrmString(rRec['PTE_Speaking']),
      Study_in_regional_Australia1: sanitizeCrmString(rRec['Study_in_regional_Australia1']),
      Australian_study_requirement: sanitizeBoolean(rRec['Australian_study_requirement']),
      Relative_in_Canada: sanitizeBoolean(rRec['Relative_in_Canada']),
      Germany_Language: sanitizeCrmString(rRec['Germany_Language']),
      Skill_Assessing_Authority: sanitizeCrmString(rRec['Skill_Assessing_Authority']),
      Arrange_Employement_in_Canada: sanitizeCrmString(rRec['Arrange_Employement_in_Canada']),
      Spouse_s_Name: sanitizeCrmString(rRec['Spouse_s_Name'], { rejectZero: true }),
      Spouse_s_Mobile_Number: sanitizeAndNormalizePhone(
        rRec['Spouse_s_Mobile_Number'],
        record.Country_Code,
      ),
      Spouse_s_DOB: normalizeDob(rRec['Spouse_s_DOB'] as Date | string | null | undefined),
      spouse_work_experience: sanitizeNumber(rRec['spouse_work_experience']),
      Canadian_work_experience_Spouse: sanitizeNumber(rRec['Canadian_work_experience_Spouse']),
      spouse_english_language_ability: sanitizeCrmString(
        rRec['spouse_english_language_ability'],
      ),
      IELTS_Listening_score_Spouse: sanitizeNumber(rRec['IELTS_Listening_score_Spouse']),
      IELTS_Reading_score_Spouse: sanitizeNumber(rRec['IELTS_Reading_score_Spouse']),
      IELTS_Writing_score_Spouse: sanitizeNumber(rRec['IELTS_Writing_score_Spouse']),
      IELTS_Speaking_score_Spouse: sanitizeNumber(rRec['IELTS_Speaking_score_Spouse']),
    };

    const basePayload = {
      externalId: record.zoho_id,
      externalType: (type === 'leads' ? 'Leads' : 'Contacts') as 'Leads' | 'Contacts',
      firstName: names.firstName,
      lastName: names.lastName,
      email,
      phone,
      ownerEmail,
      zohoService,
      zohoCountry,
      createdAt,
      updatedAt,
      createdById,
      createdByEmail,
      modifiedAt,
      modifiedById,
    };

    const baseZohoFields = {
      education,
      spouse_education,
      ...commonFields,
      ...attributionFields,
    };

    if (type === 'leads') {
      const lead = record as MigratedLeadEntity;
      return new EnquiryItemDto({
        ...basePayload,
        zohoFields: new EnquiryZohoFieldsDto({
          ...baseZohoFields,
          Lead_Status: sanitizeCrmString(lead.Lead_Status),
          Dead_Lead: sanitizeCrmString(lead.Dead_Lead),
          Reason_For_Nurture: sanitizeCrmString(lead.Reason_For_Nurture),
          Reason_For_Not_Defferred: sanitizeCrmString(lead.Reason_For_Not_Defferred),
          Reason_for_making_future_Lead: sanitizeCrmString(lead.Reason_for_making_future_Lead, {
            rejectZero: true,
          }),
          Designation: sanitizeCrmString(lead.Designation),
          Company: sanitizeCrmString(lead.Company),
          Australian_skilled_employment_experience: sanitizeNumber(
            lead.Australian_skilled_employment_experience,
          ),
          IELTS_Listening_score: sanitizeNumber(lead.IELTS_Listening_score),
          IELTS_Reading_score: sanitizeNumber(lead.IELTS_Reading_score),
          IELTS_Writing_score: sanitizeNumber(lead.IELTS_Writing_score),
          IELTS_Speaking_score: sanitizeNumber(lead.IELTS_Speaking_score),
          TOEFL_Listening_score: sanitizeNumber(lead.TOEFL_Listening_score),
          TOEFL_Reading_score: sanitizeNumber(lead.TOEFL_Reading_score),
          TOEFL_Writing_score: sanitizeNumber(lead.TOEFL_Writing_score),
          TOEFL_Speaking_score: sanitizeNumber(lead.TOEFL_Speaking_score),
          Languages_known: sanitizeMultiSelect(lead.Languages_known),
          Visa_Type: sanitizeCrmString(lead.Visa_Type),
          Arrange_Employement_Germanys: sanitizeCrmString(lead.Arrange_Employement_Germanys),
          Joint_Application_for_Germanys: sanitizeCrmString(lead.Joint_Application_for_Germanys),
          Partner_skills: sanitizeCrmString(lead.Partner_skills),
          spouse_Job_Profile: sanitizeCrmString(lead.spouse_Job_Profile, { rejectZero: true }),
        }),
      });
    }

    const contact = record as MigratedContactEntity;
    return new EnquiryItemDto({
      ...basePayload,
      zohoFields: new EnquiryZohoFieldsDto({
        ...baseZohoFields,
        Contact_Status: sanitizeCrmString(contact.Contact_Status),
        Current_Designation: sanitizeCrmString(contact.Current_Designation),
        Current_Company_Name: sanitizeCrmString(contact.Current_Company_Name),
        Australian_skilled_employment_experience1: sanitizeNumber(
          contact.Australian_skilled_employment_experience1,
        ),
        Outside_Australia_skilled_employment_experience: sanitizeNumber(
          contact.Outside_Australia_skilled_employment_experience,
        ),
        IELTS_Listening: sanitizeNumber(contact.IELTS_Listening),
        IELTS_Reading: sanitizeNumber(contact.IELTS_Reading),
        IELTS_Writing: sanitizeNumber(contact.IELTS_Writing),
        IELTS_Speaking: sanitizeNumber(contact.IELTS_Speaking),
        TOEFL_Listening1: sanitizeNumber(contact.TOEFL_Listening1),
        TOEFL_Reading1: sanitizeNumber(contact.TOEFL_Reading1),
        TOEFL_Writing1: sanitizeNumber(contact.TOEFL_Writing1),
        TOEFL_Speaking1: sanitizeNumber(contact.TOEFL_Speaking1),
        Complete_professional_year_in_Australia: sanitizeBoolean(
          contact.Complete_professional_year_in_Australia,
        ),
        Nauthi_Points: sanitizeBoolean(contact.Nauthi_Points),
        Credentialled_community_language: sanitizeBoolean(contact.Credentialled_community_language),
        Suggested_ANZSCO: sanitizeCrmString(contact.Suggested_ANZSCO),
        Suggest_ANZSCO: sanitizeMultiSelect(contact.Suggest_ANZSCO),
        Arrange_Employement_Germany: sanitizeCrmString(contact.Arrange_Employement_Germany),
        Joint_Application_for_Germany: sanitizeCrmString(contact.Joint_Application_for_Germany),
        Provincial_or_territorial_nomination: sanitizeBoolean(
          contact.Provincial_or_territorial_nomination,
        ),
        Partner_skills_Aus: sanitizeCrmString(contact.Partner_skills_Aus),
        Spouse_Skill_Assessment: sanitizeCrmString(contact.Spouse_Skill_Assessment),
        Spouse_s_Email: sanitizeEmail(contact.Spouse_s_Email) || null,
        Spouse_s_Phone: sanitizeAndNormalizePhone(contact.Spouse_s_Phone, contact.Country_Code),
        Spouse_Education1: sanitizeCrmString(contact.Spouse_Education1),
      }),
      visaApplications: this.buildVisaApplications(linkedVisaApps, spouseAssessmentsMap),
    });
  }
}
