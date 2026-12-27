import { DEFAULT_COURSE_CATALOG, DEFAULT_GAP_CATALOG } from '../data/seed';
import { CandidateProfile, ComputedCandidateMatch, CourseItem, GapInsight, Requisition } from '../types';

export function normalizeSkillKey(skill: string): string {
  const lower = skill.trim().toLowerCase();
  if (lower === 'llm' || lower === 'llm orchestration' || lower === 'llm agents') {
    return 'llm orchestration';
  }
  return lower;
}

export function skillsMatch(candidateSkill: string, requiredSkill: string): boolean {
  const a = candidateSkill.trim().toLowerCase();
  const b = requiredSkill.trim().toLowerCase();
  if (a === b) return true;
  if (normalizeSkillKey(a) === normalizeSkillKey(b)) return true;
  return false;
}

function buildFallbackGap(skill: string): GapInsight {
  const key = skill.trim().toLowerCase();
  if (DEFAULT_GAP_CATALOG[key]) {
    return DEFAULT_GAP_CATALOG[key];
  }
  return {
    skill,
    note: `Core requirement for role delivery & technical review`,
    rampWeeks: 2,
    rampLabel: 'Est. 2 wks ramp-up',
  };
}

function buildFallbackCoursesForMissing(missingSkills: GapInsight[], existingCourses?: CourseItem[]): CourseItem[] {
  // If seeded/AI courses exist and still cover at least one current missing skill, prioritize them
  const missingSet = new Set(missingSkills.map((m) => normalizeSkillKey(m.skill)));

  if (existingCourses && existingCourses.length > 0) {
    const matchingExisting = existingCourses.filter((c) => missingSet.has(normalizeSkillKey(c.skill)));
    if (matchingExisting.length > 0) {
      // Ensure any newly missing skills also get a suggested module
      const covered = new Set(matchingExisting.map((c) => normalizeSkillKey(c.skill)));
      const extras: CourseItem[] = [];
      let nextIdx = matchingExisting.length + 1;
      for (const gap of missingSkills) {
        if (!covered.has(normalizeSkillKey(gap.skill))) {
          const catalogItems = DEFAULT_COURSE_CATALOG[normalizeSkillKey(gap.skill)];
          if (catalogItems && catalogItems.length > 0) {
            extras.push({
              ...catalogItems[0],
              id: `extra-${gap.skill}-${nextIdx}`,
              priority: `Priority ${nextIdx}`,
            });
          } else {
            extras.push({
              id: `auto-${gap.skill}-${nextIdx}`,
              skill: gap.skill,
              hours: 6,
              title: `Applied ${gap.skill} Fundamentals`,
              provider: 'SkillLens Labs · Hands-on Lab',
              desc: `Build practical proficiency in ${gap.skill} aligned with production team workflows and code reviews.`,
              priority: `Priority ${nextIdx}`,
            });
          }
          nextIdx += 1;
        }
      }
      return [...matchingExisting, ...extras];
    }
  }

  const generated: CourseItem[] = [];
  let priorityIdx = 1;
  for (const gap of missingSkills) {
    const key = normalizeSkillKey(gap.skill);
    const catalogItems = DEFAULT_COURSE_CATALOG[key];
    if (catalogItems && catalogItems.length > 0) {
      const limit = missingSkills.length === 1 ? catalogItems.length : 1;
      for (let i = 0; i < Math.min(limit, catalogItems.length); i++) {
        generated.push({
          ...catalogItems[i],
          id: `${key}-${i}-${priorityIdx}`,
          priority: `Priority ${priorityIdx}`,
        });
        priorityIdx += 1;
      }
    } else {
      generated.push({
        id: `gen-${key}-${priorityIdx}`,
        skill: gap.skill,
        hours: gap.rampWeeks >= 3 ? 10 : gap.rampWeeks === 2 ? 7 : 5,
        title: `Practical ${gap.skill} Workshop`,
        provider: 'SkillLens Labs · Course',
        desc: `Hands-on patterns and production best practices for applying ${gap.skill} in real engineering tasks.`,
        priority: `Priority ${priorityIdx}`,
      });
      priorityIdx += 1;
    }
  }
  return generated;
}

