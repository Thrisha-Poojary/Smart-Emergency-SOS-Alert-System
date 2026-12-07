import { Request, Response } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../config/db';
import { UserPublic } from '../types/auth';
import { clearAuthCookie } from '../utils/authCookie';
import { updateProfileSchema } from '../validators/profile.validator';

export const PUBLIC_USER_COLUMNS =
  'id, full_name, email, phone, blood_group, medical_notes, address, created_at, updated_at';

export async function fetchPublicUserById(userId: number): Promise<UserPublic | null> {
  const [rows] = await pool.execute<(UserPublic & RowDataPacket)[]>(
    `SELECT ${PUBLIC_USER_COLUMNS} FROM users WHERE id = ? LIMIT 1`,
    [userId]
  );
  return rows[0] ?? null;
}

export async function updateProfile(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({
      success: false,
      message: 'Authentication required.',
    });
    return;
  }

  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: 'Please fix the highlighted profile errors.',
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const { fullName, phone, bloodGroup, medicalNotes, address } = parsed.data;

  try {
    // Only updates the authenticated user's own row via req.user.userId
    const [result] = await pool.execute<ResultSetHeader>(
      `UPDATE users
       SET full_name = ?, phone = ?, blood_group = ?, medical_notes = ?, address = ?
       WHERE id = ?`,
      [fullName, phone, bloodGroup, medicalNotes, address, req.user.userId]
    );

    if (result.affectedRows === 0) {
      clearAuthCookie(res);
      res.status(404).json({
        success: false,
        message: 'User account not found.',
      });
      return;
    }

    const updatedUser = await fetchPublicUserById(req.user.userId);

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      data: { user: updatedUser },
    });
  } catch (error) {
    console.error('Update profile error:', error instanceof Error ? error.message : error);
    res.status(500).json({
      success: false,
      message: 'Unable to update profile right now. Please try again later.',
    });
  }
}
