'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Layout } from '@/components/layout/layout';
import { Package, Plus, Edit, Trash, Search, DollarSign, Barcode } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface Product {
  id: number;
  code: string;
  name: string;
  barcode: string;
  category_name: string;
  unit_name: string;
  purchase_price: number;
  average_cost: number;
  sale_price: number;
  min_stock: number;
  tax_rate: number;
  status: string;
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    barcode: '',
    category_name: '',
    unit_name: '',
    purchase_price: '0',
    average_cost: '0',
    sale_price: '0',
    min_stock: '0',
    tax_rate: '0',
    status: 'active',
    initial_warehouse_id: '',
    initial_quantity: '0'
  });
  const [warehouses, setWarehouses] = useState<any[]>([]);

  useEffect(() => {
    loadProducts();
    fetchWarehouses();
  }, []);

  const fetchWarehouses = async () => {
    try {
      const response = await fetch('/api/warehouses');
      const result = await response.json();
      if (result.success) setWarehouses(result.data);
    } catch (error) {
      console.error('خطأ في جلب المخازن:', error);
    }
  };

  const loadProducts = async () => {
    try {
      const response = await fetch('/api/products');
      const result = await response.json();
      
      if (result.success) {
        setProducts(result.data);
      }
    } catch (error) {
      console.error('خطأ في جلب الأصناف:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.barcode?.includes(searchTerm)
  );

  const handleDelete = async (productId: number) => {
    if (!confirm('هل أنت متأكد من حذف هذا الصنف؟')) return;

    try {
      const response = await fetch(`/api/products/${productId}`, {
        method: 'DELETE',
      });

      const result = await response.json();

      if (result.success) {
        loadProducts();
      } else {
        alert(result.error || 'حدث خطأ في الحذف');
      }
    } catch (error) {
      alert('حدث خطأ في الاتصال');
    }
  };

  const handleEdit = (product: Product) => {
    setSelectedProduct(product);
    setFormData({
      code: product.code || '',
      name: product.name || '',
      barcode: product.barcode || '',
      category_name: product.category_name || '',
      unit_name: product.unit_name || '',
      purchase_price: product.purchase_price?.toString() || '0',
      average_cost: product.average_cost?.toString() || '0',
      sale_price: product.sale_price?.toString() || '0',
      min_stock: product.min_stock?.toString() || '0',
      tax_rate: product.tax_rate?.toString() || '0',
      status: product.status || 'active',
      initial_warehouse_id: '',
      initial_quantity: '0'
    });
    setShowAddModal(true);
  };

  const handleOpenAddModal = () => {
    setSelectedProduct(null);
    setFormData({
      code: '',
      name: '',
      barcode: '',
      category_name: '',
      unit_name: '',
      purchase_price: '0',
      average_cost: '0',
      sale_price: '0',
      min_stock: '0',
      tax_rate: '0',
      status: 'active',
      initial_warehouse_id: '',
      initial_quantity: '0'
    });
    setShowAddModal(true);
  };

  const handleSubmit = async () => {
    try {
      const url = selectedProduct 
        ? `/api/products/${selectedProduct.id}`
        : '/api/products';
      
      const method = selectedProduct ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          purchase_price: parseFloat(formData.purchase_price) || 0,
          average_cost: parseFloat(formData.average_cost) || 0,
          sale_price: parseFloat(formData.sale_price) || 0,
          min_stock: parseInt(formData.min_stock) || 0,
          tax_rate: parseFloat(formData.tax_rate) || 0,
          initial_warehouse_id: formData.initial_warehouse_id,
          initial_quantity: formData.initial_quantity
        })
      });

      if (response.ok) {
        setShowAddModal(false);
        loadProducts();
      } else {
        const err = await response.json();
        alert(err.error || 'حدث خطأ في الحفظ');
      }
    } catch (error) {
      alert('حدث خطأ في الاتصال');
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">جاري التحميل...</div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6 animate-fade-in p-2">
        <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3 text-gray-800">
              <div className="bg-indigo-100 p-2 rounded-xl">
                <Package className="w-8 h-8 text-indigo-600" />
              </div>
              <span className="text-gradient">إدارة الأصناف</span>
            </h1>
            <p className="text-gray-500 mt-1 mr-14">إدارة المخزون والأسعار</p>
          </div>
          <Button onClick={handleOpenAddModal} className="flex items-center gap-2 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 shadow-md hover:shadow-lg transition-all rounded-xl px-6 py-5 h-auto text-base">
            <Plus className="w-5 h-5 ml-1" />
            إضافة صنف
          </Button>
        </div>

        <Card className="card-premium overflow-hidden border-0">
          <CardHeader className="bg-gray-50/50 border-b border-gray-100 py-4">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <CardTitle className="text-lg font-semibold text-gray-700 flex items-center gap-2">
                <Package className="h-5 w-5 text-gray-400" />
                قائمة الأصناف
              </CardTitle>
              <div className="relative w-full md:w-auto">
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <Input
                  placeholder="ابحث بالاسم، الكود، الباركود..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pr-10 w-full md:w-80 h-11 bg-white border-gray-200 rounded-xl shadow-sm focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-right">
                <thead className="bg-gray-50/80 text-gray-600 font-medium">
                  <tr>
                    <th className="px-6 py-4 rounded-tr-lg">الكود</th>
                    <th className="px-6 py-4">اسم الصنف</th>
                    <th className="px-6 py-4">الباركود</th>
                    <th className="px-6 py-4">التصنيف</th>
                    <th className="px-6 py-4">الوحدة</th>
                    <th className="px-6 py-4">الأسعار والتكلفة</th>
                    <th className="px-6 py-4">الضريبة</th>
                    <th className="px-6 py-4">الحالة</th>
                    <th className="px-6 py-4 rounded-tl-lg text-left">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {filteredProducts.map((product) => (
                    <tr key={product.id} className="hover:bg-indigo-50/30 transition-colors group">
                      <td className="px-6 py-4 font-semibold text-gray-700">{product.code}</td>
                      <td className="px-6 py-4 font-bold text-gray-800">{product.name}</td>
                      <td className="px-6 py-4">
                        {product.barcode ? (
                          <div className="flex items-center gap-1 text-sm text-gray-600 bg-gray-50 px-2 py-1 rounded-md w-fit">
                            <Barcode className="h-3 w-3 text-indigo-500" />
                            <span dir="ltr">{product.barcode}</span>
                          </div>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {product.category_name ? (
                          <span className="px-2.5 py-1 rounded-md bg-purple-50 text-purple-700 text-xs font-medium border border-purple-100">
                            {product.category_name}
                          </span>
                        ) : '-'}
                      </td>
                      <td className="px-6 py-4 text-gray-600">{product.unit_name || '-'}</td>
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-4 text-xs">
                            <span className="text-gray-500">الشراء:</span>
                            <span className="font-medium text-gray-700">{product.purchase_price.toLocaleString()} ج.م</span>
                          </div>
                          <div className="flex items-center justify-between gap-4 text-xs">
                            <span className="text-gray-500">التكلفة:</span>
                            <span className="font-medium text-amber-600">{product.average_cost.toLocaleString()} ج.م</span>
                          </div>
                          <div className="flex items-center justify-between gap-4 text-xs">
                            <span className="text-gray-500">البيع:</span>
                            <span className="font-bold text-emerald-600">{product.sale_price.toLocaleString()} ج.م</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 font-medium text-gray-700">{product.tax_rate}%</td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                          product.status === 'active' 
                            ? 'bg-emerald-50 text-emerald-600 border-emerald-200' 
                            : 'bg-rose-50 text-rose-600 border-rose-200'
                        }`}>
                          {product.status === 'active' ? 'نشط' : 'غير نشط'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-blue-500 hover:bg-blue-50 hover:text-blue-700 h-8 w-8 p-0 rounded-lg shadow-sm border border-transparent hover:border-blue-200"
                            onClick={() => handleEdit(product)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-rose-500 hover:bg-rose-50 hover:text-rose-700 h-8 w-8 p-0 rounded-lg shadow-sm border border-transparent hover:border-rose-200"
                            onClick={() => handleDelete(product.id)}
                          >
                            <Trash className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* نافذة الإضافة/التعديل */}
        {showAddModal && (
          <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in p-4">
            <Card className="w-full max-w-3xl shadow-2xl border-0 overflow-hidden rounded-2xl animate-slide-in">
              <CardHeader className="bg-gradient-to-r from-indigo-500 to-indigo-600 text-white p-6">
                <CardTitle className="text-xl flex items-center gap-2">
                  <Package className="w-5 h-5" />
                  {selectedProduct ? 'تعديل بيانات الصنف' : 'إضافة صنف جديد'}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 bg-gray-50 max-h-[75vh] overflow-y-auto custom-scrollbar">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  <div className="space-y-2 lg:col-span-1">
                    <label className="text-sm font-semibold text-gray-700">كود الصنف</label>
                    <Input
                      value={formData.code}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                      placeholder="كود مميز"
                      className="bg-white rounded-xl h-11 border-gray-200"
                    />
                  </div>
                  <div className="space-y-2 lg:col-span-2">
                    <label className="text-sm font-semibold text-gray-700">اسم الصنف</label>
                    <Input
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="اسم الصنف"
                      className="bg-white rounded-xl h-11 border-gray-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">الباركود</label>
                    <Input
                      value={formData.barcode}
                      onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                      placeholder="الباركود"
                      className="bg-white rounded-xl h-11 border-gray-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">التصنيف</label>
                    <Input
                      value={formData.category_name}
                      onChange={(e) => setFormData({ ...formData, category_name: e.target.value })}
                      placeholder="التصنيف"
                      className="bg-white rounded-xl h-11 border-gray-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">الوحدة</label>
                    <Input
                      value={formData.unit_name}
                      onChange={(e) => setFormData({ ...formData, unit_name: e.target.value })}
                      placeholder="الوحدة"
                      className="bg-white rounded-xl h-11 border-gray-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">سعر الشراء</label>
                    <Input
                      type="number"
                      value={formData.purchase_price}
                      onChange={(e) => setFormData({ ...formData, purchase_price: e.target.value })}
                      placeholder="0.00"
                      className="bg-white rounded-xl h-11 border-gray-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">متوسط التكلفة</label>
                    <Input
                      type="number"
                      value={formData.average_cost}
                      onChange={(e) => setFormData({ ...formData, average_cost: e.target.value })}
                      placeholder="0.00"
                      className="bg-white rounded-xl h-11 border-gray-200"
                      disabled={!!selectedProduct} // يتم حسابه تلقائيا، ممكن فتحه عند الإضافة فقط
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">سعر البيع</label>
                    <Input
                      type="number"
                      value={formData.sale_price}
                      onChange={(e) => setFormData({ ...formData, sale_price: e.target.value })}
                      placeholder="0.00"
                      className="bg-white rounded-xl h-11 border-gray-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">الحد الأدنى للمخزون</label>
                    <Input
                      type="number"
                      value={formData.min_stock}
                      onChange={(e) => setFormData({ ...formData, min_stock: e.target.value })}
                      placeholder="0"
                      className="bg-white rounded-xl h-11 border-gray-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">نسبة الضريبة (%)</label>
                    <Input
                      type="number"
                      value={formData.tax_rate}
                      onChange={(e) => setFormData({ ...formData, tax_rate: e.target.value })}
                      placeholder="0"
                      className="bg-white rounded-xl h-11 border-gray-200"
                    />
                  </div>
                  <div className="flex items-center gap-3 bg-white p-4 rounded-xl border border-gray-200 mt-2">
                    <input
                      type="checkbox"
                      id="isActiveProduct"
                      checked={formData.status === 'active'}
                      onChange={(e) => setFormData({ ...formData, status: e.target.checked ? 'active' : 'inactive' })}
                      className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500 border-gray-300"
                    />
                    <label htmlFor="isActiveProduct" className="text-sm font-bold text-gray-700 cursor-pointer">
                      صنف نشط
                    </label>
                  </div>

                  {!selectedProduct && (
                    <>
                      <div className="space-y-2 lg:col-span-1">
                        <label className="text-sm font-semibold text-gray-700">المخزن الافتتاحي</label>
                        <Select
                          value={formData.initial_warehouse_id}
                          onValueChange={(value) => setFormData({ ...formData, initial_warehouse_id: value })}
                        >
                          <SelectTrigger className="bg-white rounded-xl h-11 border-gray-200">
                            <SelectValue placeholder="اختر المخزن" />
                          </SelectTrigger>
                          <SelectContent className="rounded-xl shadow-lg border-0">
                            {warehouses.map(w => (
                              <SelectItem key={w.id} value={w.id.toString()}>
                                {w.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2 lg:col-span-1">
                        <label className="text-sm font-semibold text-gray-700">الرصيد الافتتاحي</label>
                        <Input
                          type="number"
                          value={formData.initial_quantity}
                          onChange={(e) => setFormData({ ...formData, initial_quantity: e.target.value })}
                          placeholder="0"
                          className="bg-white rounded-xl h-11 border-gray-200"
                          min="0"
                        />
                      </div>
                    </>
                  )}
                </div>
                <div className="flex gap-3 justify-end mt-8 pt-6 border-t border-gray-200">
                  <Button variant="outline" onClick={() => setShowAddModal(false)} className="rounded-xl px-6 h-11 font-medium text-gray-600 bg-white">
                    إلغاء
                  </Button>
                  <Button onClick={handleSubmit} className="rounded-xl px-8 h-11 font-medium bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-200">
                    {selectedProduct ? 'تحديث الصنف' : 'إضافة الصنف'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </Layout>
  );
}