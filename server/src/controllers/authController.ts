import type { NextFunction, Request, Response } from "express";
import * as authService from "../services/authService.js";
import { loginSchema, registerSchema } from "../utils/validation.js";

export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = registerSchema.parse(req.body);
    const result = await authService.registerUser({
      fullName: parsed.fullName,
      email: parsed.email,
      password: parsed.password,
      role: parsed.role,
    });
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = loginSchema.parse(req.body);
    const result = await authService.loginUser(parsed);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function me(req: Request, res: Response) {
  res.json({ user: req.user });
}

export async function logout(_req: Request, res: Response) {
  res.json({ message: "Logged out successfully." });
}
