import { prisma } from "../config/db.js";
import { toPublicQuotation } from "../utils/serializers.js";

const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

const text = (value) => (typeof value === "string" ? value.trim() : "");

// Keeps the filename safe to put in a Content-Disposition header.
const safeFilename = (name) => {
  const cleaned = text(name).replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 200);
  const base = cleaned || "Solar_Quotation";
  return base.toLowerCase().endsWith(".pdf") ? base : `${base}.pdf`;
};

const parseId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

// POST /api/quotations - save a generated PDF for the logged-in company
const createQuotation = async (req, res) => {
  const body = req.body ?? {};

  const quoteReference = text(body.quote_reference);
  const clientName = text(body.client_name);
  const clientEmail = text(body.client_email);
  const clientPhone = text(body.client_phone);

  if (!quoteReference || quoteReference.length > 50) {
    return res.status(400).json({ message: "A valid quote reference is required." });
  }
  if (!clientName || clientName.length > 150) {
    return res.status(400).json({ message: "A client name is required (max 150 characters)." });
  }
  if (clientEmail.length > 150 || clientPhone.length > 30) {
    return res.status(400).json({ message: "Client email or phone is too long." });
  }
  if (typeof body.pdf_base64 !== "string" || !body.pdf_base64) {
    return res.status(400).json({ message: "The PDF data is missing." });
  }

  const pdfData = Buffer.from(body.pdf_base64, "base64");

  if (pdfData.length === 0 || pdfData.length > MAX_PDF_BYTES) {
    return res.status(400).json({ message: "The PDF must be between 1 byte and 10 MB." });
  }
  // Every real PDF starts with "%PDF-"; refuse anything else.
  if (pdfData.subarray(0, 5).toString("latin1") !== "%PDF-") {
    return res.status(400).json({ message: "The uploaded file is not a valid PDF." });
  }

  try {
    const quotation = await prisma.quotation.create({
      data: {
        // Taken from the verified login token - NEVER from the request body,
        // otherwise anyone could save quotations into another company.
        companyId: req.company.id,
        quoteReference,
        clientName,
        clientEmail,
        clientPhone,
        pdfFilename: safeFilename(body.pdf_filename),
        pdfData,
      },
      // Don't send the whole PDF back.
      select: {
        id: true,
        companyId: true,
        quoteReference: true,
        clientName: true,
        clientEmail: true,
        clientPhone: true,
        pdfFilename: true,
        createdAt: true,
      },
    });

    return res.status(201).json({ quotation: toPublicQuotation(quotation) });
  } catch (error) {
    // @@unique([companyId, quoteReference]) in schema.prisma
    if (error.code === "P2002") {
      return res.status(409).json({
        message: `Quotation ${quoteReference} is already saved.`,
      });
    }
    throw error;
  }
};

// GET /api/quotations - list (metadata only, no PDF bytes)
const listQuotations = async (req, res) => {
  const quotations = await prisma.quotation.findMany({
    where: { companyId: req.company.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      companyId: true,
      quoteReference: true,
      clientName: true,
      clientEmail: true,
      clientPhone: true,
      pdfFilename: true,
      createdAt: true,
    },
  });

  return res.json(quotations.map(toPublicQuotation));
};

// Shared by view + download. Only differs in Content-Disposition.
const sendPdf = (disposition) => async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ message: "Invalid quotation id." });
  }

  // Filtering by companyId means company A can never fetch company B's PDF,
  // even by guessing ids. A miss is reported as 404 either way.
  const quotation = await prisma.quotation.findFirst({
    where: { id, companyId: req.company.id },
  });

  if (!quotation) {
    return res.status(404).json({ message: "Quotation not found." });
  }

  // Prisma returns Bytes columns as Uint8Array.
  const pdf = Buffer.from(quotation.pdfData);
  const filename = safeFilename(quotation.pdfFilename);

  res.set({
    "Content-Type": "application/pdf",
    "Content-Length": String(pdf.length),
    "Content-Disposition": `${disposition}; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  });

  return res.send(pdf);
};

const viewQuotationPdf = sendPdf("inline");
const downloadQuotationPdf = sendPdf("attachment");

export { createQuotation, listQuotations, viewQuotationPdf, downloadQuotationPdf };
