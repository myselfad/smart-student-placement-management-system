import prisma from "../../lib/prisma";

export class NotificationsService {
  static async sendNotification(data: {
    recipientId: string;
    title: string;
    body: string;
    type: string;
    relatedEntityId?: string;
  }) {
    return prisma.notification.create({ data });
  }

  static async getMyNotifications(recipientId: string) {
    return prisma.notification.findMany({
      where: { recipientId },
      orderBy: { createdAt: "desc" },
      take: 50
    });
  }

  static async countUnread(recipientId: string) {
    return prisma.notification.count({ where: { recipientId, isRead: false } });
  }

  static async markAsRead(id: string, recipientId: string) {
    // Scoped to the recipient so nobody can touch another user's notifications
    return prisma.notification.updateMany({
      where: { id, recipientId },
      data: { isRead: true }
    });
  }

  static async markAllAsRead(recipientId: string) {
    return prisma.notification.updateMany({
      where: { recipientId, isRead: false },
      data: { isRead: true }
    });
  }
}
