import React from 'react';
import { MethodBadge } from '../../../components/MethodBadge';
import { CodeBlock } from '../../../components/CodeBlock';
import { TableOfContents } from '../../../components/TableOfContents';
import { Inbox, Database, CheckCircle2 } from 'lucide-react';

const tocItems = [
  { id: 'overview', title: '1. API Overview' },
  { id: 'field-mapping', title: '2. Zoho Field Mapping' },
  { id: 'transformation-logic', title: '3. Field Transformation Logic' },
  { id: 'enums-and-values', title: '4. Zoho Enums & Values' },
  { id: 'fallback-strategy', title: '5. Fallback & Sanitization' },
  { id: 'key-notes', title: '6. Key Edge Cases' },
  { id: 'response-reference', title: '7. Response Reference' },
];

export default function EnquiriesApiDocPage() {
  return (
    <div className="flex gap-10">
      <div className="flex-1 min-w-0 space-y-10 pb-20">
        {/* Header */}
        <div className="space-y-4 border-b border-slate-800 pb-6">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-400 border border-sky-500/20">
              <Inbox className="h-3.5 w-3.5" />
              <span>CRM Leads &amp; Inquiries Module</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-400 border border-emerald-500/20">
              <CheckCircle2 className="h-3 w-3" />
              Production Ready
            </span>
          </div>

          <h1 className="text-3xl font-extrabold text-white tracking-tight">Enquiries API</h1>

          <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">
            Technical mapping and extraction reference for migrating immigration enquiries and sales prospects from Zoho CRM Leads (<code className="text-sky-300 font-mono">migrated_leads</code>) and Contacts (<code className="text-sky-300 font-mono">migrated_contacts</code>) with cascading service, country, and education resolution, flattened campaign attribution, type-specific assessment fields, and linked visa applications with spouse skill assessments.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-1.5 font-mono text-xs text-slate-200">
              <MethodBadge method="GET" />
              <span className="font-semibold text-white">/api/v1/enquiries</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Database className="h-3.5 w-3.5 text-slate-400" />
              <span>Primary Collections:</span>
              <code className="text-sky-300 font-mono">migrated_leads</code>
              <span className="text-slate-500">|</span>
              <code className="text-sky-300 font-mono">migrated_contacts</code>
            </div>
            <div className="flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs text-amber-300 font-mono">
              <span>Header: x-api-key</span>
            </div>
          </div>
        </div>

        {/* 1. API OVERVIEW */}
        <section id="overview" className="space-y-4 scroll-mt-24">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-sky-500/10 text-sky-400 font-bold text-xs border border-sky-500/20">
              1
            </span>
            <h2 className="text-xl font-bold text-white tracking-tight">API Overview</h2>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">
            The Enquiries API extracts unified sales and immigration prospect records from either Zoho CRM Leads (<code className="text-sky-300 font-mono">migrated_leads</code>) or Zoho CRM Contacts (<code className="text-sky-300 font-mono">migrated_contacts</code>), selected via the mandatory <code className="text-sky-300 font-mono">type</code> query parameter. It exposes normalized top-level core/audit fields (<code className="text-sky-300 font-mono">externalId</code>, <code className="text-sky-300 font-mono">externalType</code>, <code className="text-sky-300 font-mono">client</code>, <code className="text-sky-300 font-mono">ownerEmail</code>, <code className="text-sky-300 font-mono">interestedService</code>, <code className="text-sky-300 font-mono">destinationCountry</code>, <code className="text-sky-300 font-mono">source</code>, <code className="text-sky-300 font-mono">sourceDetails</code>, <code className="text-sky-300 font-mono">createdAt</code>, <code className="text-sky-300 font-mono">updatedAt</code>, <code className="text-sky-300 font-mono">createdById</code>, <code className="text-sky-300 font-mono">createdByEmail</code>, <code className="text-sky-300 font-mono">modifiedAt</code>, <code className="text-sky-300 font-mono">modifiedById</code>), nests all mapped education, CRM profile/assessment, and campaign attribution fields inside <code className="text-sky-300 font-mono">zohoFields</code>, and—for Contacts—attaches top-level <code className="text-sky-300 font-mono">visaApplications</code> with normalized <code className="text-sky-300 font-mono">spouseSkillAssessments</code>.
          </p>

          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0c1322]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 bg-slate-900/70 font-semibold text-slate-300">
                <tr>
                  <th className="px-4 py-2.5">Query Parameter</th>
                  <th className="px-4 py-2.5">Type</th>
                  <th className="px-4 py-2.5">Requirement</th>
                  <th className="px-4 py-2.5">Default</th>
                  <th className="px-4 py-2.5">Validation Rules</th>
                  <th className="px-4 py-2.5">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-slate-300">
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-sky-300">type</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">enum</td>
                  <td className="px-4 py-2.5">
                    <span className="rounded bg-rose-500/10 px-1.5 py-0.5 text-[10px] text-rose-400 border border-rose-500/20 font-semibold">
                      Required
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-500">—</td>
                  <td className="px-4 py-2.5 font-mono text-amber-300">@IsIn([&apos;leads&apos;, &apos;contacts&apos;])</td>
                  <td className="px-4 py-2.5">Specifies target source collection: <code className="text-slate-200">leads</code> for <code className="text-slate-200">migrated_leads</code> or <code className="text-slate-200">contacts</code> for <code className="text-slate-200">migrated_contacts</code>.</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-sky-300">page</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">number</td>
                  <td className="px-4 py-2.5">
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">Optional</span>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">1</td>
                  <td className="px-4 py-2.5 font-mono text-amber-300">@IsInt(), @Min(1)</td>
                  <td className="px-4 py-2.5">1-indexed page number for pagination.</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-sky-300">limit</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">number</td>
                  <td className="px-4 py-2.5">
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">Optional</span>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">200</td>
                  <td className="px-4 py-2.5 font-mono text-amber-300">@IsInt(), @Min(1), @Max(1000)</td>
                  <td className="px-4 py-2.5">Records per page (capped at 1,000 records).</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-sky-300">from</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">ISO 8601</td>
                  <td className="px-4 py-2.5">
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">Optional</span>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-500">—</td>
                  <td className="px-4 py-2.5 font-mono text-amber-300">@IsISO8601()</td>
                  <td className="px-4 py-2.5">Inclusive filter matching records created at or after timestamp (<code className="text-slate-300">Created_Time &gt;= from</code>).</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-sky-300">to</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">ISO 8601</td>
                  <td className="px-4 py-2.5">
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">Optional</span>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-500">—</td>
                  <td className="px-4 py-2.5 font-mono text-amber-300">@IsISO8601()</td>
                  <td className="px-4 py-2.5">Inclusive filter matching records created at or before timestamp (<code className="text-slate-300">Created_Time &lt;= to</code>).</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-sky-300">updatedSince</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">ISO 8601</td>
                  <td className="px-4 py-2.5">
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">Optional</span>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-500">—</td>
                  <td className="px-4 py-2.5 font-mono text-amber-300">@IsISO8601({'{ strict: true }'})</td>
                  <td className="px-4 py-2.5">Incremental sync filter matching records modified at or after timestamp (<code className="text-slate-300">Modified_Time &gt;= updatedSince</code>). Mutually exclusive with <code className="text-slate-300">from</code>/<code className="text-slate-300">to</code>.</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
            <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Sorting Strategy</div>
              <div className="mt-1 font-mono text-xs text-sky-300">&#123; Created_Time: 1, _id: 1 &#125; / &#123; Modified_Time: 1, _id: 1 &#125;</div>
              <div className="mt-1 text-[11px] text-slate-400">Ascending chronological order by Created_Time (default) or Modified_Time (with updatedSince).</div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Pagination Contract</div>
              <div className="mt-1 font-mono text-xs text-sky-300">hasMore = page * pageSize &lt; total</div>
              <div className="mt-1 text-[11px] text-slate-400">Evaluates dynamically using total collection count under the current date filter.</div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Direct Serialization</div>
              <div className="mt-1 font-mono text-xs text-emerald-400">@BypassTransform()</div>
              <div className="mt-1 text-[11px] text-slate-400">Bypasses global API interceptors to return the migration response envelope directly.</div>
            </div>
          </div>
        </section>

        {/* 2. ZOHO FIELD MAPPING */}
        <section id="field-mapping" className="space-y-4 scroll-mt-24">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-sky-500/10 text-sky-400 font-bold text-xs border border-sky-500/20">
              2
            </span>
            <h2 className="text-xl font-bold text-white tracking-tight">Zoho Field Mapping</h2>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">
            Detailed mapping from MongoDB source collections (<code className="text-sky-300 font-mono">migrated_leads</code> and <code className="text-sky-300 font-mono">migrated_contacts</code>) and related lookups to <code className="text-sky-300 font-mono">EnquiryItemDto</code>:
          </p>

          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0c1322]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 bg-slate-900/70 font-semibold text-slate-300">
                <tr>
                  <th className="px-4 py-2.5">Target Field</th>
                  <th className="px-4 py-2.5">Target Type</th>
                  <th className="px-4 py-2.5">Zoho / DB Source</th>
                  <th className="px-4 py-2.5">Scope</th>
                  <th className="px-4 py-2.5">Transformation Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-slate-300">
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-sky-300">externalId</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">string</td>
                  <td className="px-4 py-2.5 font-mono text-slate-300">zoho_id</td>
                  <td className="px-4 py-2.5">Both</td>
                  <td className="px-4 py-2.5">Direct 1:1 copy of Zoho Lead or Contact primary unique identifier.</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-sky-300">externalType</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">&apos;Leads&apos; | &apos;Contacts&apos;</td>
                  <td className="px-4 py-2.5 font-mono text-slate-300">query.type</td>
                  <td className="px-4 py-2.5">Both</td>
                  <td className="px-4 py-2.5">Derived from query parameter (<code className="text-slate-200">&apos;Leads&apos;</code> or <code className="text-slate-200">&apos;Contacts&apos;</code>).</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-sky-300">client.email / phone</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">EnquiryClientDto</td>
                  <td className="px-4 py-2.5 font-mono text-slate-300">Email, Secondary_Email, Phone, Mobile, Country_Code</td>
                  <td className="px-4 py-2.5">Both</td>
                  <td className="px-4 py-2.5">Normalized lowercase email and E.164 international phone number, or <code className="text-slate-400">null</code>.</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-sky-300">ownerEmail</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">string | null</td>
                  <td className="px-4 py-2.5 font-mono text-slate-300">_zoho_owner_id, Owner.id</td>
                  <td className="px-4 py-2.5">Both</td>
                  <td className="px-4 py-2.5">Resolved via <code className="text-slate-300">migrated_users</code>, or <code className="text-slate-300">Owner.email</code>, or <code className="text-slate-400">null</code>.</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-sky-300">interestedService</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">InterestedService | null</td>
                  <td className="px-4 py-2.5 font-mono text-slate-300">Service_Required1 / Finalized / Visa Apps / Unified</td>
                  <td className="px-4 py-2.5">Both</td>
                  <td className="px-4 py-2.5">Normalized into one of 29 snake_case enums via prioritized cascade, or <code className="text-slate-400">null</code>.</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-sky-300">destinationCountry</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">string | null</td>
                  <td className="px-4 py-2.5 font-mono text-slate-300">country_addressed / finalised / Visa Apps / Unified</td>
                  <td className="px-4 py-2.5">Both</td>
                  <td className="px-4 py-2.5">Sanitized target country via cascade across CRM, Visa Apps, and <code className="text-slate-300">unified_entries</code>.</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-sky-300">source / sourceDetails</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">EnquirySource / string | null</td>
                  <td className="px-4 py-2.5 font-mono text-slate-300">Lead_Source</td>
                  <td className="px-4 py-2.5">Both</td>
                  <td className="px-4 py-2.5">9 normalized channels (default <code className="text-amber-300">&apos;website&apos;</code>) plus sanitized raw <code className="text-slate-300">Lead_Source</code>.</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-sky-300">zohoFields.education</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">string | null</td>
                  <td className="px-4 py-2.5 font-mono text-slate-300">education &rarr; unified_entries.highestQualification</td>
                  <td className="px-4 py-2.5">Both</td>
                  <td className="px-4 py-2.5">Sanitized CRM education qualification with fallback to matched <code className="text-slate-300">unified_entries</code>.</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-sky-300">zohoFields.spouse_education</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">string | null</td>
                  <td className="px-4 py-2.5 font-mono text-slate-300">spouse_education / Spouse_Education1</td>
                  <td className="px-4 py-2.5">Both</td>
                  <td className="px-4 py-2.5">Leads: <code className="text-slate-300">spouse_education</code>; Contacts: <code className="text-slate-300">spouse_education</code> &rarr; <code className="text-slate-300">Spouse_Education1</code>.</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-sky-300">zohoFields (Common CRM, 28)</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">mixed | null</td>
                  <td className="px-4 py-2.5 font-mono text-slate-300">Lead_Source, Total_work_experience, PTE_*, Spouse_s_*</td>
                  <td className="px-4 py-2.5">Both</td>
                  <td className="px-4 py-2.5">Exact CRM field names inside <code className="text-slate-300">zohoFields</code>; normalizes <code className="text-slate-300">Spouse_s_DOB</code> and <code className="text-slate-300">Spouse_s_Mobile_Number</code>.</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-sky-300">zohoFields (Attribution, 17 + 4)</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">string | number | null</td>
                  <td className="px-4 py-2.5 font-mono text-slate-300">GCLID, FBCLID, UTM_*, Campaign_*, Ad_*, Lead_ID, Facebook_Ad</td>
                  <td className="px-4 py-2.5">17 Both / 4 Leads</td>
                  <td className="px-4 py-2.5">Attribution fields inside <code className="text-slate-300">zohoFields</code> with sanitized fallback to matched <code className="text-slate-300">unified_entries.attribution</code>.</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-sky-300">zohoFields (Contact-Only, 26)</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">mixed | null</td>
                  <td className="px-4 py-2.5 font-mono text-slate-300">Contact_Status, Current_*, IELTS_*, TOEFL_*1, Spouse_*</td>
                  <td className="px-4 py-2.5">Contacts</td>
                  <td className="px-4 py-2.5">Emitted inside <code className="text-slate-300">zohoFields</code> when <code className="text-slate-200">type=contacts</code>; normalizes <code className="text-slate-300">Spouse_s_Email</code> and <code className="text-slate-300">Spouse_s_Phone</code>.</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-sky-300">zohoFields (Lead-Only, 22)</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">mixed | null</td>
                  <td className="px-4 py-2.5 font-mono text-slate-300">Lead_Status, Dead_Lead, Reason_*, IELTS_*_score, Visa_Type</td>
                  <td className="px-4 py-2.5">Leads</td>
                  <td className="px-4 py-2.5">Emitted inside <code className="text-slate-300">zohoFields</code> when <code className="text-slate-200">type=leads</code>; includes <code className="text-slate-300">Languages_known</code> and <code className="text-slate-300">spouse_Job_Profile</code>.</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-sky-300">visaApplications</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">EnquiryVisaApplicationDto[]</td>
                  <td className="px-4 py-2.5 font-mono text-slate-300">migrated_visa_applications &rarr; migrated_spouse_skill_assessments</td>
                  <td className="px-4 py-2.5">Contacts</td>
                  <td className="px-4 py-2.5">All linked visa applications (<code className="text-slate-300">zohoId</code>) and nested <code className="text-slate-300">spouseSkillAssessments</code>.</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-sky-300">Audit Timestamps &amp; Users</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">string | null</td>
                  <td className="px-4 py-2.5 font-mono text-slate-300">Created_Time, Modified_Time, Created_By, Modified_By</td>
                  <td className="px-4 py-2.5">Both</td>
                  <td className="px-4 py-2.5">UTC ISO 8601 <code className="text-slate-300">createdAt</code>, <code className="text-slate-300">updatedAt</code>, <code className="text-slate-300">modifiedAt</code> plus creator/modifier IDs &amp; email.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* 3. FIELD TRANSFORMATION LOGIC */}
        <section id="transformation-logic" className="space-y-4 scroll-mt-24">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-sky-500/10 text-sky-400 font-bold text-xs border border-sky-500/20">
              3
            </span>
            <h2 className="text-xl font-bold text-white tracking-tight">Field Transformation Logic</h2>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400"></span>
                1. Client &amp; Spouse Identity Normalization
              </h3>
              <ul className="list-disc list-inside text-xs text-slate-300 space-y-1 pl-1">
                <li><strong className="text-white">Client Email &amp; Phone:</strong> Uses <code className="text-slate-200">normalizeEmail(Email, Secondary_Email)</code> and <code className="text-slate-200">normalizePhoneNumber(Phone, Mobile, Country_Code)</code>.</li>
                <li><strong className="text-white">Spouse Contacts &amp; DOB:</strong> Normalizes <code className="text-slate-200">Spouse_s_DOB</code> via <code className="text-slate-200">normalizeDob()</code>, <code className="text-slate-200">Spouse_s_Email</code> via <code className="text-slate-200">sanitizeEmail()</code>, and <code className="text-slate-200">Spouse_s_Mobile_Number</code> / <code className="text-slate-200">Spouse_s_Phone</code> via <code className="text-slate-200">sanitizeAndNormalizePhone()</code> (rejecting <code className="text-slate-300">000000000</code>, <code className="text-slate-300">xxxxxx</code>, and <code className="text-slate-300">NA</code>).</li>
              </ul>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400"></span>
                2. Service, Country &amp; Education Cascades
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                <div className="rounded-lg border border-slate-800/80 bg-slate-950/60 p-3">
                  <span className="text-[11px] font-semibold text-sky-400 uppercase tracking-wider">Leads Order of Preference</span>
                  <ul className="text-xs text-slate-300 space-y-1 mt-1.5 font-mono">
                    <li><strong>Service:</strong> Service_Required1 &rarr; VisaApp.Application_Stage &rarr; VisaApp.Selected_Visa_Type &rarr; Unified.interestedService</li>
                    <li><strong>Country:</strong> country_addressed &rarr; intended_country[0] &rarr; VisaApp.Qualified_Country &rarr; Unified.destinationCountry</li>
                    <li><strong>Education:</strong> education &rarr; Unified.highestQualification</li>
                    <li><strong>Spouse Edu:</strong> spouse_education &rarr; null</li>
                  </ul>
                </div>
                <div className="rounded-lg border border-slate-800/80 bg-slate-950/60 p-3">
                  <span className="text-[11px] font-semibold text-sky-400 uppercase tracking-wider">Contacts Order of Preference</span>
                  <ul className="text-xs text-slate-300 space-y-1 mt-1.5 font-mono">
                    <li><strong>Service:</strong> Service_Finalized &rarr; Service_Required &rarr; VisaApp.Application_Stage &rarr; VisaApp.Selected_Visa_Type &rarr; Unified.interestedService</li>
                    <li><strong>Country:</strong> country_finalised &rarr; Country_Qualified_for &rarr; VisaApp.Qualified_Country &rarr; Unified.destinationCountry</li>
                    <li><strong>Education:</strong> education &rarr; Unified.highestQualification</li>
                    <li><strong>Spouse Edu:</strong> spouse_education &rarr; Spouse_Education1 &rarr; null</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400"></span>
                3. Flattened Attribution &amp; Campaign Tracking Merge
              </h3>
              <ul className="list-disc list-inside text-xs text-slate-300 space-y-1 pl-1">
                <li><strong className="text-white">Proximity Matching:</strong> Selects the <code className="text-sky-300 font-mono">unified_entries</code> match minimizing <code className="text-sky-300 font-mono">|addedTime - record.Created_Time|</code>.</li>
                <li><strong className="text-white">Flattened Top-Level Mapping:</strong> Evaluates sanitized CRM fields first (<code className="text-slate-300">GCLID</code>, <code className="text-slate-300">FBCLID</code>, <code className="text-slate-300">UTM_*</code>, <code className="text-slate-300">Campaign_Name</code>, <code className="text-slate-300">Campaigns_Name</code>, <code className="text-slate-300">Ad_Campaign_Name</code>, <code className="text-slate-300">AdGroup_Name</code>, <code className="text-slate-300">Ad_Set</code>, <code className="text-slate-300">Ad</code>, <code className="text-slate-300">leadchain0__Social_Lead_ID</code>, and Lead-only <code className="text-slate-300">Lead_ID</code>, <code className="text-slate-300">facebookadvertmanager__Facebook_Ad</code>) before falling back to <code className="text-sky-300 font-mono">bestUnified.attribution</code>.</li>
              </ul>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400"></span>
                4. Visa Applications &amp; Spouse Skill Assessments (Contacts Only)
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                For <code className="text-sky-300 font-mono">type=contacts</code>, all matching <code className="text-slate-200">migrated_visa_applications</code> (by <code className="text-slate-200">_zoho_contact_id</code> or <code className="text-slate-200">Email</code>, deduplicated by <code className="text-slate-200">zoho_id</code>) are returned in <code className="text-sky-300 font-mono">visaApplications</code>, joined with <code className="text-slate-200">migrated_spouse_skill_assessments</code> via <code className="text-slate-200">_zoho_visa_application_id</code>. Both <code className="text-slate-200">Email</code> and <code className="text-slate-200">Secondary_Email</code> are normalized via <code className="text-slate-200">sanitizeEmail()</code> and collapsed when identical; <code className="text-slate-200">Phone</code> is normalized to E.164.
              </p>
            </div>
          </div>
        </section>

        {/* 4. ZOHO ENUMS AND VALUES */}
        <section id="enums-and-values" className="space-y-4 scroll-mt-24">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-sky-500/10 text-sky-400 font-bold text-xs border border-sky-500/20">
              4
            </span>
            <h2 className="text-xl font-bold text-white tracking-tight">Zoho Enums &amp; Values</h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 pt-1 font-mono text-xs">
            <div className="rounded bg-slate-950/80 px-2 py-1.5 border border-slate-800 text-sky-300">google_ads</div>
            <div className="rounded bg-slate-950/80 px-2 py-1.5 border border-slate-800 text-sky-300">meta_ads</div>
            <div className="rounded bg-slate-950/80 px-2 py-1.5 border border-slate-800 text-sky-300">website</div>
            <div className="rounded bg-slate-950/80 px-2 py-1.5 border border-slate-800 text-sky-300">blog</div>
            <div className="rounded bg-slate-950/80 px-2 py-1.5 border border-slate-800 text-sky-300">pr_assessment</div>
            <div className="rounded bg-slate-950/80 px-2 py-1.5 border border-slate-800 text-sky-300">referral</div>
            <div className="rounded bg-slate-950/80 px-2 py-1.5 border border-slate-800 text-sky-300">walk_in</div>
            <div className="rounded bg-slate-950/80 px-2 py-1.5 border border-slate-800 text-sky-300">ivr</div>
            <div className="rounded bg-slate-950/80 px-2 py-1.5 border border-slate-800 text-sky-300">whatsapp</div>
          </div>

          <p className="text-xs text-slate-400">
            Supports 29 standardized <code className="text-sky-300 font-mono">InterestedService</code> enums (<code className="text-slate-300">permanent_residency</code>, <code className="text-slate-300">work_permit</code>, <code className="text-slate-300">visit_visa</code>, <code className="text-slate-300">job_seeker_visa</code>, <code className="text-slate-300">germany_opportunity_card</code>, <code className="text-slate-300">skill_assessment</code>, etc.).
          </p>
        </section>

        {/* 5. FALLBACK STRATEGY */}
        <section id="fallback-strategy" className="space-y-4 scroll-mt-24">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-sky-500/10 text-sky-400 font-bold text-xs border border-sky-500/20">
              5
            </span>
            <h2 className="text-xl font-bold text-white tracking-tight">Fallback &amp; Sanitization</h2>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0c1322]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 bg-slate-900/70 font-semibold text-slate-300">
                <tr>
                  <th className="px-4 py-2.5">Target Field / Group</th>
                  <th className="px-4 py-2.5">Sanitized / Rejected Values</th>
                  <th className="px-4 py-2.5">Fallback / Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-slate-300">
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-sky-300">education</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">-None-, N/A, NA, empty</td>
                  <td className="px-4 py-2.5"><code className="text-slate-300">unified_entries.highestQualification</code> &rarr; <code className="text-slate-400">null</code></td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-sky-300">spouse_education</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">-None-, N/A, NA, empty</td>
                  <td className="px-4 py-2.5">Contacts: <code className="text-slate-300">Spouse_Education1</code> &rarr; <code className="text-slate-400">null</code>; Leads: <code className="text-slate-400">null</code></td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-sky-300">GCLID / FBCLID / UTM_*</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">UniqueGCLID, 0, fbclid, Error fetching IP, IPv4, &#123;&#123;...&#125;&#125;</td>
                  <td className="px-4 py-2.5">Matched <code className="text-slate-300">unified_entries.attribution</code> &rarr; <code className="text-slate-400">null</code></td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-sky-300">Spouse_s_Mobile_Number / Phone</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">xxxxxx, 000000000, NA, -, Zoho IDs</td>
                  <td className="px-4 py-2.5">E.164 phone or <code className="text-slate-400">null</code></td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono font-semibold text-sky-300">Numeric &amp; Boolean Fields</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">NaN / non-number / non-boolean</td>
                  <td className="px-4 py-2.5">Preserves <code className="text-slate-200">0</code> and <code className="text-slate-200">false</code>; otherwise <code className="text-slate-400">null</code></td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* 6. KEY EDGE CASES */}
        <section id="key-notes" className="space-y-4 scroll-mt-24">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-sky-500/10 text-sky-400 font-bold text-xs border border-sky-500/20">
              6
            </span>
            <h2 className="text-xl font-bold text-white tracking-tight">Key Edge Cases</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400"></span>
                Strict Lead vs. Contact Payload Separation
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Non-applicable type fields are stripped prior to serialization: Lead-only fields are omitted on <code className="text-sky-300">Contacts</code>, and Contact-only fields plus <code className="text-sky-300">visaApplications</code> are omitted on <code className="text-sky-300">Leads</code>.
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400"></span>
                Facebook Ad Lookup Object Extraction
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                <code className="text-slate-200">facebookadvertmanager__Facebook_Ad</code> is stored as a Zoho lookup object (<code className="text-slate-200">&#123; name &#125;</code>) on leads; the transformer extracts <code className="text-slate-200">.name</code> (or string value) before falling back to <code className="text-sky-300">unified_entries.attribution.adName</code>.
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400"></span>
                Spouse Email Deduplication
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                In <code className="text-sky-300">spouseSkillAssessments</code>, normalized <code className="text-slate-200">Email</code> and <code className="text-slate-200">Secondary_Email</code> are compared: if identical, only <code className="text-slate-200">email</code> is returned and <code className="text-slate-200">secondaryEmail</code> is <code className="text-slate-400">null</code>.
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400"></span>
                Zero-Record Lookup Short-Circuit
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                When a paginated query yields no records, the service returns immediately with <code className="text-slate-200 font-mono">&#123; data: [], total, page, pageSize, hasMore: false &#125;</code>, bypassing all secondary lookups.
              </p>
            </div>
          </div>
        </section>

        {/* 7. RESPONSE REFERENCE */}
        <section id="response-reference" className="space-y-4 scroll-mt-24">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-sky-500/10 text-sky-400 font-bold text-xs border border-sky-500/20">
              7
            </span>
            <h2 className="text-xl font-bold text-white tracking-tight">Response Reference</h2>
          </div>

          <div className="space-y-6">
            <div>
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">TypeScript Interfaces</h3>
              <CodeBlock
                language="typescript"
                code={`export type EnquiryType = 'leads' | 'contacts';
export type EnquiryExternalType = 'Leads' | 'Contacts';

export interface EnquiryClientDto {
  email: string | null;
  phone: string | null;
}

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

  // Common CRM & Attribution Fields (28 CRM + 17 Attribution)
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

  // Contact-only fields (omitted for Leads)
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

  // Lead-only fields (omitted for Contacts)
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
  client: EnquiryClientDto;
  ownerEmail: string | null;
  interestedService: InterestedService | null;
  destinationCountry: string | null;
  source: EnquirySource;
  sourceDetails: string | null;
  createdAt: string;
  updatedAt: string;
  createdById: string | null;
  createdByEmail: string | null;
  modifiedAt: string;
  modifiedById: string | null;
  zohoFields: EnquiryZohoFieldsDto;
  visaApplications?: EnquiryVisaApplicationDto[]; // Contacts only
}

export interface EnquiriesResponseDto {
  data: EnquiryItemDto[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}`}
              />
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Example JSON Response (type=contacts)</h3>
              <CodeBlock
                language="json"
                code={`{
  "data": [
    {
      "externalId": "164193000000192070",
      "externalType": "Contacts",
      "client": {
        "email": "priya.sharma@example.com",
        "phone": "+919876543210"
      },
      "ownerEmail": "asha@worldvisa.in",
      "interestedService": "permanent_residency",
      "destinationCountry": "Australia",
      "source": "meta_ads",
      "sourceDetails": "Facebook Ads",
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
        "Job_Occupation": "Software Engineer",
        "english_language_ability": "Expert",
        "Language_Australia": "Superior",
        "Spouse_s_Name": "Rahul Sharma",
        "Spouse_s_Mobile_Number": "+919876543211",
        "Spouse_s_DOB": "1992-05-10T00:00:00.000Z",
        "GCLID": null,
        "FBCLID": "fb.1.1710000000.IwAR2...",
        "UTM_Lead_Source": "facebook",
        "UTM_Medium": "paid_social",
        "UTM_Campaign_Name": "au_pr_oct_2024",
        "Campaign_Name": "Australia PR Oct 2024",
        "AdGroup_Name": "Engineers & IT Professionals",
        "Ad": "Carousel Ad - Skilled Migration",
        "Cost_per_Click": 0,
        "Cost_per_Conversion": 0,
        "leadchain0__Social_Lead_ID": "104928374619283",
        "Contact_Status": "Registered",
        "Current_Designation": "Senior Software Engineer",
        "Current_Company_Name": "Accenture",
        "Suggest_ANZSCO": ["Software Engineer"],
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
}`}
              />
            </div>
          </div>
        </section>
      </div>

      <TableOfContents items={tocItems} />
    </div>
  );
}
