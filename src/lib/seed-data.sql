-- بيانات أولية لنظام الإدارة والمحاسبة
-- Initial Data for Accounting and Management System

-- إدخال بيانات الشركة الافتراضية / Default Company Data
INSERT INTO company_data (name, name_en, address, phone, email, currency) VALUES
('شركة النجاح للتجارة', 'Al-Najah Trading Company', 'القاهرة، مصر', '0123456789', 'info@alnajah.com', 'ج.م')
ON CONFLICT DO NOTHING;

-- إدخال المستخدم الافتراضي (مدير النظام) / Default User (System Admin)
-- كلمة المرور: admin123
INSERT INTO users (username, password_hash, full_name, email, phone, role) VALUES
('admin', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'مدير النظام', 'admin@alnajah.com', '0123456789', 'admin')
ON CONFLICT (username) DO NOTHING;

-- إدخال الصلاحيات الأساسية / Basic Permissions
INSERT INTO permissions (name, description, module) VALUES
('إدارة المستخدمين', 'User Management', 'users'),
('إدارة الصلاحيات', 'Permission Management', 'permissions'),
('إدارة بيانات الشركة', 'Company Data Management', 'company'),
('إدارة دليل الحسابات', 'Chart of Accounts Management', 'accounts'),
('إدارة العملاء', 'Customer Management', 'customers'),
('إدارة الموردين', 'Supplier Management', 'suppliers'),
('إدارة الأصناف', 'Product Management', 'products'),
('إدارة المخازن', 'Warehouse Management', 'warehouses'),
('إدارة المبيعات', 'Sales Management', 'sales'),
('إدارة المشتريات', 'Purchase Management', 'purchases'),
('إدارة المخزون', 'Inventory Management', 'inventory'),
('إدارة الخزائن', 'Cash Management', 'cash'),
('إدارة البنوك', 'Bank Management', 'banks'),
('إدارة المصروفات', 'Expense Management', 'expenses'),
('إدارة التقارير', 'Report Management', 'reports'),
('إدارة النسخ الاحتياطي', 'Backup Management', 'backups')
ON CONFLICT (name) DO NOTHING;

-- منح جميع الصلاحيات لمدير النظام / Grant All Permissions to System Admin
INSERT INTO user_permissions (user_id, permission_id, can_view, can_add, can_edit, can_delete, can_approve, can_post, can_print, can_export)
SELECT 1, id, true, true, true, true, true, true, true, true FROM permissions
ON CONFLICT (user_id, permission_id) DO NOTHING;

-- إدخال دليل الحسابات الأساسي / Basic Chart of Accounts
INSERT INTO chart_of_accounts (code, name, account_type, account_nature, level) VALUES
('1', 'الأصول', 'assets', 'debit', 1),
('11', 'الأصول المتداولة', 'assets', 'debit', 2),
('111', 'الخزينة', 'assets', 'debit', 3),
('1111', 'الخزينة الرئيسية', 'assets', 'debit', 4),
('1112', 'الخزينة الفرعية', 'assets', 'debit', 4),
('112', 'البنوك', 'assets', 'debit', 3),
('1121', 'البنك الأهلي', 'assets', 'debit', 4),
('1122', 'بنك مصر', 'assets', 'debit', 4),
('113', 'العملاء', 'assets', 'debit', 3),
('1131', 'العملاء المحليون', 'assets', 'debit', 4),
('1132', 'العملاء الأجانب', 'assets', 'debit', 4),
('114', 'المخزون', 'assets', 'debit', 3),
('1141', 'مخزون البضائع', 'assets', 'debit', 4),
('12', 'الأصول الثابتة', 'assets', 'debit', 2),
('121', 'المباني', 'assets', 'debit', 3),
('122', 'المعدات والأدوات', 'assets', 'debit', 3),
('123', 'الأثاث', 'assets', 'debit', 3),
('2', 'الخصوم', 'liabilities', 'credit', 1),
('21', 'الخصوم المتداولة', 'liabilities', 'credit', 2),
('211', 'الموردون', 'liabilities', 'credit', 3),
('2111', 'الموردون المحليون', 'liabilities', 'credit', 4),
('2112', 'الموردون الأجانب', 'liabilities', 'credit', 4),
('212', 'الضرائب المستحقة', 'liabilities', 'credit', 3),
('2121', 'ضريبة القيمة المضافة', 'liabilities', 'credit', 4),
('213', 'التزامات أخرى', 'liabilities', 'credit', 3),
('22', 'الخصوم طويلة الأجل', 'liabilities', 'credit', 2),
('3', 'حقوق الملكية', 'equity', 'credit', 1),
('31', 'رأس المال', 'equity', 'credit', 2),
('32', 'الأرباح المحتجزة', 'equity', 'credit', 2),
('33', 'صافي الربح', 'equity', 'credit', 2),
('4', 'الإيرادات', 'revenue', 'credit', 1),
('41', 'المبيعات', 'revenue', 'credit', 2),
('411', 'مبيعات محلية', 'revenue', 'credit', 3),
('412', 'مبيعات تصدير', 'revenue', 'credit', 3),
('42', 'إيرادات أخرى', 'revenue', 'credit', 2),
('421', 'إيرادات خدمات', 'revenue', 'credit', 3),
('422', 'إيرادات عمولات', 'revenue', 'credit', 3),
('5', 'المصروفات', 'expenses', 'debit', 1),
('51', 'تكلفة البضاعة المباعة', 'expenses', 'debit', 2),
('52', 'المصروفات التشغيلية', 'expenses', 'debit', 2),
('521', 'الإيجار', 'expenses', 'debit', 3),
('522', 'الرواتب والأجور', 'expenses', 'debit', 3),
('523', 'الكهرباء والمياه', 'expenses', 'debit', 3),
('524', 'الإنترنت', 'expenses', 'debit', 3),
('525', 'النقل', 'expenses', 'debit', 3),
('526', 'الصيانة', 'expenses', 'debit', 3),
('527', 'التسويق', 'expenses', 'debit', 3),
('528', 'المصروفات الإدارية', 'expenses', 'debit', 3),
('529', 'مصروفات أخرى', 'expenses', 'debit', 3)
ON CONFLICT (code) DO NOTHING;

