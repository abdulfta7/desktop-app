# نظام الإدارة والمحاسبة
# Accounting and Management System

نظام محاسبي وإداري متكامل مبنى بتقنيات حديثة يعمل كتطبيق سطح مكتب بدون الحاجة للإنترنت.

A comprehensive accounting and management system built with modern technologies that works as a desktop application without requiring internet connection.

## 📋 نظرة عامة / Overview

نظام متكامل لإدارة الشركات الصغيرة والمتوسطة يشمل:
- إدارة الفواتير (بيع وشراء)
- إدارة المخزون
- إدارة العملاء والموردين
- المحاسبة والقيود المحاسبية
- إدارة المصروفات
- التقارير المالية

A comprehensive system for small and medium businesses including:
- Invoice management (sales and purchases)
- Inventory management
- Customer and supplier management
- Accounting and journal entries
- Expense management
- Financial reports

## ✨ المميزات الرئيسية / Key Features

### 💰 المحاسبة والمالية / Accounting & Finance
- نظام محاسبي كامل مع دليل الحسابات
- إدارة القيود المحاسبية التلقائية
- إدارة سندات القبض والصرف
- تقارير مالية شاملة (ميزان مراجعة، قائمة دخل، قائمة مركز مالي)
- إدارة الضرائب

### 📦 إدارة المخزون / Inventory Management
- إدارة الأصناف والمنتجات
- تتبع حركات المخزون
- إدارة المخازن المتعددة
- تنبيهات نقص المخزون
- تقييم المخزون

### 📄 إدارة الفواتير / Invoice Management
- فواتير البيع والشراء
- مرتجعات البيع والشراء
- عروض الأسعار
- أوامر الشراء
- إدارة المدفوعات

### 👥 إدارة العلاقات / Relationship Management
- إدارة العملاء والموردين
- تتبع الأرصدة
- حدود الائتمان
- سجل العمليات

### 🖥️ تطبيق سطح المكتب / Desktop Application
- يعمل بدون إنترنت
- واجهة عربية احترافية
- سريع وخفيف
- سهل الاستخدام

## 🛠️ التقنيات المستخدمة / Technologies Used

### Frontend
- **Next.js 14** - إطار عمل React حديث
- **React 18** - مكتبة واجهة المستخدم
- **TypeScript** - للكتابة الآمنة
- **Tailwind CSS 4** - للتصميم
- **Radix UI** - مكونات واجهة المستخدم
- **Lucide React** - الأيقونات

### Backend
- **Next.js API Routes** - للواجهات البرمجية
- **better-sqlite3** - قاعدة البيانات
- **SQLite** - قاعدة بيانات محلية

### Desktop
- **Electron** - لتطبيق سطح المكتب
- **electron-builder** - لبناء التطبيق

### Security
- **bcryptjs** - لتشفير كلمات المرور
- **jsonwebtoken** - للمصادقة

## 📦 المتطلبات / Requirements

### الأساسية / Basic
- **Node.js** v20 أو أحدث / v20 or later
- **npm** v10 أو أحدث / v10 or later
- **Windows 10+ / macOS 10.15+ / Linux**

### الاختيارية / Optional
- **Git** - لاستنساخ المشروع
- **VS Code** - أو أي محرر نصوص

## 🚀 التثبيت والتشغيل / Installation & Setup

### 1. استنساخ المشروع / Clone the Repository

```bash
git clone <repository-url>
cd accounting-system
```

### 2. تثبيت المكتبات / Install Dependencies

```bash
npm install
```

### 3. تهيئة قاعدة البيانات / Initialize Database

```bash
npm run init-db
```

### 4. تشغيل المشروع / Run the Project

#### وضع التطوير / Development Mode

```bash
# تشغيل خادم الويب فقط
npm run dev

# تشغيل مع Electron (تطبيق سطح المكتب)
npm run electron-dev
```

#### وضع الإنتاج / Production Mode

```bash
# بناء التطبيق
npm run build

# تشغيل الإصدار المبني
npm run start

# بناء تطبيق سطح المكتب
npm run electron-build
```

## 📁 هيكل المشروع / Project Structure

```
accounting-system/
├── data/                          # قاعدة البيانات
│   └── accounting_system.db      # قاعدة بيانات SQLite
├── electron/                      # ملفات Electron
│   └── main.js                   # الإعدادات الرئيسية
├── public/                       # الملفات الثابتة
│   └── icon.png                  # أيقونة التطبيق
├── src/
│   ├── app/                      # صفحات Next.js
│   │   ├── api/                  # واجهات API
│   │   │   └── dashboard/        # واجهات لوحة التحكم
│   │   ├── globals.css           # الأنماط العامة
│   │   ├── layout.tsx            # التخطيط الرئيسي
│   │   └── page.tsx              # الصفحة الرئيسية
│   ├── components/               # المكونات
│   │   ├── ui/                   # مكونات الواجهة
│   │   └── layout/               # مكونات التخطيط
│   └── lib/                      # المكتبات والمساعدات
│       ├── db-sqlite.ts          # قاعدة البيانات
│       ├── schema-sqlite.sql     # مخطط قاعدة البيانات
│       ├── seed-data-sqlite.sql  # البيانات الأولية
│       └── init-db-sqlite.js     # تهيئة قاعدة البيانات
├── package.json                  # إعدادات المشروع
├── next.config.js               # إعدادات Next.js
├── tsconfig.json                # إعدادات TypeScript
└── README.md                    # هذا الملف
```

