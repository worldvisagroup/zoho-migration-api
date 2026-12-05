import { Injectable } from '@nestjs/common';
import {
  extractNames,
  normalizeAddress,
  normalizeDob,
  normalizeEmail,
  normalizeMaritalStatus,
  normalizePhoneNumber,
  normalizeZohoTimestamp,
  sanitizeAndNormalizePhone,
  selectBestInvoice,
  type RecordAddressInput,
} from '../../../common/utils/index.js';
import type {
  MigratedBooksInvoiceEntity,
  MigratedContactEntity,
  MigratedLeadEntity,
  MigratedVisaApplicationEntity,
} from '../../../database/schema/index.js';
import { ClientItemDto, ClientsResponseDto, type QueryClientsDto } from '../dto/index.js';
import type { ClientBatchIdentities } from '../repositories/clients.repository.interface.js';
import { ClientsRepository } from '../repositories/clients.repository.js';

const DUMMY_PHONE_PLACEHOLDER = '+919999999999';

@Injectable()
export class ClientsService {
  constructor(private readonly clientsRepository: ClientsRepository) { }

  /**
   * Fetches, normalizes, and transforms Zoho leads or contacts into migration client format.
   *
   * @param query - Validated query parameters (page, limit, type, from, to)
   * @returns {Promise<ClientsResponseDto>} Paginated client migration response
   */
  async getClients(query: QueryClientsDto): Promise<ClientsResponseDto> {
    const { type, page = 1, limit = 200, from, to, updatedSince } = query;

    let rawRecords: (MigratedLeadEntity | MigratedContactEntity)[];
    let total: number;

    if (type === 'leads') {
      const result = await this.clientsRepository.findLeads(
        from,
        to,
        page,
        limit,
        updatedSince,
      );
      rawRecords = result.records;
      total = result.total;
    } else {
      const result = await this.clientsRepository.findContacts(
        from,
        to,
        page,
        limit,
        updatedSince,
      );
      rawRecords = result.records;
      total = result.total;
    }

    if (rawRecords.length === 0) {
      return new ClientsResponseDto([], total, page, limit);
    }

    // Resolve linked Visa Applications first so fallback emails can also match Books invoices
    const zohoIds = rawRecords.map(r => r.zoho_id).filter(Boolean);
    const visaAppMap = await this.clientsRepository.batchFindVisaApplications(zohoIds, type);

    // Collect batch identities for single-roundtrip invoice fetching
    const batchIdentities = this.extractBatchIdentities(rawRecords, visaAppMap);
    const invoiceMap = await this.clientsRepository.findInvoicesForClients(batchIdentities);

    // Transform records
    const transformedClients: ClientItemDto[] = rawRecords.map(record =>
      this.transformRecordToClient(record, type, invoiceMap, visaAppMap),
    );

    return new ClientsResponseDto(transformedClients, total, page, limit);
  }

  /**
   * Collects Zoho IDs, MongoDB _ids, and valid resolved emails for the current page batch.
   */
  private extractBatchIdentities(
    records: (MigratedLeadEntity | MigratedContactEntity)[],
    visaAppMap: Map<string, MigratedVisaApplicationEntity[]>,
  ): ClientBatchIdentities {
    const zohoIds: string[] = [];
    const internalIds: string[] = [];
    const emailsSet = new Set<string>();

    for (const record of records) {
      if (record.zoho_id) {
        zohoIds.push(record.zoho_id);
      }
      if (record._id) {
        internalIds.push(String(record._id));
      }
      const linkedVisaApps = record.zoho_id ? (visaAppMap.get(record.zoho_id) ?? []) : [];
      const resolvedEmail = this.resolveEmailWithVisaFallback(record, linkedVisaApps);
      if (resolvedEmail) {
        emailsSet.add(resolvedEmail);
      }
    }

    return { zohoIds, internalIds, emails: Array.from(emailsSet) };
  }

  private stripDummyPhone(phone: string | null): string | null {
    return phone === DUMMY_PHONE_PLACEHOLDER ? null : phone;
  }

