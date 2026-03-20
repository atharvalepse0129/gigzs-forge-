import { auth } from '@clerk/nextjs/server';
import { NextRequest, NextResponse } from 'next/server';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuidv4 } from 'uuid';
import { s3Client } from '@/lib/s3';
import { createClient } from '@/lib/supabase-server';

export async function POST(
  request: NextRequest,
  {
    params,
  }: {
    params: Promise<{ datasetId: string }>;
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

    const { datasetId } = await params;
    const body = await request.json();
    const { fileName, fileType, fileSize } = body;

    if (!fileName || !fileType || !fileSize) {
      return NextResponse.json(
        { error: 'Missing required fields: fileName, fileType, fileSize' },
        { status: 400 }
      );
    }

    if (fileSize > 500 * 1024 * 1024) {
      // 500MB limit
      return NextResponse.json(
        { error: 'File size exceeds 500MB limit' },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    // Verify dataset exists and get org_id
    const { data: dataset, error: datasetError } = await supabase
      .from('datasets')
      .select('org_id')
      .eq('id', datasetId)
      .single();

    if (datasetError || !dataset) {
      return NextResponse.json(
        { error: 'Dataset not found' },
        { status: 404 }
      );
    }

    const orgId = dataset.org_id;
    const fileId = uuidv4();
    const s3Key = `orgs/${orgId}/datasets/${datasetId}/${fileId}-${fileName}`;
    const bucketName = process.env.NEXT_PUBLIC_S3_BUCKET_NAME || '';

    if (!bucketName) {
      return NextResponse.json(
        { error: 'S3 bucket not configured' },
        { status: 500 }
      );
    }

    // Generate presigned PUT URL (15 minutes expiry)
    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: s3Key,
      ContentType: fileType,
      ContentLength: fileSize,
    });

    const uploadUrl = await getSignedUrl(s3Client, command, {
      expiresIn: 15 * 60, // 15 minutes
    });

    // Create dataset_files record
    const { data: file, error: fileError } = await supabase
      .from('dataset_files')
      .insert({
        dataset_id: datasetId,
        org_id: orgId,
        file_name: fileName,
        file_type: fileType,
        file_size_bytes: fileSize,
        s3_key: s3Key,
        status: 'uploading',
      })
      .select()
      .single();

    if (fileError) {
      console.error('File record creation error:', fileError);
      return NextResponse.json(
        { error: 'Failed to create file record' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        uploadUrl,
        fileId: file.id,
        s3Key,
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
