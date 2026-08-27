# تشغيل النظام على Mac

هذا الدليل يشرح كيفية تشغيل نظام الإدارة والمحاسبة على Mac.

## المتطلبات

- Node.js 20 أو أحدث
- npm أو yarn
- Docker (اختياري)

## الطريقة 1: تحديث Node.js (موصى به)

### تحديث Node.js باستخدام nvm
```bash
# تثبيت nvm إذا لم يكن مثبتاً
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash

# تثبيت Node.js 20
nvm install 20
nvm use 20

# التحقق من الإصدار
node --version  # يجب أن يكون 20.x.x
```

### تشغيل النظام
```bash
cd "/Users/mac/Desktop/untitled folder 6/accounting-system"

# تثبيت الحزم
npm install --legacy-peer-deps

# تهيئة قاعدة البيانات
npm run init-db

# تشغيل التطبيق
npm run dev
```

افتح المتصفح على `http://localhost:3000`

## الطريقة 2: استخدام Docker (موصى به للتجربة السريعة)

### المتطلبات
- Docker Desktop for Mac

### خطوات التشغيل
```bash
cd "/Users/mac/Desktop/untitled folder 6/accounting-system"

# بناء وتشغيل الحاوية
docker-compose up --build

# تهيئة قاعدة البيانات (في نافذة منفصلة)
docker-compose exec accounting-system npm run init-db
```

افتح المتصفح على `http://localhost:3000`

### إيقاف التطبيق
```bash
docker-compose down
```

## الطريقة 3: تحديث Node.js يدوياً

### تحميل Node.js 20
1. قم بزيارة موقع Node.js الرسمي: https://nodejs.org/
2. حمل الإصدار 20 LTS لنظام Mac
3. ثبت البرنامج
4. أعد تشغيل Terminal

### تشغيل النظام
```bash
cd "/Users/mac/Desktop/untitled folder 6/accounting-system"

# تثبيت الحزم
npm install --legacy-peer-deps

# تهيئة قاعدة البيانات
npm run init-db

# تشغيل التطبيق
npm run dev
```

## بيانات الدخول الافتراضية

- **اسم المستخدم:** `admin`
- **كلمة المرور:** `admin123`

## المشاكل الشائعة والحلول

### مشكلة: "Node.js version >=20.9.0 is required"
**الحل:** تحديث Node.js إلى الإصدار 20 أو أحدث

### مشكلة: أخطاء في تثبيت الحزم
**الحل:** استخدم `npm install --legacy-peer-deps` بدلاً من `npm install`

### مشكلة: قاعدة البيانات لا تعمل
**الحل:** تأكد من تشغيل `npm run init-db` قبل تشغيل التطبيق

### مشكلة: Electron لا يعمل على Mac
**الحل:** استخدم تشغيل الويب `npm run dev` بدلاً من `npm run electron-dev`

## تشغيل كتطبيق سطح مكتب (Electron)

بعد تحديث Node.js إلى 20+:

```bash
# تشغيل وضع التطوير
npm run electron-dev

# بناء التطبيق
npm run electron-build
```

## الميزات المتوفرة

- ✅ لوحة تحكم تفاعلية ببيانات حقيقية
- ✅ نظام فواتير البيع والشراء
- ✅ إدارة المخزون
- ✅ التقارير المالية
- ✅ نظام الطباعة
- ✅ التصدير إلى PDF/Excel/CSV
- ✅ واجهة عربية بالكامل

## الدعم

إذا واجهت أي مشاكل، يمكنك:
1. التحقق من إصدار Node.js: `node --version`
2. التحقق من إصدار npm: `npm --version`
3. حذف node_modules وإعادة التثبيت:
   ```bash
   rm -rf node_modules package-lock.json
   npm install --legacy-peer-deps
   ```