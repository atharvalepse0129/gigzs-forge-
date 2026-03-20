'use client';

import { useState, useEffect } from 'react';
import { Plus, Database } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { UploadModal } from '@/components/datasets/UploadModal';
import { DatasetCard } from '@/components/datasets/DatasetCard';
import { Dataset } from '@/types';

export default function DatasetsPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Fetch datasets
  const { data: datasetsData, isLoading, refetch } = useQuery({
    queryKey: ['datasets'],
    queryFn: async () => {
      const response = await axios.get('/api/datasets');
      return response.data.datasets as Dataset[];
    },
  });

  const datasets = datasetsData || [];

  const handleSuccess = () => {
    // Refetch datasets after successful upload
    refetch();
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Datasets</h1>
          <p className="text-gray-400 text-sm mt-1">
            Upload and manage your training data
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium transition"
        >
          <Plus size={20} />
          New Dataset
        </button>
      </div>

      {/* Upload Modal */}
      <UploadModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={handleSuccess}
      />

      {/* Datasets Grid or Empty State */}
      {isLoading ? (
        <div className="bg-[#111] border border-gray-800 rounded-lg p-16 flex flex-col items-center justify-center text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-2 border-purple-500 border-t-transparent mb-4" />
          <p className="text-gray-400">Loading datasets...</p>
        </div>
      ) : datasets.length === 0 ? (
        <div className="bg-[#111] border border-gray-800 rounded-lg p-16 flex flex-col items-center justify-center text-center">
          <div className="bg-purple-900 bg-opacity-20 p-4 rounded-lg mb-4">
            <Database size={48} className="text-purple-400" />
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">
            No datasets yet
          </h3>
          <p className="text-gray-400 mb-6 max-w-sm">
            Upload your first dataset to get started. We support PDF, CSV, DOCX,
            TXT, and JSONL files.
          </p>
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium transition"
          >
            Upload Dataset
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {datasets.map((dataset) => (
            <DatasetCard key={dataset.id} dataset={dataset} />
          ))}
        </div>
      )}
    </div>
  );
}
