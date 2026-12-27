export type AppRoute = 'intake' | 'match-report' | 'learning-paths';

export interface CourseItem {
  id: string;
  skill: string;
  hours: number;
  title: string;
  provider: string;
  desc: string;
  priority: string;
}

export interface GapInsight {
  skill: string;
  note: string;
  rampWeeks: number;
  rampLabel: string;
}

export interface CandidateProfile {
  id: string;
  name: string;
  fileName: string;
  fileSizeLabel: string;
  summary?: string;
  skills: string[];
  /** Custom AI-generated or seeded gap notes keyed by lowercase skill name */
  gapInsights?: Record<string, GapInsight>;
  /** Custom AI-generated or seeded learning modules for this candidate */
  courses?: CourseItem[];
  /** Estimated total ramp-up weeks override (when seeded or AI-returned) */
  totalWeeksOverride?: number;
}

export interface Requisition {
  id: string;
  code: string;
  team: string;
  title: string;
  location: string;
  description: string;
  requiredSkills: string[];
  candidates: CandidateProfile[];
}

export interface ComputedCandidateMatch {
  candidate: CandidateProfile;
  matchPercent: number;
  matchedSkills: string[];
  missingSkills: Array<GapInsight>;
  bonusSkills: string[];
  courses: CourseItem[];
  totalHours: number;
  totalWeeks: number;
}
