import { auth } from '@clerk/nextjs/server';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';

export async function POST(
  request: NextRequest,
  {
    params,
  }: {
    params: Promise<{ datasetId: string; fileId: string }>;
  }
) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { datasetId, fileId } = await params;

    const supabase = await createClient();

    // Get the file record
    const { data: file, error: fileError } = await supabase
      .from('dataset_files')
      .select('*')
      .eq('id', fileId)
      .eq('dataset_id', datasetId)
      .single();

    if (fileError || !file) {
      return NextResponse.json(
        { error: 'File not found' },
        { status: 404 }
      );
    }

    // Update file status to 'uploaded'
    const { error: updateFileError } = await supabase
      .from('dataset_files')
      .update({ status: 'uploaded' })
      .eq('id', fileId);

    if (updateFileError) {
      console.error('File update error:', updateFileError);
      return NextResponse.json(
        { error: 'Failed to update file status' },
        { status: 500 }
      );
    }

    // Get current file count for dataset
    const { data: dataset, error: datasetError } = await supabase
      .from('datasets')
      .select('file_count, total_size_bytes')
      .eq('id', datasetId)
      .single();

    if (datasetError || !dataset) {
      return NextResponse.json(
        { error: 'Dataset not found' },
        { status: 404 }
      );
    }

    // Update dataset file_count and total_size_bytes
    const newFileCount = (dataset.file_count || 0) + 1;
    const newTotalSize =
      (dataset.total_size_bytes || 0) + (file.file_size_bytes || 0);

    const { error: updateDatasetError } = await supabase
      .from('datasets')
      .update({
        file_count: newFileCount,
        total_size_bytes: newTotalSize,
      })
      .eq('id', datasetId);

    if (updateDatasetError) {
      console.error('Dataset update error:', updateDatasetError);
      return NextResponse.json(
        { error: 'Failed to update dataset' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        message: 'File confirmed successfully',
        fileId,
        fileCount: newFileCount,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
