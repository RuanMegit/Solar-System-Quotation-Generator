import jwt from "jsonwebtoken";

const SEVEN_DAYS_MS = 1000 * 60 * 60 * 24 * 7;

// Shared by set + clear: a cookie can only be cleared with the same
// path / sameSite / secure attributes it was set with.
export const cookieOptions = {
  httpOnly: true, // JavaScript in the browser can never read the token
  secure: process.env.NODE_ENV === "production", // HTTPS only in production
  sameSite: "lax",
  path: "/",
};

export const generateToken = (userId, res) => {
  const token = jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

  res.cookie("jwt", token, { ...cookieOptions, maxAge: SEVEN_DAYS_MS });

  return token;
};
