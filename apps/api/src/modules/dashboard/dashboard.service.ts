import { ApplicationStatus } from "@prisma/client";
import prisma from "../../lib/prisma";
import { DrivesService } from "../drives/drives.service";

const IN_PROGRESS: ApplicationStatus[] = [
  "APPLIED",
  "SHORTLISTED",
  "ASSESSMENT",
  "TECHNICAL_INTERVIEW",
  "HR_INTERVIEW",
];

export class DashboardService {
  static async getStudentDashboard(userId: string) {
    const profile = await prisma.studentProfile.findUnique({
      where: { userId },
      include: { applications: { select: { status: true } } },
    });
    if (!profile) {
      return { activeApplications: 0, offers: 0, eligibleDrives: 0, profileCompletionPct: 0, upcomingDeadlines: [] };
    }

    const now = new Date();
    const live = (await DrivesService.getOpenForStudent(userId)).filter((d) => d.applicationDeadline > now);

    return {
      activeApplications: profile.applications.filter((a) => IN_PROGRESS.includes(a.status)).length,
      offers: profile.applications.filter((a) => a.status === "SELECTED").length,
      eligibleDrives: live.filter((d) => d.isEligible && !d.hasApplied).length,
      profileCompletionPct: profile.profileCompletionPct,
      upcomingDeadlines: live.slice(0, 5),
    };
  }

  static async getAdminDashboard() {
    const [totalStudents, totalDrives, byStatus, byDrive, drives, placedStudents] = await Promise.all([
      prisma.studentProfile.count(),
      prisma.placementDrive.count({ where: { status: "OPEN" } }),
      prisma.application.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.application.groupBy({ by: ["driveId"], _count: { _all: true } }),
      prisma.placementDrive.findMany({ select: { id: true, company: { select: { name: true } } } }),
      // One row per placed student, however many offers they hold
      prisma.studentProfile.findMany({
        where: { applications: { some: { status: "SELECTED" } } },
        select: { branch: true },
      }),
    ]);

    const statusCounts = new Map(byStatus.map((s) => [s.status, s._count._all]));
    const totalApplications = byStatus.reduce((sum, s) => sum + s._count._all, 0);

    const companyOf = new Map(drives.map((d) => [d.id, d.company.name]));
    const byCompany = countBy(byDrive.map((d) => [companyOf.get(d.driveId) ?? "Unknown", d._count._all]));
    const byBranch = countBy(placedStudents.map((s) => [s.branch || "Unknown", 1]));

    return {
      metrics: {
        totalStudents,
        totalDrives,
        totalApplications,
        totalOffers: statusCounts.get("SELECTED") ?? 0,
        placedStudents: placedStudents.length,
        placementPercentage: totalStudents > 0 ? Math.round((placedStudents.length / totalStudents) * 100) : 0,
      },
      placedByBranch: byBranch,
      // Always in pipeline order, including empty stages
      applicationsByStatus: Object.values(ApplicationStatus).map((status) => ({
        name: status.replace(/_/g, " "),
        count: statusCounts.get(status) ?? 0,
      })),
      applicationsByCompany: byCompany.slice(0, 5),
    };
  }
}

function countBy(entries: [string, number][]) {
  const totals = new Map<string, number>();
  for (const [name, count] of entries) totals.set(name, (totals.get(name) ?? 0) + count);
  return [...totals].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
}
