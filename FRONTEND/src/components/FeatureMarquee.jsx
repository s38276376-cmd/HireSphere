import {
  BellRing,
  CalendarClock,
  FileSearch,
  FileText,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

const MARQUEE_ITEMS = [
  { icon: FileSearch, label: 'PDF Resume Autofill' },
  { icon: Sparkles, label: 'Transparent Skill Matching' },
  { icon: CalendarClock, label: '100-Point Interview Rubrics' },
  { icon: ShieldCheck, label: 'Admin-Verified Companies' },
  { icon: BellRing, label: 'Real-Time Socket Updates' },
  { icon: FileText, label: 'Instant Offer Letter PDFs' },
];

export const FeatureMarquee = () => {
  const renderSequence = (prefix, hidden = false) =>
    MARQUEE_ITEMS.map((item) => {
      const Icon = item.icon;
      return (
        <span
          key={`${prefix}-${item.label}`}
          className="hs-marquee-item"
          tabIndex={hidden ? -1 : 0}
        >
          <Icon size={17} className="hs-text-accent flex-shrink-0" />
          <span>{item.label}</span>
        </span>
      );
    });

  return (
    <section className="hs-marquee-section" aria-label="HireSphere core capabilities">
      <div className="hs-marquee-viewport">
        <div className="hs-marquee-track">
          {/* Each half renders 2 full sequences so -50% loop remains seamless even on ultra-wide screens */}
          <div className="hs-marquee-group">
            {renderSequence('a1', false)}
            {renderSequence('a2', true)}
          </div>
          <div className="hs-marquee-group" aria-hidden="true">
            {renderSequence('b1', true)}
            {renderSequence('b2', true)}
          </div>
        </div>
      </div>
    </section>
  );
};

export default FeatureMarquee;
