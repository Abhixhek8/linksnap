import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config";

export function signToken(userId: string): string {
  return jwt.sign({}, config.JWT_SECRET, { subject: userId, expiresIn: "1d", algorithm: "HS256" });
}

// Expects "Authorization: Bearer <token>" and puts the user's id in res.locals
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const [type, token] = (req.get("authorization") ?? "").split(" ");

  if (type === "Bearer" && token) {
    try {
      const payload = jwt.verify(token, config.JWT_SECRET, { algorithms: ["HS256"] });
      if (typeof payload !== "string" && payload.sub) {
        res.locals.userId = payload.sub;
        next();
        return;
      }
    } catch {
      // invalid or expired token: fall through to 401
    }
  }

  res.status(401).json({ error: "Please log in" });
}
