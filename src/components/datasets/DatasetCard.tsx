'use client';

import { Database, FileText } from 'lucide-react';
import { Dataset } from '@/types';
import { formatDistanceToNow } from 'date-fns';

interface DatasetCardProps {
  dataset: Dataset;
}

export function DatasetCard({ dataset }: DatasetCardProps) {
  const getQualityBadgeColor = (score?: number) => {
    if (!score) return 'bg-gray-700 text-gray-300';
    if (score >= 70) return 'bg-green-900 text-green-300';
    if (score >= 40) return 'bg-yellow-900 text-yellow-300';
    return 'bg-red-900 text-red-300';
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'ready':
        return 'bg-green-900 text-green-300';
      case 'processing':
        return 'bg-blue-900 text-blue-300';
      case 'error':
        return 'bg-red-900 text-red-300';
      default:
        return 'bg-gray-700 text-gray-300';
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return (bytes / Math.pow(k, i)).toFixed(2) + ' ' + sizes[i];
  };

  return (
    <div className="bg-[#111] border border-gray-800 rounded-lg p-6 hover:border-gray-700 transition-colors group cursor-pointer">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div className="bg-purple-900 bg-opacity-30 p-2.5 rounded-lg flex-shrink-0">
            <Database size={20} className="text-purple-400" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-white font-semibold truncate group-hover:text-purple-400 transition">
              {dataset.name}
            </h3>
            {dataset.description && (
              <p className="text-gray-500 text-sm truncate mt-1">
                {dataset.description}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="space-y-3 mb-4 pb-4 border-b border-gray-800">
        <div className="flex items-center justify-between">
          <span className="text-gray-400 text-sm">Files</span>
          <span className="text-white font-medium">{dataset.file_count}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-gray-400 text-sm">Size</span>
          <span className="text-white font-medium">
            {formatBytes(dataset.total_size_bytes)}
          </span>
        </div>
      </div>

      {/* Badges */}
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <span className={`text-xs font-medium px-2.5 py-1 rounded ${getStatusBadgeColor(dataset.status)}`}>
            {dataset.status.charAt(0).toUpperCase() + dataset.status.slice(1)}
          </span>
          {dataset.quality_score !== undefined && (
            <span className={`text-xs font-medium px-2.5 py-1 rounded ${getQualityBadgeColor(dataset.quality_score)}`}>
              Quality: {dataset.quality_score}%
            </span>
          )}
        </div>
        <span className="text-xs text-gray-500">
          {formatDistanceToNow(new Date(dataset.created_at), { addSuffix: true })}
        </span>
      </div>
    </div>
  );
}
