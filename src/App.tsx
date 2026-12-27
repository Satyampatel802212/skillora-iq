/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { IntakeView } from './components/IntakeView';
import { LearningPathsView } from './components/LearningPathsView';
import { MatchReportView } from './components/MatchReportView';
import {
  InspectCandidateModal,
  PasteResumeModal,
  RequisitionModal,
  SharePlanModal,
} from './components/Modals';
import { INITIAL_REQUISITIONS } from './data/seed';
import {
  AppRoute,
  CandidateProfile,
  ComputedCandidateMatch,
  CourseItem,
  GapInsight,
  Requisition,
} from './types';
import {
  computeCohortMatches,
  formatFileSize,
  formatOnboardingPlanText,
} from './utils/matching';

const STORAGE_KEY = 'skilllens_state_v1';

interface PersistedState {
  requisitions: Requisition[];
  activeReqId: string;
  selectedCandidateId: string | null;
  includedCoursesByCandidate: Record<string, string[]>;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (Array.isArray(parsed.requisitions) && parsed.requisitions.length > 0) {
        return {
          requisitions: parsed.requisitions,
          activeReqId:
            typeof parsed.activeReqId === 'string'
              ? parsed.activeReqId
              : parsed.requisitions[0].id,
          selectedCandidateId:
            typeof parsed.selectedCandidateId === 'string'
              ? parsed.selectedCandidateId
              : null,
          includedCoursesByCandidate:
            parsed.includedCoursesByCandidate &&
            typeof parsed.includedCoursesByCandidate === 'object'
              ? parsed.includedCoursesByCandidate
              : {},
        };
      }
    }
  } catch {
    // ignore storage errors
  }

  return {
    requisitions: INITIAL_REQUISITIONS,
    activeReqId: INITIAL_REQUISITIONS[0].id,
    selectedCandidateId: INITIAL_REQUISITIONS[0].candidates[0]?.id ?? null,
    includedCoursesByCandidate: {},
  };
}

