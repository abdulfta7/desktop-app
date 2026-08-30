'use client';

import { Bell, Search, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function Header() {
  return (
    <header className="flex h-20 items-center justify-between bg-white/80 backdrop-blur-md px-8 shadow-sm border-b border-gray-100 z-10 sticky top-0">
      <div className="flex items-center gap-4">
        <div className="relative group">
          <Search className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 group-hover:text-primary-500 transition-colors" />
          <Input
            type="search"
            placeholder="بحث سريع..."
            className="w-72 pr-11 bg-gray-50/50 border-gray-200 focus:bg-white rounded-xl h-11 transition-all shadow-inner focus:shadow-md"
          />
        </div>
      </div>

      <div className="flex items-center gap-5">
        <Button variant="ghost" size="icon" className="relative text-gray-500 hover:text-primary-600 hover:bg-primary-50 rounded-full h-11 w-11 transition-colors">
          <Bell className="h-5 w-5" />
          <span className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-rose-500 border-2 border-white shadow-sm"></span>
        </Button>
        
        <div className="flex items-center gap-4 border-r border-gray-200 pr-5 cursor-pointer group">
          <div className="text-left hidden sm:block">
            <p className="text-sm font-bold text-gray-800 group-hover:text-primary-600 transition-colors">مدير النظام</p>
            <p className="text-xs text-gray-500 font-medium">admin@alnajah.com</p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-primary-500 to-primary-600 shadow-md group-hover:shadow-lg transition-all transform group-hover:scale-105">
            <User className="h-5 w-5 text-white" />
          </div>
        </div>
      </div>
    </header>
  );
}