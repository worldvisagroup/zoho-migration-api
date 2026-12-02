import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { InterestedService } from '../utils/enquiry-service.util.js';
import type { EnquirySource } from '../utils/enquiry-source.util.js';

export type EnquiryExternalType = 'Leads' | 'Contacts';

export class EnquiryClientDto {
  @ApiProperty({
    description: 'Client normalized email address, or null if missing/unparseable',
    example: 'jane@example.com',
    type: String,
    nullable: true,
  })
  email: string | null;

  @ApiProperty({
    description: 'Client normalized international phone number, or null if missing/unparseable',
    example: '+919876543210',
    type: String,
    nullable: true,
  })
  phone: string | null;

  constructor(data: { email: string | null; phone: string | null }) {
    this.email = data.email;
    this.phone = data.phone;
  }
}

export class SpouseSkillAssessmentDto {
  @ApiProperty({
    description: 'Original Zoho ID of the spouse skill assessment',
    example: '1000000000000000501',
  })
  zohoId: string;

  @ApiProperty({
    description: 'Spouse name',
    nullable: true,
    type: String,
    example: 'Sample Spouse',
  })
  name: string | null;

  @ApiProperty({
    description: 'Relationship to main applicant',
    example: 'Spouse',
    default: 'Spouse',
  })
  relationship: 'Spouse';

  @ApiProperty({
    description: 'Normalized primary email',
    nullable: true,
    type: String,
    example: 'spouse@example.com',
  })
  email: string | null;

  @ApiProperty({
    description: 'Normalized secondary email (null if missing or identical to email)',
    nullable: true,
    type: String,
    example: null,
  })
  secondaryEmail: string | null;

  @ApiProperty({
    description: 'Normalized E.164 phone number',
    nullable: true,
    type: String,
    example: '+919876543210',
  })
  phone: string | null;

  constructor(data: {
    zohoId: string;
    name: string | null;
    relationship?: 'Spouse';
    email: string | null;
    secondaryEmail: string | null;
    phone: string | null;
  }) {
    this.zohoId = data.zohoId;
    this.name = data.name;
    this.relationship = data.relationship ?? 'Spouse';
    this.email = data.email;
    this.secondaryEmail = data.secondaryEmail;
    this.phone = data.phone;
  }
}

export class EnquiryVisaApplicationDto {
  @ApiProperty({
    description: 'Original Zoho ID of the visa application',
    example: '1000000000000000101',
  })
  zohoId: string;

  @ApiProperty({
    description: 'Connected spouse skill assessments',
    type: [SpouseSkillAssessmentDto],
  })
  spouseSkillAssessments: SpouseSkillAssessmentDto[];

  constructor(data: { zohoId: string; spouseSkillAssessments: SpouseSkillAssessmentDto[] }) {
    this.zohoId = data.zohoId;
    this.spouseSkillAssessments = data.spouseSkillAssessments;
  }
}

export class EnquiryZohoFieldsDto {
  // Education & Spouse Education
  @ApiProperty({
    description:
      'Highest education qualification from CRM education field, falling back to unified_entries.highestQualification',
    nullable: true,
    type: String,
    example: 'Masters Degree',
  })
  education: string | null;

  @ApiProperty({
    description:
      'Spouse highest education qualification (Contacts: spouse_education -> Spouse_Education1; Leads: spouse_education)',
    nullable: true,
    type: String,
    example: 'Bachelor Degree',
  })
  spouse_education: string | null;

  // Common CRM Fields (Leads & Contacts)
  @ApiProperty({ description: 'Raw Zoho Lead_Source value', nullable: true, type: String, example: 'Facebook Ads' })
  Lead_Source: string | null;

  @ApiProperty({ description: 'Total work experience in years', nullable: true, type: Number, example: 8 })
  Total_work_experience: number | null;

  @ApiProperty({ description: 'Work experience in years', nullable: true, type: Number, example: 5 })
  work_experience: number | null;

  @ApiProperty({ description: 'Overseas work experience in years', nullable: true, type: Number, example: 3 })
  work_overseas_experience: number | null;

  @ApiProperty({ description: 'Job occupation / role', nullable: true, type: String, example: 'Software Engineer' })
  Job_Occupation: string | null;