  /**
   * Resolves normalized email from the primary CRM record, falling back to linked Visa Applications.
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
   * Resolves primary and secondary E.164 phone numbers, falling back to linked Visa Application Phone
   * when both CRM Phone and Mobile are missing or dummy placeholders.
   */
  private resolvePhonesWithVisaFallback(
    record: MigratedLeadEntity | MigratedContactEntity,
    linkedVisaApps: MigratedVisaApplicationEntity[],
  ): { phone: string | null; secondaryPhone: string | null } {
    const normalizedPhone = record.Phone
      ? this.stripDummyPhone(normalizePhoneNumber(record.Phone, null, record.Country_Code))
      : null;
    const normalizedMobile = record.Mobile
      ? this.stripDummyPhone(normalizePhoneNumber(record.Mobile, null, record.Country_Code))
      : null;

    const primaryPhone = normalizedPhone || normalizedMobile;
    if (primaryPhone) {
      const secondaryPhone =
        normalizedPhone && normalizedMobile && normalizedPhone !== normalizedMobile
          ? normalizedMobile
          : null;
      return { phone: primaryPhone, secondaryPhone };
    }

    for (const va of linkedVisaApps) {
      const fallbackPhone = this.stripDummyPhone(
        sanitizeAndNormalizePhone(va.Phone, record.Country_Code),
      );
      if (fallbackPhone) {
        return { phone: fallbackPhone, secondaryPhone: null };
      }
    }

    return { phone: null, secondaryPhone: null };
  }

  /**
   * Transforms an individual Lead or Contact into a standardized ClientItemDto.
   */
  private transformRecordToClient(
    record: MigratedLeadEntity | MigratedContactEntity,
    type: 'leads' | 'contacts',
    invoiceMap: Map<string, MigratedBooksInvoiceEntity[]>,
    visaAppMap: Map<string, MigratedVisaApplicationEntity[]>,
  ): ClientItemDto {
    const names = extractNames(record.First_Name, record.Last_Name, record.Full_Name);
    const linkedVisaApps = record.zoho_id ? (visaAppMap.get(record.zoho_id) ?? []) : [];
    const email = this.resolveEmailWithVisaFallback(record, linkedVisaApps);
    const { phone, secondaryPhone } = this.resolvePhonesWithVisaFallback(record, linkedVisaApps);




    const dobRaw =
      type === 'leads' ? (record as MigratedLeadEntity).Dob : (record as MigratedContactEntity).DOB;
    const dob = normalizeDob(dobRaw);
    const maritalStatus = normalizeMaritalStatus(record.marital_status);

    // Identify candidate invoices for this client
    const candidateInvoices: MigratedBooksInvoiceEntity[] = [];
    if (record.zoho_id && invoiceMap.has(record.zoho_id)) {
      candidateInvoices.push(...invoiceMap.get(record.zoho_id)!);
    }
    if (email && invoiceMap.has(email)) {
      candidateInvoices.push(...invoiceMap.get(email)!);
    }

    const bestInvoice = selectBestInvoice(candidateInvoices);

    // Prepare fallback address from Lead or Contact record
    let fallbackAddress: RecordAddressInput;
    if (type === 'leads') {
      const lead = record as MigratedLeadEntity;
      fallbackAddress = {
        street: lead.Street,
        city: lead.City,
        state: lead.State,
        country: lead.Country,
        zipCode: lead.Zip_Code,
      };
    } else {
      const contact = record as MigratedContactEntity & {
        Street?: string;
        City?: string;
        State?: string;
        Country?: string;
        Zip_Code?: string;
      };
      fallbackAddress = {
        street: contact.Mailing_Street ?? contact.Street,
        city: contact.Mailing_City ?? contact.City,
        state: contact.Mailing_State ?? contact.State,
        country: contact.Mailing_Country ?? contact.Country,
        zipCode: contact.Mailing_Zip ?? contact.Zip_Code,
      };
    }

    const address = normalizeAddress(bestInvoice?.billing_address, fallbackAddress);

    const createdAt = normalizeZohoTimestamp(record.Created_Time);
    const updatedAt = normalizeZohoTimestamp(record.Modified_Time, record.Created_Time);

    return new ClientItemDto({
      externalId: record.zoho_id,
      firstName: names.firstName,
      lastName: names.lastName,
      email,
      phone,
      secondaryPhone,
      dob,
      maritalStatus,
      address,
      createdAt,
      updatedAt,
    });
  }
}
