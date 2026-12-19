import jwt from "jsonwebtoken";
import { prisma } from "../config/db.js";

// Protects a route: reads the httpOnly "jwt" cookie, verifies it, loads the
// company from the DB and exposes it as req.company.
const authMiddleware = async (req, res, next) => {
  const token = req.cookies?.jwt;

  if (!token) {
    return res.status(401).json({ message: "Not authenticated." });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch {
    return res.status(401).json({ message: "Session expired. Please log in again." });
  }

  // Re-check the DB so a deleted account can't keep using an old token.
  const company = await prisma.user.findUnique({ where: { id: payload.id } });

  if (!company) {
    return res.status(401).json({ message: "Not authenticated." });
  }

  req.company = company;
  next();
};

export { authMiddleware };
