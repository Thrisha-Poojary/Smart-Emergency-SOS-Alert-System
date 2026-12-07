import { Request, Response } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../config/db';
import { EmergencyContact } from '../types/contact';
import { contactSchema } from '../validators/contact.validator';

const CONTACT_COLUMNS =
  'id, user_id, name, relationship, email, phone, is_primary, created_at, updated_at';

function normalizeContact(row: EmergencyContact): EmergencyContact {
  return {
    ...row,
    is_primary: Boolean(row.is_primary),
  };
}

function parseContactId(rawId: string | string[] | undefined): number | null {
  if (typeof rawId !== 'string') {
    return null;
  }
  const parsed = Number(rawId);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null;
  }
  return parsed;
}

export async function getContacts(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }

  try {
    const [rows] = await pool.execute<(EmergencyContact & RowDataPacket)[]>(
      `SELECT ${CONTACT_COLUMNS}
       FROM emergency_contacts
       WHERE user_id = ?
       ORDER BY is_primary DESC, created_at DESC`,
      [req.user.userId]
    );

    res.status(200).json({
      success: true,
      message: 'Emergency contacts loaded successfully.',
      data: { contacts: rows.map(normalizeContact) },
    });
  } catch (error) {
    console.error('Get contacts error:', error instanceof Error ? error.message : error);
    res.status(500).json({
      success: false,
      message: 'Unable to load emergency contacts right now.',
    });
  }
}

export async function createContact(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }

  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: 'Please fix the highlighted contact errors.',
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const { name, relationship, phone, email, isPrimary } = parsed.data;
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    if (isPrimary) {
      await connection.execute(
        'UPDATE emergency_contacts SET is_primary = FALSE WHERE user_id = ?',
        [req.user.userId]
      );
    }

    const [insertResult] = await connection.execute<ResultSetHeader>(
      `INSERT INTO emergency_contacts (user_id, name, relationship, email, phone, is_primary)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.user.userId, name, relationship, email, phone, isPrimary]
    );

    const [rows] = await connection.execute<(EmergencyContact & RowDataPacket)[]>(
      `SELECT ${CONTACT_COLUMNS} FROM emergency_contacts WHERE id = ? AND user_id = ? LIMIT 1`,
      [insertResult.insertId, req.user.userId]
    );

    await connection.commit();

    res.status(201).json({
      success: true,
      message: 'Emergency contact added successfully.',
      data: { contact: normalizeContact(rows[0]) },
    });
  } catch (error) {
    await connection.rollback();
    console.error('Create contact error:', error instanceof Error ? error.message : error);
    res.status(500).json({
      success: false,
      message: 'Unable to add emergency contact right now.',
    });
  } finally {
    connection.release();
  }
}

export async function updateContact(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }

  const contactId = parseContactId(req.params.id);
  if (!contactId) {
    res.status(400).json({ success: false, message: 'Invalid contact ID.' });
    return;
  }

  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: 'Please fix the highlighted contact errors.',
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const { name, relationship, phone, email, isPrimary } = parsed.data;
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [existingRows] = await connection.execute<RowDataPacket[]>(
      'SELECT id FROM emergency_contacts WHERE id = ? AND user_id = ? LIMIT 1',
      [contactId, req.user.userId]
    );

    if (existingRows.length === 0) {
      await connection.rollback();
      res.status(404).json({
        success: false,
        message: 'Emergency contact not found.',
      });
      return;
    }

    if (isPrimary) {
      await connection.execute(
        'UPDATE emergency_contacts SET is_primary = FALSE WHERE user_id = ? AND id <> ?',
        [req.user.userId, contactId]
      );
    }

    await connection.execute(
      `UPDATE emergency_contacts
       SET name = ?, relationship = ?, email = ?, phone = ?, is_primary = ?
       WHERE id = ? AND user_id = ?`,
      [name, relationship, email, phone, isPrimary, contactId, req.user.userId]
    );

    const [rows] = await connection.execute<(EmergencyContact & RowDataPacket)[]>(
      `SELECT ${CONTACT_COLUMNS} FROM emergency_contacts WHERE id = ? AND user_id = ? LIMIT 1`,
      [contactId, req.user.userId]
    );

    await connection.commit();

    res.status(200).json({
      success: true,
      message: 'Emergency contact updated successfully.',
      data: { contact: normalizeContact(rows[0]) },
    });
  } catch (error) {
    await connection.rollback();
    console.error('Update contact error:', error instanceof Error ? error.message : error);
    res.status(500).json({
      success: false,
      message: 'Unable to update emergency contact right now.',
    });
  } finally {
    connection.release();
  }
}

export async function deleteContact(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }

  const contactId = parseContactId(req.params.id);
  if (!contactId) {
    res.status(400).json({ success: false, message: 'Invalid contact ID.' });
    return;
  }

  try {
    const [result] = await pool.execute<ResultSetHeader>(
      'DELETE FROM emergency_contacts WHERE id = ? AND user_id = ?',
      [contactId, req.user.userId]
    );

    if (result.affectedRows === 0) {
      res.status(404).json({
        success: false,
        message: 'Emergency contact not found.',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Emergency contact deleted successfully.',
    });
  } catch (error) {
    console.error('Delete contact error:', error instanceof Error ? error.message : error);
    res.status(500).json({
      success: false,
      message: 'Unable to delete emergency contact right now.',
    });
  }
}
