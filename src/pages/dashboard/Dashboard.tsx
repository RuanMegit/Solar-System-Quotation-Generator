import { useEffect, useState } from "react";
import type { Company } from "../login/Login";
import Calculate from "../calculate/Calculate";
import { api, apiBlob, ApiError } from "../../api";
import "./Dashboard.css";

interface DashboardProps {
  company: Company;
  onLogout: () => void;
}

interface SavedQuotation {
  id: number;
  company_id: number;
  quote_reference: string;
  client_name: string;
  client_email: string | null;
  client_phone: string | null;
  pdf_filename: string;
  created_at: string;
}

function Dashboard({ company, onLogout }: DashboardProps) {
  const [showCalculator, setShowCalculator] = useState(false);
  const [quotations, setQuotations] = useState<SavedQuotation[]>([]);
  const [isLoadingQuotations, setIsLoadingQuotations] = useState(true);
  const [quotationError, setQuotationError] = useState("");
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [viewingId, setViewingId] = useState<number | null>(null);

  // If the login cookie has expired, send the company back to the home page.
  const handleApiError = (error: unknown, fallback: string) => {
    if (error instanceof ApiError && error.status === 401) {
      onLogout();
      return;
    }

    setQuotationError(error instanceof Error ? error.message : fallback);
  };

  // Retrieve this company's saved quotations.
  const loadQuotations = async () => {
    setIsLoadingQuotations(true);
    setQuotationError("");

    try {
      const data = await api<SavedQuotation[]>("/quotations");

      setQuotations(data);
    } catch (error) {
      console.error("Loading quotations failed:", error);
      handleApiError(error, "Could not load saved quotations.");
    } finally {
      setIsLoadingQuotations(false);
    }
  };

  useEffect(() => {
    void loadQuotations();
  }, [company.id]);

  // Download an existing quotation PDF.
  const downloadQuotation = async (quotation: SavedQuotation) => {
    setDownloadingId(quotation.id);
    setQuotationError("");

    try {
      const pdfBlob = await apiBlob(`/quotations/${quotation.id}/download`);
      const downloadUrl = URL.createObjectURL(pdfBlob);

      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = quotation.pdf_filename;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      URL.revokeObjectURL(downloadUrl);
    } catch (error) {
      console.error("Quotation download failed:", error);
      handleApiError(error, "Could not download quotation.");
    } finally {
      setDownloadingId(null);
    }
  };

  // Open a saved quotation PDF in a new browser tab.
  const viewQuotation = async (quotation: SavedQuotation) => {
    setViewingId(quotation.id);
    setQuotationError("");

    // Open the tab immediately (inside the click) so the popup blocker allows
    // it, then point it at the PDF once it has loaded.
    const tab = window.open("", "_blank");

    if (!tab) {
      setQuotationError(
        "Your browser blocked the new tab. Allow pop-ups for this site and try again.",
      );
      setViewingId(null);
      return;
    }

    try {
      const pdfBlob = await apiBlob(`/quotations/${quotation.id}/view`);
      const viewUrl = URL.createObjectURL(pdfBlob);

      tab.location.href = viewUrl;

      // Give the tab time to load the PDF before freeing it.
      setTimeout(() => URL.revokeObjectURL(viewUrl), 60_000);
    } catch (error) {
      tab.close();
      console.error("Quotation view failed:", error);
      handleApiError(error, "Could not open quotation.");
    } finally {
      setViewingId(null);
    }
  };

  const formatQuotationDate = (date: string) =>
    new Date(date).toLocaleDateString("en-ZA", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });

  return (
    <div className="dashboard-page">
      <div className="dashboard-header">
        <div>
          <p className="dashboard-welcome">Company dashboard</p>
          <h1>Welcome, {company.company_name}</h1>
          <p>Manage your solar business from one place.</p>
        </div>

        <button className="dashboard-logout" onClick={onLogout}>
          Logout
        </button>
      </div>

      {/* COMPANY INFORMATION */}
      <section className="dashboard-section">
        <h2>Company information</h2>

        <div className="dashboard-company-card">
          <div className="dashboard-info">
            <span>Company name</span>
            <strong>{company.company_name}</strong>
          </div>

          <div className="dashboard-info">
            <span>Email address</span>
            <strong>{company.email}</strong>
          </div>

          <div className="dashboard-info">
            <span>Registration number</span>
            <strong>{company.registration_number || "Not provided"}</strong>
          </div>

          <div className="dashboard-info">
            <span>Contact person</span>
            <strong>{company.contact_name || "Not provided"}</strong>
          </div>

          <div className="dashboard-info">
            <span>Phone number</span>
            <strong>{company.phone || "Not provided"}</strong>
          </div>

          <div className="dashboard-info">
            <span>Company address</span>
            <strong>{company.address || "Not provided"}</strong>
          </div>
        </div>
      </section>

      {/* BUSINESS MANAGEMENT */}
      <section className="dashboard-section">
        <h2>Business management</h2>

        <div className="dashboard-feature-grid">
          <div className="dashboard-feature-card">
            <h3>Solar calculator</h3>
            <p>
              Calculate a client's energy requirements and recommend a solar
              system.
            </p>

            <button
              type="button"
              onClick={() => setShowCalculator((current) => !current)}
              style={{
                marginTop: "16px",
                padding: "10px 18px",
                border: "none",
                borderRadius: "8px",
                backgroundColor: "#0e8fa0",
                color: "#ffffff",
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              {showCalculator ? "Close Calculator" : "Open Solar Calculator"}
            </button>
          </div>

          <div className="dashboard-feature-card">
            <h3>Quotations</h3>
            <p>
              View, manage and download your previously generated quotations.
            </p>

            <strong>{quotations.length} saved quotation(s)</strong>

            <button
              type="button"
              onClick={() => void loadQuotations()}
              style={{
                display: "block",
                marginTop: "16px",
                padding: "10px 18px",
                border: "1px solid #e1ebf2",
                borderRadius: "8px",
                backgroundColor: "#ffffff",
                color: "#153243",
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              Refresh Quotations
            </button>
          </div>
        </div>
      </section>

      {/* SOLAR CALCULATOR */}
      {showCalculator && (
        <section className="dashboard-section">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "12px",
              flexWrap: "wrap",
              marginBottom: "20px",
            }}
          >
            <h2>Solar system calculator</h2>

            <button
              type="button"
              onClick={() => setShowCalculator(false)}
              style={{
                padding: "9px 16px",
                border: "1px solid #e1ebf2",
                borderRadius: "8px",
                backgroundColor: "#ffffff",
                color: "#153243",
                cursor: "pointer",
              }}
            >
              Close Calculator
            </button>
          </div>

          <Calculate
            company={company}
            onQuotationSaved={() => void loadQuotations()}
          />
        </section>
      )}

      {/* SAVED QUOTATIONS */}
      <section className="dashboard-section">
        <h2>Saved quotations</h2>

        <p>These quotations are stored under your company account.</p>

        {isLoadingQuotations && <p>Loading your quotations...</p>}

        {quotationError && (
          <p role="alert" style={{ color: "#b42318" }}>
            {quotationError}
          </p>
        )}

        {!isLoadingQuotations && !quotationError && quotations.length === 0 && (
          <div className="dashboard-feature-card">
            <h3>No quotations saved yet</h3>
            <p>
              Generate your first quotation using the solar calculator. It will
              appear here once saved.
            </p>
          </div>
        )}

        {!isLoadingQuotations && quotations.length > 0 && (
          <div
            style={{
              display: "grid",
              gap: "12px",
              marginTop: "20px",
            }}
          >
            {quotations.map((quotation) => (
              <div
                key={quotation.id}
                className="dashboard-feature-card"
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "16px",
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <h3>{quotation.client_name}</h3>

                  <p>Reference: {quotation.quote_reference}</p>

                  <p>Created: {formatQuotationDate(quotation.created_at)}</p>

                  <p>File: {quotation.pdf_filename}</p>
                </div>

                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    disabled={viewingId === quotation.id}
                    onClick={() => void viewQuotation(quotation)}
                    style={{
                      padding: "10px 18px",
                      border: "1px solid #e1ebf2",
                      borderRadius: "8px",
                      backgroundColor: "#ffffff",
                      color: "#153243",
                      cursor:
                        viewingId === quotation.id ? "not-allowed" : "pointer",
                      fontWeight: 600,
                      opacity: viewingId === quotation.id ? 0.6 : 1,
                    }}
                  >
                    {viewingId === quotation.id ? "Opening..." : "View PDF"}
                  </button>

                  <button
                    type="button"
                    disabled={downloadingId === quotation.id}
                    onClick={() => void downloadQuotation(quotation)}
                    style={{
                      padding: "10px 18px",
                      border: "none",
                      borderRadius: "8px",
                      backgroundColor: "#0e8fa0",
                      color: "#ffffff",
                      cursor:
                        downloadingId === quotation.id
                          ? "not-allowed"
                          : "pointer",
                      fontWeight: 600,
                      opacity: downloadingId === quotation.id ? 0.6 : 1,
                    }}
                  >
                    {downloadingId === quotation.id
                      ? "Downloading..."
                      : "Download PDF"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default Dashboard;
