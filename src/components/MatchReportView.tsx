import { AlertTriangle, Check, CheckCircle2, GraduationCap } from 'lucide-react';
import { ComputedCandidateMatch, Requisition } from '../types';
import { getMostFrequentGap } from '../utils/matching';

interface MatchReportViewProps {
  requisition: Requisition;
  matches: ComputedCandidateMatch[];
  selectedCandidateId: string | null;
  onSelectCandidate: (candidateId: string) => void;
  onViewLearningPaths: (candidateId?: string) => void;
  onGoToIntake: () => void;
}

export function MatchReportView({
  requisition,
  matches,
  selectedCandidateId,
  onSelectCandidate,
  onViewLearningPaths,
  onGoToIntake,
}: MatchReportViewProps) {
  const activeMatch =
    matches.find((m) => m.candidate.id === selectedCandidateId) || matches[0] || null;
  const topMatch = matches[0] || null;
  const avgScore =
    matches.length === 0
      ? 0
      : Math.round(matches.reduce((sum, m) => sum + m.matchPercent, 0) / matches.length);
  const topGap = getMostFrequentGap(matches);

  return (
    <div className="flex flex-col gap-gutter-xl animate-surface-enter">
      {/* Page Heading */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs max-w-2xl">
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance">
            Skill Match &amp; Gap Analysis
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant max-w-prose text-pretty">
            Comparing {matches.length} staged {matches.length === 1 ? 'resume' : 'resumes'} against{' '}
            {requisition.title.split('(')[0].trim()} ({requisition.code}) across{' '}
            {requisition.requiredSkills.length} extracted role requirements.
          </p>
        </div>

        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            disabled={!activeMatch}
            onClick={() => onViewLearningPaths(activeMatch?.candidate.id)}
            className="inline-flex items-center justify-center gap-gutter-sm rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-gutter-sm font-label text-label-lg whitespace-nowrap transition-colors duration-state-change hover:bg-light-primary-container disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
          >
            <GraduationCap className="w-[18px] h-[18px]" aria-hidden="true" />
            <span>View Learning Paths</span>
          </button>
        </div>
      </section>

      {matches.length === 0 ? (
        <section className="bg-light-surface-container-lowest rounded-lg p-gutter-xl shadow-sm border border-light-outline-variant/50 flex flex-col items-center justify-center text-center gap-gutter-md min-h-[280px]">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            No candidate match reports yet
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
            Stage at least one candidate resume and target role requirement in Intake &amp; Upload
            to inspect match rankings and skill gaps.
          </p>
          <button
            type="button"
            onClick={onGoToIntake}
            className="inline-flex items-center justify-center rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-gutter-sm font-label text-label-lg hover:bg-light-primary-container transition-colors"
          >
            Go to Intake &amp; Upload
          </button>
        </section>
      ) : (
        <>
          {/* Top Summary Metrics Row */}
          <section
            aria-label="Cohort match metrics"
            className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch"
          >
            <article className="bg-light-surface-container-lowest rounded-lg p-gutter-lg shadow-sm border border-light-outline-variant/50 flex flex-col justify-between gap-gutter-sm h-full">
              <span className="font-label text-label-md text-light-on-surface-variant">
                Top candidate match
              </span>
              <div className="flex items-baseline gap-gutter-sm">
                <span className="font-display text-display-lg text-light-secondary tabular-nums">
                  {topMatch?.matchPercent ?? 0}%
                </span>
                <span className="font-body text-body-md text-light-on-surface truncate">
                  {topMatch?.candidate.name}
                </span>
              </div>
              <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                {topMatch?.matchedSkills.length ?? 0} of {requisition.requiredSkills.length}{' '}
                required skills verified
              </span>
            </article>

            <article className="bg-light-surface-container-lowest rounded-lg p-gutter-lg shadow-sm border border-light-outline-variant/50 flex flex-col justify-between gap-gutter-sm h-full">
              <span className="font-label text-label-md text-light-on-surface-variant">
                Cohort average score
              </span>
              <div className="flex items-baseline gap-gutter-sm">
                <span className="font-display text-display-lg text-light-on-surface tabular-nums">
                  {avgScore}%
                </span>
                <span className="font-body text-body-md text-light-on-surface-variant tabular-nums">
                  {matches.length} {matches.length === 1 ? 'candidate' : 'candidates'}
                </span>
              </div>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Calculated across active role requirements
              </span>
            </article>

            <article className="bg-light-surface-container-lowest rounded-lg p-gutter-lg shadow-sm border border-light-outline-variant/50 flex flex-col justify-between gap-gutter-sm h-full">
              <span className="font-label text-label-md text-light-on-surface-variant">
                Most frequent skill gap
              </span>
              <div className="flex items-baseline gap-gutter-sm">
                <span className="font-headline text-headline-md text-light-primary">
                  {topGap ? topGap.skill : 'None'}
                </span>
              </div>
              <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                {topGap
                  ? `Missing in ${topGap.count} of ${matches.length} candidate ${
                      matches.length === 1 ? 'resume' : 'resumes'
                    }`
                  : 'All required skills covered across cohort'}
              </span>
            </article>
          </section>

          {/* Candidate Ranking + Detailed Skill Gap Inspector */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
            {/* Left Column: Ranked Candidate List */}
            <div className="lg:col-span-4 flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between">
                <h2 className="font-title text-title-lg text-light-on-surface">
                  Ranked candidates
                </h2>
                <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                  Sorted by match %
                </span>
              </div>

              <div className="flex flex-col gap-gutter-md">
                {matches.map((match, idx) => {
                  const isActive = activeMatch?.candidate.id === match.candidate.id;
                  const isTop = idx === 0;
                  return (
                    <button
                      key={match.candidate.id}
                      type="button"
                      onClick={() => onSelectCandidate(match.candidate.id)}
                      aria-pressed={isActive}
                      className={`text-left rounded-lg p-gutter-lg flex flex-col gap-gutter-sm transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary ${
                        isActive
                          ? 'bg-light-surface-container-low border-2 border-light-primary'
                          : 'bg-light-surface-container-lowest border border-light-outline-variant/60 hover:bg-light-surface-container-low'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-gutter-sm w-full">
                        <div className="flex flex-col gap-gutter-xs min-w-0">
                          <span className="font-title text-title-md text-light-on-surface truncate">
                            {match.candidate.name}
                          </span>
                          <span className="font-mono text-mono-sm text-light-on-surface-variant truncate">
                            {match.candidate.fileName}
                          </span>
                        </div>
                        <span
                          className={`inline-flex items-center rounded-full px-gutter-md py-gutter-xs font-mono text-mono-sm tabular-nums shrink-0 ${
                            isTop
                              ? 'bg-light-secondary text-light-on-secondary'
                              : match.matchPercent >= 75
                              ? 'bg-light-surface-container-low text-light-secondary'
                              : 'bg-light-surface-container-low text-light-on-surface-variant'
                          }`}
                        >
                          {match.matchPercent}%
                        </span>
                      </div>

                      <div className="w-full h-2 rounded-full bg-light-surface-container-highest overflow-hidden">
                        <div
                          className="h-full bg-light-secondary rounded-full transition-all duration-300"
                          style={{ width: `${Math.max(4, match.matchPercent)}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between w-full">
                        <span className="font-body text-body-sm text-success tabular-nums">
                          {match.matchedSkills.length} matched
                        </span>
                        <span className="font-body text-body-sm text-light-error tabular-nums">
                          {match.missingSkills.length} missing
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Detailed Match & Missing Skills Breakdown */}
            {activeMatch && (
              <div className="lg:col-span-8">
                <article className="bg-light-surface-container-lowest rounded-lg p-gutter-lg shadow-sm border border-light-outline-variant/50 flex flex-col gap-gutter-xl">
                  {/* Detail Header */}
                  <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md pb-gutter-lg border-b border-light-outline-variant/40">
                    <div className="flex flex-col gap-gutter-xs">
                      <div className="flex flex-wrap items-center gap-gutter-sm">
                        <h2 className="font-headline text-headline-md text-light-on-surface">
                          {activeMatch.candidate.name}
                        </h2>
                        <span className="inline-flex items-center rounded-full bg-light-secondary text-light-on-secondary px-gutter-md py-gutter-xs font-mono text-mono-sm tabular-nums">
                          {activeMatch.matchPercent}% Match
                        </span>
                      </div>
                      <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                        {activeMatch.candidate.fileName} · {activeMatch.candidate.skills.length}{' '}
                        total skills extracted · {activeMatch.matchedSkills.length} of{' '}
                        {requisition.requiredSkills.length} role requirements met
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onViewLearningPaths(activeMatch.candidate.id)}
                      className="inline-flex items-center justify-center gap-gutter-xs rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant px-gutter-md py-gutter-xs font-label text-label-md whitespace-nowrap transition-colors duration-state-change hover:bg-light-surface-container-low"
                    >
                      <span>Inspect Learning Plan</span>
                    </button>
                  </header>

                  {/* Missing Skills Section */}
                  <section className="flex flex-col gap-gutter-md">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-gutter-xs">
                        <AlertTriangle className="w-4 h-4 text-light-error" aria-hidden="true" />
                        <h3 className="font-title text-title-md text-light-on-surface">
                          Missing skills (gaps to close)
                        </h3>
                      </div>
                      <span className="font-mono text-mono-sm text-light-error tabular-nums">
                        {activeMatch.missingSkills.length} missing
                      </span>
                    </div>

                    {activeMatch.missingSkills.length === 0 ? (
                      <div className="rounded-lg bg-light-surface-container-low border border-success/25 p-gutter-md flex items-center gap-gutter-sm">
                        <CheckCircle2 className="w-4 h-4 text-success shrink-0" aria-hidden="true" />
                        <span className="font-body text-body-sm text-light-on-surface">
                          All {requisition.requiredSkills.length} required skills are present on{' '}
                          {activeMatch.candidate.name}&apos;s profile.
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-gutter-sm">
                        {activeMatch.missingSkills.map((gap) => (
                          <div
                            key={gap.skill}
                            className="rounded-lg bg-light-error-container/40 border border-light-error/20 p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
                          >
                            <div className="flex flex-wrap items-center gap-gutter-sm">
                              <span className="inline-flex items-center rounded-full bg-light-error-container text-light-on-error-container px-gutter-md py-gutter-xs font-mono text-mono-sm">
                                {gap.skill}
                              </span>
                              <span className="font-body text-body-sm text-light-on-surface-variant">
                                {gap.note}
                              </span>
                            </div>
                            <span className="font-label text-label-sm text-light-primary whitespace-nowrap">
                              {gap.rampLabel}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Matched Skills Section */}
                  <section className="flex flex-col gap-gutter-md">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-gutter-xs">
                        <CheckCircle2 className="w-4 h-4 text-success" aria-hidden="true" />
                        <h3 className="font-title text-title-md text-light-on-surface">
                          Matched role requirements
                        </h3>
                      </div>
                      <span className="font-mono text-mono-sm text-success tabular-nums">
                        {activeMatch.matchedSkills.length} matched
                      </span>
                    </div>

                    {activeMatch.matchedSkills.length === 0 ? (
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        No overlapping required skills detected yet.
                      </p>
                    ) : (
                      <div className="flex flex-wrap items-center gap-gutter-sm">
                        {activeMatch.matchedSkills.map((skill) => (
                          <span
                            key={skill}
                            className="inline-flex items-center gap-gutter-xs rounded-full bg-light-surface-container-low text-light-on-surface border border-light-outline-variant/60 px-gutter-md py-gutter-xs font-mono text-mono-sm"
                          >
                            <Check className="w-3.5 h-3.5 text-success" aria-hidden="true" />
                            <span>{skill}</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Additional Extracted Skills */}
                  <section className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-light-outline-variant/40">
                    <span className="font-label text-label-md text-light-on-surface-variant">
                      Additional skills extracted from resume
                    </span>
                    {activeMatch.bonusSkills.length === 0 ? (
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        No additional skills outside the target requisition list.
                      </p>
                    ) : (
                      <div className="flex flex-wrap items-center gap-gutter-xs">
                        {activeMatch.bonusSkills.map((skill) => (
                          <span
                            key={skill}
                            className="inline-flex items-center rounded-full bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant px-gutter-md py-gutter-xs font-mono text-mono-sm"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}
                  </section>
                </article>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
