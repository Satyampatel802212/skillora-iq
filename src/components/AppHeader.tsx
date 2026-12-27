import { Database, Network } from 'lucide-react';
import { AppRoute } from '../types';

interface AppHeaderProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  activeReqCode: string;
  onOpenRequisitions: () => void;
}

const NAV_ITEMS: Array<{ id: AppRoute; label: string }> = [
  { id: 'intake', label: 'Intake & Upload' },
  { id: 'match-report', label: 'Match & Gap Report' },
  { id: 'learning-paths', label: 'Learning Paths' },
];

export function AppHeader({
  activeRoute,
  onNavigate,
  activeReqCode,
  onOpenRequisitions,
}: AppHeaderProps) {
  return (
    <header className="bg-light-surface-container-lowest border-b border-light-outline-variant/60 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-page-margin h-16 flex items-center justify-between gap-gutter-lg">
        <div className="flex items-center gap-gutter-xl min-w-0">
          {/* Brand Mark */}
          <button
            type="button"
            onClick={() => onNavigate('intake')}
            className="flex items-center gap-gutter-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary rounded-full pr-gutter-xs shrink-0 whitespace-nowrap"
          >
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-primary text-light-on-primary">
              <Network className="w-[18px] h-[18px]" aria-hidden="true" />
            </span>
            <span className="font-title text-title-lg text-light-on-surface whitespace-nowrap">
              SkillLens
            </span>
          </button>

          {/* Primary Navigation */}
          <nav aria-label="Primary" className="hidden md:flex items-center gap-gutter-xs">
            {NAV_ITEMS.map((item) => {
              const isActive = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex items-center gap-gutter-xs rounded-full px-gutter-md py-gutter-xs font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary ${
                    isActive
                      ? 'bg-light-surface-container-low text-light-primary'
                      : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low'
                  }`}
                >
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Global Right Utility Slot */}
        <div className="flex items-center gap-gutter-md shrink-0">
          <button
            type="button"
            onClick={onOpenRequisitions}
            className="hidden sm:inline-flex items-center gap-gutter-xs rounded-full bg-light-surface-container-low hover:bg-light-surface-container text-light-on-surface-variant px-gutter-md py-gutter-xs font-mono text-mono-sm tabular-nums whitespace-nowrap shrink-0 transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"
            title="Switch active job requisition"
          >
            <Database className="w-3.5 h-3.5 text-light-secondary" aria-hidden="true" />
            <span>{activeReqCode} Active</span>
          </button>
          <div className="inline-flex items-center gap-gutter-sm pl-gutter-xs pr-gutter-md py-gutter-xs rounded-full border border-light-outline-variant/60 bg-light-surface-container-lowest shrink-0">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-light-primary-container text-light-on-primary font-label text-label-sm">
              ER
            </span>
            <span className="font-label text-label-md text-light-on-surface hidden sm:inline whitespace-nowrap">
              Elena Rostova
            </span>
          </div>
        </div>
      </div>

      {/* Compact Mobile Navigation */}
      <nav
        aria-label="Primary mobile"
        className="md:hidden border-t border-light-outline-variant/40 bg-light-surface-container-lowest px-gutter-md py-gutter-xs flex items-center gap-gutter-xs overflow-x-auto"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`inline-flex items-center rounded-full px-gutter-md py-1.5 font-label text-label-md whitespace-nowrap shrink-0 transition-colors duration-state-change ${
                isActive
                  ? 'bg-light-surface-container-low text-light-primary'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
