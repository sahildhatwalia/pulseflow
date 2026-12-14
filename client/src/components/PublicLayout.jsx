import { Header, Footer } from './ui/index.js';

export function PublicLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-bg text-ink">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
