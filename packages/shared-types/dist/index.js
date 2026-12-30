"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreateAnnouncementSchema = exports.UpdateApplicationStatusSchema = exports.UpdateDriveStatusSchema = exports.CreateDriveSchema = exports.UpdateProfileSchema = exports.CreateCompanySchema = exports.ChangePasswordSchema = exports.InviteAdminSchema = exports.LoginSchema = exports.RegisterStudentSchema = exports.ApplicationStatusEnum = exports.DriveStatusEnum = exports.RoleEnum = void 0;
const zod_1 = require("zod");
// --- Enums ---
exports.RoleEnum = zod_1.z.enum(["STUDENT", "ADMIN", "SUPER_ADMIN", "EDITOR"]);
exports.DriveStatusEnum = zod_1.z.enum(["DRAFT", "OPEN", "CLOSED", "ARCHIVED"]);
exports.ApplicationStatusEnum = zod_1.z.enum([
    "APPLIED",
    "SHORTLISTED",
    "ASSESSMENT",
    "TECHNICAL_INTERVIEW",
    "HR_INTERVIEW",
    "SELECTED",
    "REJECTED",
]);
// --- Auth Schemas ---
exports.RegisterStudentSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(8, "Password must be at least 8 characters long"),
    fullName: zod_1.z.string().min(2, "Full name is required"),
});
exports.LoginSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(1, "Password is required"),
});
exports.InviteAdminSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    role: zod_1.z.enum(["ADMIN", "SUPER_ADMIN", "EDITOR"]),
});
exports.ChangePasswordSchema = zod_1.z.object({
    currentPassword: zod_1.z.string().min(1, "Current password is required"),
    newPassword: zod_1.z.string().min(8, "Password must be at least 8 characters long"),
});
// --- Company Schemas ---
exports.CreateCompanySchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(2, "Company name is required"),
    industry: zod_1.z.string().trim().optional(),
    description: zod_1.z.string().trim().optional(),
});
// --- Profile Schemas ---
exports.UpdateProfileSchema = zod_1.z.object({
    fullName: zod_1.z.string().optional(),
    phone: zod_1.z.string().optional(),
    branch: zod_1.z.string().optional(),
    yearOfStudy: zod_1.z.number().int().positive().optional(),
    graduationYear: zod_1.z.number().int().positive().optional(),
    cgpa: zod_1.z.number().min(0).max(10).optional(),
    backlogCount: zod_1.z.number().int().min(0).optional(),
    skills: zod_1.z.array(zod_1.z.string()).optional(),
});
// --- Drive Schemas ---
exports.CreateDriveSchema = zod_1.z.object({
    companyId: zod_1.z.string().uuid(),
    title: zod_1.z.string().min(1, "Title is required"),
    description: zod_1.z.string().min(1, "Description is required"),
    location: zod_1.z.string().min(1, "Location is required"),
    compensation: zod_1.z.string().min(1, "Compensation is required"),
    jobType: zod_1.z.string().min(1, "Job type is required"),
    selectionProcess: zod_1.z.string().optional(),
    openings: zod_1.z.number().int().min(1),
    applicationDeadline: zod_1.z.string().datetime(),
    status: exports.DriveStatusEnum.optional(),
    // Eligibility Criteria
    minCgpa: zod_1.z.number().min(0).max(10).optional(),
    allowedBranches: zod_1.z.array(zod_1.z.string()).min(1, "At least one branch is required"),
    maxBacklogs: zod_1.z.number().int().min(0).optional(),
    allowedGraduationYears: zod_1.z.array(zod_1.z.number().int().positive()).min(1, "At least one graduation year is required"),
    requiredSkills: zod_1.z.array(zod_1.z.string()).optional(),
});
exports.UpdateDriveStatusSchema = zod_1.z.object({
    status: exports.DriveStatusEnum,
});
// --- Application Schemas ---
exports.UpdateApplicationStatusSchema = zod_1.z.object({
    status: exports.ApplicationStatusEnum,
    note: zod_1.z.string().optional(),
});
// --- Announcement Schemas ---
exports.CreateAnnouncementSchema = zod_1.z.object({
    title: zod_1.z.string().min(1, "Title is required"),
    body: zod_1.z.string().min(1, "Message is required"),
    branch: zod_1.z.string().optional(),
    graduationYear: zod_1.z.number().int().positive().optional(),
});
