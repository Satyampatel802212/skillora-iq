import { ChangeEvent, DragEvent, FormEvent, useRef, useState } from 'react';
import {
  AlertCircle,
  CloudUpload,
  FilePenLine,
  Loader2,
  Plus,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import { CandidateProfile, Requisition } from '../types';

interface IntakeViewProps {
  requisition: Requisition;
  onOpenRequisitions: () => void;
  onUpdateRequisition: (updates: Partial<Requisition>) => void;
  onAddRequiredSkill: (skill: string) => void;
  onRemoveRequiredSkill: (skill: string) => void;
  onRemoveCandidate: (candidateId: string) => void;
  onInspectCandidate: (candidate: CandidateProfile) => void;
  onUploadFiles: (files: FileList | File[]) => Promise<void>;
  onOpenPasteResume: () => void;
  onReextractJd: (title: string, description: string) => Promise<void>;
  onAnalyze: () => void;
  isUploading: boolean;
  isExtractingJd: boolean;
  apiError: string | null;
  onDismissError: () => void;
  analysisCompleteNotice: string | null;
}

export function IntakeView({
  requisition,
  onOpenRequisitions,
  onUpdateRequisition,
  onAddRequiredSkill,
  onRemoveRequiredSkill,
  onRemoveCandidate,
  onInspectCandidate,
  onUploadFiles,
  onOpenPasteResume,
  onReextractJd,
  onAnalyze,
  isUploading,
  isExtractingJd,
  apiError,
  onDismissError,
  analysisCompleteNotice,
}: IntakeViewProps) {
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [draftTitle, setDraftTitle] = useState(requisition.title);
  const [draftDescription, setDraftDescription] = useState(requisition.description);
  const [isAddingSkill, setIsAddingSkill] = useState(false);
  const [newSkillValue, setNewSkillValue] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const skillInputRef = useRef<HTMLInputElement>(null);

  const handleToggleEditor = () => {
    if (!isEditorOpen) {
      setDraftTitle(requisition.title);
      setDraftDescription(requisition.description);
    }
    setIsEditorOpen((prev) => !prev);
  };

  const handleSaveAndExtract = async () => {
    onUpdateRequisition({
      title: draftTitle.trim() || requisition.title,
      description: draftDescription.trim() || requisition.description,
    });
    await onReextractJd(draftTitle, draftDescription);
  };

  const handleAddSkillSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = newSkillValue.trim();
    if (cleaned) {
      onAddRequiredSkill(cleaned);
    }
    setNewSkillValue('');
    setIsAddingSkill(false);
  };

  const handleDragOver = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void onUploadFiles(e.dataTransfer.files);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      void onUploadFiles(e.target.files);
      e.target.value = '';
    }
  };

  const skillCount = requisition.requiredSkills.length;
  const candidateCount = requisition.candidates.length;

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
            Resume &amp; Job Intake
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant max-w-prose text-pretty">
            Attach a target job description and stage candidate resumes to extract skills,
            calculate match percentages, and identify upskilling paths.
          </p>
        </div>

        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={onOpenRequisitions}
            className="inline-flex items-center justify-center gap-gutter-xs rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant px-gutter-lg py-gutter-sm font-label text-label-lg whitespace-nowrap transition-colors duration-state-change hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
          >
            <span>Load Requisition</span>
          </button>
        </div>
      </section>

      {/* Top Target Job Description Banner */}
      <section aria-labelledby="jd-banner-heading">
        <article className="bg-light-surface-container-lowest rounded-lg p-gutter-lg shadow-sm border border-light-outline-variant/50 flex flex-col gap-gutter-lg">
          <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <span className="inline-flex items-center rounded-full bg-light-secondary text-light-on-secondary px-gutter-md py-gutter-xs font-label text-label-sm">
                  Target Job Description
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                  {requisition.code} · {requisition.team}
                </span>
              </div>
              <h2 id="jd-banner-heading" className="font-headline text-headline-md text-light-on-surface">
                {requisition.title}
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {requisition.location} · {skillCount} required {skillCount === 1 ? 'skill' : 'skills'} parsed from requisition
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm">
              <button
                type="button"
                onClick={handleToggleEditor}
                aria-expanded={isEditorOpen}
                aria-controls="jd-editor-panel"
                className="inline-flex items-center justify-center gap-gutter-xs rounded-full bg-light-surface-container-low text-light-primary px-gutter-md py-gutter-sm font-label text-label-md whitespace-nowrap transition-colors duration-state-change hover:bg-light-surface-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"
              >
                <FilePenLine className="w-4 h-4" aria-hidden="true" />
                <span>{isEditorOpen ? 'Hide Editor' : 'Edit Job Description'}</span>
              </button>
            </div>
          </header>

          {/* Extracted Required Skills Preview */}
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-light-on-surface">
                Extracted role requirements
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                {skillCount} {skillCount === 1 ? 'skill' : 'skills'} active
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm">
              {requisition.requiredSkills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-gutter-xs rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant pl-gutter-md pr-gutter-sm py-gutter-xs font-mono text-mono-sm"
                >
                  <span>{skill}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveRequiredSkill(skill)}
                    aria-label={`Remove ${skill}`}
                    className="inline-flex items-center justify-center w-4 h-4 rounded-full text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low transition-colors"
                  >
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                </span>
              ))}

              {isAddingSkill ? (
                <form onSubmit={handleAddSkillSubmit} className="inline-flex items-center gap-1.5">
                  <input
                    ref={skillInputRef}
                    type="text"
                    autoFocus
                    value={newSkillValue}
                    onChange={(e) => setNewSkillValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setIsAddingSkill(false);
                        setNewSkillValue('');
                      }
                    }}
                    placeholder="e.g. Redis"
                    className="w-36 rounded-full bg-light-surface-container-lowest border border-light-secondary px-gutter-md py-1 font-mono text-mono-sm text-light-on-surface focus:outline-none focus:ring-2 focus:ring-light-secondary/30"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center rounded-full bg-light-secondary text-light-on-secondary px-gutter-md py-1 font-label text-label-sm hover:bg-light-secondary-container transition-colors"
                  >
                    Add
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingSkill(false);
                      setNewSkillValue('');
                    }}
                    aria-label="Cancel adding skill"
                    className="inline-flex items-center justify-center w-7 h-7 rounded-full text-light-on-surface-variant hover:bg-light-surface-container-low"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsAddingSkill(true)}
                  className="inline-flex items-center gap-gutter-xs rounded-full bg-light-surface-container-lowest text-light-secondary border border-light-outline-variant px-gutter-md py-gutter-xs font-label text-label-md whitespace-nowrap transition-colors duration-state-change hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-secondary"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add required skill</span>
                </button>
              )}
            </div>
          </div>

          {/* Collapsible Raw Job Description Editor */}
          {isEditorOpen && (
            <div
              id="jd-editor-panel"
              className="pt-gutter-md border-t border-light-outline-variant/50 flex flex-col gap-gutter-md animate-surface-enter"
            >
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">Role title</span>
                <input
                  type="text"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">
                  Job description source text
                </span>
                <textarea
                  rows={4}
                  value={draftDescription}
                  onChange={(e) => setDraftDescription(e.target.value)}
                  className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                />
              </label>
              <div className="flex flex-wrap items-center justify-end gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => {
                    onUpdateRequisition({
                      title: draftTitle.trim() || requisition.title,
                      description: draftDescription.trim() || requisition.description,
                    });
                    setIsEditorOpen(false);
                  }}
                  className="inline-flex items-center gap-gutter-xs rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant px-gutter-md py-gutter-xs font-label text-label-md hover:bg-light-surface-container-low transition-colors"
                >
                  Save Text
                </button>
                <button
                  type="button"
                  disabled={isExtractingJd}
                  onClick={() => void handleSaveAndExtract()}
                  className="inline-flex items-center gap-gutter-xs rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-gutter-xs font-label text-label-md hover:bg-light-primary-container disabled:opacity-60 transition-colors"
                >
                  {isExtractingJd && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                  <span>{isExtractingJd ? 'Extracting...' : 'Re-extract Skills'}</span>
                </button>
              </div>
            </div>
          )}
        </article>
      </section>

      {/* Resume Upload Dropzone + Staged Candidate Queue */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left Column: Resume Dropzone */}
        <div className="lg:col-span-4 flex flex-col gap-gutter-md">
          <div className="bg-light-surface-container-lowest rounded-lg p-gutter-lg shadow-sm border border-light-outline-variant/50 flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-title text-title-lg text-light-on-surface">
                Upload candidate resumes
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Drop PDF, DOCX, or plain-text resumes for automatic skill extraction.
              </p>
            </div>

            <label
              htmlFor="resume-file-input"
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`rounded-lg border-2 border-dashed p-gutter-xl flex flex-col items-center justify-center text-center gap-gutter-md cursor-pointer transition-colors duration-state-change ${
                isDragging
                  ? 'border-light-primary bg-light-surface-container'
                  : 'border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container'
              }`}
            >
              <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-light-surface-container-lowest text-light-primary shadow-sm">
                {isUploading ? (
                  <Loader2 className="w-6 h-6 animate-spin" aria-hidden="true" />
                ) : (
                  <CloudUpload className="w-6 h-6" aria-hidden="true" />
                )}
              </span>
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-title text-title-md text-light-on-surface">
                  {isUploading ? 'Parsing resume skills...' : 'Drag & drop resumes here'}
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  PDF, DOCX, or TXT up to 10 MB per file
                </span>
              </div>
              <input
                ref={fileInputRef}
                id="resume-file-input"
                type="file"
                multiple
                accept=".pdf,.docx,.txt,.md"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>

            <div className="flex flex-col gap-gutter-sm">
              <button
                type="button"
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-gutter-sm rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-gutter-sm font-label text-label-lg transition-colors duration-state-change hover:bg-light-primary-container disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
              >
                <Upload className="w-[18px] h-[18px]" aria-hidden="true" />
                <span>{isUploading ? 'Uploading...' : 'Upload Resumes'}</span>
              </button>
              <button
                type="button"
                disabled={isUploading}
                onClick={onOpenPasteResume}
                className="w-full inline-flex items-center justify-center gap-gutter-xs rounded-full bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant/80 px-gutter-lg py-gutter-xs font-label text-label-md transition-colors duration-state-change hover:bg-light-surface-container-low hover:text-light-on-surface"
              >
                <span>Paste resume text instead</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Staged Candidate Resumes Grid */}
        <div className="lg:col-span-8 flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Staged candidate queue
              </h2>
              <span className="inline-flex items-center rounded-full bg-light-surface-container-low text-light-primary px-gutter-md py-gutter-xs font-mono text-mono-sm tabular-nums">
                {candidateCount} ready
              </span>
            </div>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Saved locally · Ready for match analysis
            </span>
          </div>

          {candidateCount === 0 ? (
            <div className="bg-light-surface-container-lowest rounded-lg p-gutter-xl border border-dashed border-light-outline-variant flex flex-col items-center justify-center text-center gap-gutter-sm min-h-[240px]">
              <p className="font-title text-title-md text-light-on-surface">
                No candidates staged for {requisition.code}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant max-w-sm">
                Upload PDF, DOCX, or plain-text resumes on the left, or paste resume text to
                extract candidate skills and run match scoring.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
              {requisition.candidates.map((candidate) => {
                const topSkills = candidate.skills.slice(0, 3);
                const extraCount = Math.max(0, candidate.skills.length - topSkills.length);

                return (
                  <article
                    key={candidate.id}
                    className="bg-light-surface-container-lowest rounded-lg p-gutter-lg shadow-sm border border-light-outline-variant/50 flex flex-col justify-between gap-gutter-md h-full"
                  >
                    <div className="flex flex-col gap-gutter-md">
                      <header className="flex items-start justify-between gap-gutter-sm">
                        <div className="flex flex-col gap-gutter-xs min-w-0">
                          <h3 className="font-title text-title-lg text-light-on-surface truncate">
                            {candidate.name}
                          </h3>
                          <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums truncate">
                            {candidate.fileName} · {candidate.fileSizeLabel}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveCandidate(candidate.id)}
                          aria-label={`Remove ${candidate.name}`}
                          className="inline-flex items-center justify-center w-8 h-8 rounded-full text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface shrink-0 transition-colors duration-state-change"
                        >
                          <X className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </header>

                      <div className="flex flex-wrap items-center gap-gutter-xs">
                        {topSkills.map((skill) => (
                          <span
                            key={skill}
                            className="inline-flex items-center rounded-full bg-light-surface-container-low text-light-primary px-gutter-sm py-gutter-xs font-mono text-mono-sm"
                          >
                            {skill}
                          </span>
                        ))}
                        {extraCount > 0 && (
                          <span className="inline-flex items-center rounded-full bg-light-surface-container-low text-light-on-surface-variant px-gutter-sm py-gutter-xs font-mono text-mono-sm tabular-nums">
                            +{extraCount} more
                          </span>
                        )}
                      </div>
                    </div>

                    <footer className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant/40">
                      <span className="font-label text-label-md text-success tabular-nums">
                        {candidate.skills.length} skills extracted
                      </span>
                      <button
                        type="button"
                        onClick={() => onInspectCandidate(candidate)}
                        className="inline-flex items-center justify-center rounded-full bg-light-surface-container-low text-light-primary px-gutter-md py-gutter-xs font-label text-label-md whitespace-nowrap hover:bg-light-surface-container transition-colors duration-state-change"
                      >
                        Inspect Skills
                      </button>
                    </footer>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Bottom Run Action Bar */}
      <section
        aria-label="Analysis action bar"
        className="bg-light-surface-container-lowest rounded-lg p-gutter-lg shadow-sm border border-light-outline-variant/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-md"
      >
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-title text-title-md text-light-on-surface tabular-nums">
            {candidateCount} candidate {candidateCount === 1 ? 'resume' : 'resumes'} staged against{' '}
            {skillCount} role {skillCount === 1 ? 'skill' : 'skills'}
          </span>
          <span className="font-body text-body-sm text-light-on-surface-variant">
            Calculates match percentage, identifies missing skills, and generates learning paths.
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-md">
          {analysisCompleteNotice && (
            <span className="font-label text-label-md text-light-secondary">
              {analysisCompleteNotice}
            </span>
          )}
          <button
            type="button"
            disabled={candidateCount === 0 || skillCount === 0}
            onClick={onAnalyze}
            className="inline-flex items-center justify-center gap-gutter-sm rounded-full bg-light-primary text-light-on-primary px-gutter-xl py-gutter-sm font-label text-label-lg whitespace-nowrap transition-colors duration-state-change hover:bg-light-primary-container disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
          >
            <Zap className="w-[18px] h-[18px]" aria-hidden="true" />
            <span>Analyze Match &amp; Gaps</span>
          </button>
        </div>
      </section>
    </div>
  );
}
