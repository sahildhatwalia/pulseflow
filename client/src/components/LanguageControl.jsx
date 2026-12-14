import React from 'react';
import { Languages, Accessibility, Volume2 } from 'lucide-react';
import { SUPPORTED_LANGUAGES, useLanguage } from '../context/LanguageContext.jsx';

export function LanguageControl({ showElderToggle = true, showSpeak = false, speakMessage = '', compact = false }) {
  const { language, setLanguage, elderMode, toggleElderMode, t, speakText } = useLanguage();

  return (
    <div className="inline-flex items-center gap-1.5 flex-wrap">
      {/* Local Language Selector */}
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-2xs">
        <Languages className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" aria-hidden="true" />
        <label htmlFor="pulseflow-lang-select" className="sr-only">
          Select Language
        </label>
        <select
          id="pulseflow-lang-select"
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className="bg-transparent text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer pr-1"
          aria-label="Select display language"
        >
          {SUPPORTED_LANGUAGES.map((lang) => (
            <option key={lang.code} value={lang.code} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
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
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
            elderMode
              ? 'bg-amber-500 text-slate-950 border-amber-600 shadow-xs'
              : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <Accessibility className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{t.elderModeLabel}</span>
        </button>
      )}

      {/* Optional Read Aloud button for Elder Patients */}
      {showSpeak && speakMessage && (
        <button
          type="button"
          onClick={() => speakText(speakMessage)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition-colors cursor-pointer shadow-2xs"
          aria-label={t.readAloud}
        >
          <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{t.readAloud}</span>
        </button>
      )}
    </div>
  );
}

