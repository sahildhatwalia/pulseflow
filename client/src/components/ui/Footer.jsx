import { PhoneCall, Clock, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';

export function Footer() {
  const { copy } = useLanguage();

  return (
    <footer className="mt-auto border-t border-line bg-surface">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 grid grid-cols-1 md:grid-cols-3 gap-6 text-[15px]">
        <div className="flex items-start gap-3">
          <Clock className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="font-bold text-ink">{copy.footer.timingsLabel}</div>
            <div className="text-muted mt-0.5">{copy.footer.timingsValue}</div>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <PhoneCall className="w-5 h-5 text-high shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="font-bold text-ink">{copy.footer.helplineLabel}</div>
            <a
              href="tel:+911140552200"
              className="font-bold text-primary hover:underline mt-0.5 inline-block tabular-nums"
            >
              {copy.footer.helplineNumber}
            </a>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-low shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="font-bold text-ink">
              {copy.brand.hospital} · {copy.brand.accreditation}
            </div>
            <div className="text-muted mt-0.5">{copy.footer.privacyNote}</div>
          </div>
        </div>
      </div>
    </footer>
  );
}
