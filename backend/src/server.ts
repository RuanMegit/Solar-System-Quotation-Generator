
import "dotenv/config";
import express from "express";
import cors from "cors";
import pool from "./config/database.js";

const app = express();
const PORT = 5000;

app.use(cors());

// PDFs can be larger than ordinary JSON requests.
app.use(express.json({ limit: "25mb" }));

app.get("/", (_req, res) => {
  res.json({ message: "Solar Calculator backend is running!" });
});

// ---------- DATABASE HEALTH ----------
app.get("/api/health", async (_req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");

    res.json({
      message: "Backend connected to PostgreSQL successfully!",
      databaseTime: result.rows[0].now,
    });
  } catch (error) {
    console.error("Database connection failed:", error);
    res.status(500).json({
      message: "Could not connect to PostgreSQL.",
    });
  }
});

// ---------- GET COMPANIES ----------
app.get("/api/companies", async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id, email, company_name, registration_number, contact_name, phone,
        address, bank_name, account_holder, account_number, branch_code,
        created_at, updated_at
      FROM companies
      ORDER BY id ASC
    `);

    res.json(result.rows);
  } catch (error) {
    console.error("Error retrieving companies:", error);
    res.status(500).json({
      message: "Could not retrieve companies.",
    });
  }
});

// ---------- REGISTER COMPANY ----------
app.post("/api/companies", async (req, res) => {
  try {
    const {
      email,
      password,
      company_name,
      registration_number,
      contact_name,
      phone,
      address,
      bank_name,
      account_holder,
      account_number,
      branch_code,
    } = req.body;

    const result = await pool.query(
      `INSERT INTO companies (
        email, password_hash, company_name, registration_number, contact_name,
        phone, address, bank_name, account_holder, account_number, branch_code
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING id, email, company_name, created_at`,
      [
        email,
        password,
        company_name,
        registration_number,
        contact_name,
        phone,
        address,
        bank_name,
        account_holder,
        account_number,
        branch_code,
      ],
    );

    res.status(201).json({
      message: "Company registered successfully!",
      company: result.rows[0],
    });
  } catch (error) {
    console.error("Company registration failed:", error);
    res.status(500).json({
      message: "Could not register company.",
    });
  }
});

// ---------- COMPANY LOGIN ----------
app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const result = await pool.query(
      `SELECT
        id, email, password_hash, company_name, registration_number,
        contact_name, phone, address, bank_name, account_holder,
        account_number, branch_code
      FROM companies
      WHERE email = $1`,
      [email],
    );

    if (result.rows.length === 0) {
      res.status(401).json({
        message: "Email or password is incorrect.",
      });
      return;
    }

    const company = result.rows[0];

    if (company.password_hash !== password) {
      res.status(401).json({
        message: "Email or password is incorrect.",
      });
      return;
    }

    const { password_hash, ...companyDetails } = company;

    res.json({
      message: "Login successful!",
      company: companyDetails,
    });
  } catch (error) {
    console.error("Login failed:", error);
    res.status(500).json({
      message: "Could not log in.",
    });
  }
});

// ---------- SAVE QUOTATION PDF ----------
app.post("/api/quotations", async (req, res) => {
  try {
    const {
      company_id,
      quote_reference,
      client_name,
      client_email,
      client_phone,
      pdf_filename,
      pdf_base64,
    } = req.body;

    if (
      !company_id ||
      !quote_reference ||
      !client_name ||
      !pdf_filename ||
      !pdf_base64
    ) {
      res.status(400).json({
        message: "Missing required quotation information.",
      });
      return;
    }

    const companyId = Number(company_id);

    if (!Number.isInteger(companyId) || companyId <= 0) {
      res.status(400).json({
        message: "Invalid company ID.",
      });
      return;
    }

    // Remove the data URL prefix if the frontend sends one.
    const cleanBase64 = String(pdf_base64).replace(
      /^data:application\/pdf;base64,/,
      "",
    );

    const pdfBuffer = Buffer.from(cleanBase64, "base64");

    // Check that the uploaded content looks like a PDF.
    if (
      pdfBuffer.length === 0 ||
      pdfBuffer.subarray(0, 5).toString() !== "%PDF-"
    ) {
      res.status(400).json({
        message: "The uploaded file is not a valid PDF.",
      });
      return;
    }

    const result = await pool.query(
      `INSERT INTO quotations (
        company_id,
        quote_reference,
        client_name,
        client_email,
        client_phone,
        pdf_filename,
        pdf_data
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id, company_id, quote_reference, client_name, created_at`,
      [
        companyId,
        quote_reference,
        client_name,
        client_email || null,
        client_phone || null,
        pdf_filename,
        pdfBuffer,
      ],
    );

    res.status(201).json({
      message: "Quotation saved successfully!",
      quotation: result.rows[0],
    });
  } catch (error) {
    console.error("Quotation saving failed:", error);
    res.status(500).json({
      message: "Could not save quotation.",
    });
  }
});

// ---------- GET COMPANY QUOTATIONS ----------
app.get("/api/quotations/:companyId", async (req, res) => {
  try {
    const companyId = Number(req.params.companyId);

    if (!Number.isInteger(companyId) || companyId <= 0) {
      res.status(400).json({
        message: "Invalid company ID.",
      });
      return;
    }

    const result = await pool.query(
      `SELECT
        id,
        company_id,
        quote_reference,
        client_name,
        client_email,
        client_phone,
        pdf_filename,
        created_at
      FROM quotations
      WHERE company_id = $1
      ORDER BY created_at DESC`,
      [companyId],
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Error retrieving quotations:", error);
    res.status(500).json({
      message: "Could not retrieve quotations.",
    });
  }
});

// ---------- DOWNLOAD SAVED QUOTATION PDF ----------
app.get(
  "/api/quotations/:companyId/:quotationId/pdf",
  async (req, res) => {
    try {
      const companyId = Number(req.params.companyId);
      const quotationId = Number(req.params.quotationId);

      if (
        !Number.isInteger(companyId) ||
        companyId <= 0 ||
        !Number.isInteger(quotationId) ||
        quotationId <= 0
      ) {
        res.status(400).json({
          message: "Invalid company or quotation ID.",
        });
        return;
      }

      const result = await pool.query(
        `SELECT pdf_filename, pdf_data
         FROM quotations
         WHERE id = $1 AND company_id = $2`,
        [quotationId, companyId],
      );

      if (result.rows.length === 0) {
        res.status(404).json({
          message: "Quotation not found.",
        });
        return;
      }

      const quotation = result.rows[0];

      const safeFilename = String(quotation.pdf_filename).replace(
        /[^a-zA-Z0-9._-]/g,
        "_",
      );

      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${safeFilename}"`,
      );

      res.send(quotation.pdf_data);
    } catch (error) {
      console.error("Quotation download failed:", error);
      res.status(500).json({
        message: "Could not download quotation.",
      });
    }
  },
);

app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});
