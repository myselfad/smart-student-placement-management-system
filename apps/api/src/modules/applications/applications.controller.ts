import { Request, Response } from "express";
import { ApplicationsService } from "./applications.service";
import { AuthRequest } from "../../middleware/auth";
import { ApplicationStatus } from "@prisma/client";

export class ApplicationsController {
  static async apply(req: AuthRequest, res: Response) {
    try {
      const app = await ApplicationsService.apply(req.user!.id, req.params.driveId as string);
      res.status(201).json(app);
    } catch (error: any) {
      // P2002: two clicks raced past the check and hit the unique constraint
      if (error.message === "You've already applied to this drive" || error.code === "P2002") {
        return res.status(409).json({ error: { message: "You've already applied to this drive" } });
      }
      res.status(400).json({ error: { message: error.message } });
    }
  }

  static async getMyApplications(req: AuthRequest, res: Response) {
    const apps = await ApplicationsService.getMyApplications(req.user!.id);
    res.json(apps);
  }

  static async listAll(req: AuthRequest, res: Response) {
    const status = req.query.status as string | undefined;
    if (status && !(status in ApplicationStatus)) {
      return res.status(400).json({ error: { message: "Unknown application status" } });
    }
    res.json(await ApplicationsService.listAll(status));
  }

  static async getById(req: AuthRequest, res: Response) {
    try {
      const app = await ApplicationsService.getApplicationDetail(req.params.id as string, req.user!);
      res.json(app);
    } catch (error: any) {
      res.status(error.message === "Access denied" ? 403 : 404).json({ error: { message: error.message } });
    }
  }

  static async updateStatus(req: AuthRequest, res: Response) {
    try {
      const { status, note } = req.body;
      const app = await ApplicationsService.updateStatus(req.params.id as string, status as ApplicationStatus, req.user!.id, note);
      res.json(app);
    } catch (error: any) {
      res.status(400).json({ error: { message: error.message } });
    }
  }
}
