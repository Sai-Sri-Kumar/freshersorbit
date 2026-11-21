import type { Job } from '@/lib/types/job';
import type { createAppServerClient } from '@/lib/supabase/server';
import { todayKolkata } from '@/lib/helpers/date';
import type { VerificationQueueCategory } from '@/lib/verification-queue';

export const VERIFICATION_QUEUE_PAGE_SIZE = 20;
type SupabaseClient = Awaited<ReturnType<typeof createAppServerClient>>;

export interface VerificationQueueMetrics {
  attentionCount: number;
  verificationCount: number;
  deadlineCount: number;
  expiredCount: number;
}

export interface VerificationQueueResult {
  jobs: Job[];
  totalCount: number;
  metrics: VerificationQueueMetrics;
}

interface CountResponse {
  count: number | null;
  error: { message: string } | null;
}

async function exactCount(label: string, query: PromiseLike<CountResponse>): Promise<number> {
  const { count, error } = await query;
  if (error) throw new Error(`Unable to count ${label}: ${error.message}`);
  if (count === null) throw new Error(`Unable to count ${label}: Supabase returned no exact count.`);
  return count;
}

function addKolkataDays(now: Date, days: number): string {
  const [year, month, day] = todayKolkata(now).split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

function escapePostgrestSearch(value: string): string {
  return `"%${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}%"`;
}

/** Fetch one filtered page and complete-queue metrics using the caller's authenticated client. */
export async function getVerificationQueueData(
  supabase: SupabaseClient,
  options: {
    page: number;
    search: string;
    category: VerificationQueueCategory;
    now?: Date;
  },
): Promise<VerificationQueueResult> {
  const now = options.now ?? new Date();
  const today = todayKolkata(now);
  const deadlineWindowEnd = addKolkataDays(now, 2);
  const nowIso = now.toISOString();
  const exactCountOptions = { count: 'exact' as const, head: true as const };

  const pageQuery = supabase
    .from('jobs')
    .select(`
      id, title, slug, company_name, role_description, key_responsibilities,
      location, employment_type, eligibility, skills,
      salary_min, salary_max, salary_currency, salary_disclosed,
      deadline, source_url, application_url,
      publication_status, verification_status,
      verified_at, published_at, date_posted, expires_at,
      created_at, updated_at
    `, { count: 'exact' });

  const orGroups: string[] = [];
  const search = options.search.trim();
  if (search) {
    const pattern = escapePostgrestSearch(search);
    orGroups.push(`or(title.ilike.${pattern},company_name.ilike.${pattern})`);
  }

  switch (options.category) {
    case 'needs-verification':
      pageQuery.eq('verification_status', 'unverified');
      break;
    case 'needs-recheck':
      pageQuery.eq('verification_status', 'needs_recheck');
      break;
    case 'deadline-approaching':
      pageQuery.gte('deadline', today).lte('deadline', deadlineWindowEnd);
      break;
    case 'expired':
      orGroups.push(`or(deadline.lt.${today},expires_at.lte.${nowIso})`);
      break;
  }

  if (orGroups.length === 1) {
    pageQuery.or(orGroups[0].slice(3, -1));
  } else if (orGroups.length > 1) {
    pageQuery.or(`and(${orGroups.join(',')})`);
  }

  const from = (options.page - 1) * VERIFICATION_QUEUE_PAGE_SIZE;
  const to = from + VERIFICATION_QUEUE_PAGE_SIZE - 1;

  const attentionFilter = `and(verification_status.neq.rejected,or(verification_status.neq.verified,and(deadline.gte.${today},deadline.lte.${deadlineWindowEnd}),deadline.lt.${today},expires_at.lte.${nowIso}))`;

  const [pageResult, attentionCount, verificationCount, deadlineCount, expiredCount] = await Promise.all([
    pageQuery
      .order('created_at', { ascending: false })
      .order('id', { ascending: true })
      .range(from, to),
    exactCount('jobs needing attention', supabase.from('jobs').select('id', exactCountOptions).or(attentionFilter)),
    exactCount('unverified jobs', supabase.from('jobs').select('id', exactCountOptions).eq('verification_status', 'unverified')),
    exactCount('jobs with approaching deadlines', supabase.from('jobs').select('id', exactCountOptions).gte('deadline', today).lte('deadline', deadlineWindowEnd)),
    exactCount('expired jobs', supabase.from('jobs').select('id', exactCountOptions).or(`deadline.lt.${today},expires_at.lte.${nowIso}`)),
  ]);

  if (pageResult.error) {
    throw new Error(`Unable to load verification queue: ${pageResult.error.message}`);
  }
  if (pageResult.count === null) {
    throw new Error('Unable to load verification queue: Supabase returned no exact result count.');
  }

  return {
    jobs: (pageResult.data ?? []) as Job[],
    totalCount: pageResult.count,
    metrics: { attentionCount, verificationCount, deadlineCount, expiredCount },
  };
}
