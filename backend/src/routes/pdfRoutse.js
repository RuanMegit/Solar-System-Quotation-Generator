import express from "express";
import {addToPdf} from "../controllers/pdfControler";

const router = express.Router();

router.post("/", addToPdf);
export default router;