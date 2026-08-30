# دوال مساعدة للتعامل مع البيانات
# Data Helper Functions

هذا الملف يحتوي على دوال مساعدة موحدة للتعامل مع البيانات من الـ APIs بشكل آمن ومتسق.

This file contains unified helper functions for safely and consistently handling data from APIs.

## الاستخدام / Usage

### استيراد الدوال / Import Functions

```typescript
import { 
  safeFetchArray, 
  safeFetchOne, 
  safeFetch,
  ensureArray,
  safeFilter,
  safeSearch,
  safeSort,
  safePaginate,
  safeFind,
  safeFindById,
  safeFindByCode,
  createDataFetcher,
  handleApiError,
  validateRequired
} from '@/lib/utils/data-helpers';
```

## الدوال المتاحة / Available Functions

### 1. ensureArray<T>(data: any): T[]
**الوصف / Description:** التحقق من أن البيانات مصفوفة وإرجاع مصفوفة آمنة

**مثال / Example:**
```typescript
const data = await response.json();
const safeData = ensureArray<User>(data); // دائماً مصفوفة
```

### 2. safeFetchArray<T>(url: string, options?: RequestInit): Promise<T[]>
**الوصف / Description:** جلب البيانات من API بشكل آمن مع التحقق من المصفوفات

**مثال / Example:**
```typescript
const users = await safeFetchArray<User>('/api/users');
// دائماً مصفوفة، حتى لو فشل الطلب
```

### 3. safeFetchOne<T>(url: string, options?: RequestInit): Promise<T | null>
**الوصف / Description:** جلب بيانات واحدة من API بشكل آمن

**مثال / Example:**
```typescript
const user = await safeFetchOne<User>('/api/users/1');
// يُرجع العنصر أو null
```

### 4. safeFetch<T>(url: string, options?: RequestInit): Promise<{ success: boolean; data?: T; error?: string }>
**الوصف / Description:** إرسال بيانات إلى API بشكل آمن

**مثال / Example:**
```typescript
const result = await safeFetch<User>('/api/users', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(userData)
});

if (result.success) {
  console.log(result.data);
} else {
  console.error(result.error);
}
```

### 5. safeFilter<T>(data: T[], predicate: (item: T) => boolean): T[]
**الوصف / Description:** دالة مساعدة لتصفية البيانات بشكل آمن

**مثال / Example:**
```typescript
const activeUsers = safeFilter(users, user => user.isActive);
```

### 6. safeSearch<T>(data: T[], searchTerm: string, searchFields: (keyof T)[]): T[]
**الوصف / Description:** دالة مساعدة للبحث في البيانات بشكل آمن

**مثال / Example:**
```typescript
const results = safeSearch(users, 'أحمد', ['name', 'email']);
```

### 7. safeSort<T>(data: T[], sortField: keyof T, direction: 'asc' | 'desc'): T[]
**الوصف / Description:** دالة مساعدة للفرز بشكل آمن

**مثال / Example:**
```typescript
const sortedUsers = safeSort(users, 'name', 'asc');
```

### 8. safePaginate<T>(data: T[], page: number, pageSize: number)
**الوصف / Description:** دالة مساعدة للترقيم الصفحات بشكل آمن

**مثال / Example:**
```typescript
const { data, totalPages, currentPage } = safePaginate(users, 1, 10);
```

### 9. safeFind<T>(data: T[], predicate: (item: T) => boolean): T | undefined
**الوصف / Description:** دالة مساعدة للتحقق من وجود عنصر

**مثال / Example:**
```typescript
const user = safeFind(users, u => u.id === 1);
```

### 10. safeFindById<T extends { id: number | string }>(data: T[], id: number | string): T | undefined
**الوصف / Description:** دالة مساعدة للحصول على عنصر حسب المعرف

**مثال / Example:**
```typescript
const user = safeFindById(users, 1);
```

### 11. safeFindByCode<T extends { code: string }>(data: T[], code: string): T | undefined
**الوصف / Description:** دالة مساعدة للحصول على عنصر حسب الكود

**مثال / Example:**
```typescript
const product = safeFindByCode(products, 'PROD001');
```

### 12. createDataFetcher<T>(baseUrl: string)
**الوصف / Description:** دالة مساعدة لإنشاء دالة جلب البيانات

**مثال / Example:**
```typescript
const userFetcher = createDataFetcher<User>('/api/users');
const allUsers = await userFetcher.getAll();
const user = await userFetcher.getById(1);
const result = await userFetcher.create(userData);
```

### 13. handleApiError(error: unknown): string
**الوصف / Description:** دالة مساعدة لمعالجة الأخطاء بشكل موحد

**مثال / Example:**
```typescript
try {
  // ... code
} catch (error) {
  const errorMessage = handleApiError(error);
  console.error(errorMessage);
}
```

### 14. validateRequired<T>(data: T, requiredFields: (keyof T)[]): { valid: boolean; missingFields: (keyof T)[] }
**الوصف / Description:** دالة مساعدة للتحقق من صحة البيانات

**مثال / Example:**
```typescript
const validation = validateRequired(userData, ['name', 'email']);
if (!validation.valid) {
  console.error('Missing fields:', validation.missingFields);
}
```

## مثال شامل / Complete Example

```typescript
'use client';

import { useState, useEffect } from 'react';
import { safeFetchArray, safeFetch, ensureArray, safeFilter } from '@/lib/utils/data-helpers';

interface User {
  id: number;
  name: string;
  email: string;
  isActive: boolean;
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    const data = await safeFetchArray<User>('/api/users');
    setUsers(data);
    setLoading(false);
  };

  const handleCreateUser = async (userData: Partial<User>) => {
    const result = await safeFetch<User>('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });

    if (result.success) {
      fetchUsers(); // إعادة جلب البيانات
    } else {
      console.error('Error:', result.error);
    }
  };

  const activeUsers = safeFilter(users, user => user.isActive);

  if (loading) return <div>جاري التحميل...</div>;

  return (
    <div>
      {/* عرض المستخدمين */}
      {activeUsers.map(user => (
        <div key={user.id}>{user.name}</div>
      ))}
    </div>
  );
}
```

## المميزات / Benefits

1. **أمان عالي / High Safety** - التحقق التلقائي من البيانات
2. **كود أنظف / Cleaner Code** - تقليل التكرار في التحقق من البيانات
3. **معالجة أخطاء موحدة / Unified Error Handling** - رسائل خطأ متسقة
4. **سهولة الصيانة / Easy Maintenance** - تحديث مكان واحد لجميع الصفحات
5. **TypeScript Support** - دعم كامل للأنواع

## ملاحظات / Notes

- جميع الدوال تُرجع قيم آمنة افتراضية (مصفوفات فارغة، null، إلخ)
- الأخطاء تُسجل تلقائياً في console
- الدوال مصممة للعمل مع TypeScript بشكل كامل
- يمكن تخصيص الدوال حسب احتياجات المشروع