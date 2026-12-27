import { AlertCircle, ArrowRight, CheckCircle2, Loader2, RefreshCw, Send, X } from 'lucide-react';
import { ComputedCandidateMatch, Requisition } from '../types';

interface LearningPathsViewProps {
  requisition: Requisition;
  matches: ComputedCandidateMatch[];
  selectedCandidateId: string | null;
  onSelectCandidate: (candidateId: string) => void;
  includedCourseIds: Set<string>;
  onToggleCourse: (candidateId: string, courseId: string) => void;
  onSharePlan: (match: ComputedCandidateMatch) => void;
  shareFeedbackVisible: boolean;
  onGenerateAiPath: (match: ComputedCandidateMatch) => Promise<void>;
  isGeneratingAiPath: boolean;
  apiError: string | null;
  onDismissError: () => void;
  onGoToIntake: () => void;
}

export function LearningPathsView({
  requisition,
  matches,
  selectedCandidateId,
  onSelectCandidate,
  includedCourseIds,
  onToggleCourse,
  onSharePlan,
  shareFeedbackVisible,
  onGenerateAiPath,
  isGeneratingAiPath,
  apiError,
  onDismissError,
  onGoToIntake,
}: LearningPathsViewProps) {
  const activeMatch =
    matches.find((m) => m.candidate.id === selectedCandidateId) || matches[0] || null;

  const missingNames = activeMatch
    ? activeMatch.missingSkills.map((g) => g.skill).join(', ')
    : '';

  const addedCount = activeMatch
    ? activeMatch.courses.filter((c) => includedCourseIds.has(c.id)).length
    : 0;

  return (
    <div className="flex flex-col gap-gutter-xl animate-surface-enter">
      {/* Inline API Error Banner */}
      {apiError && (
        <div
          role="alert"
          className="rounded-lg bg-light-error-container/70 border border-light-error/30 px-gutter-md py-gutter-sm flex items-start justify-between gap-gutter-md"
        >
          <div className="flex items-start gap-gutter-sm">
            <AlertCircle className="w-5 h-5 text-light-error shrink-0 mt-0.5" aria-hidden="true" />
            <p className="font-body text-body-md text-light-on-error-container">{apiError}</p>
          </div>
          <button
            type="button"
            onClick={onDismissError}
            aria-label="Dismiss message"
            className="inline-flex items-center justify-center w-7 h-7 rounded-full text-light-on-error-container hover:bg-light-error-container"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Page Heading */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs max-w-2xl">
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance">
            Recommended Learning Paths
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant max-w-prose text-pretty">
            Curated courses and hands-on labs tailored to close each candidate&apos;s missing skills
            for {requisition.title.split('(')[0].trim()} ({requisition.code}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-md">
          {shareFeedbackVisible && (
            <span className="font-label text-label-md text-success">Onboarding plan copied</span>
          )}
          <button
            type="button"
            disabled={!activeMatch}
            onClick={() => activeMatch && onSharePlan(activeMatch)}
            className="inline-flex items-center justify-center gap-gutter-sm rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-gutter-sm font-label text-label-lg whitespace-nowrap transition-colors duration-state-change hover:bg-light-primary-container disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
          >
            <Send className="w-[18px] h-[18px]" aria-hidden="true" />
            <span>Share Onboarding Plan</span>
          </button>
        </div>
      </section>

      {matches.length === 0 || !activeMatch ? (
        <section className="bg-light-surface-container-lowest rounded-lg p-gutter-xl shadow-sm border border-light-outline-variant/50 flex flex-col items-center justify-center text-center gap-gutter-md min-h-[280px]">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            No learning paths available yet
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
            Upload candidate resumes and define required role skills in Intake &amp; Upload to
            generate personalized upskilling plans.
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
          {/* Candidate Switcher Pills */}
          <section
            aria-label="Select candidate learning path"
            className="flex flex-wrap items-center gap-gutter-sm"
          >
            {matches.map((match) => {
              const isActive = activeMatch.candidate.id === match.candidate.id;
              const gapLabel = `${match.missingSkills.length} ${
                match.missingSkills.length === 1 ? 'gap' : 'gaps'
              }`;
              const wkLabel = `${match.totalWeeks} ${match.totalWeeks === 1 ? 'wk' : 'wks'}`;
              return (
                <button
                  key={match.candidate.id}
                  type="button"
                  onClick={() => onSelectCandidate(match.candidate.id)}
                  aria-pressed={isActive}
                  className={`inline-flex items-center gap-gutter-sm rounded-full px-gutter-lg py-gutter-xs font-label text-label-lg whitespace-nowrap transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary ${
                    isActive
                      ? 'bg-light-primary text-light-on-primary'
                      : 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low'
                  }`}
                >
                  <span>{match.candidate.name}</span>
                  <span
                    className={`font-mono text-mono-sm tabular-nums ${
                      isActive ? 'opacity-90' : 'text-light-on-surface-variant'
                    }`}
                  >
                    {match.missingSkills.length === 0 ? '0 gaps' : `${gapLabel} · ${wkLabel}`}
                  </span>
                </button>
              );
            })}
          </section>

          {/* Candidate Readiness & Projected Impact Banner */}
          <section aria-label="Projected readiness impact">
            <article className="bg-light-surface-container-lowest rounded-lg p-gutter-lg shadow-sm border border-light-outline-variant/50 grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-center">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Selected candidate
                </span>
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  {activeMatch.candidate.name}
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {activeMatch.missingSkills.length === 0
                    ? 'All required role skills verified'
                    : `Closing ${activeMatch.missingSkills.length} missing ${
                        activeMatch.missingSkills.length === 1 ? 'skill' : 'skills'
                      }: ${missingNames}`}
                </p>
              </div>

              <div className="flex items-center gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Current match
                  </span>
                  <span className="font-headline text-headline-lg text-light-on-surface tabular-nums">
                    {activeMatch.matchPercent}%
                  </span>
                </div>
                <ArrowRight className="w-6 h-6 text-light-secondary shrink-0" aria-hidden="true" />
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-success">Projected match</span>
                  <span className="font-headline text-headline-lg text-success tabular-nums">
                    100%
                  </span>
                </div>
              </div>

              <div className="flex flex-col md:items-end gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Estimated ramp-up
                </span>
                <span className="font-headline text-headline-md text-light-secondary tabular-nums">
                  {activeMatch.totalHours} hrs · {activeMatch.totalWeeks}{' '}
                  {activeMatch.totalWeeks === 1 ? 'week' : 'weeks'}
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                  {activeMatch.courses.length} recommended{' '}
                  {activeMatch.courses.length === 1 ? 'module' : 'modules'}
                  {addedCount > 0 ? ` · ${addedCount} added` : ''}
                </span>
              </div>
            </article>
          </section>

          {/* Recommended Courses & Labs Grid */}
          <section className="flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  Recommended curriculum
                </h2>
                <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                  {activeMatch.courses.length}{' '}
                  {activeMatch.courses.length === 1 ? 'module' : 'modules'}
                </span>
              </div>

              {activeMatch.missingSkills.length > 0 && (
                <button
                  type="button"
                  disabled={isGeneratingAiPath}
                  onClick={() => void onGenerateAiPath(activeMatch)}
                  className="inline-flex items-center gap-gutter-xs rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant px-gutter-md py-gutter-xs font-label text-label-md whitespace-nowrap transition-colors duration-state-change hover:bg-light-surface-container-low disabled:opacity-60"
                >
                  {isGeneratingAiPath ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{isGeneratingAiPath ? 'Tailoring...' : 'Tailor Curriculum'}</span>
                </button>
              )}
            </div>

            {activeMatch.courses.length === 0 ? (
              <div className="bg-light-surface-container-lowest rounded-lg p-gutter-xl border border-success/25 flex items-center gap-gutter-md">
                <CheckCircle2 className="w-6 h-6 text-success shrink-0" aria-hidden="true" />
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-title text-title-md text-light-on-surface">
                    Ready for Day 1 contribution
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    {activeMatch.candidate.name} already meets every required skill in{' '}
                    {requisition.code}. No upskilling modules are required.
                  </span>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
                {activeMatch.courses.map((course) => {
                  const isAdded = includedCourseIds.has(course.id);
                  return (
                    <article
                      key={course.id}
                      className="bg-light-surface-container-lowest rounded-lg p-gutter-lg shadow-sm border border-light-outline-variant/50 flex flex-col justify-between gap-gutter-md h-full"
                    >
                      <div className="flex flex-col gap-gutter-md">
                        <div className="flex items-center justify-between gap-gutter-xs">
                          <span className="inline-flex items-center rounded-full bg-light-error-container text-light-on-error-container px-gutter-md py-gutter-xs font-mono text-mono-sm">
                            {course.skill}
                          </span>
                          <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums shrink-0">
                            {course.hours} hrs
                          </span>
                        </div>

                        <div className="flex flex-col gap-gutter-xs">
                          <h3 className="font-title text-title-lg text-light-on-surface">
                            {course.title}
                          </h3>
                          <p className="font-body text-body-sm text-light-on-surface-variant">
                            {course.provider}
                          </p>
                        </div>

                        <p className="font-body text-body-md text-light-on-surface-variant">
                          {course.desc}
                        </p>
                      </div>

                      <footer className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant/40">
                        <span className="font-label text-label-sm text-light-secondary">
                          {course.priority}
                        </span>
                        <button
                          type="button"
                          onClick={() => onToggleCourse(activeMatch.candidate.id, course.id)}
                          aria-pressed={isAdded}
                          className={`inline-flex items-center justify-center rounded-full px-gutter-md py-gutter-xs font-label text-label-md whitespace-nowrap transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary ${
                            isAdded
                              ? 'bg-light-secondary text-light-on-secondary hover:bg-light-secondary-container'
                              : 'bg-light-surface-container-low text-light-primary hover:bg-light-surface-container'
                          }`}
                        >
                          {isAdded ? 'Added to Plan' : 'Include in Plan'}
                        </button>
                      </footer>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
