import { auth } from '@clerk/nextjs/server';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { Dataset } from '@/types';

// POST: Create a new dataset record
export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { name, description } = body;

    if (!name || typeof name !== 'string') {
      return NextResponse.json(
        { error: 'Invalid request: name is required' },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    // Get user's org from Clerk metadata or organization context
    // For now, we'll use a placeholder - in production, integrate with Clerk organizations
    const { data: org, error: orgError } = await supabase
      .from('organisations')
      .select('id')
      .limit(1)
      .single();

    if (orgError || !org) {
      return NextResponse.json(
        { error: 'Organisation not found' },
        { status: 404 }
      );
    }

    // Create dataset record
    const { data: dataset, error: datasetError } = await supabase
      .from('datasets')
      .insert({
        org_id: org.id,
        name: name.trim(),
        description: description?.trim() || null,
        status: 'uploading',
        file_count: 0,
        total_size_bytes: 0,
      })
      .select()
      .single();

    if (datasetError) {
      console.error('Dataset creation error:', datasetError);
      return NextResponse.json(
        { error: 'Failed to create dataset' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        id: dataset.id,
        name: dataset.name,
        description: dataset.description,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// GET: Fetch all datasets for the current org
export async function GET() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const supabase = await createClient();

    // Get user's org
    const { data: org, error: orgError } = await supabase
      .from('organisations')
      .select('id')
      .limit(1)
      .single();

    if (orgError || !org) {
      return NextResponse.json(
        { error: 'Organisation not found' },
        { status: 404 }
      );
    }

    // Fetch all datasets for org
    const { data: datasets, error: datasetsError } = await supabase
      .from('datasets')
      .select('*')
      .eq('org_id', org.id)
      .order('created_at', { ascending: false });

    if (datasetsError) {
      console.error('Datasets fetch error:', datasetsError);
      return NextResponse.json(
        { error: 'Failed to fetch datasets' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { datasets: datasets as Dataset[] },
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
