import { DriveCriteria, ProfileSnapshot } from "./eligibility.engine";

type SkillLink = { skill: { name: string } };

/** Prisma include needed by toProfileSnapshot. */
export const profileEligibilityInclude = { studentSkills: { include: { skill: true } } } as const;

export function toProfileSnapshot(profile: {
  cgpa: number | null;
  branch: string | null;
  backlogCount: number | null;
  graduationYear: number | null;
  studentSkills: SkillLink[];
}): ProfileSnapshot {
  return {
    cgpa: profile.cgpa,
    branch: profile.branch,
    backlogCount: profile.backlogCount,
    graduationYear: profile.graduationYear,
    skills: profile.studentSkills.map((s) => s.skill.name),
  };
}

export function toDriveCriteria(drive: {
  eligibilityCriteria: {
    minCgpa: number | null;
    maxBacklogs: number | null;
    allowedBranches: string[];
    allowedGraduationYears: number[];
  } | null;
  requiredSkills: SkillLink[];
}): DriveCriteria | null {
  if (!drive.eligibilityCriteria) return null;
  const { minCgpa, maxBacklogs, allowedBranches, allowedGraduationYears } = drive.eligibilityCriteria;
  return {
    minCgpa,
    maxBacklogs,
    allowedBranches,
    allowedGraduationYears,
    requiredSkills: drive.requiredSkills.map((r) => r.skill.name),
  };
}