export function computeCandidateMatch(
  candidate: CandidateProfile,
  requiredSkills: string[]
): ComputedCandidateMatch {
  const matchedSkills: string[] = [];
  const missingSkills: GapInsight[] = [];

  for (const reqSkill of requiredSkills) {
    const hasSkill = candidate.skills.some((cSkill) => skillsMatch(cSkill, reqSkill));
    if (hasSkill) {
      matchedSkills.push(reqSkill);
    } else {
      const custom = candidate.gapInsights?.[reqSkill.trim().toLowerCase()];
      missingSkills.push(custom || buildFallbackGap(reqSkill));
    }
  }

  const bonusSkills = candidate.skills.filter(
    (cSkill) => !requiredSkills.some((reqSkill) => skillsMatch(cSkill, reqSkill))
  );

  const matchPercent =
    requiredSkills.length === 0 ? 100 : Math.round((matchedSkills.length / requiredSkills.length) * 100);

  const courses = buildFallbackCoursesForMissing(missingSkills, candidate.courses);
  const totalHours = courses.reduce((sum, c) => sum + c.hours, 0);

  // Use explicit seeded/AI ramp-up override if missing set matches original expectations
  const sumWeeks = missingSkills.reduce((sum, g) => sum + g.rampWeeks, 0);
  const totalWeeks =
    candidate.totalWeeksOverride && missingSkills.length > 0 && Math.abs(candidate.totalWeeksOverride - sumWeeks) <= 2
      ? candidate.totalWeeksOverride
      : missingSkills.length === 0
      ? 0
      : Math.max(1, sumWeeks);

  return {
    candidate,
    matchPercent,
    matchedSkills,
    missingSkills,
    bonusSkills,
    courses,
    totalHours,
    totalWeeks,
  };
}

export function computeCohortMatches(req: Requisition): ComputedCandidateMatch[] {
  return req.candidates
    .map((candidate) => computeCandidateMatch(candidate, req.requiredSkills))
    .sort((a, b) => {
      if (b.matchPercent !== a.matchPercent) return b.matchPercent - a.matchPercent;
      return b.matchedSkills.length - a.matchedSkills.length;
    });
}

export function getMostFrequentGap(matches: ComputedCandidateMatch[]): { skill: string; count: number } | null {
  const counts = new Map<string, { label: string; count: number }>();
  for (const m of matches) {
    for (const gap of m.missingSkills) {
      const key = gap.skill.toLowerCase();
      const prev = counts.get(key);
      if (prev) {
        prev.count += 1;
      } else {
        counts.set(key, { label: gap.skill, count: 1 });
      }
    }
  }
  let top: { skill: string; count: number } | null = null;
  for (const entry of counts.values()) {
    if (!top || entry.count > top.count) {
      top = { skill: entry.label, count: entry.count };
    }
  }
  return top;
}

export function formatOnboardingPlanText(req: Requisition, match: ComputedCandidateMatch, includedIds: Set<string>): string {
  const selectedCourses =
    includedIds.size > 0
      ? match.courses.filter((c) => includedIds.has(c.id))
      : match.courses;

  const lines: string[] = [
    `SkillLens Onboarding Plan — ${match.candidate.name}`,
    `Target Role: ${req.title} (${req.code})`,
    `Current Match: ${match.matchPercent}% (${match.matchedSkills.length}/${req.requiredSkills.length} required skills)`,
    `Estimated Ramp-Up: ${selectedCourses.reduce((sum, c) => sum + c.hours, 0)} hrs · ${match.totalWeeks} week${match.totalWeeks === 1 ? '' : 's'}`,
    '',
  ];

  if (match.missingSkills.length > 0) {
    lines.push(`Missing Skills to Close (${match.missingSkills.length}):`);
    for (const gap of match.missingSkills) {
      lines.push(`- ${gap.skill}: ${gap.note} (${gap.rampLabel})`);
    }
    lines.push('');
  }

  lines.push(`Recommended Curriculum (${selectedCourses.length} modules):`);
  for (const course of selectedCourses) {
    lines.push(`- [${course.priority}] ${course.title} (${course.provider}, ${course.hours} hrs)`);
    lines.push(`  Target skill: ${course.skill} — ${course.desc}`);
  }

  return lines.join('\n');
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}
