// The frontend's `Company` / `SavedQuotation` types use snake_case, while the
// Prisma model is camelCase. These functions are the ONLY place data leaves
// the API, so passwordHash and pdfData can never leak by accident.

export const toPublicCompany = (c) => ({
  id: c.id,
  email: c.email,
  company_name: c.companyName,
  registration_number: c.registrationNumber,
  contact_name: c.contactName,
  phone: c.phone,
  address: c.address,
  bank_name: c.bankName,
  account_holder: c.accountHolder,
  account_number: c.accountNumber,
  branch_code: c.branchCode,
});

export const toPublicQuotation = (q) => ({
  id: q.id,
  company_id: q.companyId,
  quote_reference: q.quoteReference,
  client_name: q.clientName,
  client_email: q.clientEmail,
  client_phone: q.clientPhone,
  pdf_filename: q.pdfFilename,
  created_at: q.createdAt,
});
