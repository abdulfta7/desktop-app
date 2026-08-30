import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query, queryOne } from './db';

// تكوين JWT مباشر بدلاً من ملف منفصل
const jwtConfig = {
  secret: process.env.JWT_SECRET || 'your-secret-key-change-in-production',
  expiresIn: process.env.JWT_EXPIRES_IN || '7d'
};

export interface User {
  id: number;
  username: string;
  full_name: string;
  email: string;
  phone: string;
  role: string;
  is_active: boolean;
}

export interface AuthResult {
  success: boolean;
  user?: User;
  token?: string;
  error?: string;
}

export async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return await bcrypt.compare(password, hash);
}

export async function generateToken(user: User): Promise<string> {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      role: user.role,
    },
    jwtConfig.secret,
    { expiresIn: jwtConfig.expiresIn }
  );
}

export function verifyToken(token: string): any {
  try {
    return jwt.verify(token, jwtConfig.secret);
  } catch (error) {
    return null;
  }
}

export async function authenticateUser(username: string, password: string): Promise<AuthResult> {
  try {
    // البحث عن المستخدم / Find user
    const user = await queryOne<any>(
      'SELECT id, username, password_hash, full_name, email, phone, role, is_active FROM users WHERE username = ?',
      [username]
    );

    if (!user) {
      return { success: false, error: 'اسم المستخدم غير صحيح' };
    }

    // التحقق من حالة المستخدم / Check user status
    if (!user.is_active) {
      return { success: false, error: 'الحساب غير نشط' };
    }

    // التحقق من كلمة المرور / Verify password
    const isValidPassword = await verifyPassword(password, user.password_hash);
    if (!isValidPassword) {
      return { success: false, error: 'كلمة المرور غير صحيحة' };
    }

    // إنشاء التوكن / Generate token
    const token = await generateToken({
      id: user.id,
      username: user.username,
      full_name: user.full_name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      is_active: user.is_active,
    });

    // تسجيل العملية / Log activity
    await logActivity(user.id, 'login', 'user', user.id);

    return {
      success: true,
      user: {
        id: user.id,
        username: user.username,
        full_name: user.full_name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        is_active: user.is_active,
      },
      token,
    };
  } catch (error) {
    console.error('خطأ في المصادقة:', error);
    return { success: false, error: 'حدث خطأ في المصادقة' };
  }
}

export async function getUserById(userId: number): Promise<User | null> {
  try {
    const user = await queryOne<any>(
      'SELECT id, username, full_name, email, phone, role, is_active FROM users WHERE id = ?',
      [userId]
    );

    if (!user) {
      return null;
    }

    return user;
  } catch (error) {
    console.error('خطأ في جلب المستخدم:', error);
    return null;
  }
}

export async function logActivity(
  userId: number,
  action: string,
  entityType?: string,
  entityId?: number,
  oldValue?: string,
  newValue?: string
): Promise<void> {
  try {
    await query(
      `INSERT INTO activity_log (user_id, action, entity_type, entity_id, old_value, new_value)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, action, entityType, entityId, oldValue, newValue]
    );
  } catch (error) {
    console.error('خطأ في تسجيل النشاط:', error);
  }
}