-- تحديث العلاقات بين الحسابات / Update Account Relationships
UPDATE chart_of_accounts SET parent_id = (SELECT id FROM chart_of_accounts WHERE code = '11') WHERE code IN ('111', '112', '113', '114');
UPDATE chart_of_accounts SET parent_id = (SELECT id FROM chart_of_accounts WHERE code = '12') WHERE code IN ('121', '122', '123');
UPDATE chart_of_accounts SET parent_id = (SELECT id FROM chart_of_accounts WHERE code = '21') WHERE code IN ('211', '212', '213');
UPDATE chart_of_accounts SET parent_id = (SELECT id FROM chart_of_accounts WHERE code = '211') WHERE code IN ('2111', '2112');
UPDATE chart_of_accounts SET parent_id = (SELECT id FROM chart_of_accounts WHERE code = '212') WHERE code IN ('2121');
UPDATE chart_of_accounts SET parent_id = (SELECT id FROM chart_of_accounts WHERE code = '111') WHERE code IN ('1111', '1112');
UPDATE chart_of_accounts SET parent_id = (SELECT id FROM chart_of_accounts WHERE code = '112') WHERE code IN ('1121', '1122');
UPDATE chart_of_accounts SET parent_id = (SELECT id FROM chart_of_accounts WHERE code = '113') WHERE code IN ('1131', '1132');
UPDATE chart_of_accounts SET parent_id = (SELECT id FROM chart_of_accounts WHERE code = '114') WHERE code IN ('1141');
UPDATE chart_of_accounts SET parent_id = (SELECT id FROM chart_of_accounts WHERE code = '41') WHERE code IN ('411', '412');
UPDATE chart_of_accounts SET parent_id = (SELECT id FROM chart_of_accounts WHERE code = '42') WHERE code IN ('421', '422');
UPDATE chart_of_accounts SET parent_id = (SELECT id FROM chart_of_accounts WHERE code = '52') WHERE code IN ('521', '522', '523', '524', '525', '526', '527', '528', '529');

-- إدخال وحدات القياس الأساسية / Basic Units
INSERT INTO units (code, name) VALUES
('PCS', 'قطعة'),
('KG', 'كيلوجرام'),
('LTR', 'لتر'),
('MTR', 'متر'),
('BOX', 'صندوق'),
('PACK', 'حزمة')
ON CONFLICT (code) DO NOTHING;

-- إدخال تصنيفات أساسية / Basic Categories
INSERT INTO categories (code, name) VALUES
('CAT001', 'إلكترونيات'),
('CAT002', 'ملابس'),
('CAT003', 'أغذية'),
('CAT004', 'أدوات منزلية'),
('CAT005', 'أثاث')
ON CONFLICT (code) DO NOTHING;

-- إدخال مخزن افتراضي / Default Warehouse
INSERT INTO warehouses (code, name, location, status) VALUES
('WH001', 'المخزن الرئيسي', 'القاهرة - المنطقة الصناعية', 'active')
ON CONFLICT (code) DO NOTHING;

-- إدخال خزينة افتراضية / Default Cash Account
INSERT INTO cash_accounts (code, name, account_id, opening_balance, current_balance, status) VALUES
('CASH001', 'الخزينة الرئيسية', (SELECT id FROM chart_of_accounts WHERE code = '1111'), 0, 0, 'active')
ON CONFLICT (code) DO NOTHING;

-- إدخال حساب بنكي افتراضي / Default Bank Account
INSERT INTO bank_accounts (code, name, bank_name, account_number, account_id, opening_balance, current_balance, status) VALUES
('BANK001', 'البنك الأهلي', 'البنك الأهلي المصري', '1234567890', (SELECT id FROM chart_of_accounts WHERE code = '1121'), 0, 0, 'active')
ON CONFLICT (code) DO NOTHING;

-- إدخال أنواع مصروفات أساسية / Basic Expense Types
INSERT INTO expense_types (code, name, account_id, is_active) VALUES
('EXP001', 'إيجار', (SELECT id FROM chart_of_accounts WHERE code = '521'), 1),
('EXP002', 'رواتب', (SELECT id FROM chart_of_accounts WHERE code = '522'), 1),
('EXP003', 'كهرباء', (SELECT id FROM chart_of_accounts WHERE code = '523'), 1),
('EXP004', 'مياه', (SELECT id FROM chart_of_accounts WHERE code = '524'), 1),
('EXP005', 'إنترنت', (SELECT id FROM chart_of_accounts WHERE code = '525'), 1),
('EXP006', 'نقل', (SELECT id FROM chart_of_accounts WHERE code = '526'), 1),
('EXP007', 'صيانة', (SELECT id FROM chart_of_accounts WHERE code = '527'), 1),
('EXP008', 'تسويق', (SELECT id FROM chart_of_accounts WHERE code = '528'), 1),
('EXP009', 'مصروفات إدارية', (SELECT id FROM chart_of_accounts WHERE code = '529'), 1),
('EXP010', 'أخرى', (SELECT id FROM chart_of_accounts WHERE code = '529'), 1)
ON CONFLICT (code) DO NOTHING;