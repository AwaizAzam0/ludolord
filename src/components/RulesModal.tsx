import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { RoyalCrownEmblem, SmallDieIcon } from './IconGlyphs';

interface RulesModalProps {
  onClose: () => void;
}

function CornerFiligree({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M3 25V9C3 5.7 5.7 3 9 3H25"
        stroke="#8C6525"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M7.5 14C7.5 10.4 10.4 7.5 14 7.5"
        stroke="#8C6525"
        strokeWidth="1.1"
        strokeLinecap="round"
        opacity="0.7"
      />
      <circle cx="5.5" cy="5.5" r="1.5" fill="#8C6525" opacity="0.85" />
    </svg>
  );
}

function StarRuleGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path
        d="M12 2.5 L14.9 8.6 L21.5 9.3 L16.6 13.9 L17.9 20.5 L12 17.2 L6.1 20.5 L7.4 13.9 L2.5 9.3 L9.1 8.6 Z"
        fill="#C69435"
        stroke="#5C3D12"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function HomeTriangleGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <rect x="2.5" y="2.5" width="19" height="19" rx="2.5" fill="#2C1A10" />
      <polygon points="3.5,3.5 3.5,20.5 12,12" fill="#C82E3A" />
      <polygon points="3.5,3.5 20.5,3.5 12,12" fill="#1D7D52" />
      <polygon points="20.5,3.5 20.5,20.5 12,12" fill="#D19415" />
      <polygon points="3.5,20.5 20.5,20.5 12,12" fill="#1C5CA6" />
      <circle cx="12" cy="12" r="2.6" fill="#FCE7A2" stroke="#2C1A10" strokeWidth="1" />
    </svg>
  );
}

function ShieldTeamGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path
        d="M12 2.5L4.5 5.8v5.9c0 4.8 3.2 9.1 7.5 10.3 4.3-1.2 7.5-5.5 7.5-10.3V5.8L12 2.5z"
        fill="#FBF6EB"
        stroke="#8C6525"
        strokeWidth="1.5"
      />
      <path d="M12 4.3v15.8c-3.1-1.1-5.5-4.6-5.5-8.4V7l5.5-2.7z" fill="#C82E3A" />
      <path d="M12 4.3v15.8c3.1-1.1 5.5-4.6 5.5-8.4V7L12 4.3z" fill="#D19415" />
    </svg>
  );
}

