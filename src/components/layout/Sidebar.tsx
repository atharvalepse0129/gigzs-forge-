'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Flame,
  LayoutDashboard,
  Database,
  Cpu,
  Rocket,
  Key,
  Settings,
} from 'lucide-react';
import { UserButton } from '@clerk/nextjs';

export function Sidebar() {
  const pathname = usePathname();

  const navItems = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/datasets', label: 'Datasets', icon: Database },
    { href: '/training', label: 'Training', icon: Cpu },
    { href: '/deployments', label: 'Deployments', icon: Rocket },
    { href: '/deployments/api-keys', label: 'API Keys', icon: Key },
    { href: '/settings', label: 'Settings', icon: Settings },
  ];

  const isActive = (href: string) => {
    if (href === '/deployments/api-keys') {
      return pathname === '/deployments/api-keys';
    }
    return pathname === href;
  };

  return (
    <aside className="w-60 bg-[#111] h-screen flex flex-col border-r border-gray-800">
      {/* Logo */}
      <div className="px-6 py-8 border-b border-gray-800">
        <div className="flex items-center gap-2">
          <Flame size={28} className="text-orange-500" />
          <h1 className="text-xl font-bold text-white">Gigzs Forge</h1>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all duration-200 ${
                active
                  ? 'bg-purple-600 bg-opacity-20 text-purple-400'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800 hover:bg-opacity-50'
              }`}
            >
              <Icon size={20} />
              <span className="font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* User Section */}
      <div className="px-4 py-6 border-t border-gray-800">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <p className="text-xs text-gray-500 truncate">Your Org</p>
          </div>
          <UserButton afterSignOutUrl="/" />
        </div>
      </div>
    </aside>
  );
}
