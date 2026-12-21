export type Job = {
  id: string; // UUID
  title: string;
  slug: string;
  company_name: string;
  role_description: string | null;
  key_responsibilities: string | null;
  additional_qualifications: string | null;

  location: string;
  employment_type: string;
  eligibility: string | null;
  experience_required: string | null;
  target_batches: number[] | null;
  active_backlogs_allowed: boolean | null;
  academic_cutoff: string | null;
  skills: string[] | null;

  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string | null;
  salary_disclosed: boolean;

  date_posted: string | null; // Employer's original publication date, DATE (YYYY-MM-DD)
  deadline: string | null; // DATE stored as "YYYY-MM-DD"
  source_url: string | null;
  application_url: string | null;

  publication_status: 'draft' | 'published' | 'closed' | 'expired';
  verification_status:
    | 'unverified'
    | 'verified'
    | 'needs_recheck'
    | 'rejected';

  verified_at: string | null; // ISO timestamp
  published_at: string | null; // First public publication timestamp
  expires_at: string | null; // TIMESTAMPTZ ISO (may be null)
  created_at: string;
  updated_at: string;
};

