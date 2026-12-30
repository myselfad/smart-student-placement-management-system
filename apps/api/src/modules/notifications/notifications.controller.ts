import { Request, Response } from "express";
import { NotificationsService } from "./notifications.service";
import { AuthRequest } from "../../middleware/auth";

export class NotificationsController {
  static async getMyNotifications(req: AuthRequest, res: Response) {
    const notifications = await NotificationsService.getMyNotifications(req.user!.id);
    res.json(notifications);
  }

  static async getUnreadCount(req: AuthRequest, res: Response) {
    res.json({ count: await NotificationsService.countUnread(req.user!.id) });
  }

  static async markAsRead(req: AuthRequest, res: Response) {
    const { count } = await NotificationsService.markAsRead(req.params.id as string, req.user!.id);
    if (count === 0) return res.status(404).json({ error: { message: "Notification not found" } });
    res.json({ success: true });
  }

  static async markAllAsRead(req: AuthRequest, res: Response) {
    await NotificationsService.markAllAsRead(req.user!.id);
    res.json({ success: true });
  }
}
