import { useState } from "react";
import jsPDF from "jspdf";
import { api, ApiError } from "../../api";
import type { Company } from "../login/Login";
import {
  ASSUMPTIONS,
  LABELS,
  formatNumber,
  formatPayback,
  zar,
  zarPdf,
  type QuotationData,
} from "./solarCalc";

const VALID_DAYS = 30;
const DEPOSIT_PERCENT = 50;

const NOTES = [
  "This quotation is based on the information supplied by the client. Final quantities and component models are confirmed after a site inspection.",
  "Prices are in South African Rand (ZAR) and include VAT at 15%.",
  "Solar production and savings figures are estimates. Actual results depend on weather, orientation, shading, consumption patterns, electricity tariffs and any export arrangement with the electricity provider.",
  "The installation will be carried out by qualified persons and a Certificate of Compliance will be issued on completion. Any municipal or utility approvals for grid connection must be confirmed before installation.",
  "Component and battery warranties are provided by the respective manufacturers and depend on correct installation and use.",
  "Work not listed above, such as roof repairs, structural work, trenching or electrical upgrades to the existing installation, is excluded unless quoted separately.",
];

interface QuoteMeta {
  reference: string;
  issued: string;
  validUntil: string;
}

const formatDate = (date: Date) =>
  date.toLocaleDateString("en-ZA", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

const createQuoteMeta = (): QuoteMeta => {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
  // Seconds included: the backend rejects duplicate references per company.
  const time = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const valid = new Date(now);
  valid.setDate(valid.getDate() + VALID_DAYS);

  return {
    reference: `SQ-${stamp}-${time}`,
    issued: formatDate(now),
    validUntil: formatDate(valid),
  };
};

type RGB = [number, number, number];

const NAVY: RGB = [18, 51, 74];
const TEAL: RGB = [14, 143, 160];
const TEXT: RGB = [38, 55, 70];
const MUTED: RGB = [90, 105, 118];
const RULE: RGB = [215, 226, 234];
const TINT: RGB = [240, 247, 249];

function buildPdf(
  data: QuotationData,
  meta: QuoteMeta,
  includeFinancials: boolean,
  company?: Company,
): Blob {
  const { client, property, requirements, specs, result } = data;
  const companyName = company?.company_name?.trim() || "Company";

  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const margin = 18;
  const contentW = pageW - margin * 2;
  const right = pageW - margin;
  const bottom = pageH - 20;
  const labelW = 48;

  let y = 0;

  const font = (style: "normal" | "bold", size: number, color: RGB = TEXT) => {
    pdf.setFont("helvetica", style);
    pdf.setFontSize(size);
    pdf.setTextColor(...color);
  };

  const ensureSpace = (needed: number) => {
    if (y + needed > bottom) {
      pdf.addPage();
      y = 22;
    }
  };

  const heading = (text: string) => {
    ensureSpace(18);
    font("bold", 11, TEAL);
    pdf.text(text, margin, y);
    y += 3;
    pdf.setDrawColor(...RULE);
    pdf.line(margin, y, right, y);
    y += 7;
  };

  const keyValue = (label: string, value: string) => {
    font("normal", 9);
    const lines: string[] = pdf.splitTextToSize(
      value.trim() || "Not provided",
      contentW - labelW,
    );
    const height = lines.length * 4.4;
    ensureSpace(height + 2);

    font("bold", 9);
    pdf.text(label, margin, y);
    font("normal", 9);
    pdf.text(lines, margin + labelW, y);
    y += height + 2;
  };

  // ---------- Header ----------
  pdf.setFillColor(...NAVY);
  pdf.rect(0, 0, pageW, 42, "F");

  font("bold", 20, [255, 255, 255]);
  pdf.text(companyName.toUpperCase(), margin, 18);

  font("normal", 10, [220, 240, 245]);
  pdf.text("Solar System Quotation", margin, 26);

  font("normal", 8, [220, 240, 245]);
  pdf.text(`Quote no: ${meta.reference}`, right, 15, {
    align: "right",
  });
  pdf.text(`Issued: ${meta.issued}`, right, 21, {
    align: "right",
  });
  pdf.text(`Valid until: ${meta.validUntil}`, right, 27, {
    align: "right",
  });

  const headerLines = [
    company?.phone ? `Tel: ${company.phone}` : "",
    company?.email ? `Email: ${company.email}` : "",
  ].filter(Boolean);

  headerLines.forEach((line, index) => {
    pdf.text(line, margin, 34 + index * 4.5);
  });

  y = 54;

  // ---------- Supplier details ----------
  heading("Prepared by");
  keyValue("Company:", companyName);
  keyValue("Contact person:", company?.contact_name || "");
  keyValue("Email:", company?.email || "");
  keyValue("Phone:", company?.phone || "");
  keyValue("Address:", company?.address || "");
  keyValue("Registration no:", company?.registration_number || "");
  y += 3;

  // ---------- Client and property ----------
  heading("Prepared for");
  keyValue("Client:", client.name);
  keyValue("Email:", client.email);
  keyValue("Contact number:", client.phone);
  keyValue("Property address:", property.address);
  keyValue("Property type:", LABELS.propertyType[property.type]);
  keyValue("Grid connection:", LABELS.gridConnection[property.gridConnection]);
  y += 3;

  // ---------- Proposed system ----------
  heading("Proposed system");
  keyValue("System type:", LABELS.systemType[requirements.systemType]);
  keyValue(
    "Installation:",
    LABELS.installation[requirements.installationPreference],
  );
  keyValue(
    "Solar array:",
    `${result.panelCount} x ${specs.panelWatts} W panels = ${formatNumber(result.arrayKw)} kWp`,
  );

  if (result.batteryRequired && result.batteryCount > 0) {
    keyValue(
      "Battery storage:",
      `${result.batteryCount} x ${specs.batteryVoltage} V / ${specs.batteryAh} Ah = ${formatNumber(result.installedBatteryKwh)} kWh nominal (${formatNumber(result.usableBatteryKwh)} kWh usable)`,
    );
    keyValue(
      "Backup design:",
      requirements.systemType === "off-grid"
        ? `${requirements.autonomyDays} day(s) of average consumption`
        : `${formatNumber(requirements.criticalLoadKw, 1)} kW critical load for ${requirements.backupHours} hour(s)`,
    );
  } else {
    keyValue("Battery storage:", "None included");
  }

  keyValue(
    "Inverter:",
    `${result.inverterCount} x ${formatNumber(specs.inverterKw, 1)} kW = ${formatNumber(result.installedInverterKw, 1)} kW`,
  );
  keyValue(
    "Daily energy:",
    `Estimated use ${formatNumber(result.dailyKwh)} kWh, estimated solar production ${formatNumber(result.dailyProductionKwh)} kWh`,
  );
  y += 3;

  // ---------- Pricing table ----------
  heading("Pricing");

  const qtyX = 120;
  const unitX = 150;
  const descW = qtyX - margin - 14;

  ensureSpace(20);
  pdf.setFillColor(...TINT);
  pdf.rect(margin, y - 5, contentW, 8, "F");
  font("bold", 8.5);
  pdf.text("Description", margin + 2, y);
  pdf.text("Qty", qtyX, y, { align: "right" });
  pdf.text("Unit price", unitX, y, { align: "right" });
  pdf.text("Total", right - 2, y, { align: "right" });
  y += 8;

  result.items.forEach((item) => {
    const descLines: string[] = pdf.splitTextToSize(item.description, descW);
    const detailLines: string[] = item.detail
      ? pdf.splitTextToSize(item.detail, descW)
      : [];
    const height = descLines.length * 4.2 + detailLines.length * 3.6 + 3;
    ensureSpace(height + 2);

    font("normal", 9);
    pdf.text(descLines, margin + 2, y);
    pdf.text(String(item.qty), qtyX, y, { align: "right" });
    pdf.text(zarPdf(item.unitPrice), unitX, y, {
      align: "right",
    });
    pdf.text(zarPdf(item.total), right - 2, y, {
      align: "right",
    });

    if (detailLines.length) {
      font("normal", 7.5, MUTED);
      pdf.text(detailLines, margin + 2, y + descLines.length * 4.2);
    }

    y += height;
    pdf.setDrawColor(...RULE);
    pdf.line(margin, y - 2.5, right, y - 2.5);
  });

  // ---------- Totals ----------
  ensureSpace(36);
  y += 3;
  const totalsLabelX = right - 72;

  const totalRow = (label: string, value: string) => {
    font("normal", 9);
    pdf.text(label, totalsLabelX, y);
    pdf.text(value, right - 2, y, { align: "right" });
    y += 6;
  };

  totalRow("Subtotal (excl. VAT)", zarPdf(result.subtotal));
  totalRow(`VAT (${ASSUMPTIONS.vatRate * 100}%)`, zarPdf(result.vat));

  pdf.setFillColor(...NAVY);
  pdf.rect(totalsLabelX - 3, y - 4.5, right - totalsLabelX + 3, 9, "F");
  font("bold", 10.5, [255, 255, 255]);
  pdf.text("TOTAL (incl. VAT)", totalsLabelX, y + 1.5);
  pdf.text(zarPdf(result.total), right - 2, y + 1.5, {
    align: "right",
  });
  y += 16;

  // ---------- Payment terms ----------
  heading("Payment terms");
  const deposit = result.total * (DEPOSIT_PERCENT / 100);
  keyValue(
    "Deposit:",
    `${DEPOSIT_PERCENT}% (${zarPdf(deposit)}) payable on acceptance`,
  );
  keyValue(
    "Balance:",
    `${100 - DEPOSIT_PERCENT}% (${zarPdf(result.total - deposit)}) payable on completion`,
  );
  keyValue("Validity:", `This quotation is valid until ${meta.validUntil}.`);
  y += 3;

  // ---------- Savings estimate ----------
  if (includeFinancials) {
    heading("Estimated savings");
    keyValue("Electricity tariff:", `${zarPdf(data.tariff)} per kWh`);
    keyValue("Annual savings:", zarPdf(result.annualSavings));
    keyValue("Annual return:", `${formatNumber(result.annualRoiPct, 1)}%`);
    keyValue("Payback period:", formatPayback(result.paybackMonths));
    font("normal", 8, MUTED);
    pdf.text("Estimates only. See the notes below.", margin, y);
    y += 9;
  }

  // ---------- Notes ----------
  heading("Notes and exclusions");
  NOTES.forEach((note, index) => {
    font("normal", 8, MUTED);
    const lines: string[] = pdf.splitTextToSize(
      `${index + 1}. ${note}`,
      contentW,
    );
    const height = lines.length * 3.8 + 2;
    ensureSpace(height);
    pdf.text(lines, margin, y);
    y += height;
  });

  // ---------- Acceptance ----------
  ensureSpace(48);
  y += 6;
  heading("Acceptance");
  font("normal", 8.5);
  const accept: string[] = pdf.splitTextToSize(
    "By signing below, the client accepts this quotation and its terms and authorises the work to proceed on payment of the deposit.",
    contentW,
  );
  pdf.text(accept, margin, y);
  y += accept.length * 4.2 + 16;

  pdf.setDrawColor(...TEXT);
  pdf.line(margin, y, margin + 80, y);
  pdf.line(margin + 95, y, right, y);
  font("normal", 8, MUTED);
  pdf.text("Client signature", margin, y + 4.5);
  pdf.text("Date", margin + 95, y + 4.5);

  // ---------- Footers ----------
  const pages = pdf.getNumberOfPages();

  for (let page = 1; page <= pages; page++) {
    pdf.setPage(page);
    font("normal", 8, [120, 135, 145]);
    pdf.text(`${companyName}  |  ${meta.reference}`, margin, pageH - 10);
    pdf.text(`Page ${page} of ${pages}`, right, pageH - 10, {
      align: "right",
    });
  }

  // Return the generated PDF instead of downloading it immediately.
  return pdf.output("blob");
}

// Convert the PDF Blob into base64 so it can be sent to the backend.
function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onloadend = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("Could not read the generated PDF."));
        return;
      }

      const base64 = reader.result.split(",")[1];

      if (!base64) {
        reject(new Error("Could not convert the PDF for saving."));
        return;
      }

      resolve(base64);
    };

    reader.onerror = () => {
      reject(new Error("Could not read the generated PDF."));
    };

    reader.readAsDataURL(blob);
  });
}

