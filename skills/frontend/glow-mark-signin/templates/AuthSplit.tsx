// AuthSplit: the split sign-in layout. Form on one side, the brand mark lit on the other; on phones the mark sits small above the form.
// Fill in the product's lockup, headline and form. The form itself (fields, OAuth, errors) stays the product's own.
import GlowMark from './GlowMark';
import { MARK_PATHS, MARK_VIEWBOX } from './mark-paths';

export default function AuthSplit({ title, subhead, children, footer }: {
  title: string; subhead?: string; children: React.ReactNode; footer?: React.ReactNode;
}) {
  return (
    <main className="auth-split">
      <section className="auth-panel">
        <a href="/" className="auth-logo" aria-label="Home">
          {/* product lockup: one image for dark themes, one for light */}
          <img className="logo-on-dark" src="/brand/lockup-on-dark.svg" alt="" width={150} height={39} />
          <img className="logo-on-light" src="/brand/lockup-on-light.svg" alt="" width={150} height={39} />
        </a>
        <h1 className="auth-headline">{title}</h1>
        {subhead && <p className="auth-subhead">{subhead}</p>}
        <div className="auth-form">{children}</div>
      </section>
      <div className="auth-art">
        <GlowMark paths={MARK_PATHS} viewBox={MARK_VIEWBOX} label="Product name" />
      </div>
      {footer && <footer className="auth-footer">{footer}</footer>}
    </main>
  );
}
