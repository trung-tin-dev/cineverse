import type { Request, Response, NextFunction } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";

const authServiceUrl = process.env.AUTH_SERVICE_URL || "http://localhost:4001";

// Tự động fetch và cache public key từ auth-service
const JWKS = createRemoteJWKSet(new URL(`${authServiceUrl}/api/auth/jwks`));

export async function verifyJwt(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Missing or invalid Authorization header" });
    }

    const token = authHeader.slice(7);

    // Verify chữ ký + hạn token (issuer/audience mặc định khớp BETTER_AUTH_URL)
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: authServiceUrl,
      audience: authServiceUrl,
    });

    // Chặn client tự giả mạo header rồi gắn thông tin đã verify
    delete req.headers["x-user-id"];
    delete req.headers["x-user-email"];
    delete req.headers["x-user-role"];

    if (payload.sub) {
      req.headers["x-user-id"] = String(payload.sub);
    }
    if (typeof payload.email === "string") {
      req.headers["x-user-email"] = payload.email;
    }
    if (typeof payload.role === "string") {
      req.headers["x-user-role"] = payload.role;
    }

    next();
  } catch (err) {
    console.error("[Gateway JWT Verify Error]:", err);
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

export function requireRole(...allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const role = req.headers["x-user-role"];
    if (typeof role !== "string" || !allowedRoles.includes(role)) {
      return res.status(403).json({ error: "Forbidden: insufficient permissions" });
    }
    next();
  };
}