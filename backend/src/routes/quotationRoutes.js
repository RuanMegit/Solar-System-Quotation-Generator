import express from "express";
import {
  createQuotation,
  listQuotations,
  viewQuotationPdf,
  downloadQuotationPdf,
} from "../controllers/quotationController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();

// Every quotation route requires a logged-in company.
router.use(authMiddleware);

router.post("/", createQuotation);
router.get("/", listQuotations);
router.get("/:id/view", viewQuotationPdf); // opens in the browser
router.get("/:id/download", downloadQuotationPdf); // forces a download

export default router;
