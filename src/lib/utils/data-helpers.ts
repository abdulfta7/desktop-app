/**
 * دوال مساعدة للتعامل مع البيانات من الـ APIs
 * Helper functions for handling data from APIs
 */

/**
 * التحقق من أن البيانات مصفوفة وإرجاع مصفوفة آمنة
 * Check if data is an array and return a safe array
 */
export function ensureArray<T>(data: any): T[] {
  if (Array.isArray(data)) {
    return data;
  }
  if (data === null || data === undefined) {
    return [];
  }
  // إذا كان كائناً يحتوي على بيانات، حاول تحويله
  if (typeof data === 'object') {
    // تحقق من وجود خاصية data أو items
    if (Array.isArray(data.data)) {
      return data.data;
    }
    if (Array.isArray(data.items)) {
      return data.items;
    }
    if (Array.isArray(data.results)) {
      return data.results;
    }
  }
  return [];
}

/**
 * جلب البيانات من API بشكل آمن مع التحقق من المصفوفات
 * Safely fetch data from API with array validation
 */
export async function safeFetchArray<T>(
  url: string,
  options?: RequestInit
): Promise<T[]> {
  try {
    const response = await fetch(url, options);
    if (!response.ok) {
      console.error(`API Error: ${response.status} ${response.statusText}`);
      return [];
    }
    
    const data = await response.json();
    return ensureArray<T>(data);
  } catch (error) {
    console.error(`Fetch Error for ${url}:`, error);
    return [];
  }
}

/**
 * جلب بيانات واحدة من API بشكل آمن
 * Safely fetch single item from API
 */
export async function safeFetchOne<T>(
  url: string,
  options?: RequestInit
): Promise<T | null> {
  try {
    const response = await fetch(url, options);
    if (!response.ok) {
      console.error(`API Error: ${response.status} ${response.statusText}`);
      return null;
    }
    
    const data = await response.json();
    // إذا كانت البيانات مصفوفة، أرجع العنصر الأول
    if (Array.isArray(data)) {
      return data.length > 0 ? data[0] : null;
    }
    return data;
  } catch (error) {
    console.error(`Fetch Error for ${url}:`, error);
    return null;
  }
}

/**
 * إرسال بيانات إلى API بشكل آمن
 * Safely send data to API
 */
export async function safeFetch<T>(
  url: string,
  options?: RequestInit
): Promise<{ success: boolean; data?: T; error?: string }> {
  try {
    const response = await fetch(url, options);
    if (!response.ok) {
      const errorText = await response.text();
      return { 
        success: false, 
        error: `API Error: ${response.status} - ${errorText}` 
      };
    }
    
    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    console.error(`Fetch Error for ${url}:`, error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

/**
 * دالة مساعدة لتصفية البيانات بشكل آمن
 * Helper function to safely filter data
 */
export function safeFilter<T>(
  data: T[],
  predicate: (item: T) => boolean
): T[] {
  if (!Array.isArray(data)) {
    return [];
  }
  return data.filter(predicate);
}

/**
 * دالة مساعدة للبحث في البيانات بشكل آمن
 * Helper function to safely search in data
 */
export function safeSearch<T>(
  data: T[],
  searchTerm: string,
  searchFields: (keyof T)[]
): T[] {
  if (!Array.isArray(data) || !searchTerm) {
    return data;
  }
  
  const lowerSearchTerm = searchTerm.toLowerCase();
  return data.filter(item => 
    searchFields.some(field => {
      const value = item[field];
      if (typeof value === 'string') {
        return value.toLowerCase().includes(lowerSearchTerm);
      }
      return false;
    })
  );
}

/**
 * دالة مساعدة للفرز بشكل آمن
 * Helper function to safely sort data
 */
export function safeSort<T>(
  data: T[],
  sortField: keyof T,
  direction: 'asc' | 'desc' = 'asc'
): T[] {
  if (!Array.isArray(data)) {
    return [];
  }
  
  return [...data].sort((a, b) => {
    const aValue = a[sortField];
    const bValue = b[sortField];
    
    if (aValue === bValue) return 0;
    
    const comparison = aValue < bValue ? -1 : 1;
    return direction === 'asc' ? comparison : -comparison;
  });
}

/**
 * دالة مساعدة للترقيم الصفحات بشكل آمن
 * Helper function to safely paginate data
 */
export function safePaginate<T>(
  data: T[],
  page: number,
  pageSize: number
): { data: T[]; totalPages: number; currentPage: number } {
  if (!Array.isArray(data)) {
    return { data: [], totalPages: 0, currentPage: 1 };
  }
  
  const totalPages = Math.ceil(data.length / pageSize);
  const currentPage = Math.max(1, Math.min(page, totalPages));
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  
  return {
    data: data.slice(startIndex, endIndex),
    totalPages,
    currentPage
  };
}

/**
 * دالة مساعدة للتحقق من وجود عنصر
 * Helper function to check if item exists
 */
export function safeFind<T>(
  data: T[],
  predicate: (item: T) => boolean
): T | undefined {
  if (!Array.isArray(data)) {
    return undefined;
  }
  return data.find(predicate);
}

/**
 * دالة مساعدة للحصول على عنصر حسب المعرف
 * Helper function to get item by ID
 */
export function safeFindById<T extends { id: number | string }>(
  data: T[],
  id: number | string
): T | undefined {
  return safeFind(data, item => item.id === id);
}

/**
 * دالة مساعدة للحصول على عنصر حسب كود
 * Helper function to get item by code
 */
export function safeFindByCode<T extends { code: string }>(
  data: T[],
  code: string
): T | undefined {
  return safeFind(data, item => item.code === code);
}

/**
 * دالة مساعدة لإنشاء دالة جلب البيانات
 * Helper function to create a data fetcher
 */
export function createDataFetcher<T>(baseUrl: string) {
  return {
    getAll: () => safeFetchArray<T>(baseUrl),
    getById: (id: number | string) => safeFetchOne<T>(`${baseUrl}/${id}`),
    create: (data: T) => safeFetch<T>(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }),
    update: (id: number | string, data: Partial<T>) => safeFetch<T>(`${baseUrl}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }),
    delete: (id: number | string) => safeFetch(`${baseUrl}/${id}`, {
      method: 'DELETE'
    })
  };
}

/**
 * دالة مساعدة لمعالجة الأخطاء بشكل موحد
 * Helper function for unified error handling
 */
export function handleApiError(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  return 'حدث خطأ غير متوقع';
}

/**
 * دالة مساعدة للتحقق من صحة البيانات
 * Helper function to validate data
 */
export function validateRequired<T extends Record<string, any>>(
  data: T,
  requiredFields: (keyof T)[]
): { valid: boolean; missingFields: (keyof T)[] } {
  const missingFields = requiredFields.filter(field => {
    const value = data[field];
    return value === undefined || value === null || value === '';
  });
  
  return {
    valid: missingFields.length === 0,
    missingFields
  };
}