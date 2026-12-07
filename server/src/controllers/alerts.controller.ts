import { Request, Response } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../config/db';
import { env } from '../config/env';
import { AlertNotificationRow, AlertRow, AlertWithNotifications } from '../types/alert';
import { EmergencyContact } from '../types/contact';
import { clearAuthCookie } from '../utils/authCookie';
import { sendNotificationEmail } from '../utils/mailer';
import {
  triggerSosSchema,
  updateAlertStatusSchema,
} from '../validators/alerts.validator';

function normalizeAlert(row: AlertRow): AlertRow {
  return {
    ...row,
    is_demo: Boolean(row.is_demo),
  };
}

function parseMapsLink(lat: number, lng: number): string {
  return `https://www.google.com/maps?q=${lat},${lng}`;
}

function parseAlertId(rawId: string | string[] | undefined): number | null {
  if (typeof rawId !== 'string') return null;
  const parsed = Number(rawId);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

/**
 * POST /api/alerts/sos
 * Triggers an SOS alert, saves it, notifies all saved contacts.
 */
export async function triggerSos(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }

  const parsed = triggerSosSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: 'Invalid SOS request data.',
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const {
    latitude,
    longitude,
    accuracyMeters,
    locationStatus,
    message,
    isDemo,
  } = parsed.data;

  // Enforce Demo Mode on the server whenever DEMO_MODE_DEFAULT=true
  // so clients cannot bypass safe simulation via the request body.
  const usedIsDemo = env.demoModeDefault ? true : Boolean(isDemo);

  // Validate coordinate consistency
  const hasCoords =
    locationStatus === 'AVAILABLE' &&
    latitude != null &&
    longitude != null;

  const mapsLink = hasCoords
    ? parseMapsLink(latitude as number, longitude as number)
    : null;

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // Check for an existing ACTIVE alert for this user to prevent spam
    const [activeAlerts] = await connection.execute<RowDataPacket[]>(
      "SELECT id FROM alerts WHERE user_id = ? AND status = 'ACTIVE' LIMIT 1",
      [req.user.userId]
    );

    if (activeAlerts.length > 0) {
      await connection.rollback();
      res.status(409).json({
        success: false,
        message:
          'You already have an active emergency alert. Please resolve or cancel it before triggering a new one.',
        data: { activeAlertId: activeAlerts[0].id },
      });
      return;
    }

    // Fetch user details for the email
    const [userRows] = await connection.execute<RowDataPacket[]>(
      'SELECT full_name FROM users WHERE id = ? LIMIT 1',
      [req.user.userId]
    );
    if (userRows.length === 0) {
      await connection.rollback();
      clearAuthCookie(res);
      res.status(404).json({ success: false, message: 'User account not found.' });
      return;
    }
    const userName = userRows[0].full_name as string;

    // Insert alert
    const [alertResult] = await connection.execute<ResultSetHeader>(
      `INSERT INTO alerts
         (user_id, status, location_status, latitude, longitude, accuracy_meters, maps_link, message, is_demo, triggered_at)
       VALUES (?, 'ACTIVE', ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        req.user.userId,
        locationStatus,
        hasCoords ? latitude : null,
        hasCoords ? longitude : null,
        hasCoords ? (accuracyMeters ?? null) : null,
        mapsLink,
        message ?? null,
        usedIsDemo ? 1 : 0,
      ]
    );
    const alertId = alertResult.insertId;
    const triggeredAt = new Date();

    // Fetch saved emergency contacts
    const [contacts] = await connection.execute<(EmergencyContact & RowDataPacket)[]>(
      'SELECT id, name, email FROM emergency_contacts WHERE user_id = ? ORDER BY is_primary DESC',
      [req.user.userId]
    );

    await connection.commit();

    // Send (or simulate) notifications outside the transaction
    const notificationInserts: Promise<void>[] = contacts.map(async (contact) => {
      const result = await sendNotificationEmail({
        to: contact.email,
        toName: contact.name,
        fromUserName: userName,
        alertTime: triggeredAt,
        mapsLink,
        message: message ?? null,
        isDemo: usedIsDemo,
      });

      await pool.execute(
        `INSERT INTO alert_notifications
           (alert_id, contact_id, contact_name, contact_email, delivery_status, smtp_response, error_message)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          alertId,
          contact.id,
          contact.name,
          contact.email,
          result.status,
          result.smtpResponse,
          result.errorMessage,
        ]
      );
    });

    await Promise.allSettled(notificationInserts);

    // Fetch the saved alert to return
    const [alertRows] = await pool.execute<(AlertRow & RowDataPacket)[]>(
      'SELECT * FROM alerts WHERE id = ? LIMIT 1',
      [alertId]
    );
    const [notifRows] = await pool.execute<(AlertNotificationRow & RowDataPacket)[]>(
      'SELECT * FROM alert_notifications WHERE alert_id = ?',
      [alertId]
    );

    res.status(201).json({
      success: true,
      message: usedIsDemo
        ? 'Demo SOS alert created. No real emails were sent — this is a safe simulation.'
        : 'Emergency SOS alert created and notifications dispatched.',
      data: {
        alert: normalizeAlert(alertRows[0]),
        notifications: notifRows,
        isDemo: usedIsDemo,
        mapsLink,
        locationStatus,
        contactsNotified: contacts.length,
      },
    });
  } catch (error) {
    await connection.rollback().catch(() => {});
    console.error('SOS trigger error:', error instanceof Error ? error.message : error);
    res.status(500).json({
      success: false,
      message: 'Unable to trigger emergency alert right now. Please try again.',
    });
  } finally {
    connection.release();
  }
}

