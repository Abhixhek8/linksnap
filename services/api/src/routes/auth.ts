import { Prisma } from "@prisma/client";
import bcrypt from "bcrypt";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { signToken } from "../middleware/auth";

const SALT_ROUNDS = 10;

// Used when the email does not exist, so both login failures take similar time
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", SALT_ROUNDS);

const email = z.string().trim().toLowerCase().pipe(z.email());

const registerSchema = z.object({
  email,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    // bcrypt ignores everything after 72 bytes
    .refine((value) => Buffer.byteLength(value) <= 72, "Password is too long"),
});

const loginSchema = z.object({ email, password: z.string().min(1) });

export const authRouter = Router();

authRouter.post("/register", async (req, res) => {
  const body = registerSchema.parse(req.body);
  const passwordHash = await bcrypt.hash(body.password, SALT_ROUNDS);

  try {
    const user = await prisma.user.create({ data: { email: body.email, passwordHash } });
    res.status(201).json({ token: signToken(user.id), user: { id: user.id, email: user.email } });
  } catch (err) {
    // P2002 = unique constraint failed, here the email
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      res.status(409).json({ error: "Email is already registered" });
      return;
    }
    throw err;
  }
});

authRouter.post("/login", async (req, res) => {
  const body = loginSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: body.email } });
  const passwordOk = await bcrypt.compare(body.password, user?.passwordHash ?? DUMMY_HASH);

  if (!user || !passwordOk) {
    res.status(401).json({ error: "Wrong email or password" });
    return;
  }

  res.json({ token: signToken(user.id), user: { id: user.id, email: user.email } });
});