  @ApiProperty({ description: 'Canadian work experience in years', nullable: true, type: Number, example: 0 })
  Canadian_work_experience: number | null;

  @ApiProperty({ description: 'English language ability level', nullable: true, type: String, example: 'Proficient' })
  english_language_ability: string | null;

  @ApiProperty({ description: 'Language proficiency level (Australia)', nullable: true, type: String, example: 'Superior' })
  Language_Australia: string | null;

  @ApiProperty({ description: 'PTE Listening score', nullable: true, type: String, example: '79' })
  PTE_Listening: string | null;

  @ApiProperty({ description: 'PTE Reading score', nullable: true, type: String, example: '79' })
  PTE_Reading: string | null;

  @ApiProperty({ description: 'PTE Writing score', nullable: true, type: String, example: '79' })
  PTE_Writing: string | null;

  @ApiProperty({ description: 'PTE Speaking score', nullable: true, type: String, example: '79' })
  PTE_Speaking: string | null;

  @ApiProperty({ description: 'Study in regional Australia selection', nullable: true, type: String, example: 'Australian Study' })
  Study_in_regional_Australia1: string | null;

  @ApiProperty({ description: 'Whether Australian study requirement is met', nullable: true, type: Boolean, example: false })
  Australian_study_requirement: boolean | null;

  @ApiProperty({ description: 'Whether applicant has a relative in Canada', nullable: true, type: Boolean, example: false })
  Relative_in_Canada: boolean | null;

  @ApiProperty({ description: 'German language proficiency level', nullable: true, type: String, example: 'A1' })
  Germany_Language: string | null;

  @ApiProperty({ description: 'Skill assessing authority name', nullable: true, type: String, example: 'Australian Computer Society (ACS)' })
  Skill_Assessing_Authority: string | null;

  @ApiProperty({ description: 'Arranged employment in Canada flag', nullable: true, type: String, example: 'No' })
  Arrange_Employement_in_Canada: string | null;

  @ApiProperty({ description: 'Spouse name (sanitized against placeholder tokens)', nullable: true, type: String, example: 'Jane Doe' })
  Spouse_s_Name: string | null;

  @ApiProperty({ description: 'Spouse normalized E.164 mobile number', nullable: true, type: String, example: '+919876543210' })
  Spouse_s_Mobile_Number: string | null;

  @ApiProperty({ description: 'Spouse date of birth in UTC ISO 8601 format', nullable: true, type: String, example: '1992-05-10T00:00:00.000Z' })
  Spouse_s_DOB: string | null;

  @ApiProperty({ description: 'Spouse work experience in years', nullable: true, type: Number, example: 4 })
  spouse_work_experience: number | null;

  @ApiProperty({ description: 'Spouse Canadian work experience in years', nullable: true, type: Number, example: 0 })
  Canadian_work_experience_Spouse: number | null;

  @ApiProperty({ description: 'Spouse English language ability', nullable: true, type: String, example: 'Proficient' })
  spouse_english_language_ability: string | null;

  @ApiProperty({ description: 'Spouse IELTS Listening score', nullable: true, type: Number, example: 8 })
  IELTS_Listening_score_Spouse: number | null;

  @ApiProperty({ description: 'Spouse IELTS Reading score', nullable: true, type: Number, example: 7 })
  IELTS_Reading_score_Spouse: number | null;

  @ApiProperty({ description: 'Spouse IELTS Writing score', nullable: true, type: Number, example: 7 })
  IELTS_Writing_score_Spouse: number | null;

  @ApiProperty({ description: 'Spouse IELTS Speaking score', nullable: true, type: Number, example: 7 })
  IELTS_Speaking_score_Spouse: number | null;

  // Flattened Common Attribution Fields (Leads & Contacts)
  @ApiProperty({ description: 'Google Click ID (CRM GCLID -> unified_entries.attribution.gclid)', nullable: true, type: String, example: null })
  GCLID: string | null;

  @ApiProperty({ description: 'Facebook Click ID (CRM FBCLID -> unified_entries.attribution.fbc)', nullable: true, type: String, example: null })
  FBCLID: string | null;

  @ApiProperty({ description: 'UTM Lead Source (CRM UTM_Lead_Source -> unified_entries.attribution.utmSource)', nullable: true, type: String, example: 'facebook' })
  UTM_Lead_Source: string | null;

