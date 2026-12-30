import { Request, Response } from "express";
import { AuthService } from "./auth.service";
import { AuthRequest } from "../../middleware/auth";

export class AuthController {
  static async registerStudent(req: Request, res: Response) {
    try {
      const result = await AuthService.registerStudent(req.body);
      res.status(201).json(result);
    } catch (error: any) {
      if (error.message === "Email already in use") {
        return res.status(409).json({ error: { code: "CONFLICT", message: error.message } });
      }
      throw error;
    }
  }

  static async login(req: Request, res: Response) {
    try {
      const result = await AuthService.login(req.body);
      res.json(result);
    } catch (error: any) {
      if (error.message === "Invalid email or password" || error.message === "Account is disabled") {
        return res.status(401).json({ error: { code: "UNAUTHORIZED", message: error.message } });
      }
      throw error;
    }
  }

  static async changePassword(req: AuthRequest, res: Response) {
    try {
      await AuthService.changePassword(req.user!.id, req.body.currentPassword, req.body.newPassword);
      res.json({ success: true });
    } catch (error: any) {
      if (error.message === "Current password is incorrect") {
        return res.status(400).json({ error: { code: "INVALID_PASSWORD", message: error.message } });
      }
      throw error;
    }
  }

  static async inviteAdmin(req: Request, res: Response) {
    try {
      const result = await AuthService.inviteAdmin(req.body);
      res.status(201).json(result);
    } catch (error: any) {
      if (error.message === "Email already in use") {
        return res.status(409).json({ error: { code: "CONFLICT", message: error.message } });
      }
      throw error;
    }
  }
}
