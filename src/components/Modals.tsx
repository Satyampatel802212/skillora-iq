import { FormEvent, ReactNode, useEffect, useState } from 'react';
import { Check, Copy, Download, Loader2, Plus, X } from 'lucide-react';
import { CandidateProfile, Requisition } from '../types';
import { skillsMatch } from '../utils/matching';

interface ModalShellProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  maxWidthClass?: string;
}

function ModalShell({
  title,
  subtitle,
  onClose,
  children,
  maxWidthClass = 'max-w-xl',
}: ModalShellProps) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-light-on-background/40 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`w-full ${maxWidthClass} max-h-[90vh] overflow-y-auto bg-light-surface-container-lowest rounded-xl shadow-xl border border-light-outline-variant/60 flex flex-col animate-surface-enter`}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-gutter-md p-gutter-lg border-b border-light-outline-variant/40 sticky top-0 bg-light-surface-container-lowest z-10">
          <div className="flex flex-col gap-gutter-xs min-w-0">
            <h2 className="font-headline text-headline-md text-light-on-surface">{title}</h2>
            {subtitle && (
              <p className="font-body text-body-sm text-light-on-surface-variant">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex items-center justify-center w-8 h-8 rounded-full text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </header>
        <div className="p-gutter-lg flex flex-col gap-gutter-lg">{children}</div>
      </div>
    </div>
  );
}

/* ---------------- Requisition Switcher & Creator Modal ---------------- */

interface RequisitionModalProps {
  requisitions: Requisition[];
  activeReqId: string;
  onSelect: (reqId: string) => void;
  onCreate: (req: Requisition) => void;
  onResetSamples: () => void;
  onClose: () => void;
}

