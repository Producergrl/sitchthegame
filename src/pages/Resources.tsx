import { Link } from 'react-router-dom';
import { ArrowLeft, Shield, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import AdultGate from '@/components/AdultGate';
import SEO from '@/components/SEO';
import { getVerifiedResources } from '@/lib/verifiedResources';

const ResourcesContent = () => {
  const resources = getVerifiedResources();
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: resources.map((r) => ({
      '@type': 'Question',
      name: r.title,
      acceptedAnswer: { '@type': 'Answer', text: r.content },
    })),
  };

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Help & Safety Resources — Sitch"
        description="Adult-only safety education: body autonomy, online safety, building a safety network, warning signs, and emergency preparedness for families."
        path="/resources"
        jsonLd={faqJsonLd}
      />
      <div className="bg-primary px-4 py-6 text-primary-foreground">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <Link to="/" aria-label="Back to home">
            <Button variant="ghost" size="icon" aria-label="Back to home" className="text-primary-foreground hover:bg-primary-foreground/10">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <h1 className="text-2xl font-black">Help & Safety Resources</h1>
        </div>
      </div>

      <main className="mx-auto max-w-3xl px-4 py-8">
        <div className="mb-8 rounded-2xl border border-caution/30 bg-caution/5 p-5">
          <div className="flex items-start gap-3">
            <Shield className="mt-0.5 h-6 w-6 shrink-0 text-caution" />
            <div>
              <p className="font-bold text-foreground">Important Disclaimer</p>
              <p className="mt-1 text-sm text-muted-foreground">
                This app is an educational tool designed to support conversations between children and trusted adults.
                It is not a substitute for professional advice. If a child is in immediate danger, please contact your
                local emergency services.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {resources.map((r, i) => (
            <div key={i} className="rounded-2xl border bg-card p-5">
              <div className="flex items-start gap-3">
                <span className="text-2xl" aria-hidden="true">{r.icon}</span>
                <div>
                  <h2 className="font-bold text-card-foreground">{r.title}</h2>
                  <p className="mt-1 text-sm text-foreground/80">{r.content}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 rounded-2xl border border-help/30 bg-help/5 p-6 text-center">
          <Phone className="mx-auto mb-2 h-8 w-8 text-help" aria-hidden="true" />
          <p className="font-bold text-foreground">Need Help?</p>
          <p className="mt-1 text-sm text-foreground/80">
            Contact your local child protection services or emergency number.
            Administrators can customize this section with local resources.
          </p>
        </div>
      </main>
    </div>
  );
};

const Resources = () => (
  <AdultGate title="Adults Only" description="Safety resources and guidance are intended for parents, guardians, and teachers.">
    <ResourcesContent />
  </AdultGate>
);

export default Resources;