## 🎯 الاستخدام / Usage

### الوصول للتطبيق / Accessing the Application

#### وضع التطوير / Development
```
http://localhost:3000
```

#### تطبيق سطح المكتب / Desktop Application
- بعد البناء، سيتم إنشاء ملف تنفيذي في مجلد `dist/`
- يمكن تثبيته على أي جهاز بدون إنترنت

### البيانات الافتراضية / Default Data

بعد التشغيل الأول، سيتم إنشاء:
- مستخدم افتراضي: `admin` / كلمة المرور: `admin123`
- بيانات مبدئية للتجربة

## 🔧 الإعدادات المتقدمة / Advanced Configuration

### تعديل منفذ التشغيل / Change Port

في `package.json`:
```json
"scripts": {
  "dev": "next dev -p 3001"
}
```

### إضافة مجلدات بيانات مخصصة / Custom Data Folder

في `src/lib/db-sqlite.ts`:
```typescript
const customDataPath = '/path/to/your/data';
```

### تخصيص تصميم الواجهة / Customize UI

في `src/app/globals.css`:
```css
:root {
  --primary: #your-color;
  --background: #your-bg-color;
}
```

## 🐛 حل المشاكل الشائعة / Troubleshooting

### خطأ في قاعدة البيانات / Database Error

```bash
# حذف قاعدة البيانات الحالية
rm data/accounting_system.db

# إعادة تهيئتها
npm run init-db
```

### مشاكل المكتبات / Dependency Issues

```bash
# إعادة تثبيت المكتبات
rm -rf node_modules package-lock.json
npm install

# أو استخدام الخيار الإجباري
npm install --force
```

### مشاكل Electron على Windows

```bash
# إعادة بناء better-sqlite3
npm rebuild better-sqlite3

# استخدام PowerShell كمسؤول
```

### خطأ المنفذ المستخدم / Port Already in Use

```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# macOS/Linux
lsof -ti:3000 | xargs kill -9
```

## 📊 جداول قاعدة البيانات / Database Tables

### الجداول الرئيسية / Main Tables
- `users` - المستخدمين
- `customers` - العملاء
- `suppliers` - الموردين
- `products` - المنتجات
- `sales_invoices` - فواتير البيع
- `purchase_invoices` - فواتير الشراء
- `expenses` - المصروفات
- `journal_entries` - القيود المحاسبية
- `chart_of_accounts` - دليل الحسابات

## 🔒 الأمان / Security

### نصائح أمان / Security Tips
1. **غيّر كلمة المرور الافتراضية فوراً**
2. **عمل نسخ احتياطية دورية لقاعدة البيانات**
3. **لا تشارك ملف قاعدة البيانات**
4. **استخدم كلمات مرور قوية**
5. **فعّل التحديثات الأمنية**

### النسخ الاحتياطية / Backups

```bash
# نسخ احتياطي يدوي
cp data/accounting_system.db backup/accounting_system_$(date +%Y%m%d).db
```

## 🌍 التدويل / Internationalization

النظام يدعم:
- 🇸🇦 اللغة العربية (الأساسية)
- 🇬🇧 اللغة الإنجليزية (قادمة)
- RTL Layout للعربية
- تنسيق التواريخ والعملات المحلية

## 🤝 المساهمة / Contributing

نرحب بالمساهمات! خطوات المساهمة:

1. Fork المشروع
2. أنشئ branch للميزة الجديدة
3. Commit التغييرات
4. Push إلى Branch
5. افتح Pull Request

## 📝 الترخيص / License

هذا المشروع مرخص تحت رخصة MIT - راجع ملف LICENSE للتفاصيل.

## 📞 الدعم / Support

للدعم والاستفسارات:
- البريد الإلكتروني: support@example.com
- التوثيق: docs.example.com
- القضايا: GitHub Issues

## 🙏 شكر وتقدير / Acknowledgments

- Next.js Team
- Electron Team
- Tailwind CSS Team
- جميع المساهمين في المشروع

---

**ملاحظة:** هذا المشروع قيد التطوير المستمر. قد تتغير بعض الميزات في الإصدارات القادمة.

**Note:** This project is under continuous development. Some features may change in future versions.
