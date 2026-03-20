'use client';

import { useState, useCallback } from 'react';
import { useMutation } from '@tanstack/react-query';
import axios from 'axios';

interface FileProgress {
  fileId: string;
  fileName: string;
  progress: number;
  status: 'pending' | 'uploading' | 'confirming' | 'done' | 'error';
  error?: string;
}

interface UploadResponse {
  uploadUrl: string;
  fileId: string;
  s3Key: string;
}

interface ConfirmResponse {
  message: string;
  fileId: string;
  fileCount: number;
}

export function useUpload() {
  const [fileProgress, setFileProgress] = useState<Map<string, FileProgress>>(
    new Map()
  );
  const [error, setError] = useState<string | null>(null);

  // Create dataset mutation
  const createDatasetMutation = useMutation({
    mutationFn: async (data: { name: string; description: string }) => {
      const response = await axios.post('/api/datasets', data);
      return response.data;
    },
  });

  // Get presigned URL mutation
  const getPresignedUrlMutation = useMutation({
    mutationFn: async (data: {
      datasetId: string;
      fileName: string;
      fileType: string;
      fileSize: number;
    }) => {
      const response = await axios.post(
        `/api/datasets/${data.datasetId}/upload-url`,
        {
          fileName: data.fileName,
          fileType: data.fileType,
          fileSize: data.fileSize,
        }
      );
      return response.data as UploadResponse;
    },
  });

  // Upload file to S3 mutation
  const uploadToS3Mutation = useMutation({
    mutationFn: async (data: {
      fileId: string;
      uploadUrl: string;
      file: File;
      onProgress: (progress: number) => void;
    }) => {
      await axios.put(data.uploadUrl, data.file, {
        headers: {
          'Content-Type': data.file.type,
        },
        onUploadProgress: (progressEvent) => {
          const total = progressEvent.total || data.file.size;
          const current = progressEvent.loaded;
          const progress = Math.round((current / total) * 100);
          data.onProgress(progress);
        },
      });
    },
  });

  // Confirm file mutation
  const confirmFileMutation = useMutation({
    mutationFn: async (data: { datasetId: string; fileId: string }) => {
      const response = await axios.post(
        `/api/datasets/${data.datasetId}/files/${data.fileId}/confirm`
      );
      return response.data as ConfirmResponse;
    },
  });

  const updateFileProgress = useCallback(
    (fileId: string, updates: Partial<FileProgress>) => {
      setFileProgress((prev) => {
        const newMap = new Map(prev);
        const current = newMap.get(fileId) || {
          fileId,
          fileName: '',
          progress: 0,
          status: 'pending' as const,
        };
        newMap.set(fileId, { ...current, ...updates });
        return newMap;
      });
    },
    []
  );

  const upload = useCallback(
    async (data: {
      name: string;
      description: string;
      files: File[];
    }) => {
      try {
        setError(null);

        // Initialize file progress for all files
        data.files.forEach((file, index) => {
          const tempId = `temp-${index}`;
          updateFileProgress(tempId, {
            fileName: file.name,
            status: 'pending',
            progress: 0,
          });
        });

        // Step 1: Create dataset
        const datasetResponse = await createDatasetMutation.mutateAsync({
          name: data.name,
          description: data.description,
        });

        const datasetId = datasetResponse.id;

        // Step 2: Upload all files in parallel
        const uploadPromises = data.files.map(async (file, index) => {
          const tempId = `temp-${index}`;

          try {
            // Update status to "uploading"
            updateFileProgress(tempId, { status: 'uploading' });

            // Get presigned URL
            const presignedData = await getPresignedUrlMutation.mutateAsync({
              datasetId,
              fileName: file.name,
              fileType: file.type,
              fileSize: file.size,
            });

            const fileId = presignedData.fileId;

            // Replace temp ID with actual file ID
            setFileProgress((prev) => {
              const newMap = new Map(prev);
              const tempData = newMap.get(tempId);
              if (tempData) {
                newMap.delete(tempId);
                newMap.set(fileId, { ...tempData, fileId });
              }
              return newMap;
            });

            // Upload to S3
            await uploadToS3Mutation.mutateAsync({
              fileId,
              uploadUrl: presignedData.uploadUrl,
              file,
              onProgress: (progress) => {
                updateFileProgress(fileId, { progress });
              },
            });

            // Confirm upload
            updateFileProgress(fileId, { status: 'confirming', progress: 100 });

            await confirmFileMutation.mutateAsync({
              datasetId,
              fileId,
            });

            // Mark as done
            updateFileProgress(fileId, { status: 'done', progress: 100 });
          } catch (err) {
            const errorMessage =
              err instanceof Error ? err.message : 'Upload failed';
            updateFileProgress(tempId, {
              status: 'error',
              error: errorMessage,
            });
            throw err;
          }
        });

        await Promise.all(uploadPromises);

        return {
          success: true,
          datasetId,
        };
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : 'Upload process failed';
        setError(errorMessage);
        throw err;
      }
    },
    [
      createDatasetMutation,
      getPresignedUrlMutation,
      uploadToS3Mutation,
      confirmFileMutation,
      updateFileProgress,
    ]
  );

  const isUploading =
    createDatasetMutation.isPending ||
    getPresignedUrlMutation.isPending ||
    uploadToS3Mutation.isPending ||
    confirmFileMutation.isPending ||
    Array.from(fileProgress.values()).some(
      (f) => f.status === 'uploading' || f.status === 'confirming'
    );

  return {
    upload,
    isUploading,
    fileProgress: Array.from(fileProgress.values()),
    error,
  };
}
