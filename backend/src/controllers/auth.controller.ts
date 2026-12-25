import type { Request, Response } from "express";
import { z } from "zod";
import { sessionOf } from "../middleware/authenticate.js";
import * as authService from "../services/auth.service.js";

const email = z.string().trim().toLowerCase().email("must be a valid email address").max(255);
const password = z.string().min(8, "must be at least 8 characters").max(128);

const registerBody = z.object({
  firstName: z.string().trim().min(1, "is required").max(100),
  lastName: z.string().trim().max(100).default(""),
  email,
  password,
});

const loginBody = z.object({ email, password: z.string().min(1, "is required").max(128) });

export async function register(req: Request, res: Response): Promise<void> {
  const input = registerBody.parse(req.body);
  res.status(201).json({ data: await authService.register(input) });
}

export async function login(req: Request, res: Response): Promise<void> {
  const { email: address, password: secret } = loginBody.parse(req.body);
  res.json({ data: await authService.login(address, secret) });
}

export async function me(req: Request, res: Response): Promise<void> {
  res.json({ data: await authService.currentUser(sessionOf(req).sub) });
}

export async function logout(req: Request, res: Response): Promise<void> {
  await authService.recordLogout(sessionOf(req).sub);
  res.status(204).end();
}
