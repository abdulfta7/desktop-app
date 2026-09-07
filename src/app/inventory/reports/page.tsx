'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BarChart3, Package, AlertTriangle, Download, Filter } from 'lucide-react';

interface InventoryItem {
  product_id: number;
  product_code: string;
  product_name: string;
  barcode?: string;
  category_id?: number;
  category_name?: string;
  unit_id?: number;
  unit_name?: string;
  warehouse_id: number;
  warehouse_code: string;
  warehouse_name: string;
  current_quantity: number;
  current_cost: number;
  average_cost: number;
  purchase_price: number;
  sale_price: number;
  min_stock: number;
  product_status: string;
  stock_level: string;
}

interface Warehouse {
  id: number;
  code: string;
  name: string;
}

interface Category {
  id: number;
  code: string;
  name: string;
}

export default function InventoryReportsPage() {
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<InventoryItem[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  
  // فلاتر
  const [selectedWarehouse, setSelectedWarehouse] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // إحصائيات
  const [statistics, setStatistics] = useState({
    totalItems: 0,
    totalQuantity: 0,
    totalValue: 0,
    lowStockItems: 0,
    outOfStockItems: 0
  });

  useEffect(() => {
    fetchWarehouses();
    fetchCategories();
    fetchInventoryData();
  }, []);

  useEffect(() => {
    filterItems();
    calculateStatistics();
  }, [inventoryItems, selectedWarehouse, selectedCategory, lowStockOnly, searchTerm]);

  const fetchWarehouses = async () => {
    try {
      const response = await fetch('/api/warehouses');
      const data = await response.json();
      setWarehouses(data.success ? data.data : (Array.isArray(data) ? data : []));
    } catch (error) {
      console.error('Error fetching warehouses:', error);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/categories');
      const data = await response.json();
      setCategories(data);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const fetchInventoryData = async () => {
    try {
      const params = new URLSearchParams();
      if (selectedWarehouse) params.append('warehouseId', selectedWarehouse);
      if (selectedCategory) params.append('categoryId', selectedCategory);
      if (lowStockOnly) params.append('lowStockOnly', 'true');

      const response = await fetch(`/api/reports/inventory-balance?${params}`);
      const data = await response.json();
      setInventoryItems(data.items || []);
    } catch (error) {
      console.error('Error fetching inventory data:', error);
    }
  };

  const filterItems = () => {
    let filtered = [...inventoryItems];

    if (searchTerm) {
      filtered = filtered.filter(item =>
        item.product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.product_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.barcode && item.barcode.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    setFilteredItems(filtered);
  };

  const calculateStatistics = () => {
    const stats = {
      totalItems: filteredItems.length,
      totalQuantity: filteredItems.reduce((sum, item) => sum + item.current_quantity, 0),
      totalValue: filteredItems.reduce((sum, item) => sum + (item.current_quantity * item.average_cost), 0),
      lowStockItems: filteredItems.filter(item => item.stock_level === 'low').length,
      outOfStockItems: filteredItems.filter(item => item.stock_level === 'critical').length
    };
    setStatistics(stats);
  };

  const getStockLevelColor = (level: string) => {
    const colors: { [key: string]: string } = {
      'normal': 'bg-green-100 text-green-800',
      'low': 'bg-yellow-100 text-yellow-800',
      'critical': 'bg-red-100 text-red-800'
    };
    return colors[level] || 'bg-gray-100 text-gray-800';
  };

  const getStockLevelLabel = (level: string) => {
    const labels: { [key: string]: string } = {
      'normal': 'طبيعي',
      'low': 'منخفض',
      'critical': 'حرج'
    };
    return labels[level] || level;
  };

  const handleExport = () => {
    // تحويل البيانات إلى CSV
    const headers = ['كود الصنف', 'اسم الصنف', 'المخزن', 'الكمية', 'التكلفة', 'القيمة', 'الحد الأدنى', 'مستوى المخزون'];
    const rows = filteredItems.map(item => [
      item.product_code,
      item.product_name,
      item.warehouse_name,
      item.current_quantity.toFixed(2),
      item.average_cost.toFixed(2),
      (item.current_quantity * item.average_cost).toFixed(2),
      item.min_stock.toFixed(2),
      getStockLevelLabel(item.stock_level)
    ]);

    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `inventory_report_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  return (
    <div className="container mx-auto p-6" dir="rtl">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <BarChart3 className="w-8 h-8" />
          تقارير المخزون
        </h1>
        <Button onClick={handleExport} className="flex items-center gap-2">
          <Download className="w-4 h-4" />
          تصدير
        </Button>
      </div>

      {/* فلاتر البحث */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex gap-4 items-end flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium mb-2">بحث</label>
              <Input
                placeholder="ابحث بالصنف أو الكود أو الباركود..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="w-48">
              <label className="block text-sm font-medium mb-2">المخزن</label>
              <Select value={selectedWarehouse} onValueChange={setSelectedWarehouse}>
                <SelectTrigger>
                  <SelectValue placeholder="كل المخازن" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">كل المخازن</SelectItem>
                  {warehouses.map(wh => (
                    <SelectItem key={wh.id} value={wh.id.toString()}>
                      {wh.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-48">
              <label className="block text-sm font-medium mb-2">التصنيف</label>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="كل التصنيفات" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">كل التصنيفات</SelectItem>
                  {categories.map(cat => (
                    <SelectItem key={cat.id} value={cat.id.toString()}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="lowStockOnly"
                checked={lowStockOnly}
                onChange={(e) => setLowStockOnly(e.target.checked)}
                className="w-4 h-4"
              />
              <label htmlFor="lowStockOnly" className="text-sm font-medium">
                المخزون المنخفض فقط
              </label>
            </div>
            <Button onClick={fetchInventoryData} variant="outline" className="flex items-center gap-2">
              <Filter className="w-4 h-4" />
              تطبيق الفلاتر
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* إحصائيات */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <Package className="w-5 h-5 text-gray-500" />
              <div>
                <div className="text-sm text-gray-500">إجمالي الأصناف</div>
                <div className="text-2xl font-bold">{statistics.totalItems}</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <Package className="w-5 h-5 text-blue-500" />
              <div>
                <div className="text-sm text-gray-500">إجمالي الكمية</div>
                <div className="text-2xl font-bold">{statistics.totalQuantity.toFixed(2)}</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-green-500" />
              <div>
                <div className="text-sm text-gray-500">قيمة المخزون</div>
                <div className="text-2xl font-bold">{statistics.totalValue.toFixed(2)}</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-yellow-500" />
              <div>
                <div className="text-sm text-gray-500">مخزون منخفض</div>
                <div className="text-2xl font-bold text-yellow-600">{statistics.lowStockItems}</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              <div>
                <div className="text-sm text-gray-500">نفذ من المخزون</div>
                <div className="text-2xl font-bold text-red-600">{statistics.outOfStockItems}</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* جدول المخزون */}
      <Card>
        <CardHeader>
          <CardTitle>رصيد المخزون</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-right p-3 font-medium">كود الصنف</th>
                  <th className="text-right p-3 font-medium">اسم الصنف</th>
                  <th className="text-right p-3 font-medium">المخزن</th>
                  <th className="text-right p-3 font-medium">الكمية</th>
                  <th className="text-right p-3 font-medium">التكلفة</th>
                  <th className="text-right p-3 font-medium">القيمة</th>
                  <th className="text-right p-3 font-medium">الحد الأدنى</th>
                  <th className="text-right p-3 font-medium">مستوى المخزون</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => (
                  <tr key={`${item.product_id}-${item.warehouse_id}`} className="border-b hover:bg-gray-50">
                    <td className="p-3 font-medium">{item.product_code}</td>
                    <td className="p-3">
                      <div className="font-medium">{item.product_name}</div>
                      <div className="text-sm text-gray-500">{item.barcode || ''}</div>
                    </td>
                    <td className="p-3">
                      <div className="font-medium">{item.warehouse_name}</div>
                      <div className="text-sm text-gray-500">{item.warehouse_code}</div>
                    </td>
                    <td className="p-3 font-medium">{item.current_quantity.toFixed(2)}</td>
                    <td className="p-3">{item.average_cost.toFixed(2)}</td>
                    <td className="p-3 font-medium">{(item.current_quantity * item.average_cost).toFixed(2)}</td>
                    <td className="p-3">{item.min_stock.toFixed(2)}</td>
                    <td className="p-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStockLevelColor(item.stock_level)}`}>
                        {getStockLevelLabel(item.stock_level)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}