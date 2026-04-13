import mongoose from 'mongoose';
import Notification from '../models/Notification.js';

export const createNotification = async ({
  userId,
  type,
  message,
  relatedId = null,
}) => {
  if (mongoose.connection.readyState !== 1) {
    console.error('[Notification] Skipped creating notification (db not connected)');
    return null;
  }

  const notification = await Notification.create({
    userId,
    type,
    message,
    relatedId,
  });

  return notification;
};

export default createNotification;