  @ApiProperty({ description: 'UTM Medium (CRM UTM_Medium -> unified_entries.attribution.utmMedium)', nullable: true, type: String, example: 'cpc' })
  UTM_Medium: string | null;

  @ApiProperty({ description: 'UTM Campaign Name (CRM UTM_Campaign_Name -> unified_entries.attribution.utmCampaign)', nullable: true, type: String, example: 'au-pr-oct' })
  UTM_Campaign_Name: string | null;

  @ApiProperty({ description: 'UTM Term (CRM UTM_Term -> unified_entries.attribution.utmTerm)', nullable: true, type: String, example: null })
  UTM_Term: string | null;

  @ApiProperty({ description: 'UTM Content (CRM UTM_Content -> unified_entries.attribution.utmContent)', nullable: true, type: String, example: null })
  UTM_Content: string | null;

  @ApiProperty({ description: 'Campaign Name (CRM Campaign_Name -> unified_entries.attribution.campaignName)', nullable: true, type: String, example: 'AU PR Oct' })
  Campaign_Name: string | null;

  @ApiProperty({ description: 'Campaigns Name (CRM Campaigns_Name -> unified_entries.attribution.campaignName)', nullable: true, type: String, example: 'AU PR Oct' })
  Campaigns_Name: string | null;

  @ApiProperty({ description: 'Ad Campaign Name (CRM Ad_Campaign_Name -> unified_entries.attribution.campaignName)', nullable: true, type: String, example: 'Australia Immigration' })
  Ad_Campaign_Name: string | null;

  @ApiProperty({ description: 'Ad Group Name (CRM AdGroup_Name -> unified_entries.attribution.adGroupName)', nullable: true, type: String, example: 'Skilled' })
  AdGroup_Name: string | null;

  @ApiProperty({ description: 'Ad Set Name (CRM Ad_Set -> unified_entries.attribution.adGroupName)', nullable: true, type: String, example: 'Skilled' })
  Ad_Set: string | null;

  @ApiProperty({ description: 'Ad Name (CRM Ad -> unified_entries.attribution.adName)', nullable: true, type: String, example: 'Carousel 2' })
  Ad: string | null;

  @ApiProperty({ description: 'Search keyword from CRM', nullable: true, type: String, example: 'australia pr' })
  Keyword: string | null;

  @ApiProperty({ description: 'Cost per click', nullable: true, type: Number, example: 0 })
  Cost_per_Click: number | null;

  @ApiProperty({ description: 'Cost per conversion', nullable: true, type: Number, example: 0 })
  Cost_per_Conversion: number | null;

  @ApiProperty({ description: 'Social Lead ID (CRM leadchain0__Social_Lead_ID -> unified_entries.attribution.facebookLeadId)', nullable: true, type: String, example: null })
  leadchain0__Social_Lead_ID: string | null;

  // Contact-Only Fields
  @ApiPropertyOptional({ description: '[Contacts only] Contact lifecycle status', nullable: true, type: String, example: 'Registered' })
  Contact_Status?: string | null;

  @ApiPropertyOptional({ description: '[Contacts only] Current job designation', nullable: true, type: String, example: 'Software Engineer' })
  Current_Designation?: string | null;

  @ApiPropertyOptional({ description: '[Contacts only] Current employer company name', nullable: true, type: String, example: 'Deloitte' })
  Current_Company_Name?: string | null;

  @ApiPropertyOptional({ description: '[Contacts only] Australian skilled employment experience in years', nullable: true, type: Number, example: 0 })
  Australian_skilled_employment_experience1?: number | null;

  @ApiPropertyOptional({ description: '[Contacts only] Outside Australia skilled employment experience in years', nullable: true, type: Number, example: 5 })
  Outside_Australia_skilled_employment_experience?: number | null;

  @ApiPropertyOptional({ description: '[Contacts only] IELTS Listening score', nullable: true, type: Number, example: 8 })
  IELTS_Listening?: number | null;

  @ApiPropertyOptional({ description: '[Contacts only] IELTS Reading score', nullable: true, type: Number, example: 7 })
  IELTS_Reading?: number | null;

