import { Request, Response, NextFunction } from "express";

// Connection failures as reported by Node, PostgreSQL, Prisma and the Supabase pooler
const DATABASE_DOWN =
  /ENOTFOUND|ECONNREFUSED|ECONNRESET|ETIMEDOUT|Can't reach database server|tenant\/user|connection timeout|Connection terminated/i;

export const isDatabaseDown = (err: Error & { code?: string }) =>
  ["P1000", "P1001", "P1002", "P1017"].includes(err.code ?? "") || DATABASE_DOWN.test(err.message ?? "");

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
) => {
  const isProduction = process.env.NODE_ENV === "production";

  // Structured server log — no secrets, no user data
  console.error(JSON.stringify({
    level: "error",
    method: req.method,
    path: req.path,
    message: err.message,
    // Only include stack in non-production
    ...(isProduction ? {} : { stack: err.stack }),
  }));

  // Bad input caught by Express itself (malformed JSON, body too large)
  const status = (err as Error & { status?: number }).status;
  if (status && status >= 400 && status < 500) {
    return res.status(status).json({ error: { code: "BAD_REQUEST", message: "The request could not be read." } });
  }

  if (isDatabaseDown(err)) {
    return res.status(503).json({
      error: { code: "DATABASE_UNAVAILABLE", message: "The portal cannot reach its database right now. Please try again later." },
    });
  }

  // Sanitize Prisma errors so they don't expose schema details
  let message = "An unexpected error occurred. Please try again.";
  let code = "INTERNAL_SERVER_ERROR";

  if (!isProduction) {
    message = err.message;
  } else if (err.message?.includes("Unique constraint")) {
    code = "CONFLICT";
    message = "A record with these details already exists.";
  } else if (err.message?.includes("Record to update not found") ||
             err.message?.includes("Record to delete not found")) {
    code = "NOT_FOUND";
    message = "The requested record was not found.";
  }

  res.status(500).json({ error: { code, message } });
};
