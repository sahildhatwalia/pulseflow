import { Link } from 'react-router-dom';
import { ArrowLeft, Search, LayoutDashboard } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout.jsx';
import { Button, Card } from '../components/ui/index.js';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function NotFound() {
  const { copy } = useLanguage();

  return (
    <PublicLayout>
      <div className="max-w-lg mx-auto px-4 py-16">
        <Card padding="p-8" className="text-center space-y-5">
          <div className="w-12 h-12 rounded-control bg-soft text-primary border border-line flex items-center justify-center mx-auto">
            <Search className="w-6 h-6" aria-hidden="true" />
          </div>

          <div className="space-y-2">
            <span className="inline-block rounded-pill bg-soft border border-line px-3 py-1 text-[13px] font-bold text-primary">
              {copy.notFound.code}
            </span>
            <h1 className="text-[26px] font-bold text-ink leading-tight">
              {copy.notFound.title}
            </h1>
            <p className="text-[16px] text-muted leading-relaxed">{copy.notFound.body}</p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link to="/check-token" className="w-full sm:w-auto">
              <Button className="w-full">
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>{copy.notFound.goHome}</span>
              </Button>
            </Link>
            <Link to="/" className="w-full sm:w-auto">
              <Button variant="outline" className="w-full">
                <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
                <span>{copy.nav.signIn || 'Sign in'}</span>
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    </PublicLayout>
  );
}
