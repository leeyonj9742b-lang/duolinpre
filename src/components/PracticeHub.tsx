import { HowToImprovePanel } from './HowToImprovePanel';
import { FillBlanksModule } from './modules/FillBlanksModule';
import { ListenTypeModule } from './modules/ListenTypeModule';
import { ReadSelectModule } from './modules/ReadSelectModule';
import { SpeakModule } from './modules/SpeakModule';
import { WritePhotoModule } from './modules/WritePhotoModule';
import type { PracticeModuleType, SessionSubmitPayload } from '../types';

interface PracticeHubProps {
  activeModule: PracticeModuleType;
  onSelectModule: (mod: PracticeModuleType) => void;
  onSaveSession: (payload: SessionSubmitPayload) => Promise<void>;
  isSignedIn: boolean;
}

const MODULE_TABS: Array<{ id: PracticeModuleType; label: string }> = [
  { id: 'read_select', label: 'Read & Select' },
  { id: 'fill_blanks', label: 'Fill in the Blanks' },
  { id: 'listen_type', label: 'Listen & Type' },
  { id: 'write_photo', label: 'Write Photo' },
  { id: 'speak_prompt', label: 'Speaking' },
];

export function PracticeHub({
  activeModule,
  onSelectModule,
  onSaveSession,
  isSignedIn,
}: PracticeHubProps) {
  return (
    <div className="max-w-[960px] mx-auto px-5 sm:px-6 py-8 sm:py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <h1
          className="text-2xl font-semibold tracking-tight text-slate-900"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Practice Studio
        </h1>

        <div
          role="tablist"
          aria-label="Practice skill modules"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-xl self-start"
        >
          {MODULE_TABS.map((tab) => {
            const active = activeModule === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onSelectModule(tab.id)}
                className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-[#1466A6] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {!isSignedIn && (
        <p className="text-xs text-slate-500 mb-5">
          Guest mode · Instant scoring is enabled. Sign in to save attempts and track subscores.
        </p>
      )}

      {activeModule === 'read_select' && <ReadSelectModule onSaveSession={onSaveSession} />}
      {activeModule === 'fill_blanks' && <FillBlanksModule onSaveSession={onSaveSession} />}
      {activeModule === 'listen_type' && <ListenTypeModule onSaveSession={onSaveSession} />}
      {activeModule === 'write_photo' && <WritePhotoModule onSaveSession={onSaveSession} />}
      {activeModule === 'speak_prompt' && <SpeakModule onSaveSession={onSaveSession} />}

      <HowToImprovePanel skillId={activeModule} />
    </div>
  );
}