  @ApiPropertyOptional({ description: '[Contacts only] IELTS Writing score', nullable: true, type: Number, example: 7 })
  IELTS_Writing?: number | null;

  @ApiPropertyOptional({ description: '[Contacts only] IELTS Speaking score', nullable: true, type: Number, example: 7 })
  IELTS_Speaking?: number | null;

  @ApiPropertyOptional({ description: '[Contacts only] TOEFL Listening score', nullable: true, type: Number, example: null })
  TOEFL_Listening1?: number | null;

  @ApiPropertyOptional({ description: '[Contacts only] TOEFL Reading score', nullable: true, type: Number, example: null })
  TOEFL_Reading1?: number | null;

  @ApiPropertyOptional({ description: '[Contacts only] TOEFL Writing score', nullable: true, type: Number, example: null })
  TOEFL_Writing1?: number | null;

  @ApiPropertyOptional({ description: '[Contacts only] TOEFL Speaking score', nullable: true, type: Number, example: null })
  TOEFL_Speaking1?: number | null;

  @ApiPropertyOptional({ description: '[Contacts only] Completed professional year in Australia', nullable: true, type: Boolean, example: false })
  Complete_professional_year_in_Australia?: boolean | null;

  @ApiPropertyOptional({ description: '[Contacts only] NAATI points claimed', nullable: true, type: Boolean, example: false })
  Nauthi_Points?: boolean | null;

  @ApiPropertyOptional({ description: '[Contacts only] Credentialled community language claimed', nullable: true, type: Boolean, example: false })
  Credentialled_community_language?: boolean | null;

  @ApiPropertyOptional({ description: '[Contacts only] Suggested ANZSCO occupation text', nullable: true, type: String, example: 'Software Engineer' })
  Suggested_ANZSCO?: string | null;

  @ApiPropertyOptional({
    description: '[Contacts only] Suggested ANZSCO multiselect list',
    nullable: true,
    oneOf: [{ type: 'array', items: { type: 'string' } }, { type: 'string' }],
    example: ['Software Engineer'],
  })
  Suggest_ANZSCO?: string[] | string | null;

  @ApiPropertyOptional({ description: '[Contacts only] Arranged employment in Germany', nullable: true, type: String, example: 'No' })
  Arrange_Employement_Germany?: string | null;

  @ApiPropertyOptional({ description: '[Contacts only] Joint application for Germany', nullable: true, type: String, example: 'No' })
  Joint_Application_for_Germany?: string | null;

  @ApiPropertyOptional({ description: '[Contacts only] Provincial or territorial nomination flag', nullable: true, type: Boolean, example: false })
  Provincial_or_territorial_nomination?: boolean | null;

  @ApiPropertyOptional({ description: '[Contacts only] Partner skills (Australia)', nullable: true, type: String, example: 'Only Language test' })
  Partner_skills_Aus?: string | null;

  @ApiPropertyOptional({ description: '[Contacts only] Spouse skill assessment required flag', nullable: true, type: String, example: 'Yes' })
  Spouse_Skill_Assessment?: string | null;

  @ApiPropertyOptional({ description: '[Contacts only] Normalized spouse email', nullable: true, type: String, example: 'spouse@example.com' })
  Spouse_s_Email?: string | null;

  @ApiPropertyOptional({ description: '[Contacts only] Normalized spouse E.164 phone', nullable: true, type: String, example: '+919876543210' })
  Spouse_s_Phone?: string | null;

  @ApiPropertyOptional({ description: '[Contacts only] Contact Spouse_Education1 picklist', nullable: true, type: String, example: 'Bachelor Degree' })
  Spouse_Education1?: string | null;

  // Lead-Only Fields
  @ApiPropertyOptional({ description: '[Leads only] Lead status', nullable: true, type: String, example: 'Nurture' })
  Lead_Status?: string | null;

  @ApiPropertyOptional({ description: '[Leads only] Dead lead reason', nullable: true, type: String, example: null })
  Dead_Lead?: string | null;

  @ApiPropertyOptional({ description: '[Leads only] Reason for nurture', nullable: true, type: String, example: 'Deffered' })
  Reason_For_Nurture?: string | null;

