import { auth } from '@clerk/nextjs/server';
import { NextRequest, NextResponse } from 'next/server';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { s3Client } from '@/lib/s3';
import { createClient } from '@/lib/supabase-server';

interface QualityScore {
  overall_score: number;
  breakdown: {
    volume: {
      score: number;
      max: number;
      issues: string[];
    };
    deduplication: {
      score: number;
      max: number;
      duplicate_count: number;
      issues: string[];
    };
    avg_length: {
      score: number;
      max: number;
      avg_chars: number;
      issues: string[];
    };
    format: {
      score: number;
      max: number;
      issues: string[];
    };
  };
  total_examples: number;
  recommendations: string[];
}

async function downloadFromS3(s3Key: string): Promise<string> {
  const bucketName = process.env.NEXT_PUBLIC_S3_BUCKET_NAME || '';

  const command = new GetObjectCommand({
    Bucket: bucketName,
    Key: s3Key,
  });

  const response = await s3Client.send(command);
  const chunks: Uint8Array[] = [];

  // Read stream
  for await (const chunk of response.Body as AsyncIterable<Uint8Array>) {
    chunks.push(chunk);
  }

  const buffer = Buffer.concat(chunks);
  return buffer.toString('utf-8');
}

function parseFileContent(
  content: string,
  fileType: string
): { examples: string[]; issues: string[] } {
  const issues: string[] = [];

  try {
    if (fileType === 'application/jsonl') {
      const lines = content.split('\n').filter((l) => l.trim());
      const validLines: string[] = [];
      let validCount = 0;

      for (const line of lines) {
        try {
          const obj = JSON.parse(line);
          validLines.push(JSON.stringify(obj));
          validCount++;
        } catch {
          // Invalid JSON line
        }
      }

      const validRatio = validCount / lines.length;
      if (validRatio < 0.95) {
        issues.push(
          `Only ${(validRatio * 100).toFixed(1)}% of lines are valid JSON`
        );
      }

      return { examples: validLines, issues };
    } else if (fileType === 'text/csv') {
      const lines = content.split('\n').filter((l) => l.trim());
      return { examples: lines, issues };
    } else if (fileType === 'text/plain') {
      const lines = content
        .split('\n')
        .filter((l) => l.trim().length > 0);
      return { examples: lines, issues };
    } else {
      // PDF, DOCX - treat as plain text
      const lines = content
        .split('\n')
        .filter((l) => l.trim().length > 0);
      return { examples: lines, issues };
    }
  } catch (error) {
    issues.push(`Error parsing file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    return { examples: [], issues };
  }
}

function isGarbageLine(line: string): boolean {
  // Check if line is mostly special characters
  const specialCharCount = (line.match(/[^a-zA-Z0-9\s\-.,!?]/g) || []).length;
  const ratio = specialCharCount / line.length;
  return ratio > 0.7;
}

function calculateQualityScore(
  allExamples: string[],
  fileType: string,
  parseIssues: string[]
): QualityScore {
  const recommendations: string[] = [];
  const breakdown = {
    volume: { score: 0, max: 25, issues: [] as string[] },
    deduplication: { score: 0, max: 25, duplicate_count: 0, issues: [] as string[] },
    avg_length: { score: 0, max: 25, avg_chars: 0, issues: [] as string[] },
    format: { score: 0, max: 25, issues: [] as string[] },
  };

  // 1. VOLUME SCORE (25 points)
  const exampleCount = allExamples.length;
  if (exampleCount < 50) {
    breakdown.volume.score = 5;
    breakdown.volume.issues.push(
      `Only ${exampleCount} examples. Recommend at least 50-100 for better fine-tuning.`
    );
    recommendations.push('Increase dataset size to at least 100 examples');
  } else if (exampleCount < 200) {
    breakdown.volume.score = 15;
    breakdown.volume.issues.push(
      `${exampleCount} examples. Good start, but 200+ recommended for better results.`
    );
  } else if (exampleCount < 1000) {
    breakdown.volume.score = 20;
    breakdown.volume.issues.push(`${exampleCount} examples. Solid dataset size.`);
  } else {
    breakdown.volume.score = 25;
  }

  // 2. DEDUPLICATION SCORE (25 points)
  const uniqueExamples = new Set(allExamples);
  const duplicateCount = allExamples.length - uniqueExamples.size;
  const duplicateRatio = duplicateCount / allExamples.length;

  breakdown.deduplication.duplicate_count = duplicateCount;
  breakdown.deduplication.score = Math.round(25 * (1 - duplicateRatio));

  if (duplicateRatio > 0.1) {
    breakdown.deduplication.issues.push(
      `${(duplicateRatio * 100).toFixed(1)}% duplicates found. Consider deduplicating.`
    );
    recommendations.push('Remove duplicate entries');
  }

  // 3. AVERAGE LENGTH SCORE (25 points)
  const avgChars = allExamples.reduce((sum, ex) => sum + ex.length, 0) / allExamples.length;
  breakdown.avg_length.avg_chars = Math.round(avgChars);

  if (avgChars < 100) {
    breakdown.avg_length.score = 5;
    breakdown.avg_length.issues.push(
      `Average ${Math.round(avgChars)} chars/example. Examples may be too short.`
    );
    recommendations.push('Ensure examples have sufficient context (100+ chars)');
  } else if (avgChars < 500) {
    breakdown.avg_length.score = 15;
    breakdown.avg_length.issues.push(
      `Average ${Math.round(avgChars)} chars/example. Good length.`
    );
  } else {
    breakdown.avg_length.score = 25;
  }

  // 4. FORMAT CONSISTENCY SCORE (25 points)
  const garbageLines = allExamples.filter(isGarbageLine).length;
  const garbageRatio = garbageLines / allExamples.length;

  if (fileType === 'application/jsonl') {
    // JSONL: check if > 95% valid JSON
    const validJsonCount = allExamples.filter((ex) => {
      try {
        JSON.parse(ex);
        return true;
      } catch {
        return false;
      }
    }).length;

    const validRatio = validJsonCount / allExamples.length;
    if (validRatio > 0.95) {
      breakdown.format.score = 25;
    } else {
      breakdown.format.score = Math.round(25 * validRatio);
      breakdown.format.issues.push(
        `Only ${(validRatio * 100).toFixed(1)}% valid JSON. Fix malformed lines.`
      );
      recommendations.push('Fix invalid JSON lines in your dataset');
    }
  } else {
    // PDF, DOCX, TXT: check garbage lines
    if (garbageRatio < 0.05) {
      breakdown.format.score = 25;
    } else {
      breakdown.format.score = Math.round(25 * (1 - garbageRatio));
      breakdown.format.issues.push(
        `${(garbageRatio * 100).toFixed(1)}% garbage lines detected.`
      );
      recommendations.push('Clean up malformed or corrupted lines');
    }
  }

  // Add any parsing issues
  breakdown.format.issues.push(...parseIssues);

  const overallScore = Math.round(
    (breakdown.volume.score +
      breakdown.deduplication.score +
      breakdown.avg_length.score +
      breakdown.format.score) /
      4
  );

  return {
    overall_score: overallScore,
    breakdown,
    total_examples: allExamples.length,
    recommendations,
  };
}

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
    const supabase = await createClient();

    // Fetch dataset
    const { data: dataset, error: datasetError } = await supabase
      .from('datasets')
      .select('id, org_id')
      .eq('id', datasetId)
      .single();

    if (datasetError || !dataset) {
      return NextResponse.json(
        { error: 'Dataset not found' },
        { status: 404 }
      );
    }

    // Fetch all files for this dataset
    const { data: files, error: filesError } = await supabase
      .from('dataset_files')
      .select('*')
      .eq('dataset_id', datasetId)
      .eq('status', 'uploaded');

    if (filesError) {
      return NextResponse.json(
        { error: 'Failed to fetch files' },
        { status: 500 }
      );
    }

    if (!files || files.length === 0) {
      return NextResponse.json(
        { error: 'No uploaded files found' },
        { status: 400 }
      );
    }

    // Download and parse all files
    let allExamples: string[] = [];
    let allParseIssues: string[] = [];

    for (const file of files) {
      try {
        const content = await downloadFromS3(file.s3_key);
        const { examples, issues } = parseFileContent(content, file.file_type);
        allExamples.push(...examples);
        allParseIssues.push(...issues);
      } catch (error) {
        allParseIssues.push(
          `Error processing ${file.file_name}: ${error instanceof Error ? error.message : 'Unknown error'}`
        );
      }
    }

    if (allExamples.length === 0) {
      return NextResponse.json(
        { error: 'No valid examples found in dataset' },
        { status: 400 }
      );
    }

    // Calculate quality score
    const qualityScore = calculateQualityScore(
      allExamples,
      files[0].file_type, // Use first file's type as reference
      allParseIssues
    );

    // Update dataset with quality score
    await supabase
      .from('datasets')
      .update({ quality_score: qualityScore.overall_score })
      .eq('id', datasetId);

    return NextResponse.json(qualityScore, { status: 200 });
  } catch (error) {
    console.error('Analysis error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
