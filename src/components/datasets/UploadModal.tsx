'use client';

import { useState, useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { X, Upload, File, Trash2, CheckCircle, AlertCircle } from 'lucide-react';
import { useUpload } from '@/hooks/useUpload';

interface UploadFile {
  file: File;
  id: string;
}

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function UploadModal({
  isOpen,
  onClose,
  onSuccess,
}: UploadModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState<UploadFile[]>([]);
  const [uploadPhase, setUploadPhase] = useState<'form' | 'progress'>('form');

  const { upload, isUploading, fileProgress, error } = useUpload();

  const acceptedFileTypes = {
    'application/pdf': ['.pdf'],
    'text/csv': ['.csv'],
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': [
      '.docx',
    ],
    'text/plain': ['.txt'],
    'application/jsonl': ['.jsonl'],
    'application/x-jsonl': ['.jsonl'],
  };

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const newFiles = acceptedFiles.map((file) => ({
        file,
        id: Math.random().toString(36).substr(2, 9),
      }));
      setFiles((prev) => [...prev, ...newFiles]);
    },
    []
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: acceptedFileTypes,
  });

  const removeFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const handleUpload = async () => {
    if (!name.trim() || files.length === 0) return;

    setUploadPhase('progress');

    try {
      await upload({
        name: name.trim(),
        description: description.trim(),
        files: files.map((f) => f.file),
      });

      // Wait a moment to show completion, then close
      setTimeout(() => {
        onSuccess?.();
        handleClose();
      }, 1500);
    } catch (err) {
      console.error('Upload error:', err);
      // Stay on progress screen to show errors
    }
  };

  const handleClose = () => {
    if (!isUploading) {
      setName('');
      setDescription('');
      setFiles([]);
      setUploadPhase('form');
      onClose();
    }
  };

  const allFilesDone =
    fileProgress.length > 0 &&
    fileProgress.every((f) => f.status === 'done' || f.status === 'error');

  const hasErrors = fileProgress.some((f) => f.status === 'error');

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 z-40"
        onClick={handleClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-[#111] border border-gray-800 rounded-lg max-w-lg w-full max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="sticky top-0 bg-[#111] border-b border-gray-800 p-6 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">Upload Dataset</h2>
            <button
              onClick={handleClose}
              disabled={isUploading}
              className="text-gray-400 hover:text-gray-200 transition disabled:opacity-50"
            >
              <X size={20} />
            </button>
          </div>

          {/* Content */}
          <div className="p-6">
            {uploadPhase === 'form' ? (
              // Form View
              <div className="space-y-6">
                {/* Dataset Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Dataset Name *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="My training dataset"
                    className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition"
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Description (optional)
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe your dataset..."
                    rows={3}
                    className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition resize-none"
                  />
                </div>

                {/* Drop Zone */}
                <div
                  {...getRootProps()}
                  className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition ${
                    isDragActive
                      ? 'border-purple-500 bg-purple-500 bg-opacity-5'
                      : 'border-gray-700 hover:border-gray-600 bg-gray-900 bg-opacity-30'
                  }`}
                >
                  <input {...getInputProps()} />
                  <Upload size={32} className="mx-auto mb-3 text-gray-400" />
                  <p className="text-gray-300 font-medium">
                    {isDragActive ? 'Drop files here' : 'Drag & drop files here'}
                  </p>
                  <p className="text-gray-500 text-sm mt-1">
                    or click to select files
                  </p>
                  <p className="text-gray-600 text-xs mt-3">
                    Supported: PDF, CSV, DOCX, TXT, JSONL
                  </p>
                </div>

                {/* Files List */}
                {files.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-gray-300">
                      Selected files ({files.length})
                    </p>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {files.map((f) => (
                        <div
                          key={f.id}
                          className="flex items-center justify-between bg-gray-900 border border-gray-700 rounded-lg p-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <File size={18} className="text-gray-500 flex-shrink-0" />
                            <div className="min-w-0">
                              <p className="text-sm text-gray-300 truncate">
                                {f.file.name}
                              </p>
                              <p className="text-xs text-gray-500">
                                {(f.file.size / 1024 / 1024).toFixed(2)} MB
                              </p>
                            </div>
                          </div>
                          <button
                            onClick={() => removeFile(f.id)}
                            className="text-gray-500 hover:text-red-400 transition flex-shrink-0"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              // Progress View
              <div className="space-y-6">
                <div>
                  <p className="text-sm text-gray-400 mb-4">
                    Uploading {files.length} file{files.length !== 1 ? 's' : ''}...
                  </p>

                  <div className="space-y-3">
                    {fileProgress.map((fp) => (
                      <div key={fp.fileId} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            {fp.status === 'done' && (
                              <CheckCircle size={18} className="text-green-400 flex-shrink-0" />
                            )}
                            {fp.status === 'error' && (
                              <AlertCircle size={18} className="text-red-400 flex-shrink-0" />
                            )}
                            {(fp.status === 'uploading' || fp.status === 'confirming') && (
                              <div className="w-4 h-4 rounded-full border-2 border-purple-500 border-t-transparent animate-spin flex-shrink-0" />
                            )}
                            {fp.status === 'pending' && (
                              <div className="w-4 h-4 rounded-full border-2 border-gray-600 flex-shrink-0" />
                            )}
                            <span className="text-sm text-gray-300 truncate">
                              {fp.fileName}
                            </span>
                          </div>
                          <span className="text-xs text-gray-500 flex-shrink-0 ml-2">
                            {fp.progress}%
                          </span>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full bg-gray-800 rounded-full h-2 overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${
                              fp.status === 'error'
                                ? 'bg-red-500'
                                : fp.status === 'done'
                                  ? 'bg-green-500'
                                  : 'bg-purple-500'
                            }`}
                            style={{ width: `${fp.progress}%` }}
                          />
                        </div>

                        {/* Status Text */}
                        {fp.status === 'uploading' && (
                          <p className="text-xs text-gray-500">
                            Uploading to storage...
                          </p>
                        )}
                        {fp.status === 'confirming' && (
                          <p className="text-xs text-gray-500">
                            Confirming upload...
                          </p>
                        )}
                        {fp.status === 'done' && (
                          <p className="text-xs text-green-400">
                            Upload complete
                          </p>
                        )}
                        {fp.status === 'error' && (
                          <p className="text-xs text-red-400">
                            {fp.error || 'Upload failed'}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Error Banner */}
                {error && (
                  <div className="bg-red-900 bg-opacity-20 border border-red-700 rounded-lg p-3">
                    <p className="text-sm text-red-300">{error}</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="sticky bottom-0 bg-[#111] border-t border-gray-800 p-6 flex gap-3 justify-end">
            {uploadPhase === 'form' ? (
              <>
                <button
                  onClick={handleClose}
                  className="px-4 py-2 text-gray-300 hover:text-gray-100 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpload}
                  disabled={!name.trim() || files.length === 0}
                  className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Upload
                </button>
              </>
            ) : (
              <>
                {allFilesDone && (
                  <button
                    onClick={handleClose}
                    className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium transition"
                  >
                    {hasErrors ? 'Close' : 'Done'}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