  @ApiPropertyOptional({ description: '[Leads only] Reason for not deferred', nullable: true, type: String, example: null })
  Reason_For_Not_Defferred?: string | null;

  @ApiPropertyOptional({ description: '[Leads only] Reason for making future lead', nullable: true, type: String, example: null })
  Reason_for_making_future_Lead?: string | null;

  @ApiPropertyOptional({ description: '[Leads only] Lead job designation', nullable: true, type: String, example: 'Software Engineer' })
  Designation?: string | null;

  @ApiPropertyOptional({ description: '[Leads only] Lead company name', nullable: true, type: String, example: 'Acme Corp' })
  Company?: string | null;

  @ApiPropertyOptional({ description: '[Leads only] Australian skilled employment experience in years', nullable: true, type: Number, example: 0 })
  Australian_skilled_employment_experience?: number | null;

  @ApiPropertyOptional({ description: '[Leads only] IELTS Listening score', nullable: true, type: Number, example: 8 })
  IELTS_Listening_score?: number | null;

  @ApiPropertyOptional({ description: '[Leads only] IELTS Reading score', nullable: true, type: Number, example: 7 })
  IELTS_Reading_score?: number | null;

  @ApiPropertyOptional({ description: '[Leads only] IELTS Writing score', nullable: true, type: Number, example: 7 })
  IELTS_Writing_score?: number | null;

  @ApiPropertyOptional({ description: '[Leads only] IELTS Speaking score', nullable: true, type: Number, example: 7 })
  IELTS_Speaking_score?: number | null;

  @ApiPropertyOptional({ description: '[Leads only] TOEFL Listening score', nullable: true, type: Number, example: null })
  TOEFL_Listening_score?: number | null;

  @ApiPropertyOptional({ description: '[Leads only] TOEFL Reading score', nullable: true, type: Number, example: null })
  TOEFL_Reading_score?: number | null;

  @ApiPropertyOptional({ description: '[Leads only] TOEFL Writing score', nullable: true, type: Number, example: null })
  TOEFL_Writing_score?: number | null;

  @ApiPropertyOptional({ description: '[Leads only] TOEFL Speaking score', nullable: true, type: Number, example: null })
  TOEFL_Speaking_score?: number | null;

  @ApiPropertyOptional({
    description: '[Leads only] Languages known multiselect list',
    nullable: true,
    oneOf: [{ type: 'array', items: { type: 'string' } }, { type: 'string' }],
    example: ['English', 'Hindi'],
  })
  Languages_known?: string[] | string | null;

  @ApiPropertyOptional({ description: '[Leads only] Target visa type', nullable: true, type: String, example: 'Express Entry / PNP' })
  Visa_Type?: string | null;

  @ApiPropertyOptional({ description: '[Leads only] Arranged employment in Germany', nullable: true, type: String, example: 'No' })
  Arrange_Employement_Germanys?: string | null;

  @ApiPropertyOptional({ description: '[Leads only] Joint application for Germany', nullable: true, type: String, example: 'No' })
  Joint_Application_for_Germanys?: string | null;

  @ApiPropertyOptional({ description: '[Leads only] Partner skills selection', nullable: true, type: String, example: 'Only Language test' })
  Partner_skills?: string | null;

  @ApiPropertyOptional({ description: '[Leads only] Spouse job profile', nullable: true, type: String, example: 'Software Engineer' })
  spouse_Job_Profile?: string | null;

  // Lead-Only Attribution Fields
  @ApiPropertyOptional({ description: '[Leads only] Meta Ad ID', nullable: true, type: String, example: '6622647932867' })
  Ad_ID?: string | null;

  @ApiPropertyOptional({ description: '[Leads only] Meta Lead Form ID', nullable: true, type: String, example: '439709292127324' })
  Lead_Form_ID?: string | null;

  @ApiPropertyOptional({ description: '[Leads only] Meta Lead ID (CRM Lead_ID -> unified_entries.attribution.facebookLeadId)', nullable: true, type: String, example: '1398753327495923' })
  Lead_ID?: string | null;

  @ApiPropertyOptional({ description: '[Leads only] Facebook Ad name (CRM lookup/string -> unified_entries.attribution.adName)', nullable: true, type: String, example: 'Leslie Testimonial Ad' })
  facebookadvertmanager__Facebook_Ad?: string | null;