/**
 * GET /api/alerts
 * Returns the authenticated user's alert history.
 */
export async function listAlerts(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }

  try {
    const [alerts] = await pool.execute<(AlertRow & RowDataPacket)[]>(
      `SELECT * FROM alerts WHERE user_id = ? ORDER BY triggered_at DESC LIMIT 100`,
      [req.user.userId]
    );

    const normalizedAlerts: AlertWithNotifications[] = alerts.map((a) => ({
      ...normalizeAlert(a),
      notifications: [],
    }));

    if (normalizedAlerts.length > 0) {
      const alertIds = normalizedAlerts.map((a) => a.id);
      const placeholders = alertIds.map(() => '?').join(', ');
      const [notifRows] = await pool.execute<(AlertNotificationRow & RowDataPacket)[]>(
        `SELECT * FROM alert_notifications WHERE alert_id IN (${placeholders}) ORDER BY sent_at ASC`,
        alertIds
      );

      const notifsByAlert = new Map<number, AlertNotificationRow[]>();
      for (const notif of notifRows) {
        const list = notifsByAlert.get(notif.alert_id) ?? [];
        list.push(notif);
        notifsByAlert.set(notif.alert_id, list);
      }

      for (const alert of normalizedAlerts) {
        alert.notifications = notifsByAlert.get(alert.id) ?? [];
      }
    }

    res.status(200).json({
      success: true,
      message: 'Alert history loaded.',
      data: { alerts: normalizedAlerts },
    });
  } catch (error) {
    console.error('List alerts error:', error instanceof Error ? error.message : error);
    res.status(500).json({ success: false, message: 'Unable to load alert history.' });
  }
}

/**
 * GET /api/alerts/:id
 * Returns a single alert with all notification records (must belong to req.user).
 */
export async function getAlert(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }

  const alertId = parseAlertId(req.params.id);
  if (!alertId) {
    res.status(400).json({ success: false, message: 'Invalid alert ID.' });
    return;
  }

  try {
    const [alerts] = await pool.execute<(AlertRow & RowDataPacket)[]>(
      'SELECT * FROM alerts WHERE id = ? AND user_id = ? LIMIT 1',
      [alertId, req.user.userId]
    );

    if (alerts.length === 0) {
      res.status(404).json({ success: false, message: 'Alert not found.' });
      return;
    }

    const [notifications] = await pool.execute<(AlertNotificationRow & RowDataPacket)[]>(
      'SELECT * FROM alert_notifications WHERE alert_id = ? ORDER BY sent_at ASC',
      [alertId]
    );

    const result: AlertWithNotifications = {
      ...normalizeAlert(alerts[0]),
      notifications,
    };

    res.status(200).json({
      success: true,
      message: 'Alert details loaded.',
      data: { alert: result },
    });
  } catch (error) {
    console.error('Get alert error:', error instanceof Error ? error.message : error);
    res.status(500).json({ success: false, message: 'Unable to load alert details.' });
  }
}

/**
 * PATCH /api/alerts/:id/status
 * Resolves or cancels the authenticated user's own active alert.
 */
export async function updateAlertStatus(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }

  const alertId = parseAlertId(req.params.id);
  if (!alertId) {
    res.status(400).json({ success: false, message: 'Invalid alert ID.' });
    return;
  }

  const parsed = updateAlertStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: 'Status must be RESOLVED or CANCELLED.',
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const { status } = parsed.data;

  try {
    const [existing] = await pool.execute<(AlertRow & RowDataPacket)[]>(
      "SELECT id, status FROM alerts WHERE id = ? AND user_id = ? LIMIT 1",
      [alertId, req.user.userId]
    );

    if (existing.length === 0) {
      res.status(404).json({ success: false, message: 'Alert not found.' });
      return;
    }

    if (existing[0].status !== 'ACTIVE') {
      res.status(409).json({
        success: false,
        message: `This alert is already ${existing[0].status.toLowerCase()}. Only active alerts can be updated.`,
      });
      return;
    }

    await pool.execute(
      `UPDATE alerts SET status = ?, resolved_at = NOW() WHERE id = ? AND user_id = ?`,
      [status, alertId, req.user.userId]
    );

    const [updated] = await pool.execute<(AlertRow & RowDataPacket)[]>(
      'SELECT * FROM alerts WHERE id = ? AND user_id = ? LIMIT 1',
      [alertId, req.user.userId]
    );

    res.status(200).json({
      success: true,
      message:
        status === 'RESOLVED'
          ? 'Emergency alert marked as resolved.'
          : 'Emergency alert cancelled.',
      data: { alert: normalizeAlert(updated[0]) },
    });
  } catch (error) {
    console.error('Update alert status error:', error instanceof Error ? error.message : error);
    res.status(500).json({
      success: false,
      message: 'Unable to update alert status right now.',
    });
  }
}
