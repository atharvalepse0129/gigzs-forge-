// Organisation types
export interface Organisation {
  id: string;
  clerk_org_id: string;
  name: string;
  slug: string;
  industry?: string;
  plan: 'free' | 'pro' | 'enterprise';
  created_at: string;
}

// Dataset types
export interface Dataset {
  id: string;
  org_id: string;
  name: string;
  description?: string;
  file_count: number;
  total_size_bytes: number;
  quality_score?: number;
  status: 'uploading' | 'processing' | 'ready' | 'error';
  created_at: string;
}

export interface DatasetFile {
  id: string;
  dataset_id: string;
  org_id: string;
  file_name: string;
  file_type: string;
  file_size_bytes: number;
  s3_key: string;
  status: 'uploaded' | 'processing' | 'done' | 'error';
  created_at: string;
}

// Training Job types
export interface TrainingJob {
  id: string;
  org_id: string;
  dataset_id: string;
  name: string;
  base_model: string;
  goal: 'qa' | 'classify' | 'summarise' | 'chatbot';
  status: 'queued' | 'running' | 'completed' | 'failed' | 'paused';
  current_step: number;
  total_steps: number;
  current_loss?: number;
  modal_job_id?: string;
  config_json?: Record<string, unknown>;
  created_at: string;
  completed_at?: string;
}

// Deployment types
export interface Deployment {
  id: string;
  org_id: string;
  training_job_id: string;
  name: string;
  endpoint_url?: string;
  status: 'deploying' | 'active' | 'stopped';
  base_score?: number;
  finetuned_score?: number;
  created_at: string;
}

// API Key types
export interface ApiKey {
  id: string;
  org_id: string;
  deployment_id: string;
  name: string;
  key_hash: string;
  key_preview: string;
  usage_count: number;
  created_at: string;
  revoked_at?: string;
}