  constructor(data: EnquiryZohoFieldsDto) {
    Object.assign(this, data);
    for (const key of Object.keys(this) as (keyof this)[]) {
      if (this[key] === undefined) {
        delete this[key];
      }
    }
  }
}

export class EnquiryItemDto {
  @ApiProperty({ description: 'Original Zoho record ID', example: '164193000000192070' })
  externalId: string;

  @ApiProperty({
    description: 'Source Zoho module type',
    enum: ['Leads', 'Contacts'],
    example: 'Leads',
  })
  externalType: EnquiryExternalType;

  @ApiProperty({ description: 'Client contact details (email and phone)', type: EnquiryClientDto })
  client: EnquiryClientDto;

  @ApiProperty({
    description: 'Email of assigned Zoho owner',
    nullable: true,
    example: 'asha@worldvisa.in',
  })
  ownerEmail: string | null;

  @ApiProperty({
    description: 'Normalized interested service (zohoService)',
    nullable: true,
    example: 'permanent_residency',
    type: String,
  })
  zohoService: InterestedService | null;

  @ApiProperty({
    description: 'Target destination country (zohoCountry)',
    nullable: true,
    example: 'Australia',
    type: String,
  })
  zohoCountry: string | null;

  @ApiProperty({
    description: 'Normalized enquiry source',
    example: 'meta_ads',
    enum: [
      'google_ads',
      'meta_ads',
      'website',
      'blog',
      'pr_assessment',
      'referral',
      'walk_in',
      'ivr',
      'whatsapp',
    ],
  })
  source: EnquirySource;

  @ApiProperty({
    description: 'Original unmodified Zoho Lead_Source string',
    nullable: true,
    example: 'Facebook Ads',
  })
  sourceDetails: string | null;

  @ApiProperty({
    description: 'Creation timestamp in UTC ISO format',
    example: '2024-03-01T09:00:00.000Z',
  })
  createdAt: string;

  @ApiProperty({
    description: 'Update timestamp in UTC ISO format',
    example: '2025-09-12T14:30:00.000Z',
  })
  updatedAt: string;

  @ApiProperty({
    description: 'Zoho Creator User ID',
    nullable: true,
    example: '164193000000028001',
  })
  createdById: string | null;

  @ApiProperty({ description: 'Zoho Creator Email', nullable: true, example: 'asha@worldvisa.in' })
  createdByEmail: string | null;

  @ApiProperty({
    description: 'Modification timestamp in UTC ISO format',
    example: '2025-09-12T14:30:00.000Z',
  })
  modifiedAt: string;

  @ApiProperty({
    description: 'Zoho Modifier User ID',
    nullable: true,
    example: '164193000000028001',
  })
  modifiedById: string | null;

  @ApiProperty({
    description: 'Mapped Zoho CRM profile, education, language, and attribution fields',
    type: EnquiryZohoFieldsDto,
  })
  zohoFields: EnquiryZohoFieldsDto;

  @ApiPropertyOptional({
    description: '[Contacts only] Connected visa applications and spouse skill assessments',
    type: [EnquiryVisaApplicationDto],
  })
  visaApplications?: EnquiryVisaApplicationDto[];

  constructor(data: EnquiryItemDto) {
    Object.assign(this, data);
    for (const key of Object.keys(this) as (keyof this)[]) {
      if (this[key] === undefined) {
        delete this[key];
      }
    }
  }
}

export class EnquiriesResponseDto {
  @ApiProperty({ description: 'Paginated migration enquiries data', type: [EnquiryItemDto] })
  data: EnquiryItemDto[];

  @ApiProperty({ description: 'Total matching records before pagination', example: 1234 })
  total: number;

  @ApiProperty({ description: 'Current page number', example: 1 })
  page: number;

  @ApiProperty({ description: 'Number of records per page', example: 200 })
  pageSize: number;

  @ApiProperty({ description: 'Indicates whether additional pages exist', example: true })
  hasMore: boolean;

  constructor(data: EnquiryItemDto[], total: number, page: number, pageSize: number) {
    this.data = data;
    this.total = total;
    this.page = page;
    this.pageSize = pageSize;
    this.hasMore = page * pageSize < total;
  }
}