function downloadPdf(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}

// ---------- Component ----------

interface QuotationProps {
  data: QuotationData;
  blockers: string[];
  company?: Company;
  onSaved?: () => void;
}

function Quotation({ data, blockers, company, onSaved }: QuotationProps) {
  const [meta, setMeta] = useState(createQuoteMeta);
  const [includeFinancials, setIncludeFinancials] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");

  const { result } = data;

  const canGenerate =
    blockers.length === 0 &&
    result.panelCount > 0 &&
    result.inverterCount > 0 &&
    !isSaving;

  const handleGenerate = async () => {
    setMessage("");
    setIsSaving(true);

    const safeName =
      data.client.name.trim().replace(/[^a-zA-Z0-9-_]/g, "_") || "Client";

    const filename = `Solar_Quotation_${safeName}_${meta.reference}.pdf`;

    try {
      const pdfBlob = buildPdf(data, meta, includeFinancials, company);

      // Public calculator users can download, but cannot save to a company.
      if (!company) {
        downloadPdf(pdfBlob, filename);
        setMessage(
          "PDF downloaded. Log in to save quotations to a company account.",
        );
        return;
      }

      const pdfBase64 = await blobToBase64(pdfBlob);

      // The company is identified by the login cookie on the server, so we
      // deliberately do NOT send a company_id.
      await api("/quotations", {
        method: "POST",
        body: {
          quote_reference: meta.reference,
          client_name: data.client.name,
          client_email: data.client.email,
          client_phone: data.client.phone,
          pdf_filename: filename,
          pdf_base64: pdfBase64,
        },
      });

      // Download only after the backend confirms that it saved the PDF.
      downloadPdf(pdfBlob, filename);

      setMessage("Quotation saved successfully and PDF downloaded.");

      // Next quotation gets a fresh reference; tell the dashboard to refresh.
      setMeta(createQuoteMeta());
      onSaved?.();
    } catch (error) {
      console.error("Quotation generation failed:", error);

      if (error instanceof ApiError && error.status === 401) {
        setMessage("Your session has expired. Please log in again.");
      } else {
        setMessage(
          error instanceof Error
            ? error.message
            : "Something went wrong while saving the quotation.",
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="calculator-section">
      <h2>Client Quotation</h2>

      <p className="section-description">
        Generate a PDF quotation with the client's details, the proposed system,
        an itemised price including VAT, payment terms and an acceptance block.
      </p>

      <div className="results-grid">
        <div className="result-card">
          <span className="result-label">Client</span>
          <strong>{data.client.name.trim() || "Not provided"}</strong>
          <span className="result-detail">Quote no: {meta.reference}</span>
        </div>

        <div className="result-card">
          <span className="result-label">Proposed System</span>
          <strong>{LABELS.systemType[data.requirements.systemType]}</strong>
          <span className="result-detail">
            {result.panelCount} panels, {result.batteryCount} batteries,{" "}
            {result.inverterCount} inverter(s)
          </span>
        </div>

        <div className="result-card">
          <span className="result-label">Total Including VAT</span>
          <strong>{zar(result.total)}</strong>
          <span className="result-detail">Valid until {meta.validUntil}</span>
        </div>
      </div>

      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={includeFinancials}
          onChange={(e) => setIncludeFinancials(e.target.checked)}
        />{" "}
        Include savings estimate in the PDF
      </label>

      {blockers.length > 0 && (
        <ul className="warning-list" role="alert">
          {blockers.map((blocker) => (
            <li key={blocker}>{blocker}</li>
          ))}
        </ul>
      )}

      <button type="button" disabled={!canGenerate} onClick={handleGenerate}>
        {isSaving ? "Saving quotation..." : "Save & Download PDF Quotation"}
      </button>

      {message && (
        <p className="section-description" role="status">
          {message}
        </p>
      )}
    </section>
  );
}

export default Quotation;
