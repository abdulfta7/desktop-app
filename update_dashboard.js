const fs = require('fs');
const path = require('path');
const file = path.join(process.cwd(), 'src/app/page.tsx');
let content = fs.readFileSync(file, 'utf8');

// 1. Update interface
content = content.replace('totalSales: number;', 'totalSales: number;\n  totalSalesReturns: number;');

// 2. Add period state
content = content.replace('const [loading, setLoading] = useState(true);', 'const [loading, setLoading] = useState(true);\n  const [period, setPeriod] = useState(\'all\');');

// 3. Update useEffect and interval
content = content.replace(/useEffect\(\(\) => \{[\s\S]*?\}, \[\]\);/, `useEffect(() => {
    fetchStats();
    const intervalId = setInterval(() => {
      fetchStats(false);
    }, 3000);

    return () => clearInterval(intervalId);
  }, [period]);`);

// 4. Update fetchStats function
content = content.replace(/const fetchStats = async \(showLoading = true\) => \{/, 'const fetchStats = async (showLoading = true) => {');
content = content.replace(/'\/api\/dashboard\/stats'/, '`/api/dashboard/stats?period=${period}`');

// 5. Add totalSalesReturns to stats array
const statsArrayCode = `
      {
        title: 'إجمالي المرتجعات',
        value: formatCurrency(stats.totalSalesReturns ?? 0),
        change: '',
        icon: ArrowDownRight,
        gradient: 'from-red-500 to-red-600',
        bgColor: 'bg-red-50',
        textColor: 'text-red-600',
      },
      {
        title: 'إجمالي المشتريات',`;
content = content.replace('{\n        title: \'إجمالي المشتريات\',', statsArrayCode.trim());

// 6. Add Filter UI properly.
// Find the closing div for the left side of the header section
const searchStr = `<p className="text-gray-500 mt-1 mr-14 font-medium">نظرة عامة على أداء الشركة والإحصائيات المالية</p>
          </div>
        </div>`;
const replaceStr = `<p className="text-gray-500 mt-1 mr-14 font-medium">نظرة عامة على أداء الشركة والإحصائيات المالية</p>
          </div>
          
          <div className="flex gap-2">
            <button 
              onClick={() => setPeriod('today')}
              className={\`px-4 py-2 rounded-lg text-sm font-medium transition-colors \${period === 'today' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}\`}
            >
              اليوم
            </button>
            <button 
              onClick={() => setPeriod('week')}
              className={\`px-4 py-2 rounded-lg text-sm font-medium transition-colors \${period === 'week' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}\`}
            >
              الأسبوع
            </button>
            <button 
              onClick={() => setPeriod('month')}
              className={\`px-4 py-2 rounded-lg text-sm font-medium transition-colors \${period === 'month' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}\`}
            >
              الشهر
            </button>
            <button 
              onClick={() => setPeriod('all')}
              className={\`px-4 py-2 rounded-lg text-sm font-medium transition-colors \${period === 'all' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}\`}
            >
              الكل
            </button>
          </div>
        </div>`;

content = content.replace(searchStr, replaceStr);

fs.writeFileSync(file, content);
