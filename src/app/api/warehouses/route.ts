import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/warehouses - الحصول على جميع المخازن
export async function GET() {
  try {
    const db = getDatabase();
    const warehouses = db.prepare(`
      SELECT * FROM warehouses 
      WHERE status = 'active' 
      ORDER BY code
    `).all();
    
    return NextResponse.json({ success: true, data: warehouses });
  } catch (error) {
    console.error('Error fetching warehouses:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch warehouses' }, { status: 500 });
  }
}

// POST /api/warehouses - إضافة مخزن جديد
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { code, name, location, manager, status } = body;

    if (!code || !name) {
      return NextResponse.json({ error: 'Code and name are required' }, { status: 400 });
    }

    const db = getDatabase();
    const result = db.prepare(`
      INSERT INTO warehouses (code, name, location, manager, status)
      VALUES (?, ?, ?, ?, ?)
    `).run(code, name, location || null, manager || null, status || 'active');

    const newWarehouse = db.prepare('SELECT * FROM warehouses WHERE id = ?').get(result.lastInsertRowid);
    
    return NextResponse.json(newWarehouse, { status: 201 });
  } catch (error) {
    console.error('Error creating warehouse:', error);
    return NextResponse.json({ error: 'Failed to create warehouse' }, { status: 500 });
  }
}