import bcrypt from 'bcrypt';
import { Request, Response } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../config/db';
import { UserPublic, UserRow } from '../types/auth';
import { clearAuthCookie, setAuthCookie, signAuthToken } from '../utils/authCookie';
import { loginSchema, registerSchema } from '../validators/auth.validator';
import { fetchPublicUserById, PUBLIC_USER_COLUMNS } from './profile.controller';

const BCRYPT_SALT_ROUNDS = 12;

function toPublicUser(row: UserRow): UserPublic {
  return {
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    phone: row.phone,
    blood_group: row.blood_group,
    medical_notes: row.medical_notes,
    address: row.address,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function register(req: Request, res: Response): Promise<void> {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: 'Please fix the highlighted registration errors.',
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const { fullName, email, phone, password } = parsed.data;

  try {
    const [existingRows] = await pool.execute<RowDataPacket[]>(
      'SELECT id FROM users WHERE email = ? LIMIT 1',
      [email]
    );

    if (existingRows.length > 0) {
      res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.',
      });
      return;
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

    const [insertResult] = await pool.execute<ResultSetHeader>(
      'INSERT INTO users (full_name, email, password_hash, phone) VALUES (?, ?, ?, ?)',
      [fullName, email, passwordHash, phone]
    );

    const createdUser = await fetchPublicUserById(insertResult.insertId);
    if (!createdUser) {
      throw new Error('Created user record could not be loaded');
    }
    const token = signAuthToken({ userId: createdUser.id, email: createdUser.email });
    setAuthCookie(res, token);

    res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      data: { user: createdUser },
    });
  } catch (error) {
    console.error('Registration error:', error instanceof Error ? error.message : error);
    res.status(500).json({
      success: false,
      message: 'Unable to create account right now. Please try again later.',
    });
  }
}

export async function login(req: Request, res: Response): Promise<void> {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: 'Please enter a valid email and password.',
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const { email, password } = parsed.data;

  try {
    const [rows] = await pool.execute<(UserRow & RowDataPacket)[]>(
      `SELECT ${PUBLIC_USER_COLUMNS}, password_hash FROM users WHERE email = ? LIMIT 1`,
      [email]
    );

    const user = rows[0];
    if (!user) {
      res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
      return;
    }

    const passwordMatches = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatches) {
      res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
      return;
    }

    const token = signAuthToken({ userId: user.id, email: user.email });
    setAuthCookie(res, token);

    res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      data: { user: toPublicUser(user) },
    });
  } catch (error) {
    console.error('Login error:', error instanceof Error ? error.message : error);
    res.status(500).json({
      success: false,
      message: 'Unable to log in right now. Please try again later.',
    });
  }
}

export function logout(_req: Request, res: Response): void {
  clearAuthCookie(res);
  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
}

export async function getProfile(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({
      success: false,
      message: 'Authentication required.',
    });
    return;
  }

  try {
    const user = await fetchPublicUserById(req.user.userId);
    if (!user) {
      clearAuthCookie(res);
      res.status(404).json({
        success: false,
        message: 'User account not found.',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Profile loaded successfully.',
      data: { user },
    });
  } catch (error) {
    console.error('Profile fetch error:', error instanceof Error ? error.message : error);
    res.status(500).json({
      success: false,
      message: 'Unable to load profile right now.',
    });
  }
}