export function RequisitionModal({
  requisitions,
  activeReqId,
  onSelect,
  onCreate,
  onResetSamples,
  onClose,
}: RequisitionModalProps) {
  const [tab, setTab] = useState<'list' | 'new'>('list');
  const [code, setCode] = useState(`REQ-${Math.floor(500 + Math.random() * 400)}`);
  const [team, setTeam] = useState('Engineering');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('Remote');
  const [description, setDescription] = useState('');
  const [skillsRaw, setSkillsRaw] = useState('');

  const handleCreateSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanedTitle = title.trim();
    if (!cleanedTitle) return;
    const parsedSkills = Array.from(
      new Set(
        skillsRaw
          .split(/[,\n]+/)
          .map((s) => s.trim())
          .filter(Boolean)
      )
    );
    const id = `req-${Date.now()}`;
    onCreate({
      id,
      code: code.trim() || 'REQ-NEW',
      team: team.trim() || 'General',
      title: cleanedTitle,
      location: location.trim() || 'Remote',
      description: description.trim(),
      requiredSkills: parsedSkills.length > 0 ? parsedSkills : ['Python', 'SQL', 'React'],
      candidates: [],
    });
    onClose();
  };

  return (
    <ModalShell
      title="Job Requisitions"
      subtitle="Switch between staged requisitions or create a new target role."
      onClose={onClose}
      maxWidthClass="max-w-2xl"
    >
      <div className="flex items-center gap-gutter-xs border-b border-light-outline-variant/40 pb-gutter-sm">
        <button
          type="button"
          onClick={() => setTab('list')}
          className={`rounded-full px-gutter-md py-1.5 font-label text-label-md transition-colors ${
            tab === 'list'
              ? 'bg-light-primary text-light-on-primary'
              : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
          }`}
        >
          Saved Requisitions ({requisitions.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('new')}
          className={`rounded-full px-gutter-md py-1.5 font-label text-label-md transition-colors ${
            tab === 'new'
              ? 'bg-light-primary text-light-on-primary'
              : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
          }`}
        >
          New Requisition
        </button>
      </div>

      {tab === 'list' ? (
        <div className="flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-sm">
            {requisitions.map((req) => {
              const isActive = req.id === activeReqId;
              return (
                <button
                  key={req.id}
                  type="button"
                  onClick={() => {
                    onSelect(req.id);
                    onClose();
                  }}
                  className={`text-left rounded-lg p-gutter-md border transition-colors flex flex-col gap-gutter-xs ${
                    isActive
                      ? 'bg-light-surface-container-low border-2 border-light-primary'
                      : 'bg-light-surface-container-lowest border-light-outline-variant/60 hover:bg-light-surface-container-low'
                  }`}
                >
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-mono text-mono-sm text-light-secondary tabular-nums">
                      {req.code} · {req.team}
                    </span>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      {req.candidates.length} candidates · {req.requiredSkills.length} skills
                    </span>
                  </div>
                  <span className="font-title text-title-md text-light-on-surface">{req.title}</span>
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    {req.location}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant/40">
            <button
              type="button"
              onClick={() => {
                onResetSamples();
                onClose();
              }}
              className="font-label text-label-md text-light-on-surface-variant hover:text-light-primary transition-colors"
            >
              Restore default sample data
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-light-surface-container-low text-light-primary px-gutter-lg py-gutter-xs font-label text-label-md hover:bg-light-surface-container"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleCreateSubmit} className="flex flex-col gap-gutter-md">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">Requisition code</span>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="rounded border border-light-outline-variant px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface focus:border-light-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">Team</span>
              <input
                type="text"
                required
                value={team}
                onChange={(e) => setTeam(e.target.value)}
                className="rounded border border-light-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
              />
            </label>
          </div>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface">Role title</span>
            <input
              type="text"
              required
              placeholder="e.g. Machine Learning Engineer"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="rounded border border-light-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface">Location</span>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="rounded border border-light-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface">
              Required skills (comma-separated)
            </span>
            <input
              type="text"
              placeholder="Python, PyTorch, FastAPI, Docker, PostgreSQL"
              value={skillsRaw}
              onChange={(e) => setSkillsRaw(e.target.value)}
              className="rounded border border-light-outline-variant px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface focus:border-light-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface">
              Job description (optional)
            </span>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Paste the full job description to extract additional skills later..."
              className="rounded border border-light-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
            />
          </label>

          <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant/40">
            <button
              type="button"
              onClick={() => setTab('list')}
              className="rounded-full border border-light-outline-variant px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface hover:bg-light-surface-container-low"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-gutter-xs font-label text-label-md hover:bg-light-primary-container"
            >
              Create Requisition
            </button>
          </div>
        </form>
      )}
    </ModalShell>
  );
}

/* ---------------- Inspect Candidate Skills Modal ---------------- */

interface InspectCandidateModalProps {
  candidate: CandidateProfile;
  requiredSkills: string[];
  onAddSkill: (candidateId: string, skill: string) => void;
  onRemoveSkill: (candidateId: string, skill: string) => void;
  onViewReport: (candidateId: string) => void;
  onClose: () => void;
}

export function InspectCandidateModal({
  candidate,
  requiredSkills,
  onAddSkill,
  onRemoveSkill,
  onViewReport,
  onClose,
}: InspectCandidateModalProps) {
  const [newSkill, setNewSkill] = useState('');

  const matchedCount = requiredSkills.filter((req) =>
    candidate.skills.some((c) => skillsMatch(c, req))
  ).length;
  const matchPercent =
    requiredSkills.length === 0 ? 100 : Math.round((matchedCount / requiredSkills.length) * 100);

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = newSkill.trim();
    if (!cleaned) return;
    onAddSkill(candidate.id, cleaned);
    setNewSkill('');
  };

  return (
    <ModalShell
      title={candidate.name}
      subtitle={`${candidate.fileName} · ${candidate.fileSizeLabel} · ${matchPercent}% match (${matchedCount}/${requiredSkills.length} role requirements)`}
      onClose={onClose}
    >
      {candidate.summary && (
        <p className="font-body text-body-md text-light-on-surface-variant">{candidate.summary}</p>
      )}

      <div className="flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between">
          <span className="font-label text-label-md text-light-on-surface">
            Extracted skills ({candidate.skills.length})
          </span>
          <span className="font-body text-body-sm text-light-on-surface-variant">
            Highlighted chips match target requisition
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-xs">
          {candidate.skills.map((skill) => {
            const isMatch = requiredSkills.some((req) => skillsMatch(skill, req));
            return (
              <span
                key={skill}
                className={`inline-flex items-center gap-gutter-xs rounded-full pl-gutter-md pr-gutter-sm py-gutter-xs font-mono text-mono-sm border ${
                  isMatch
                    ? 'bg-light-surface-container-low text-light-primary border-light-primary/25'
                    : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant'
                }`}
              >
                {isMatch && <Check className="w-3 h-3 text-success" aria-hidden="true" />}
                <span>{skill}</span>
                <button
                  type="button"
                  onClick={() => onRemoveSkill(candidate.id, skill)}
                  aria-label={`Remove ${skill}`}
                  className="inline-flex items-center justify-center w-4 h-4 rounded-full hover:bg-light-surface-container text-light-on-surface-variant"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleAdd} className="flex items-center gap-gutter-sm">
        <input
          type="text"
          value={newSkill}
          onChange={(e) => setNewSkill(e.target.value)}
          placeholder="Add a verified skill (e.g. FastAPI)"
          className="flex-1 rounded-full border border-light-outline-variant px-gutter-md py-gutter-xs font-mono text-mono-sm text-light-on-surface focus:border-light-primary focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-gutter-xs rounded-full bg-light-surface-container-low text-light-primary px-gutter-md py-gutter-xs font-label text-label-md hover:bg-light-surface-container whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Skill
        </button>
      </form>

      <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant/40">
        <button
          type="button"
          onClick={onClose}
          className="rounded-full border border-light-outline-variant px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface hover:bg-light-surface-container-low"
        >
          Close
        </button>
        <button
          type="button"
          onClick={() => {
            onClose();
            onViewReport(candidate.id);
          }}
          className="rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-gutter-xs font-label text-label-md hover:bg-light-primary-container"
        >
          View Match Report
        </button>
      </div>
    </ModalShell>
  );
}

/* ---------------- Paste Resume Text Modal ---------------- */

interface PasteResumeModalProps {
  onParseText: (fileName: string, textContent: string) => Promise<void>;
  isLoading: boolean;
  onClose: () => void;
}

export function PasteResumeModal({ onParseText, isLoading, onClose }: PasteResumeModalProps) {
  const [label, setLabel] = useState('Pasted_Resume.txt');
  const [text, setText] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    await onParseText(label.trim() || 'Pasted_Resume.txt', text.trim());
    onClose();
  };

  return (
    <ModalShell
      title="Paste Resume Text"
      subtitle="Paste plain resume content to extract candidate name and skills into the staged queue."
      onClose={onClose}
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-gutter-md">
        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface">Reference filename</span>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="rounded border border-light-outline-variant px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface focus:border-light-primary focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface">Resume content</span>
          <textarea
            rows={8}
            required
            placeholder="Jordan Lee&#10;Senior Software Engineer — Python, FastAPI, PostgreSQL, Docker, React, AsyncIO..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="rounded border border-light-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
          />
        </label>
        <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant/40">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-light-outline-variant px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface hover:bg-light-surface-container-low"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isLoading || !text.trim()}
            className="inline-flex items-center gap-gutter-xs rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-gutter-xs font-label text-label-md hover:bg-light-primary-container disabled:opacity-60"
          >
            {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{isLoading ? 'Extracting...' : 'Extract & Stage'}</span>
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* ---------------- Share Onboarding Plan Modal ---------------- */

interface SharePlanModalProps {
  candidateName: string;
  planText: string;
  onCopy: () => void;
  copied: boolean;
  onClose: () => void;
}

export function SharePlanModal({
  candidateName,
  planText,
  onCopy,
  copied,
  onClose,
}: SharePlanModalProps) {
  const handleDownload = () => {
    const blob = new Blob([planText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${candidateName.toLowerCase().replace(/\s+/g, '_')}_onboarding_plan.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <ModalShell
      title={`Onboarding Plan — ${candidateName}`}
      subtitle="Share this formatted curriculum summary with the hiring manager or candidate."
      onClose={onClose}
    >
      <pre className="w-full rounded-lg bg-light-surface-container-low border border-light-outline-variant/60 p-gutter-md font-mono text-mono-sm text-light-on-surface whitespace-pre-wrap max-h-80 overflow-y-auto">
        {planText}
      </pre>
      <div className="flex flex-wrap items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant/40">
        <button
          type="button"
          onClick={handleDownload}
          className="inline-flex items-center gap-gutter-xs rounded-full border border-light-outline-variant px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface hover:bg-light-surface-container-low"
        >
          <Download className="w-4 h-4" />
          Download .txt
        </button>
        <button
          type="button"
          onClick={onCopy}
          className="inline-flex items-center gap-gutter-xs rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-gutter-xs font-label text-label-md hover:bg-light-primary-container"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          {copied ? 'Copied to clipboard' : 'Copy Plan'}
        </button>
      </div>
    </ModalShell>
  );
}
