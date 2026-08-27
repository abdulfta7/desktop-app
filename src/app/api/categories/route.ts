import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/categories - الحصول على جميع التصنيفات
export async function GET() {
  try {
    const db = getDatabase();
    const categories = db.prepare(`
      SELECT * FROM categories 
      WHERE is_active = 1 
      ORDER BY code
    `).all();
    
    return NextResponse.json(categories);
  } catch (error) {
    console.error('Error fetching categories:', error);
    return NextResponse.json({ error: 'Failed to fetch categories' }, { status: 500 });
  }
}

// POST /api/categories - إضافة تصنيف جديد
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { code, name, parent_id } = body;

    if (!code || !name) {
      return NextResponse.json({ error: 'Code and name are required' }, { status: 400 });
    }

    const db = getDatabase();
    const result = db.prepare(`
      INSERT INTO categories (code, name, parent_id)
      VALUES (?, ?, ?)
    `).run(code, name, parent_id || null);

    const newCategory = db.prepare('SELECT * FROM categories WHERE id = ?').get(result.lastInsertRowid);
    
    return NextResponse.json(newCategory, { status: 201 });
  } catch (error) {
    console.error('Error creating category:', error);
    return NextResponse.json({ error: 'Failed to create category' }, { status: 500 });
  }
}