import bcrypt from "bcryptjs";
import { prisma } from "../config/db.js";
import { generateToken, cookieOptions } from "../utils/generateToken.js";
import { toPublicCompany } from "../utils/serializers.js";

const BCRYPT_ROUNDS = 12;

// Compared against when the email doesn't exist, so a wrong email and a wrong
// password take the same time (stops attackers discovering which emails exist).
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", BCRYPT_ROUNDS);

// Max lengths come from the VarChar sizes in schema.prisma.
const FIELD_LIMITS = {
  company_name: 150,
  registration_number: 50,
  contact_name: 150,
  phone: 30,
  address: 500,
  bank_name: 100,
  account_holder: 150,
  account_number: 50,
  branch_code: 20,
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const clean = (value) => (typeof value === "string" ? value.trim() : "");

const register = async (req, res) => {
  const body = req.body ?? {};
  const email = clean(body.email).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";

  if (!EMAIL_PATTERN.test(email) || email.length > 150) {
    return res.status(400).json({ message: "Please enter a valid email address." });
  }

  if (password.length < 8) {
    return res.status(400).json({ message: "Password must be at least 8 characters." });
  }

  // bcrypt silently ignores everything after 72 bytes.
  if (Buffer.byteLength(password) > 72) {
    return res.status(400).json({ message: "Password is too long (max 72 characters)." });
  }

  const fields = {};
  for (const [name, max] of Object.entries(FIELD_LIMITS)) {
    fields[name] = clean(body[name]);
    if (fields[name].length > max) {
      return res.status(400).json({ message: `${name.replace(/_/g, " ")} is too long (max ${max} characters).` });
    }
  }

  if (!fields.company_name) {
    return res.status(400).json({ message: "Company name is required." });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return res.status(409).json({ message: "An account with this email already exists." });
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  try {
    const company = await prisma.user.create({
      data: {
        email,
        passwordHash,
        companyName: fields.company_name,
        registrationNumber: fields.registration_number,
        contactName: fields.contact_name,
        phone: fields.phone,
        address: fields.address,
        bankName: fields.bank_name,
        accountHolder: fields.account_holder,
        accountNumber: fields.account_number,
        branchCode: fields.branch_code,
      },
    });

    return res.status(201).json({ company: toPublicCompany(company) });
  } catch (error) {
    // Two people registering the same email at the same instant.
    if (error.code === "P2002") {
      return res.status(409).json({ message: "An account with this email already exists." });
    }
    throw error;
  }
};

const login = async (req, res) => {
  const email = clean(req.body?.email).toLowerCase();
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required." });
  }

  const company = await prisma.user.findUnique({ where: { email } });

  const passwordMatches = await bcrypt.compare(
    password,
    company?.passwordHash ?? DUMMY_HASH,
  );

  if (!company || !passwordMatches) {
    return res.status(401).json({ message: "Invalid email or password." });
  }

  generateToken(company.id, res);

  return res.json({ company: toPublicCompany(company) });
};

const logout = async (_req, res) => {
  res.clearCookie("jwt", cookieOptions);
  return res.json({ message: "Logged out successfully." });
};

// Lets the frontend restore the session after a page refresh.
const me = async (req, res) => {
  return res.json({ company: toPublicCompany(req.company) });
};

export { register, login, logout, me };
