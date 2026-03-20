-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Organizations table
CREATE TABLE organisations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  clerk_org_id TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  industry TEXT,
  plan TEXT DEFAULT 'free',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Datasets table
CREATE TABLE datasets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  file_count INT DEFAULT 0,
  total_size_bytes BIGINT DEFAULT 0,
  quality_score INT,
  status TEXT DEFAULT 'uploading',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Dataset files table
CREATE TABLE dataset_files (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  dataset_id UUID NOT NULL REFERENCES datasets(id) ON DELETE CASCADE,
  org_id UUID NOT NULL,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL,
  s3_key TEXT NOT NULL,
  status TEXT DEFAULT 'uploaded',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Training jobs table
CREATE TABLE training_jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  dataset_id UUID NOT NULL REFERENCES datasets(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  base_model TEXT NOT NULL,
  goal TEXT NOT NULL,
  status TEXT DEFAULT 'queued',
  current_step INT DEFAULT 0,
  total_steps INT,
  current_loss FLOAT,
  modal_job_id TEXT,
  config_json JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- Deployments table
CREATE TABLE deployments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  training_job_id UUID NOT NULL REFERENCES training_jobs(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  endpoint_url TEXT,
  status TEXT DEFAULT 'deploying',
  base_score FLOAT,
  finetuned_score FLOAT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- API keys table
CREATE TABLE api_keys (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  deployment_id UUID NOT NULL REFERENCES deployments(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  key_hash TEXT NOT NULL UNIQUE,
  key_preview TEXT NOT NULL,
  usage_count INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  revoked_at TIMESTAMPTZ
);

-- Create indexes on org_id columns
CREATE INDEX idx_datasets_org_id ON datasets(org_id);
CREATE INDEX idx_dataset_files_org_id ON dataset_files(org_id);
CREATE INDEX idx_training_jobs_org_id ON training_jobs(org_id);
CREATE INDEX idx_deployments_org_id ON deployments(org_id);
CREATE INDEX idx_api_keys_org_id ON api_keys(org_id);

-- Additional useful indexes
CREATE INDEX idx_datasets_status ON datasets(status);
CREATE INDEX idx_training_jobs_status ON training_jobs(status);
CREATE INDEX idx_deployments_status ON deployments(status);

-- Enable Row Level Security
ALTER TABLE organisations ENABLE ROW LEVEL SECURITY;
ALTER TABLE datasets ENABLE ROW LEVEL SECURITY;
ALTER TABLE dataset_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE deployments ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;

-- RLS Policies for organisations
CREATE POLICY "Users can view their organisation"
  ON organisations
  FOR SELECT
  USING (auth.uid()::text = clerk_org_id);

CREATE POLICY "Users can update their organisation"
  ON organisations
  FOR UPDATE
  USING (auth.uid()::text = clerk_org_id);

-- RLS Policies for datasets
CREATE POLICY "Users can view their organisation datasets"
  ON datasets
  FOR SELECT
  USING (
    org_id IN (
      SELECT id FROM organisations WHERE clerk_org_id::text = auth.uid()::text
    )
  );

CREATE POLICY "Users can insert datasets in their organisation"
  ON datasets
  FOR INSERT
  WITH CHECK (
    org_id IN (
      SELECT id FROM organisations WHERE clerk_org_id::text = auth.uid()::text
    )
  );

CREATE POLICY "Users can update their organisation datasets"
  ON datasets
  FOR UPDATE
  USING (
    org_id IN (
      SELECT id FROM organisations WHERE clerk_org_id::text = auth.uid()::text
    )
  );

CREATE POLICY "Users can delete their organisation datasets"
  ON datasets
  FOR DELETE
  USING (
    org_id IN (
      SELECT id FROM organisations WHERE clerk_org_id::text = auth.uid()::text
    )
  );

-- RLS Policies for dataset_files
CREATE POLICY "Users can view their organisation dataset files"
  ON dataset_files
  FOR SELECT
  USING (
    org_id IN (
      SELECT id FROM organisations WHERE clerk_org_id::text = auth.uid()::text
    )
  );

CREATE POLICY "Users can insert dataset files in their organisation"
  ON dataset_files
  FOR INSERT
  WITH CHECK (
    org_id IN (
      SELECT id FROM organisations WHERE clerk_org_id::text = auth.uid()::text
    )
  );

CREATE POLICY "Users can update their organisation dataset files"
  ON dataset_files
  FOR UPDATE
  USING (
    org_id IN (
      SELECT id FROM organisations WHERE clerk_org_id::text = auth.uid()::text
    )
  );

CREATE POLICY "Users can delete their organisation dataset files"
  ON dataset_files
  FOR DELETE
  USING (
    org_id IN (
      SELECT id FROM organisations WHERE clerk_org_id::text = auth.uid()::text
    )
  );

-- RLS Policies for training_jobs
CREATE POLICY "Users can view their organisation training jobs"
  ON training_jobs
  FOR SELECT
  USING (
    org_id IN (
      SELECT id FROM organisations WHERE clerk_org_id::text = auth.uid()::text
    )
  );

CREATE POLICY "Users can insert training jobs in their organisation"
  ON training_jobs
  FOR INSERT
  WITH CHECK (
    org_id IN (
      SELECT id FROM organisations WHERE clerk_org_id::text = auth.uid()::text
    )
  );

CREATE POLICY "Users can update their organisation training jobs"
  ON training_jobs
  FOR UPDATE
  USING (
    org_id IN (
      SELECT id FROM organisations WHERE clerk_org_id::text = auth.uid()::text
    )
  );

CREATE POLICY "Users can delete their organisation training jobs"
  ON training_jobs
  FOR DELETE
  USING (
    org_id IN (
      SELECT id FROM organisations WHERE clerk_org_id::text = auth.uid()::text
    )
  );

-- RLS Policies for deployments
CREATE POLICY "Users can view their organisation deployments"
  ON deployments
  FOR SELECT
  USING (
    org_id IN (
      SELECT id FROM organisations WHERE clerk_org_id::text = auth.uid()::text
    )
  );

CREATE POLICY "Users can insert deployments in their organisation"
  ON deployments
  FOR INSERT
  WITH CHECK (
    org_id IN (
      SELECT id FROM organisations WHERE clerk_org_id::text = auth.uid()::text
    )
  );

CREATE POLICY "Users can update their organisation deployments"
  ON deployments
  FOR UPDATE
  USING (
    org_id IN (
      SELECT id FROM organisations WHERE clerk_org_id::text = auth.uid()::text
    )
  );

CREATE POLICY "Users can delete their organisation deployments"
  ON deployments
  FOR DELETE
  USING (
    org_id IN (
      SELECT id FROM organisations WHERE clerk_org_id::text = auth.uid()::text
    )
  );

-- RLS Policies for api_keys
CREATE POLICY "Users can view their organisation API keys"
  ON api_keys
  FOR SELECT
  USING (
    org_id IN (
      SELECT id FROM organisations WHERE clerk_org_id::text = auth.uid()::text
    )
  );

CREATE POLICY "Users can insert API keys in their organisation"
  ON api_keys
  FOR INSERT
  WITH CHECK (
    org_id IN (
      SELECT id FROM organisations WHERE clerk_org_id::text = auth.uid()::text
    )
  );

CREATE POLICY "Users can update their organisation API keys"
  ON api_keys
  FOR UPDATE
  USING (
    org_id IN (
      SELECT id FROM organisations WHERE clerk_org_id::text = auth.uid()::text
    )
  );

CREATE POLICY "Users can delete their organisation API keys"
  ON api_keys
  FOR DELETE
  USING (
    org_id IN (
      SELECT id FROM organisations WHERE clerk_org_id::text = auth.uid()::text
    )
  );
