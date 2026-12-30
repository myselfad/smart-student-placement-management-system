import { Request, Response } from "express";
import { AuthRequest } from "../../middleware/auth";
import prisma from "../../lib/prisma";
import { EligibilityEngine } from "./eligibility.engine";
import { profileEligibilityInclude, toDriveCriteria, toProfileSnapshot } from "./eligibility.mapper";

export class EligibilityController {
  static async checkEligibility(req: AuthRequest, res: Response) {
    const driveId = req.params.id as string;
    const userId = req.user!.id;

    const [drive, profile] = await Promise.all([
      prisma.placementDrive.findUnique({
        where: { id: driveId },
        include: { eligibilityCriteria: true, requiredSkills: { include: { skill: true } } }
      }),
      prisma.studentProfile.findUnique({
        where: { userId },
        include: profileEligibilityInclude
      })
    ]);

    if (!drive || drive.status === "DRAFT") return res.status(404).json({ error: { message: "Drive not found" } });
    if (!profile) return res.status(400).json({ error: { message: "Student profile not found" } });

    const result = EligibilityEngine.evaluate(toProfileSnapshot(profile), toDriveCriteria(drive));
    res.json(result);
  }
}
