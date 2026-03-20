'use client';

import { Database, Zap, Rocket, Activity } from 'lucide-react';

export default function DashboardPage() {
  const stats = [
    {
      label: 'Total Datasets',
      value: 0,
      icon: Database,
      color: 'text-blue-400',
      bgColor: 'bg-blue-500 bg-opacity-10',
    },
    {
      label: 'Training Jobs',
      value: 0,
      icon: Zap,
      color: 'text-yellow-400',
      bgColor: 'bg-yellow-500 bg-opacity-10',
    },
    {
      label: 'Active Deployments',
      value: 0,
      icon: Rocket,
      color: 'text-green-400',
      bgColor: 'bg-green-500 bg-opacity-10',
    },
    {
      label: 'API Calls Today',
      value: 0,
      icon: Activity,
      color: 'text-purple-400',
      bgColor: 'bg-purple-500 bg-opacity-10',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div
              key={index}
              className="bg-[#111] border border-gray-800 rounded-lg p-6 hover:border-gray-700 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-400 font-medium">
                    {stat.label}
                  </p>
                  <p className="text-3xl font-bold text-white mt-2">
                    {stat.value}
                  </p>
                </div>
                <div className={`${stat.bgColor} p-3 rounded-lg`}>
                  <Icon size={24} className={stat.color} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Activity */}
      <div className="bg-[#111] border border-gray-800 rounded-lg p-8">
        <h3 className="text-lg font-semibold text-white mb-6">
          Recent Activity
        </h3>
        <div className="flex flex-col items-center justify-center py-12">
          <div className="text-gray-500 text-center">
            <Activity size={48} className="mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium">No activity yet</p>
            <p className="text-sm text-gray-600 mt-1">
              Get started by uploading your first dataset
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
