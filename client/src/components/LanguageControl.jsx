import { Languages, Accessibility, Volume2 } from 'lucide-react';
import { SUPPORTED_LANGUAGES, useLanguage } from '../context/LanguageContext.jsx';

export function LanguageControl({
  showElderToggle = true,
  showSpeak = false,
  speakMessage = '',
  compact = false,
}) {
  const { language, setLanguage, elderMode, toggleElderMode, t, speakText } = useLanguage();

  return (
    <div className="inline-flex items-center gap-1.5 flex-wrap">
      {/* Local Language Selector */}
      <div className="inline-flex items-center gap-1.5 h-10 px-2.5 rounded-control bg-surface border border-line text-[14px] font-bold text-ink">
        <Languages className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
        <label htmlFor="pulseflow-lang-select" className="sr-only">
          Select Language
        </label>
        <select
          id="pulseflow-lang-select"
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className="bg-transparent text-[14px] font-bold text-ink focus:outline-none cursor-pointer pr-1"
          aria-label="Select display language"
        >
          {SUPPORTED_LANGUAGES.map((lang) => (
            <option key={lang.code} value={lang.code} className="bg-surface text-ink">
              {compact ? lang.nativeLabel : `${lang.nativeLabel} (${lang.label})`}
            </option>
          ))}
        </select>
      </div>

      {/* Elder / Senior Mode Toggle (60+) */}
      {showElderToggle && (
        <button
          type="button"
          onClick={toggleElderMode}
          aria-pressed={elderMode}
          title={t.elderModeHint}
          className={`inline-flex items-center gap-1.5 h-10 px-3 rounded-control border text-[14px] font-bold transition-colors cursor-pointer ${
            elderMode
              ? 'bg-accent text-[#0e1b1d] border-accent'
              : 'bg-surface border-line text-ink hover:bg-soft'
          }`}
        >
          <Accessibility className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.elderModeLabel}</span>
        </button>
      )}

      {/* Optional Read Aloud button for Elder Patients */}
      {showSpeak && speakMessage && (
        <button
          type="button"
          onClick={() => speakText(speakMessage)}
          className="inline-flex items-center gap-1.5 h-10 px-3 rounded-control bg-primary text-white dark:text-[#0e1b1d] text-[14px] font-bold transition-opacity hover:opacity-90 cursor-pointer"
          aria-label={t.readAloud}
        >
          <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.readAloud}</span>
        </button>
      )}
    </div>
  );
}
