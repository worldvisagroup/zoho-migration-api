# Enquiries API — Technical Extraction & Field Mapping Specification

- **Endpoint:** `GET /api/v1/enquiries`
- **Controller:** [`EnquiriesController`](file:///e:/world-visa/zoho-migration-api/src/modules/enquiries/controllers/enquiries.controller.ts)
- **Service:** [`EnquiriesService`](file:///e:/world-visa/zoho-migration-api/src/modules/enquiries/services/enquiries.service.ts)
- **Repository:** [`EnquiriesRepository`](file:///e:/world-visa/zoho-migration-api/src/modules/enquiries/repositories/enquiries.repository.ts)
- **Authentication:** `x-api-key: <API_KEY>` (Required header, 401 Unauthorized if missing/invalid)
- **Primary Collections:** `migrated_leads` (when `type=leads`) or `migrated_contacts` (when `type=contacts`)
- **Related Collections:** `migrated_users`, `migrated_visa_applications`, `migrated_spouse_skill_assessments`, `unified_entries`
- **Status:** Complete & Production Ready

---

## 1. API Overview

### Purpose

The Enquiries API extracts unified sales and immigration prospect records from either Zoho CRM Leads (`migrated_leads`) or Zoho CRM Contacts (`migrated_contacts`), selected via the required `type` parameter. It exposes normalized top-level core/audit fields (`externalId`, `externalType`, `firstName`, `lastName`, `email`, `phone`, `ownerEmail`, `zohoService`, `zohoCountry`, `createdAt`, `updatedAt`, `createdById`, `createdByEmail`, `modifiedAt`, `modifiedById`), nests all mapped education, CRM profile/assessment, and campaign attribution fields inside `zohoFields`, and—for Contacts—attaches top-level `visaApplications` (linked strictly via `_zoho_contact_id`) with normalized `spouseSkillAssessments`.

### Supported Query Parameters

| Parameter      | Type     | Required | Default     | Validation Rules                                | Description                                                                                              |
| :------------- | :------- | :------- | :---------- | :---------------------------------------------- | :------------------------------------------------------------------------------------------------------- |
| `type`         | `enum`   | **Yes**  | `undefined` | `@IsNotEmpty()`, `@IsIn(['leads', 'contacts'])` | Target CRM collection to extract (`'leads'` for `migrated_leads`, `'contacts'` for `migrated_contacts`). |
| `page`         | `number` | No       | `1`         | `@IsInt()`, `@Min(1)`                           | 1-indexed pagination page number.                                                                        |
| `limit`        | `number` | No       | `200`       | `@IsInt()`, `@Min(1)`, `@Max(1000)`             | Records per page (capped at 1,000).                                                                      |
| `from`         | `string` | No       | `undefined` | `@IsISO8601()`                                  | Inclusive start filter on Zoho `Created_Time`.                                                           |
| `to`           | `string` | No       | `undefined` | `@IsISO8601()`                                  | Inclusive end filter on Zoho `Created_Time`.                                                             |
| `updatedSince` | `string` | No       | `undefined` | `@IsISO8601({ strict: true })`                  | Incremental sync filter on Zoho `Modified_Time` (`>=`). Mutually exclusive with `from`/`to`.             |

- **Collision Prevention Strategy:** `updatedSince` is strictly mutually exclusive with `from` and `to`. Specifying both returns `400 Bad Request`.
- **Sorting Guarantee:** Ascending order: `{ Created_Time: 1, _id: 1 }` (oldest to newest) by default, or `{ Modified_Time: 1, _id: 1 }` when `updatedSince` is supplied.
- **Pagination Envelope:** Returns `{ data, total, page, pageSize, hasMore }` where `hasMore = page * pageSize < total`.
- **Response Wrapper:** Decorated with `@BypassTransform()` to return the migration response envelope directly.

---

## 2. Zoho Field Mapping

Direct mapping from MongoDB `migrated_leads` / `migrated_contacts` and related collections to [`EnquiryItemDto`](file:///e:/world-visa/zoho-migration-api/src/modules/enquiries/dto/enquiry-response.dto.ts):

### A. Core & Education Fields (Leads & Contacts)

| Target Field         | Target Type                 | Zoho / DB Source Field                                        | Transformation Summary                                                                          |
| :------------------- | :-------------------------- | :------------------------------------------------------------ | :---------------------------------------------------------------------------------------------- |
| `externalId`         | `string`                    | `zoho_id`                                                     | Direct 1:1 copy of Zoho Lead or Contact unique identifier.                                      |
| `externalType`       | `'Leads' \| 'Contacts'`     | `query.type`                                                  | `'Leads'` when `type=leads`, `'Contacts'` when `type=contacts`.                                 |
| `firstName`          | `string`                    | `First_Name`, `Full_Name`                                     | Title-cased extracted first name via `extractNames` (`""` for mononyms or missing).             |
| `lastName`           | `string`                    | `Last_Name`, `Full_Name`                                      | Title-cased extracted last name via `extractNames` (mononyms map here; `""` if missing).        |
| `email`              | `string \| null`            | `Email`, `Secondary_Email`, linked Visa App `Email` / `Secondary_Email` | Normalized lowercase email with linked Visa Application fallback, or `null`.       |
| `phone`              | `string \| null`            | `Phone`, `Mobile`, `Country_Code`, linked Visa App `Phone`    | E.164 international phone number with linked Visa Application fallback, or `null`.              |
| `ownerEmail`         | `string \| null`            | `_zoho_owner_id` / `Owner.id` &rarr; `migrated_users.email`   | Resolved email of assigned Zoho CRM staff owner, or `Owner.email`, or `null`.                   |
| `zohoService`        | `InterestedService \| null` | Multiple fields (see Section 3)                               | Normalized to one of 29 snake_case enums via prioritized cascade, or `null`.                    |
| `zohoCountry`        | `string \| null`            | Multiple fields (see Section 3)                               | Sanitized target country via cascade across CRM, Visa Apps, and `unified_entries`, or `null`.   |
| `createdAt`          | `string` (ISO 8601)         | `Created_Time`                                                | UTC ISO 8601 timestamp. Falls back to Unix Epoch if invalid/missing.                            |
| `updatedAt`          | `string` (ISO 8601)         | `Modified_Time`, `Created_Time`                               | UTC ISO 8601 timestamp. Falls back to `Created_Time`, then Unix Epoch.                          |
| `createdById`        | `string \| null`            | `_zoho_created_by_id`, `Created_By.id`                        | Cleaned Zoho user ID of record creator, or `null`.                                              |
| `createdByEmail`     | `string \| null`            | `_zoho_created_by_id` &rarr; `migrated_users.email`           | Resolved creator email address, or `Created_By.email`, or `null`.                               |
| `modifiedAt`         | `string` (ISO 8601)         | `Modified_Time`, `Created_Time`                               | Identical to `updatedAt`. Normalized UTC ISO 8601 timestamp.                                    |
| `modifiedById`       | `string \| null`            | `_zoho_modified_by_id`, `Modified_By.id`                      | Cleaned Zoho user ID of last modifier, or `null`.                                               |
| `zohoFields.education`        | `string \| null`            | `record.education` &rarr; `unified_entries.highestQualification` | Sanitized education qualification from CRM, falling back to `unified_entries`, or `null`.     |
| `zohoFields.spouse_education` | `string \| null`            | Leads: `spouse_education`; Contacts: `spouse_education` &rarr; `Spouse_Education1` | Sanitized spouse education qualification, or `null`.                        |

### B. Common CRM Fields in `zohoFields` (Leads & Contacts)

All 28 fields are mapped with exact CRM field names and sanitized against Zoho placeholder tokens (`-None-`, `N/A`, `NA`, `-`, `.`, `xxx`):

`Lead_Source`, `Total_work_experience`, `work_experience`, `work_overseas_experience`, `Job_Occupation`, `Canadian_work_experience`, `english_language_ability`, `Language_Australia`, `PTE_Listening`, `PTE_Reading`, `PTE_Writing`, `PTE_Speaking`, `Study_in_regional_Australia1`, `Australian_study_requirement`, `Relative_in_Canada`, `Germany_Language`, `Skill_Assessing_Authority`, `Arrange_Employement_in_Canada`, `Spouse_s_Name`, `Spouse_s_Mobile_Number` (E.164 normalized), `Spouse_s_DOB` (UTC ISO 8601 via `normalizeDob`), `spouse_work_experience`, `Canadian_work_experience_Spouse`, `spouse_english_language_ability`, `IELTS_Listening_score_Spouse`, `IELTS_Reading_score_Spouse`, `IELTS_Writing_score_Spouse`, `IELTS_Speaking_score_Spouse`.

### C. Attribution Fields in `zohoFields` (CRM Primary &rarr; `unified_entries.attribution` Fallback)

| Target Field                         | Scope            | CRM Source                          | `unified_entries.attribution` Fallback | Notes                                                                 |
| :----------------------------------- | :--------------- | :---------------------------------- | :------------------------------------- | :-------------------------------------------------------------------- |
| `GCLID`                              | Leads & Contacts | `GCLID`                             | `gclid`                                | Rejects `'UniqueGCLID'`, `'0'`, and placeholder strings.              |
| `FBCLID`                             | Leads & Contacts | `FBCLID`                            | `fbc`                                  | Rejects `'fbclid'`, `'Error fetching IP'`, and IPv4 addresses.        |
| `UTM_Lead_Source`                    | Leads & Contacts | `UTM_Lead_Source`                   | `utmSource`                            | Rejects unexpanded template tokens (e.g. `'{{campign.id}}'`).         |
| `UTM_Medium`                         | Leads & Contacts | `UTM_Medium`                        | `utmMedium`                            | Sanitized attribution string.                                         |
| `UTM_Campaign_Name`                  | Leads & Contacts | `UTM_Campaign_Name`                 | `utmCampaign`                          | Sanitized attribution string.                                         |
| `UTM_Term`                           | Leads & Contacts | `UTM_Term`                          | `utmTerm`                              | Sanitized attribution string.                                         |
| `UTM_Content`                        | Leads & Contacts | `UTM_Content`                       | `utmContent`                           | Sanitized attribution string.                                         |
| `Campaign_Name`                      | Leads & Contacts | `Campaign_Name`                     | `campaignName`                         | Sanitized attribution string.                                         |
| `Campaigns_Name`                     | Leads & Contacts | `Campaigns_Name`                    | `campaignName`                         | Sanitized attribution string.                                         |
| `Ad_Campaign_Name`                   | Leads & Contacts | `Ad_Campaign_Name`                  | `campaignName`                         | Sanitized attribution string.                                         |
| `AdGroup_Name`                       | Leads & Contacts | `AdGroup_Name`                      | `adGroupName`                          | Sanitized attribution string.                                         |
| `Ad_Set`                             | Leads & Contacts | `Ad_Set`                            | `adGroupName`                          | Sanitized attribution string.                                         |
| `Ad`                                 | Leads & Contacts | `Ad`                                | `adName`                               | Sanitized attribution string.                                         |
| `Keyword`                            | Leads & Contacts | `Keyword`                           | _None_                                 | Sanitized attribution string.                                         |
| `Cost_per_Click`                     | Leads & Contacts | `Cost_per_Click`                    | _None_                                 | Numeric value (preserves `0`).                                        |
| `Cost_per_Conversion`                | Leads & Contacts | `Cost_per_Conversion`               | _None_                                 | Numeric value (preserves `0`).                                        |
| `leadchain0__Social_Lead_ID`         | Leads & Contacts | `leadchain0__Social_Lead_ID`        | `facebookLeadId`                       | Sanitized attribution string.                                         |
| `Ad_ID`                              | **Leads only**   | `Ad_ID`                             | _None_                                 | Sanitized attribution string.                                         |
| `Lead_Form_ID`                       | **Leads only**   | `Lead_Form_ID`                      | _None_                                 | Sanitized attribution string.                                         |
| `Lead_ID`                            | **Leads only**   | `Lead_ID`                           | `facebookLeadId`                       | Sanitized attribution string.                                         |
| `facebookadvertmanager__Facebook_Ad` | **Leads only**   | `facebookadvertmanager__Facebook_Ad` | `adName`                              | Extracts `.name` (or `.id`) when stored as a Zoho lookup object.      |

### D. Contact-Only Fields (`type=contacts`)

26 CRM fields inside `zohoFields` + top-level `visaApplications`:
- `Contact_Status`, `Current_Designation`, `Current_Company_Name`, `Australian_skilled_employment_experience1`, `Outside_Australia_skilled_employment_experience`, `IELTS_Listening`, `IELTS_Reading`, `IELTS_Writing`, `IELTS_Speaking`, `TOEFL_Listening1`, `TOEFL_Reading1`, `TOEFL_Writing1`, `TOEFL_Speaking1`, `Complete_professional_year_in_Australia`, `Nauthi_Points`, `Credentialled_community_language`, `Suggested_ANZSCO`, `Suggest_ANZSCO` (sanitized array/string), `Arrange_Employement_Germany`, `Joint_Application_for_Germany`, `Provincial_or_territorial_nomination`, `Partner_skills_Aus`, `Spouse_Skill_Assessment`, `Spouse_s_Email` (normalized via `sanitizeEmail`), `Spouse_s_Phone` (E.164 normalized), `Spouse_Education1`.
- `visaApplications`: Array of `{ zohoId, spouseSkillAssessments[] }` for every linked Visa Application (`_zoho_contact_id` strictly; never matched by `Email`), where each spouse skill assessment maps `{ zohoId, name, relationship: 'Spouse', email, secondaryEmail, phone }`.

### E. Lead-Only Fields in `zohoFields` (`type=leads`)

22 CRM fields (+ 4 Lead-only attribution fields above):
- `Lead_Status`, `Dead_Lead`, `Reason_For_Nurture`, `Reason_For_Not_Defferred`, `Reason_for_making_future_Lead`, `Designation`, `Company`, `Australian_skilled_employment_experience`, `IELTS_Listening_score`, `IELTS_Reading_score`, `IELTS_Writing_score`, `IELTS_Speaking_score`, `TOEFL_Listening_score`, `TOEFL_Reading_score`, `TOEFL_Writing_score`, `TOEFL_Speaking_score`, `Languages_known` (sanitized array/string), `Visa_Type`, `Arrange_Employement_Germanys`, `Joint_Application_for_Germanys`, `Partner_skills`, `spouse_Job_Profile`.

---

## 3. Field Transformation Logic

### 1. Client Name, Email & Phone Normalization
- **Name Extraction (`extractNames`):** Extracts `firstName` and `lastName` using `record.First_Name` and `record.Last_Name`, falling back to splitting `record.Full_Name` on whitespace (matching `ClientsService`; mononyms map to `lastName` with `firstName: ""`).
- **Email Sanitization & Visa App Fallback:** Cleans `record.Email`, falling back to `record.Secondary_Email`. If still missing, falls back to linked Visa Application `Email` and `Secondary_Email` (ordered newest first). Strips whitespace, converts to lowercase, and requires `@`. Returns `null` if missing or invalid.
- **Phone Sanitization & Visa App Fallback:** Combines `Country_Code` with `Phone` or `Mobile` via `normalizePhoneNumber()` to produce E.164 format. If missing/unparseable on the CRM record, falls back to sanitized linked Visa Application `Phone` (ordered newest first). Returns `null` if missing or unparseable.

### 2. Service Resolution Cascade (`resolveInterestedServiceCascade`)
- **For Leads (`type=leads`):** `Service_Required1` &rarr; latest Visa App `Application_Stage` &rarr; latest Visa App `Selected_Visa_Type` &rarr; `bestUnified.interestedService`.
- **For Contacts (`type=contacts`):** `Service_Finalized` &rarr; `Service_Required` &rarr; latest Visa App `Application_Stage` &rarr; latest Visa App `Selected_Visa_Type` &rarr; `bestUnified.interestedService`.
- Maps against 29 known snake_case enums and `RAW_SERVICE_MAPPING`, discarding `'null'`, `'undefined'`, `'others'`, and `'-none-'`.

### 3. Destination Country Cascading Resolution
- **For Leads (`type=leads`):** `country_addressed` &rarr; `intended_country` (first element if array) &rarr; latest Visa App `Qualified_Country` &rarr; `bestUnified.destinationCountry`.
- **For Contacts (`type=contacts`):** `country_finalised` &rarr; `Country_Qualified_for` &rarr; latest Visa App `Qualified_Country` &rarr; `bestUnified.destinationCountry`.

### 4. Education & Spouse Education Cascade
- **`education`:** `sanitizeCrmString(record.education)` &rarr; `sanitizeCrmString(bestUnified?.highestQualification)` &rarr; `null`.
- **`spouse_education`:**
  - **Leads:** `sanitizeCrmString(record.spouse_education)` &rarr; `null`.
  - **Contacts:** `sanitizeCrmString(record.spouse_education)` &rarr; `sanitizeCrmString(record.Spouse_Education1)` &rarr; `null`.

### 5. Flattened Attribution & Proximity Matching
- **Proximity Matching (`selectBestUnifiedEntry`):** Matches `unified_entries` by normalized `email` or `phone` and selects the entry minimizing `|entryTime - recordCreatedTime|` (using `zohoMetadata.addedTime` or `createdAt`).
- **Primary-First Merge (`buildFlattenedAttribution`):** Evaluates sanitized CRM attribution fields first; if `null` (including after discarding placeholders like `'UniqueGCLID'`, `'fbclid'`, `'{{campign.id}}'`, or IPv4 strings), falls back to the corresponding `bestUnified.attribution` property.

### 6. Visa Applications & Spouse Skill Assessments (`Contacts` Only)
1. Queries `migrated_visa_applications` strictly by `_zoho_contact_id` (when `type=contacts`) or `_zoho_lead_id` (when `type=leads`), sorted newest first. Email is never used to match visa applications so distinct CRM records sharing an email cannot leak visa applications across records.
2. Batch-queries `migrated_spouse_skill_assessments` by `_zoho_visa_application_id` for all linked visa applications on the page.
3. **Spouse Email Deduplication (`resolveSpouseEmails`):** Normalizes `Email` and `Secondary_Email` via `sanitizeEmail()`. If both exist and match, outputs `email` only and sets `secondaryEmail: null`. If both exist and differ, outputs both. If only one exists, outputs that field and sets the other to `null`.
4. **Spouse Phone Normalization (`sanitizeAndNormalizePhone`):** Rejects placeholder/all-zero strings before formatting to E.164 via `normalizePhoneNumber()`.

---

## 4. Zoho Enums & Values

### Enquiry Extraction Types (`QueryEnquiriesDto.type`)

| Enum Value   | `externalType` | Primary Target Collection | Description                                                       |
| :----------- | :------------- | :------------------------ | :---------------------------------------------------------------- |
| `'leads'`    | `'Leads'`      | `migrated_leads`          | Prospective visa leads prior to qualification/conversion.         |
| `'contacts'` | `'Contacts'`   | `migrated_contacts`       | Qualified clients, consultation prospects, and active applicants. |

### Standardized Interested Services (`InterestedService` — 29 Enums)

`permanent_residency`, `work_permit`, `visit_visa`, `job_seeker_visa`, `germany_opportunity_card`, `national_innovation_visa`, `business_visitor_visa`, `australia_partner_visa`, `dependent_spouse`, `student_visa`, `australian_student_visa`, `australia_parent_visa`, `parent_visa_australia_sc804`, `parent_visa_rrv`, `australia_child_visa`, `australia_rrv`, `australia_work_holiday_visa`, `australia_pr_stage_2`, `intra_office`, `partner_of_student_work_visa`, `sc_403_visa_application`, `skill_assessment`, `temporary_dependent_visa`, `uk_global_talent_visa`, `university_admission`, `college_admission`, `super_visa`, `germany_family_reunion_visa`, `investor_migration`.

---

## 5. Fallback Strategy & Sanitization Rules

| Field / Group                                     | Condition                                              | Resolution / Fallback                                             |
| :------------------------------------------------ | :----------------------------------------------------- | :---------------------------------------------------------------- |
| `firstName` / `lastName`                          | Missing or single-token `Full_Name`                    | `extractNames()` &rarr; mononyms map to `lastName`, `""` fallback |
| `email` / `phone`                                 | Missing, invalid, or unparseable on CRM record         | Falls back to linked Visa Application `Email` / `Secondary_Email` / `Phone` &rarr; `null` |
| `ownerEmail` / `createdByEmail`                   | User ID missing or not in `migrated_users`             | Falls back to embedded `Owner.email` / `Created_By.email` &rarr; `null` |
| `zohoService` / `zohoCountry`                     | Missing or invalid on CRM record                       | Cascade to latest Visa App &rarr; `unified_entries` &rarr; `null` |
| `education`                                       | Missing or sentinel (`-None-`, `N/A`)                  | `unified_entries.highestQualification` &rarr; `null`              |
| `spouse_education`                                | Missing or sentinel on Contacts                        | `spouse_education` &rarr; `Spouse_Education1` &rarr; `null`       |
| `Spouse_s_Name` / `Job_Occupation` / `spouse_Job_Profile` | Placeholders (`XXX`, `NA`, `-`, `.`, `0`)      | `null`                                                            |
| `Spouse_s_Mobile_Number` / `Spouse_s_Phone` / SSA `phone` | Placeholders (`xxxxxx`, `000000000`, `NA`, Zoho IDs) | `null`                                                            |
| `Spouse_s_DOB`                                    | Missing or unparseable                                 | `normalizeDob()` &rarr; `null`                                    |
| `GCLID` / `FBCLID` / `UTM_*` / `Campaign_*`       | `'UniqueGCLID'`, `'fbclid'`, `'{{...}}'`, IPv4, `0`    | Falls back to matched `unified_entries.attribution` &rarr; `null` |
| Numeric / Boolean fields                          | `0` or `false` values                                  | Preserved via `typeof` / `?? null` checks; `null` if missing      |
| Non-applicable type fields                        | Lead fields on Contacts; Contact fields on Leads       | Omitted from serialized JSON response                             |

---

## 6. Key Edge Cases

1. **Strict Type Bifurcation (`externalType`):** Lead-only fields (`Lead_Status`, `Designation`, `Ad_ID`, `facebookadvertmanager__Facebook_Ad`, etc.) are omitted when `type=contacts`, while Contact-only fields (`Contact_Status`, `Current_Designation`, `Spouse_s_Email`, `visaApplications`, etc.) are omitted when `type=leads`.
2. **`facebookadvertmanager__Facebook_Ad` Lookup Object Handling:** Stored in MongoDB as `{ name: string }` objects rather than plain strings; `extractFacebookAdName()` extracts `.name` (or `.id`) before falling back to `unified_entries.attribution.adName`.
3. **Dirty CRM Placeholder Filtering:** Live CRM data contains placeholder tokens such as `XXX`, `xxxxxx`, `000000000`, `UniqueGCLID`, `fbclid`, `Error fetching IP`, IP addresses in `FBCLID`, and unexpanded `{{campign.id}}` template variables. Dedicated sanitizers strip these prior to fallback evaluation.
4. **Spouse Skill Assessment Email Deduplication:** Normalizes both `Email` and `Secondary_Email`, collapsing duplicates into `email` with `secondaryEmail: null`, while preserving distinct emails.
5. **Strict ID-Based Visa Application Linking & Contact Fallback:** `MigratedVisaApplication` records are matched exclusively via `_zoho_contact_id` (or `_zoho_lead_id` for leads), never by `Email`. When an enquiry record has missing `email` or `phone`, linked visa application `Email`, `Secondary_Email`, and `Phone` fields supply the fallback values.

---

## 7. Response Reference

### TypeScript Interfaces

```typescript
export type EnquiryType = 'leads' | 'contacts';
export type EnquiryExternalType = 'Leads' | 'Contacts';

export interface SpouseSkillAssessmentDto {
  zohoId: string;
  name: string | null;
  relationship: 'Spouse';
  email: string | null;
  secondaryEmail: string | null;
  phone: string | null;
}

export interface EnquiryVisaApplicationDto {
  zohoId: string;
  spouseSkillAssessments: SpouseSkillAssessmentDto[];
}

export interface EnquiryZohoFieldsDto {
  education: string | null;
  spouse_education: string | null;

  // Common CRM & Attribution Fields
  Lead_Source: string | null;
  Total_work_experience: number | null;
  work_experience: number | null;
  work_overseas_experience: number | null;
  Job_Occupation: string | null;
  Canadian_work_experience: number | null;
  english_language_ability: string | null;
  Language_Australia: string | null;
  PTE_Listening: string | null;
  PTE_Reading: string | null;
  PTE_Writing: string | null;
  PTE_Speaking: string | null;
  Study_in_regional_Australia1: string | null;
  Australian_study_requirement: boolean | null;
  Relative_in_Canada: boolean | null;
  Germany_Language: string | null;
  Skill_Assessing_Authority: string | null;
  Arrange_Employement_in_Canada: string | null;
  Spouse_s_Name: string | null;
  Spouse_s_Mobile_Number: string | null;
  Spouse_s_DOB: string | null;
  spouse_work_experience: number | null;
  Canadian_work_experience_Spouse: number | null;
  spouse_english_language_ability: string | null;
  IELTS_Listening_score_Spouse: number | null;
  IELTS_Reading_score_Spouse: number | null;
  IELTS_Writing_score_Spouse: number | null;
  IELTS_Speaking_score_Spouse: number | null;
  GCLID: string | null;
  FBCLID: string | null;
  UTM_Lead_Source: string | null;
  UTM_Medium: string | null;
  UTM_Campaign_Name: string | null;
  UTM_Term: string | null;
  UTM_Content: string | null;
  Campaign_Name: string | null;
  Campaigns_Name: string | null;
  Ad_Campaign_Name: string | null;
  AdGroup_Name: string | null;
  Ad_Set: string | null;
  Ad: string | null;
  Keyword: string | null;
  Cost_per_Click: number | null;
  Cost_per_Conversion: number | null;
  leadchain0__Social_Lead_ID: string | null;

  // Contact-only fields (present when externalType === 'Contacts')
  Contact_Status?: string | null;
  Current_Designation?: string | null;
  Current_Company_Name?: string | null;
  Australian_skilled_employment_experience1?: number | null;
  Outside_Australia_skilled_employment_experience?: number | null;
  IELTS_Listening?: number | null;
  IELTS_Reading?: number | null;
  IELTS_Writing?: number | null;
  IELTS_Speaking?: number | null;
  TOEFL_Listening1?: number | null;
  TOEFL_Reading1?: number | null;
  TOEFL_Writing1?: number | null;
  TOEFL_Speaking1?: number | null;
  Complete_professional_year_in_Australia?: boolean | null;
  Nauthi_Points?: boolean | null;
  Credentialled_community_language?: boolean | null;
  Suggested_ANZSCO?: string | null;
  Suggest_ANZSCO?: string[] | string | null;
  Arrange_Employement_Germany?: string | null;
  Joint_Application_for_Germany?: string | null;
  Provincial_or_territorial_nomination?: boolean | null;
  Partner_skills_Aus?: string | null;
  Spouse_Skill_Assessment?: string | null;
  Spouse_s_Email?: string | null;
  Spouse_s_Phone?: string | null;
  Spouse_Education1?: string | null;

  // Lead-only fields (present when externalType === 'Leads')
  Lead_Status?: string | null;
  Dead_Lead?: string | null;
  Reason_For_Nurture?: string | null;
  Reason_For_Not_Defferred?: string | null;
  Reason_for_making_future_Lead?: string | null;
  Designation?: string | null;
  Company?: string | null;
  Australian_skilled_employment_experience?: number | null;
  IELTS_Listening_score?: number | null;
  IELTS_Reading_score?: number | null;
  IELTS_Writing_score?: number | null;
  IELTS_Speaking_score?: number | null;
  TOEFL_Listening_score?: number | null;
  TOEFL_Reading_score?: number | null;
  TOEFL_Writing_score?: number | null;
  TOEFL_Speaking_score?: number | null;
  Languages_known?: string[] | string | null;
  Visa_Type?: string | null;
  Arrange_Employement_Germanys?: string | null;
  Joint_Application_for_Germanys?: string | null;
  Partner_skills?: string | null;
  spouse_Job_Profile?: string | null;
  Ad_ID?: string | null;
  Lead_Form_ID?: string | null;
  Lead_ID?: string | null;
  facebookadvertmanager__Facebook_Ad?: string | null;
}

export interface EnquiryItemDto {
  externalId: string;
  externalType: EnquiryExternalType;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  ownerEmail: string | null;
  zohoService: InterestedService | null;
  zohoCountry: string | null;
  createdAt: string;
  updatedAt: string;
  createdById: string | null;
  createdByEmail: string | null;
  modifiedAt: string;
  modifiedById: string | null;
  zohoFields: EnquiryZohoFieldsDto;
  visaApplications?: EnquiryVisaApplicationDto[]; // Contacts only
}
```

### Example JSON Response (`type=contacts`)

```json
{
  "data": [
    {
      "externalId": "164193000000192070",
      "externalType": "Contacts",
      "firstName": "Priya",
      "lastName": "Sharma",
      "email": "priya.sharma@example.com",
      "phone": "+919876543210",
      "ownerEmail": "asha@worldvisa.in",
      "zohoService": "permanent_residency",
      "zohoCountry": "Australia",
      "createdAt": "2024-03-01T09:00:00.000Z",
      "updatedAt": "2024-03-05T14:30:00.000Z",
      "createdById": "164193000000028001",
      "createdByEmail": "asha@worldvisa.in",
      "modifiedAt": "2024-03-05T14:30:00.000Z",
      "modifiedById": "164193000000028001",
      "zohoFields": {
        "education": "Masters Degree",
        "spouse_education": "Bachelor Degree",
        "Lead_Source": "Facebook Ads",
        "Total_work_experience": 8,
        "work_experience": 8,
        "work_overseas_experience": 3,
        "Job_Occupation": "Software Engineer",
        "Canadian_work_experience": 0,
        "english_language_ability": "Expert",
        "Language_Australia": "Superior",
        "PTE_Listening": "79",
        "PTE_Reading": "79",
        "PTE_Writing": "79",
        "PTE_Speaking": "79",
        "Study_in_regional_Australia1": null,
        "Australian_study_requirement": false,
        "Relative_in_Canada": false,
        "Germany_Language": null,
        "Skill_Assessing_Authority": "Australian Computer Society (ACS)",
        "Arrange_Employement_in_Canada": "No",
        "Spouse_s_Name": "Rahul Sharma",
        "Spouse_s_Mobile_Number": "+919876543211",
        "Spouse_s_DOB": "1992-05-10T00:00:00.000Z",
        "spouse_work_experience": 5,
        "Canadian_work_experience_Spouse": 0,
        "spouse_english_language_ability": "Proficient",
        "IELTS_Listening_score_Spouse": 8,
        "IELTS_Reading_score_Spouse": 7,
        "IELTS_Writing_score_Spouse": 7,
        "IELTS_Speaking_score_Spouse": 7,
        "GCLID": null,
        "FBCLID": "fb.1.1710000000.IwAR2...",
        "UTM_Lead_Source": "facebook",
        "UTM_Medium": "paid_social",
        "UTM_Campaign_Name": "au_pr_oct_2024",
        "UTM_Term": null,
        "UTM_Content": "carousel_v1",
        "Campaign_Name": "Australia PR Oct 2024",
        "Campaigns_Name": "Australia PR Oct 2024",
        "Ad_Campaign_Name": "Australia PR Oct 2024",
        "AdGroup_Name": "Engineers & IT Professionals",
        "Ad_Set": "Engineers & IT Professionals",
        "Ad": "Carousel Ad - Skilled Migration",
        "Keyword": null,
        "Cost_per_Click": 0,
        "Cost_per_Conversion": 0,
        "leadchain0__Social_Lead_ID": "104928374619283",
        "Contact_Status": "Registered",
        "Current_Designation": "Senior Software Engineer",
        "Current_Company_Name": "Accenture",
        "Australian_skilled_employment_experience1": 0,
        "Outside_Australia_skilled_employment_experience": 8,
        "IELTS_Listening": 8,
        "IELTS_Reading": 7,
        "IELTS_Writing": 7,
        "IELTS_Speaking": 7,
        "TOEFL_Listening1": null,
        "TOEFL_Reading1": null,
        "TOEFL_Writing1": null,
        "TOEFL_Speaking1": null,
        "Complete_professional_year_in_Australia": false,
        "Nauthi_Points": false,
        "Credentialled_community_language": false,
        "Suggested_ANZSCO": "Software Engineer",
        "Suggest_ANZSCO": ["Software Engineer"],
        "Arrange_Employement_Germany": "No",
        "Joint_Application_for_Germany": "No",
        "Provincial_or_territorial_nomination": false,
        "Partner_skills_Aus": "Skill Assessable + Language Test",
        "Spouse_Skill_Assessment": "Yes",
        "Spouse_s_Email": "rahul.sharma@example.com",
        "Spouse_s_Phone": "+919876543211",
        "Spouse_Education1": "Bachelor Degree"
      },
      "visaApplications": [
        {
          "zohoId": "1000000000000000101",
          "spouseSkillAssessments": [
            {
              "zohoId": "1000000000000000501",
              "name": "Rahul Sharma",
              "relationship": "Spouse",
              "email": "rahul.sharma@example.com",
              "secondaryEmail": null,
              "phone": "+919876543211"
            }
          ]
        }
      ]
    }
  ],
  "total": 8177,
  "page": 1,
  "pageSize": 200,
  "hasMore": true
}
```