export function RulesModal({ onClose }: RulesModalProps) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/68"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-title"
      data-testid="rules-modal"
    >
      <div className="parchment-modal animate-modal-in relative w-full max-w-lg max-h-[90dvh] flex flex-col rounded-2xl overflow-hidden">
        {/* Corner Filigree Accents */}
        <CornerFiligree className="pointer-events-none absolute top-2.5 left-2.5 w-7 h-7" />
        <CornerFiligree className="pointer-events-none absolute top-2.5 right-2.5 w-7 h-7 -scale-x-100" />
        <CornerFiligree className="pointer-events-none absolute bottom-2.5 left-2.5 w-7 h-7 -scale-y-100" />
        <CornerFiligree className="pointer-events-none absolute bottom-2.5 right-2.5 w-7 h-7 -scale-x-100 -scale-y-100" />

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close rules"
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full flex items-center justify-center text-[#5C3D12] hover:bg-[#8C6525]/15 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Scroll Header */}
        <div className="px-7 pt-6 pb-3 text-center border-b border-[#8C6525]/25 shrink-0">
          <div className="flex justify-center mb-1">
            <RoyalCrownEmblem className="w-10 h-7" />
          </div>
          <h2
            id="rules-title"
            className="font-display font-extrabold text-2xl tracking-[0.06em] text-[#2C1A10]"
          >
            Royal Decree of Play
          </h2>
          <p className="text-xs font-medium text-[#6B4B20] mt-0.5">
            Standard rules of Ludo Lord · Classic &amp; Team Play
          </p>
        </div>

        {/* Scrollable Rules Content */}
        <div className="px-7 py-4 overflow-y-auto space-y-4 text-left">
          {/* 1. Six-Roll Rules */}
          <section className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <SmallDieIcon value={6} className="w-5 h-5 shrink-0" />
              <h3 className="font-display font-bold text-base text-[#3B2313]">
                The Six-Roll Rules
              </h3>
            </div>
            <ul className="text-sm leading-relaxed text-[#3E2818] space-y-1 pl-7 list-disc marker:text-[#8C6525]">
              <li>
                Roll a <strong>6</strong> to bring a waiting token out of your yard onto your starting square.
              </li>
              <li>
                Rolling a <strong>6</strong> always grants a bonus roll immediately after moving.
              </li>
              <li>
                Rolling <strong>three consecutive 6s</strong> forfeits your turn — your final roll is lost and play passes onward.
              </li>
            </ul>
          </section>

          <hr className="border-[#8C6525]/20" />

          {/* 2. Captures & Safe Stars */}
          <section className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <StarRuleGlyph />
              <h3 className="font-display font-bold text-base text-[#3B2313]">
                Captures &amp; Safe Stars
              </h3>
            </div>
            <ul className="text-sm leading-relaxed text-[#3E2818] space-y-1 pl-7 list-disc marker:text-[#8C6525]">
              <li>
                Landing on an opposing token on an unprotected square <strong>captures</strong> it, returning it to its yard and granting you a <strong>bonus roll</strong>.
              </li>
              <li>
                The four inlaid <strong>Star</strong> squares and all four colored <strong>Start</strong> squares are sanctuaries where tokens can never be captured.
              </li>
              <li>
                Multiple tokens sharing a safe square stack neatly together.
              </li>
            </ul>
          </section>

          <hr className="border-[#8C6525]/20" />

          {/* 3. Home Stretch & Victory */}
          <section className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <HomeTriangleGlyph />
              <h3 className="font-display font-bold text-base text-[#3B2313]">
                Home Stretch &amp; Victory
              </h3>
            </div>
            <ul className="text-sm leading-relaxed text-[#3E2818] space-y-1 pl-7 list-disc marker:text-[#8C6525]">
              <li>
                Circuit the 52-square outer track clockwise, then turn into your private 5-square colored <strong>home column</strong> where opponents cannot enter.
              </li>
              <li>
                You must roll the <strong>exact number</strong> required to step into the center home triangle — overshooting rolls cannot move that token.
              </li>
              <li>
                Bringing any token home awards a <strong>bonus roll</strong>. Finish all 4 tokens to claim victory.
              </li>
            </ul>
          </section>

          <hr className="border-[#8C6525]/20" />

          {/* 4. Team Play */}
          <section className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <ShieldTeamGlyph />
              <h3 className="font-display font-bold text-base text-[#3B2313]">
                Team Play (2 vs 2)
              </h3>
            </div>
            <ul className="text-sm leading-relaxed text-[#3E2818] space-y-1 pl-7 list-disc marker:text-[#8C6525]">
              <li>
                Opposite houses ally: <strong>Team Royal</strong> (Ruby &amp; Amber) faces <strong>Team Crest</strong> (Emerald &amp; Sapphire).
              </li>
              <li>
                Teammates <strong>never capture</strong> each other and may share any square freely.
              </li>
              <li>
                Once your 4 tokens reach home, you keep rolling to move your partner&apos;s tokens until both finish all <strong>8/8</strong> tokens home.
              </li>
            </ul>
          </section>
        </div>

        {/* Scroll Footer */}
        <div className="px-7 py-4 border-t border-[#8C6525]/25 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] rounded-xl font-display font-bold text-sm tracking-wider text-[#FBF6EB] bg-[#3B2313] hover:bg-[#52311A] border border-[#8C6525] shadow-md transition-colors"
          >
            Close Rulebook
          </button>
        </div>
      </div>
    </div>
  );
}