function routeFromHash(): AppRoute {
  const hash = window.location.hash.replace('#', '');
  if (hash === 'match-report') return 'match-report';
  if (hash === 'learning-paths') return 'learning-paths';
  return 'intake';
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

export default function App() {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [activeRoute, setActiveRoute] = useState<AppRoute>(() => routeFromHash());

  // Modals
  const [isReqModalOpen, setIsReqModalOpen] = useState(false);
  const [isPasteModalOpen, setIsPasteModalOpen] = useState(false);
  const [inspectCandidateId, setInspectCandidateId] = useState<string | null>(null);
  const [sharePlanPayload, setSharePlanPayload] = useState<{
    candidateName: string;
    text: string;
  } | null>(null);

  // Async & feedback states
  const [isUploading, setIsUploading] = useState(false);
  const [isExtractingJd, setIsExtractingJd] = useState(false);
  const [isGeneratingAiPath, setIsGeneratingAiPath] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [analysisCompleteNotice, setAnalysisCompleteNotice] = useState<string | null>(null);
  const [shareFeedbackVisible, setShareFeedbackVisible] = useState(false);
  const [modalCopied, setModalCopied] = useState(false);

  // Persist changes to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  // Keep hash navigation in sync
  useEffect(() => {
    const onHashChange = () => setActiveRoute(routeFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (route: AppRoute) => {
    setActiveRoute(route);
    window.location.hash = route;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeRequisition = useMemo(() => {
    return (
      state.requisitions.find((r) => r.id === state.activeReqId) || state.requisitions[0]
    );
  }, [state.requisitions, state.activeReqId]);

  const cohortMatches = useMemo(() => {
    return computeCohortMatches(activeRequisition);
  }, [activeRequisition]);

  const effectiveSelectedCandidateId = useMemo(() => {
    if (
      state.selectedCandidateId &&
      cohortMatches.some((m) => m.candidate.id === state.selectedCandidateId)
    ) {
      return state.selectedCandidateId;
    }
    return cohortMatches[0]?.candidate.id ?? null;
  }, [state.selectedCandidateId, cohortMatches]);

  const inspectedCandidate = useMemo(() => {
    if (!inspectCandidateId) return null;
    return (
      activeRequisition.candidates.find((c) => c.id === inspectCandidateId) || null
    );
  }, [inspectCandidateId, activeRequisition.candidates]);

  const includedSetForSelected = useMemo(() => {
    if (!effectiveSelectedCandidateId) return new Set<string>();
    return new Set(state.includedCoursesByCandidate[effectiveSelectedCandidateId] || []);
  }, [state.includedCoursesByCandidate, effectiveSelectedCandidateId]);

  const updateActiveRequisition = (updater: (req: Requisition) => Requisition) => {
    setState((prev) => ({
      ...prev,
      requisitions: prev.requisitions.map((r) =>
        r.id === activeRequisition.id ? updater(r) : r
      ),
    }));
  };

  const handleAddRequiredSkill = (skill: string) => {
    const trimmed = skill.trim();
    if (!trimmed) return;
    setAnalysisCompleteNotice(null);
    updateActiveRequisition((req) => {
      if (req.requiredSkills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
        return req;
      }
      return { ...req, requiredSkills: [...req.requiredSkills, trimmed] };
    });
  };

  const handleRemoveRequiredSkill = (skill: string) => {
    setAnalysisCompleteNotice(null);
    updateActiveRequisition((req) => ({
      ...req,
      requiredSkills: req.requiredSkills.filter((s) => s !== skill),
    }));
  };

  const handleRemoveCandidate = (candidateId: string) => {
    setAnalysisCompleteNotice(null);
    updateActiveRequisition((req) => ({
      ...req,
      candidates: req.candidates.filter((c) => c.id !== candidateId),
    }));
  };

  const handleAddCandidateSkill = (candidateId: string, skill: string) => {
    const trimmed = skill.trim();
    if (!trimmed) return;
    updateActiveRequisition((req) => ({
      ...req,
      candidates: req.candidates.map((c) => {
        if (c.id !== candidateId) return c;
        if (c.skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) return c;
        return { ...c, skills: [...c.skills, trimmed] };
      }),
    }));
  };

  const handleRemoveCandidateSkill = (candidateId: string, skill: string) => {
    updateActiveRequisition((req) => ({
      ...req,
      candidates: req.candidates.map((c) => {
        if (c.id !== candidateId) return c;
        return { ...c, skills: c.skills.filter((s) => s !== skill) };
      }),
    }));
  };

  const handleReextractJd = async (title: string, description: string) => {
    setApiError(null);
    setIsExtractingJd(true);
    try {
      const response = await fetch('/api/extract-jd', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobTitle: title, jobDescription: description }),
      });
      const data = (await response.json()) as {
        skills?: string[];
        suggestedTitle?: string;
        error?: string;
      };
      if (!response.ok) {
        setApiError(data.error || 'Could not extract skills from the job description.');
        return;
      }
      if (Array.isArray(data.skills) && data.skills.length > 0) {
        updateActiveRequisition((req) => ({
          ...req,
          title: title.trim() || data.suggestedTitle || req.title,
          description: description.trim() || req.description,
          requiredSkills: data.skills!,
        }));
        setAnalysisCompleteNotice(`Extracted ${data.skills.length} role skills`);
      }
    } catch {
      setApiError('Unable to reach the analysis server. Please try again.');
    } finally {
      setIsExtractingJd(false);
    }
  };

  const parseAndStageResume = async (payload: {
    fileName: string;
    mimeType: string;
    fileSizeLabel: string;
    contentBase64?: string;
    textContent?: string;
  }) => {
    const response = await fetch('/api/parse-resume', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName: payload.fileName,
        mimeType: payload.mimeType,
        contentBase64: payload.contentBase64,
        textContent: payload.textContent,
      }),
    });
    const data = (await response.json()) as {
      candidateName?: string;
      skills?: string[];
      summary?: string;
      error?: string;
    };
    if (!response.ok) {
      throw new Error(data.error || `Failed to parse ${payload.fileName}.`);
    }

    const newCandidate: CandidateProfile = {
      id: `cand-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: data.candidateName || payload.fileName.replace(/\.[^.]+$/, ''),
      fileName: payload.fileName,
      fileSizeLabel: payload.fileSizeLabel,
      summary: data.summary,
      skills: Array.isArray(data.skills) ? data.skills : [],
    };

    updateActiveRequisition((req) => ({
      ...req,
      candidates: [...req.candidates, newCandidate],
    }));
    setAnalysisCompleteNotice(null);
  };

  const handleUploadFiles = async (files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0) return;

    setApiError(null);
    setIsUploading(true);
    try {
      for (const file of list) {
        if (file.size > 10 * 1024 * 1024) {
          throw new Error(`${file.name} exceeds the 10 MB file size limit.`);
        }
        const lower = file.name.toLowerCase();
        const isText = lower.endsWith('.txt') || lower.endsWith('.md');

        if (isText) {
          const textContent = await file.text();
          await parseAndStageResume({
            fileName: file.name,
            mimeType: file.type || 'text/plain',
            fileSizeLabel: formatFileSize(file.size),
            textContent,
          });
        } else {
          const contentBase64 = await fileToBase64(file);
          await parseAndStageResume({
            fileName: file.name,
            mimeType: file.type || (lower.endsWith('.pdf') ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'),
            fileSizeLabel: formatFileSize(file.size),
            contentBase64,
          });
        }
      }
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to parse uploaded resume.');
    } finally {
      setIsUploading(false);
    }
  };

  const handlePasteResume = async (fileName: string, textContent: string) => {
    setApiError(null);
    setIsUploading(true);
    try {
      await parseAndStageResume({
        fileName,
        mimeType: 'text/plain',
        fileSizeLabel: formatFileSize(new Blob([textContent]).size),
        textContent,
      });
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to parse pasted resume.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleAnalyze = () => {
    setAnalysisCompleteNotice(
      `Scoring complete · ${activeRequisition.candidates.length} ${
        activeRequisition.candidates.length === 1 ? 'report' : 'reports'
      } ready`
    );
    navigate('match-report');
  };

  const handleGenerateAiPath = async (match: ComputedCandidateMatch) => {
    setApiError(null);
    setIsGeneratingAiPath(true);
    try {
      const response = await fetch('/api/analyze-gaps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobTitle: activeRequisition.title,
          requiredSkills: activeRequisition.requiredSkills,
          candidateName: match.candidate.name,
          candidateSkills: match.candidate.skills,
          missingSkills: match.missingSkills.map((g) => g.skill),
        }),
      });
      const data = (await response.json()) as {
        gapInsights?: GapInsight[];
        courses?: Array<{
          skill: string;
          hours: number;
          title: string;
          provider: string;
          desc: string;
          priority: string;
        }>;
        totalWeeks?: number;
        error?: string;
      };
      if (!response.ok) {
        setApiError(data.error || 'Could not generate tailored learning curriculum.');
        return;
      }

      const insightMap: Record<string, GapInsight> = { ...(match.candidate.gapInsights || {}) };
      for (const item of data.gapInsights || []) {
        insightMap[item.skill.trim().toLowerCase()] = item;
      }

      const courses: CourseItem[] = (data.courses || []).map((c, idx) => ({
        id: `ai-${match.candidate.id}-${Date.now()}-${idx}`,
        skill: c.skill,
        hours: Math.max(1, Math.round(Number(c.hours) || 4)),
        title: c.title,
        provider: c.provider,
        desc: c.desc,
        priority: c.priority || `Priority ${idx + 1}`,
      }));

      updateActiveRequisition((req) => ({
        ...req,
        candidates: req.candidates.map((c) => {
          if (c.id !== match.candidate.id) return c;
          return {
            ...c,
            gapInsights: insightMap,
            courses: courses.length > 0 ? courses : c.courses,
            totalWeeksOverride:
              typeof data.totalWeeks === 'number' ? data.totalWeeks : c.totalWeeksOverride,
          };
        }),
      }));
    } catch {
      setApiError('Unable to reach the curriculum service. Please try again.');
    } finally {
      setIsGeneratingAiPath(false);
    }
  };

  const handleToggleCourse = (candidateId: string, courseId: string) => {
    setState((prev) => {
      const existing = new Set(prev.includedCoursesByCandidate[candidateId] || []);
      if (existing.has(courseId)) {
        existing.delete(courseId);
      } else {
        existing.add(courseId);
      }
      return {
        ...prev,
        includedCoursesByCandidate: {
          ...prev.includedCoursesByCandidate,
          [candidateId]: Array.from(existing),
        },
      };
    });
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
  };

  const handleSharePlan = async (match: ComputedCandidateMatch) => {
    const includedIds = new Set(state.includedCoursesByCandidate[match.candidate.id] || []);
    const text = formatOnboardingPlanText(activeRequisition, match, includedIds);
    await copyText(text);
    setShareFeedbackVisible(true);
    setModalCopied(true);
    setSharePlanPayload({ candidateName: match.candidate.name, text });
    window.setTimeout(() => setShareFeedbackVisible(false), 4000);
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <AppHeader
        activeRoute={activeRoute}
        onNavigate={navigate}
        activeReqCode={activeRequisition.code}
        onOpenRequisitions={() => setIsReqModalOpen(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-page-margin py-gutter-xl">
        {activeRoute === 'intake' && (
          <IntakeView
            requisition={activeRequisition}
            onOpenRequisitions={() => setIsReqModalOpen(true)}
            onUpdateRequisition={(updates) =>
              updateActiveRequisition((req) => ({ ...req, ...updates }))
            }
            onAddRequiredSkill={handleAddRequiredSkill}
            onRemoveRequiredSkill={handleRemoveRequiredSkill}
            onRemoveCandidate={handleRemoveCandidate}
            onInspectCandidate={(candidate) => setInspectCandidateId(candidate.id)}
            onUploadFiles={handleUploadFiles}
            onOpenPasteResume={() => setIsPasteModalOpen(true)}
            onReextractJd={handleReextractJd}
            onAnalyze={handleAnalyze}
            isUploading={isUploading}
            isExtractingJd={isExtractingJd}
            apiError={apiError}
            onDismissError={() => setApiError(null)}
            analysisCompleteNotice={analysisCompleteNotice}
          />
        )}

        {activeRoute === 'match-report' && (
          <MatchReportView
            requisition={activeRequisition}
            matches={cohortMatches}
            selectedCandidateId={effectiveSelectedCandidateId}
            onSelectCandidate={(id) =>
              setState((prev) => ({ ...prev, selectedCandidateId: id }))
            }
            onViewLearningPaths={(candidateId) => {
              if (candidateId) {
                setState((prev) => ({ ...prev, selectedCandidateId: candidateId }));
              }
              navigate('learning-paths');
            }}
            onGoToIntake={() => navigate('intake')}
          />
        )}

        {activeRoute === 'learning-paths' && (
          <LearningPathsView
            requisition={activeRequisition}
            matches={cohortMatches}
            selectedCandidateId={effectiveSelectedCandidateId}
            onSelectCandidate={(id) =>
              setState((prev) => ({ ...prev, selectedCandidateId: id }))
            }
            includedCourseIds={includedSetForSelected}
            onToggleCourse={handleToggleCourse}
            onSharePlan={(match) => void handleSharePlan(match)}
            shareFeedbackVisible={shareFeedbackVisible}
            onGenerateAiPath={handleGenerateAiPath}
            isGeneratingAiPath={isGeneratingAiPath}
            apiError={apiError}
            onDismissError={() => setApiError(null)}
            onGoToIntake={() => navigate('intake')}
          />
        )}
      </main>

      {/* Modals */}
      {isReqModalOpen && (
        <RequisitionModal
          requisitions={state.requisitions}
          activeReqId={activeRequisition.id}
          onSelect={(reqId) => {
            setAnalysisCompleteNotice(null);
            setState((prev) => ({
              ...prev,
              activeReqId: reqId,
              selectedCandidateId: null,
            }));
          }}
          onCreate={(req) => {
            setAnalysisCompleteNotice(null);
            setState((prev) => ({
              ...prev,
              requisitions: [req, ...prev.requisitions],
              activeReqId: req.id,
              selectedCandidateId: null,
            }));
          }}
          onResetSamples={() => {
            setAnalysisCompleteNotice(null);
            setState({
              requisitions: INITIAL_REQUISITIONS,
              activeReqId: INITIAL_REQUISITIONS[0].id,
              selectedCandidateId: INITIAL_REQUISITIONS[0].candidates[0]?.id ?? null,
              includedCoursesByCandidate: {},
            });
          }}
          onClose={() => setIsReqModalOpen(false)}
        />
      )}

      {inspectedCandidate && (
        <InspectCandidateModal
          candidate={inspectedCandidate}
          requiredSkills={activeRequisition.requiredSkills}
          onAddSkill={handleAddCandidateSkill}
          onRemoveSkill={handleRemoveCandidateSkill}
          onViewReport={(candidateId) => {
            setState((prev) => ({ ...prev, selectedCandidateId: candidateId }));
            navigate('match-report');
          }}
          onClose={() => setInspectCandidateId(null)}
        />
      )}

      {isPasteModalOpen && (
        <PasteResumeModal
          onParseText={handlePasteResume}
          isLoading={isUploading}
          onClose={() => setIsPasteModalOpen(false)}
        />
      )}

      {sharePlanPayload && (
        <SharePlanModal
          candidateName={sharePlanPayload.candidateName}
          planText={sharePlanPayload.text}
          copied={modalCopied}
          onCopy={() => {
            void copyText(sharePlanPayload.text);
            setModalCopied(true);
            window.setTimeout(() => setModalCopied(false), 3000);
          }}
          onClose={() => setSharePlanPayload(null)}
        />
      )}
    </div>
  );
}
