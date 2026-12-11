import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  QrCode,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { ApolloEmblem } from '../ApolloEmblem';
import { PhilosophersDoodleBackground } from '../PhilosophersDoodleBackground';
import {
  getNextOnboardingStep,
  getOnboardingProgressPercent,
  getPrevOnboardingStep,
  isLastOnboardingStep,
  ONBOARDING_STEPS,
  type OnboardingAnimationKind,
} from '../../utils/onboarding';

interface OnboardingScreenProps {
  onComplete: (targetAuthMode: 'login' | 'signup') => void;
  onRunWithLoading: (
    message: string,
    action: () => void,
    quoteIndex?: number
  ) => void;
}

/** Step 1: Editorial Reading Animation — flipping pages, gentle bookmark sway, scanning eyeglasses & rising thoughts */
function ReadingAnimationScene() {
  return (
    <div
      data-testid="anim-reading"
      className="relative w-full h-[228px] flex items-center justify-center select-none"
      aria-hidden="true"
    >
      {/* Warm reading lamp radial halo */}
      <motion.div
        animate={{ scale: [0.96, 1.05, 0.96], opacity: [0.55, 0.85, 0.55] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute w-48 h-48 rounded-full bg-radial from-terracotta/15 via-mint/35 to-transparent"
      />

      {/* Rising floating editorial thoughts / sparkles */}
      {[
        { x: -58, delay: 0, text: '“' },
        { x: 54, delay: 1.1, text: '§' },
        { x: -12, delay: 2.0, text: '✦' },
      ].map((particle, idx) => (
        <motion.span
          key={idx}
          initial={{ y: 12, x: particle.x, opacity: 0, scale: 0.7 }}
          animate={{
            y: [-10, -56, -72],
            opacity: [0, 0.75, 0],
            scale: [0.75, 1.05, 0.85],
          }}
          transition={{
            duration: 3.4,
            delay: particle.delay,
            repeat: Infinity,
            ease: 'easeOut',
          }}
          className="absolute top-[74px] font-serif text-[18px] font-bold text-terracotta/80 pointer-events-none"
        >
          {particle.text}
        </motion.span>
      ))}

      {/* Gentle scanning reading glasses floating above open book */}
      <motion.div
        animate={{ y: [-3, 3, -3], x: [-6, 6, -6], rotate: [-2, 2, -2] }}
        transition={{ duration: 4.6, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-[30px] z-20"
      >
        <svg width="78" height="28" viewBox="0 0 78 28" fill="none">
          <circle
            cx="21"
            cy="14"
            r="11"
            fill="#FFFFFF"
            fillOpacity="0.88"
            stroke="#143D2F"
            strokeWidth="2.2"
          />
          <circle
            cx="57"
            cy="14"
            r="11"
            fill="#FFFFFF"
            fillOpacity="0.88"
            stroke="#143D2F"
            strokeWidth="2.2"
          />
          <path
            d="M32 14C35 10.5 43 10.5 46 14"
            stroke="#143D2F"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M16 10.5C17.8 9 20 8.5 22.5 9"
            stroke="#C2542D"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M52 10.5C53.8 9 56 8.5 58.5 9"
            stroke="#C2542D"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </motion.div>

      {/* Open Hardcover Book with Animated Flipping Pages */}
      <motion.div
        animate={{ y: [0, -4, 0] }}
        transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
        className="relative mt-10"
      >
        <svg width="218" height="136" viewBox="0 0 218 136" fill="none">
          {/* Soft table shadow */}
          <ellipse cx="109" cy="126" rx="84" ry="8" fill="#143D2F" fillOpacity="0.1" />

          {/* Hardcover spine & base covers */}
          <path
            d="M18 32 C18 27 22 24 27 24 L98 24 C104 24 109 28 109 34 C109 28 114 24 120 24 L191 24 C196 24 200 27 200 32 L200 112 C200 116 196 119 191 119 L116 119 C112 119 109 122 109 122 C109 122 106 119 102 119 L27 119 C22 119 18 116 18 112 Z"
            fill="#143D2F"
          />

          {/* Left static page stack */}
          <path
            d="M25 29 C50 22 86 24 108 35 L108 112 C85 102 51 101 25 109 Z"
            fill="#F7F6F2"
            stroke="#143D2F"
            strokeWidth="1.5"
          />
          {/* Right static page stack */}
          <path
            d="M193 29 C168 22 132 24 110 35 L110 112 C133 102 167 101 193 109 Z"
            fill="#FFFFFF"
            stroke="#143D2F"
            strokeWidth="1.5"
          />

          {/* Left page editorial typography lines with active reading highlighter */}
          <g stroke="#143D2F" strokeOpacity="0.28" strokeWidth="2.2" strokeLinecap="round">
            <line x1="38" y1="45" x2="90" y2="47" />
            <line x1="38" y1="56" x2="88" y2="58" />
            <line x1="38" y1="67" x2="94" y2="69" />
            <line x1="38" y1="78" x2="84" y2="80" />
            <line x1="38" y1="89" x2="91" y2="91" />
          </g>

          {/* Animated reading progress line highlight on left page */}
          <motion.line
            x1="38"
            y1="56"
            x2="88"
            y2="58"
            stroke="#C2542D"
            strokeWidth="3.2"
            strokeLinecap="round"
            animate={{
              y: [0, 11, 22, 0],
              opacity: [0.85, 0.9, 0.85, 0.85],
            }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          />

          {/* Right page typography lines */}
          <g stroke="#143D2F" strokeOpacity="0.24" strokeWidth="2.2" strokeLinecap="round">
            <line x1="124" y1="47" x2="178" y2="45" />
            <line x1="124" y1="58" x2="174" y2="56" />
            <line x1="124" y1="69" x2="180" y2="67" />
            <line x1="124" y1="80" x2="168" y2="78" />
            <line x1="124" y1="91" x2="176" y2="89" />
          </g>

          {/* Animated flipping page sweeping from right to left */}
          <motion.g
            style={{ transformOrigin: '109px 74px' }}
            animate={{
              scaleX: [1, 0.15, -1, -1, 1],
              opacity: [1, 0.96, 0.92, 0, 0],
            }}
            transition={{
              duration: 2.8,
              repeat: Infinity,
              repeatDelay: 0.6,
              times: [0, 0.35, 0.72, 0.85, 1],
              ease: 'easeInOut',
            }}
          >
            <path
              d="M110 35 C132 20 166 19 191 27 L191 107 C166 99 132 100 110 112 Z"
              fill="#FFFDF8"
              stroke="#143D2F"
              strokeWidth="1.4"
            />
            <line
              x1="125"
              y1="48"
              x2="174"
              y2="46"
              stroke="#C2542D"
              strokeOpacity="0.4"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <line
              x1="125"
              y1="60"
              x2="170"
              y2="58"
              stroke="#143D2F"
              strokeOpacity="0.22"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <line
              x1="125"
              y1="72"
              x2="176"
              y2="70"
              stroke="#143D2F"
              strokeOpacity="0.22"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </motion.g>

          {/* Center spine crease */}
          <line x1="109" y1="34" x2="109" y2="115" stroke="#143D2F" strokeWidth="1.8" />

          {/* Swaying terracotta bookmark ribbon */}
          <motion.path
            style={{ transformOrigin: '109px 111px' }}
            animate={{ rotate: [-5, 6, -5] }}
            transition={{ duration: 3.1, repeat: Infinity, ease: 'easeInOut' }}
            d="M105 110 L113 110 L113 132 L109 127 L105 132 Z"
            fill="#C2542D"
          />
        </svg>
      </motion.div>

      {/* Subtle status pill below */}
      <motion.div
        animate={{ opacity: [0.8, 1, 0.8] }}
        transition={{ duration: 2.6, repeat: Infinity }}
        className="absolute bottom-1 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface/95 border border-hairline shadow-[var(--shadow-card)] text-[11px] font-semibold text-forest"
      >
        <BookOpen className="w-3.5 h-3.5 text-terracotta" />
        <span>400+ Buku Aktif Antar Fakultas</span>
      </motion.div>
    </div>
  );
}

/** Step 2: Bespoke Editorial Dual-Role Scene — Pustakawan & Mahasiswa Beralmamater Kuning */
function DualRoleAnimationScene() {
  return (
    <div
      data-testid="anim-dual-role"
      className="relative w-full h-[228px] flex items-center justify-center select-none"
      aria-hidden="true"
    >
      <div className="relative w-[294px] h-[214px]">
        {/* Subtle Editorial Ink Exchange Arc */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 294 214"
          fill="none"
        >
          <path
            d="M72 32 C112 4, 182 4, 222 32"
            stroke="#143D2F"
            strokeOpacity="0.22"
            strokeWidth="1.4"
            strokeDasharray="3 4"
            strokeLinecap="round"
          />
          <path
            d="M216 27 L223 33 L215 35"
            stroke="#143D2F"
            strokeOpacity="0.32"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        {/* Left Node (CSS Selector 2): Editorial Pustakawan Animation */}
        <motion.div
          animate={{ y: [0, -2.5, 0] }}
          transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute left-0 top-[28px] w-[128px] rounded-[20px] bg-surface border border-hairline shadow-[var(--shadow-card)] p-2 flex flex-col items-center text-center"
        >
          <div className="w-full h-[108px] rounded-[14px] bg-[#EEF3EE] border border-forest/10 overflow-hidden relative flex items-end justify-center">
            <svg width="112" height="108" viewBox="0 0 112 108" fill="none">
              {/* Background Library Shelf & Curated Book Spines */}
              <line
                x1="6"
                y1="56"
                x2="106"
                y2="56"
                stroke="#143D2F"
                strokeOpacity="0.16"
                strokeWidth="1.4"
              />
              <rect
                x="10"
                y="31"
                width="6.5"
                height="25"
                rx="1.2"
                fill="#C2542D"
                fillOpacity="0.72"
              />
              <rect
                x="18"
                y="35"
                width="5.5"
                height="21"
                rx="1.2"
                fill="#143D2F"
                fillOpacity="0.65"
              />
              <rect
                x="25"
                y="29"
                width="6"
                height="27"
                rx="1.2"
                fill="#D4A338"
                fillOpacity="0.68"
              />
              <line
                x1="11.5"
                y1="37"
                x2="15"
                y2="37"
                stroke="#FAF8F3"
                strokeWidth="1"
              />
              <line
                x1="26.5"
                y1="35"
                x2="29.5"
                y2="35"
                stroke="#FAF8F3"
                strokeWidth="1"
              />
              {/* Minimalist wall index catalog frame on right */}
              <rect
                x="82"
                y="16"
                width="20"
                height="26"
                rx="2.5"
                stroke="#143D2F"
                strokeOpacity="0.16"
                strokeWidth="1.2"
              />
              <line
                x1="86"
                y1="23"
                x2="98"
                y2="23"
                stroke="#143D2F"
                strokeOpacity="0.15"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              <line
                x1="86"
                y1="29"
                x2="95"
                y2="29"
                stroke="#143D2F"
                strokeOpacity="0.15"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              <line
                x1="86"
                y1="35"
                x2="97"
                y2="35"
                stroke="#C2542D"
                strokeOpacity="0.3"
                strokeWidth="1.2"
                strokeLinecap="round"
              />

              {/* Librarian Torso: Deep Forest Cardigan Vest over Crisp Oxford Shirt */}
              <path
                d="M20 108 C22 82 34 71 54 71 C74 71 86 82 88 108 Z"
                fill="#143D2F"
                stroke="#102C22"
                strokeWidth="1.3"
              />
              {/* Inner Crisp Cream Oxford Shirt V-Neck */}
              <path
                d="M43 71 L54 88 L65 71 Z"
                fill="#FAF9F5"
                stroke="#143D2F"
                strokeWidth="1.1"
                strokeLinejoin="round"
              />
              {/* Oxford Shirt Collar Flaps */}
              <path
                d="M45 70 L50 77 L54 74 L58 77 L63 70"
                stroke="#143D2F"
                strokeWidth="1.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Terracotta Knit Tie */}
              <path
                d="M52.3 75.5 L55.7 75.5 L56.4 85.5 L54 88 L51.6 85.5 Z"
                fill="#C2542D"
              />
              {/* Librarian Lanyard & P1 Curator Pass */}
              <path
                d="M46 72 L49 93 M62 72 L59 93"
                stroke="#E5E0D5"
                strokeWidth="1.1"
                strokeLinecap="round"
              />
              <rect
                x="47.5"
                y="92"
                width="13"
                height="13.5"
                rx="2"
                fill="#FAF9F5"
                stroke="#143D2F"
                strokeWidth="1.1"
              />
              <rect x="49.5" y="94.5" width="9" height="3" rx="0.8" fill="#143D2F" />
              <line
                x1="50"
                y1="100.5"
                x2="58"
                y2="100.5"
                stroke="#C2542D"
                strokeWidth="1.3"
                strokeLinecap="round"
              />

              {/* Neck */}
              <path
                d="M49 58 L49 71 Q54 74.5 59 71 L59 58 Z"
                fill="#E8BC97"
                stroke="#143D2F"
                strokeWidth="1.15"
              />
              <path d="M49.5 60 Q54 64 58.5 60 L58.5 63 Q54 66 49.5 63 Z" fill="#D4A17A" />

              {/* Animated Librarian Head Group */}
              <motion.g
                style={{ transformOrigin: '54px 60px' }}
                animate={{ rotate: [-1.8, 1.8, -1.8] }}
                transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
              >
                {/* Ears */}
                <circle cx="39.5" cy="43.5" r="2.8" fill="#E6B68F" stroke="#143D2F" strokeWidth="1.1" />
                <circle cx="68.5" cy="43.5" r="2.8" fill="#E6B68F" stroke="#143D2F" strokeWidth="1.1" />
                {/* Editorial Oval Head */}
                <ellipse
                  cx="54"
                  cy="42"
                  rx="13.8"
                  ry="15.8"
                  fill="#F2C8A4"
                  stroke="#143D2F"
                  strokeWidth="1.3"
                />
                {/* Neat Side-Parted Librarian Hair */}
                <path
                  d="M39.5 40 C38.5 27 45 21 54.5 21.5 C63.5 22 69 27.5 68.2 40 C66.5 33.5 62.5 30 56 29.8 C49.5 29.5 43.5 32.5 39.5 40 Z"
                  fill="#1E2421"
                />
                <path
                  d="M44 26.5 C49 24 56 24 62 27"
                  stroke="#3E4A44"
                  strokeWidth="1.1"
                  strokeLinecap="round"
                />
                {/* Classic Round Tortoise Librarian Spectacles */}
                <circle
                  cx="48.2"
                  cy="42.5"
                  r="4.7"
                  fill="#FFFFFF"
                  fillOpacity="0.48"
                  stroke="#143D2F"
                  strokeWidth="1.35"
                />
                <circle
                  cx="59.8"
                  cy="42.5"
                  r="4.7"
                  fill="#FFFFFF"
                  fillOpacity="0.48"
                  stroke="#143D2F"
                  strokeWidth="1.35"
                />
                <path d="M52.9 42.3 Q54 41.3 55.1 42.3" stroke="#143D2F" strokeWidth="1.25" />
                <path d="M40.5 41.5 L43.5 42.3 M64.5 42.3 L67.5 41.5" stroke="#143D2F" strokeWidth="1.1" />
                {/* Subtle Glass Specular Ticks */}
                <line x1="45.8" y1="39.8" x2="47.4" y2="39.2" stroke="#FFFFFF" strokeWidth="1.1" strokeLinecap="round" />
                <line x1="57.4" y1="39.8" x2="59" y2="39.2" stroke="#FFFFFF" strokeWidth="1.1" strokeLinecap="round" />

                {/* Blinking Eyes */}
                <motion.g
                  style={{ transformOrigin: '54px 42.8px' }}
                  animate={{ scaleY: [1, 1, 0.1, 1, 1] }}
                  transition={{
                    duration: 4.1,
                    repeat: Infinity,
                    times: [0, 0.84, 0.88, 0.92, 1],
                  }}
                >
                  <circle cx="48.2" cy="42.8" r="1.25" fill="#141413" />
                  <circle cx="59.8" cy="42.8" r="1.25" fill="#141413" />
                </motion.g>
                {/* Calm Eyebrows */}
                <path d="M45 36.2 Q48.2 35.1 51.2 36.2" stroke="#1E2421" strokeWidth="1.15" strokeLinecap="round" />
                <path d="M56.8 36.2 Q59.8 35.1 63 36.2" stroke="#1E2421" strokeWidth="1.15" strokeLinecap="round" />
                {/* Editorial Nose & Composed Smile */}
                <path d="M54 42.8 L53.2 46.8 L54.8 47.4" stroke="#B6815D" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M50.2 51 Q54 53.6 57.8 51" stroke="#8C4A32" strokeWidth="1.35" strokeLinecap="round" />
              </motion.g>

              {/* Animated Hand Offering Verified Hardcover Book */}
              <motion.g
                style={{ transformOrigin: '80px 92px' }}
                animate={{ y: [0, -3.5, 0], rotate: [-2, 3, -2] }}
                transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
              >
                {/* Hardcover Book held neatly */}
                <rect
                  x="73"
                  y="73"
                  width="22"
                  height="27"
                  rx="2.5"
                  fill="#C2542D"
                  stroke="#143D2F"
                  strokeWidth="1.3"
                />
                <rect x="76.5" y="73.6" width="1.5" height="25.8" fill="#9E3F1E" />
                <rect x="81" y="79" width="10" height="3.2" rx="1" fill="#FAF8F3" />
                <line x1="81" y1="86" x2="89" y2="86" stroke="#FAF8F3" strokeOpacity="0.7" strokeWidth="1.2" strokeLinecap="round" />
                {/* Subtle Librarian Hand Holding Book Edge */}
                <path
                  d="M68 92 C70 88.5 74.5 88.5 76 92 C77 94.5 75.5 98 72 98.5 L67 98.5 Z"
                  fill="#F2C8A4"
                  stroke="#143D2F"
                  strokeWidth="1.15"
                />
              </motion.g>
            </svg>
          </div>
          <div className="pt-2 pb-0.5 leading-tight">
            <div className="text-[11px] font-bold text-obsidian">Pustakawan</div>
            <div className="text-[9.5px] text-slate-muted mt-0.5">Kelola &amp; Setujui</div>
          </div>
        </motion.div>

        {/* Right Node (CSS Selector 1): Editorial Mahasiswa Beralmamater Kuning Animation */}
        <motion.div
          animate={{ y: [0, 2.5, 0] }}
          transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut', delay: 0.45 }}
          className="absolute right-0 top-[28px] w-[128px] rounded-[20px] bg-surface border border-hairline shadow-[var(--shadow-card)] p-2 flex flex-col items-center text-center"
        >
          <div className="w-full h-[108px] rounded-[14px] bg-[#FAF5E4] border border-[#E6D7A3]/60 overflow-hidden relative flex items-end justify-center">
            <svg width="112" height="108" viewBox="0 0 112 108" fill="none">
              {/* Subtle Sunlit Campus Colonnade Arch Backdrop */}
              <path
                d="M16 108 L16 34 C16 18 32 10 56 10 C80 10 96 18 96 34 L96 108"
                stroke="#C99A18"
                strokeOpacity="0.18"
                strokeWidth="1.3"
              />
              <line
                x1="8"
                y1="56"
                x2="104"
                y2="56"
                stroke="#C99A18"
                strokeOpacity="0.14"
                strokeWidth="1.2"
              />

              {/* Back Hair Layer (Contemporary Student Silhouette) */}
              <path
                d="M38 42 C36.5 26 44 19 56 19 C68 19 75.5 26 74 42 L76 66 C70 69 42 69 36 66 Z"
                fill="#221C19"
              />

              {/* Signature Jaket Almamater Kuning (Tailored Yellow Campus Blazer) */}
              <path
                d="M22 108 C24 81 36 70 56 70 C76 70 88 81 90 108 Z"
                fill="#F2C230"
                stroke="#143D2F"
                strokeWidth="1.35"
              />
              {/* Crisp White Inner Shirt V-Opening */}
              <path
                d="M46 70 L56 90 L66 70 Z"
                fill="#FFFFFF"
                stroke="#143D2F"
                strokeWidth="1.1"
                strokeLinejoin="round"
              />
              {/* Tailored Notched Blazer Lapels (Almamater Yellow Fold Shading) */}
              <path
                d="M46 70 L39 79 L44 82 L41 85 L56 91 L46 70 Z"
                fill="#E2AE1C"
                stroke="#143D2F"
                strokeWidth="1.15"
                strokeLinejoin="round"
              />
              <path
                d="M66 70 L73 79 L68 82 L71 85 L56 91 L66 70 Z"
                fill="#E2AE1C"
                stroke="#143D2F"
                strokeWidth="1.15"
                strokeLinejoin="round"
              />
              {/* Center Blazer Placket & Brass Buttons */}
              <line x1="56" y1="90" x2="56" y2="108" stroke="#143D2F" strokeWidth="1.15" />
              <circle cx="56" cy="95.5" r="1.5" fill="#143D2F" />
              <circle cx="56" cy="103" r="1.5" fill="#143D2F" />

              {/* Stitched University Almamater Chest Crest Patch (Left Pocket) */}
              <g transform="translate(69.5, 83.5)">
                <path
                  d="M0,-4.5 L4,-2.5 L4,1.2 C4,3.4 2.2,4.8 0,5.5 C-2.2,4.8 -4,3.4 -4,1.2 L-4,-2.5 Z"
                  fill="#143D2F"
                  stroke="#FAF8F3"
                  strokeWidth="0.9"
                />
                <circle cx="0" cy="0.3" r="1.3" fill="#F2C230" />
              </g>

              {/* Canvas Tote Bag Shoulder Strap (Authentic Student Detail) */}
              <path
                d="M35 73 L39 108"
                stroke="#143D2F"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <path
                d="M35 73 L39 108"
                stroke="#FAF8F3"
                strokeOpacity="0.4"
                strokeWidth="0.8"
                strokeDasharray="2 3"
              />

              {/* Neck */}
              <path
                d="M51 58 L51 70.5 Q56 74 61 70.5 L61 58 Z"
                fill="#F0C6A2"
                stroke="#143D2F"
                strokeWidth="1.15"
              />

              {/* Animated Student Head Group */}
              <motion.g
                style={{ transformOrigin: '56px 59px' }}
                animate={{ rotate: [1.8, -1.8, 1.8] }}
                transition={{ duration: 4.0, repeat: Infinity, ease: 'easeInOut' }}
              >
                {/* Face */}
                <ellipse
                  cx="56"
                  cy="41.5"
                  rx="13.2"
                  ry="15.2"
                  fill="#F7D3B5"
                  stroke="#143D2F"
                  strokeWidth="1.3"
                />
                {/* Subtle Warm Editorial Cheek Tint */}
                <ellipse cx="47.2" cy="46" rx="2.3" ry="1.1" fill="#E85D35" fillOpacity="0.18" />
                <ellipse cx="64.8" cy="46" rx="2.3" ry="1.1" fill="#E85D35" fillOpacity="0.18" />
                {/* Natural Side-Swept Student Bangs */}
                <path
                  d="M42 39 C42.5 27.5 48.5 22.5 56.5 22.5 C64.5 22.5 69.8 27.5 69.8 39 C66 33.5 61.5 31 55.5 31.2 C49.5 31.4 45 34.5 42 39 Z"
                  fill="#221C19"
                />
                <path
                  d="M47 26.8 C52 24.5 59 24.8 64.5 27.8"
                  stroke="#423732"
                  strokeWidth="1.1"
                  strokeLinecap="round"
                />
                {/* Blinking Eyes */}
                <motion.g
                  style={{ transformOrigin: '56px 42px' }}
                  animate={{ scaleY: [1, 1, 0.1, 1, 1] }}
                  transition={{
                    duration: 3.8,
                    repeat: Infinity,
                    delay: 0.75,
                    times: [0, 0.83, 0.88, 0.93, 1],
                  }}
                >
                  <circle cx="50.5" cy="42" r="1.35" fill="#141413" />
                  <circle cx="61.5" cy="42" r="1.35" fill="#141413" />
                </motion.g>
                {/* Gentle Brows */}
                <path d="M47.8 37.5 Q50.5 36.4 53.2 37.5" stroke="#221C19" strokeWidth="1.15" strokeLinecap="round" />
                <path d="M58.8 37.5 Q61.5 36.4 64.2 37.5" stroke="#221C19" strokeWidth="1.15" strokeLinecap="round" />
                {/* Nose & Friendly Smile */}
                <path d="M56 42.5 L55.4 46.2 L56.8 46.8" stroke="#C5916D" strokeWidth="1.05" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M52.2 50.4 Q56 53.3 59.8 50.4" stroke="#9C4A33" strokeWidth="1.35" strokeLinecap="round" />
              </motion.g>

              {/* Animated Hand Cradling Borrowed Forest Hardcover Book */}
              <motion.g
                style={{ transformOrigin: '30px 92px' }}
                animate={{ y: [0, -3.5, 0], rotate: [2, -3, 2] }}
                transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
              >
                <rect
                  x="15"
                  y="73"
                  width="22"
                  height="27"
                  rx="2.5"
                  fill="#143D2F"
                  stroke="#0F2A20"
                  strokeWidth="1.3"
                />
                <rect x="18.5" y="73.6" width="1.5" height="25.8" fill="#0B2119" />
                <rect x="23" y="79" width="10" height="3.2" rx="1" fill="#F2C230" />
                <line x1="23" y1="86" x2="31" y2="86" stroke="#FAF8F3" strokeOpacity="0.72" strokeWidth="1.2" strokeLinecap="round" />
                {/* Terracotta ribbon peeking out */}
                <path d="M26 100 L26 105 L28 103.5 L30 105 L30 100 Z" fill="#C2542D" />
                {/* Student Hand Steadying Book */}
                <path
                  d="M36 92 C37.5 88.5 42 88.5 43.5 92 L43.5 98.5 L38 98.5 C36 98 35 94.5 36 92 Z"
                  fill="#F7D3B5"
                  stroke="#143D2F"
                  strokeWidth="1.15"
                />
              </motion.g>
            </svg>
          </div>
          <div className="pt-2 pb-0.5 leading-tight">
            <div className="text-[11px] font-bold text-obsidian">Peminjam</div>
            <div className="text-[9.5px] text-slate-muted mt-0.5">Mahasiswa</div>
          </div>
        </motion.div>

        {/* Hand-Drawn Miniature Hardcover Book Gliding Along the Top Editorial Arc */}
        <motion.div
          animate={{
            x: [86, 134, 184, 134, 86],
            y: [18, 2, 18, 2, 18],
            rotate: [-12, 0, 12, 0, -12],
          }}
          transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-0 left-0 pointer-events-none"
        >
          <svg width="24" height="28" viewBox="0 0 24 28" fill="none">
            <rect
              x="2"
              y="2"
              width="20"
              height="24"
              rx="3"
              fill="#143D2F"
              stroke="#0F2A20"
              strokeWidth="1.2"
            />
            <rect x="2" y="2" width="4.5" height="24" rx="2" fill="#C2542D" />
            <line x1="9.5" y1="9" x2="18.5" y2="9" stroke="#FAF8F3" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="9.5" y1="13" x2="16" y2="13" stroke="#F2C230" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
        </motion.div>

        {/* Clean Editorial Verification Slip (Unboxed, Zero Candy Pill) */}
        <div className="absolute left-1/2 -translate-x-1/2 bottom-0 flex items-center gap-2 text-[10.5px] text-slate-muted whitespace-nowrap">
          <span className="font-semibold text-forest">Serah-Terima Langsung</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono font-bold text-terracotta tabular-nums">PST-4821</span>
        </div>
      </div>
    </div>
  );
}

/** Step 3: QRIS Scan & Escrow Protection Shield Animation */
function EscrowQrisAnimationScene() {
  return (
    <div
      data-testid="anim-escrow-qris"
      className="relative w-full h-[228px] flex items-center justify-center select-none"
      aria-hidden="true"
    >
      <div className="relative flex items-center justify-center">
        {/* Soft pulsing escrow ring */}
        <motion.div
          animate={{ scale: [0.94, 1.08, 0.94], opacity: [0.4, 0.75, 0.4] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute w-44 h-44 rounded-full border border-dashed border-forest/25 bg-mint/25"
        />

        {/* QRIS Card with sweeping laser scan beam */}
        <div className="relative w-[132px] h-[146px] rounded-[22px] bg-surface border border-hairline shadow-[var(--shadow-card)] p-3.5 flex flex-col items-center justify-between overflow-hidden">
          <div className="w-full flex items-center justify-between text-[9.5px] font-bold text-forest">
            <span>QRIS</span>
            <span className="font-mono text-terracotta">Rp 50.000</span>
          </div>

          <div className="relative w-20 h-20 rounded-xl bg-alabaster border border-hairline flex items-center justify-center overflow-hidden">
            <QrCode className="w-14 h-14 text-obsidian/85" strokeWidth={1.6} />
            {/* Sweeping terracotta scanner beam */}
            <motion.div
              animate={{ y: [-32, 32, -32] }}
              transition={{ duration: 2.3, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-x-1 h-[2.5px] rounded-full bg-terracotta shadow-[0_0_10px_rgba(194,84,45,0.85)]"
            />
          </div>

          <div className="w-full h-1.5 rounded-full bg-obsidian/10 overflow-hidden">
            <motion.div
              animate={{ scaleX: [0.25, 1, 0.25] }}
              transition={{ duration: 2.3, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformOrigin: 'left' }}
              className="h-full w-full bg-forest rounded-full"
            />
          </div>
        </div>

        {/* Floating Escrow Shield Pill */}
        <motion.div
          animate={{ y: [-3, 3, -3] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -right-[78px] -top-5 px-2.5 py-1.5 rounded-2xl bg-forest text-white shadow-md flex items-center gap-1.5"
        >
          <ShieldCheck className="w-4 h-4 text-mint shrink-0" />
          <div className="text-left leading-tight whitespace-nowrap">
            <div className="text-[9.5px] font-bold">Escrow Aman</div>
            <div className="text-[8.5px] text-mint/90">Cair 100%</div>
          </div>
        </motion.div>

        {/* Transparent penalty rule pill */}
        <motion.div
          animate={{ y: [3, -3, 3] }}
          transition={{ duration: 3.1, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
          className="absolute -left-[64px] -bottom-5 px-2.5 py-1 rounded-full bg-surface border border-hairline shadow-[var(--shadow-card)] text-[9.5px] font-bold text-terracotta whitespace-nowrap"
        >
          Telat: -Rp 15.000/hari
        </motion.div>
      </div>
    </div>
  );
}

/** Step 4: Campus Verification Pass Animation */
function VerifiedCampusAnimationScene() {
  const rows = [
    { label: 'Email Kampus Unsri', value: '@student.unsri.ac.id', delay: 0.15 },
    { label: 'Email Asli Pribadi', value: 'Aktif & Terhubung', delay: 0.45 },
    { label: 'Identitas & Jurusan', value: 'Siap Serah-Terima', delay: 0.75 },
  ];

  return (
    <div
      data-testid="anim-verified-campus"
      className="relative w-full h-[228px] flex items-center justify-center select-none"
      aria-hidden="true"
    >
      <motion.div
        initial={{ y: 8, opacity: 0.85 }}
        animate={{ y: [0, -4, 0], opacity: 1 }}
        transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
        className="relative w-[246px] rounded-[22px] bg-surface border border-hairline shadow-[var(--shadow-card)] p-4 space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-hairline">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-alabaster border border-hairline flex items-center justify-center">
              <ApolloEmblem className="w-6 h-6" />
            </div>
            <div className="text-left">
              <div className="text-[11px] font-bold text-obsidian leading-tight">
                Kartu Anggota Kampus
              </div>
              <div className="text-[9.5px] text-slate-muted">PustakaOne Verified</div>
            </div>
          </div>
          <motion.div
            animate={{ scale: [1, 1.14, 1], rotate: [0, 6, 0] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            className="w-7 h-7 rounded-full bg-mint text-forest flex items-center justify-center"
          >
            <UserCheck className="w-3.5 h-3.5" />
          </motion.div>
        </div>

        <div className="space-y-2">
          {rows.map((row) => (
            <motion.div
              key={row.label}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.45, delay: row.delay }}
              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-alabaster border border-hairline/70"
            >
              <div className="text-left min-w-0">
                <div className="text-[10px] font-bold text-obsidian leading-tight">
                  {row.label}
                </div>
                <div className="text-[9px] text-slate-muted truncate">{row.value}</div>
              </div>
              <motion.span
                animate={{ scale: [0.9, 1.1, 1] }}
                transition={{
                  duration: 0.6,
                  delay: row.delay + 0.25,
                  repeat: Infinity,
                  repeatDelay: 3.2,
                }}
                className="w-5 h-5 rounded-full bg-forest text-white flex items-center justify-center shrink-0"
              >
                <Check className="w-3 h-3" />
              </motion.span>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

function StepAnimationStage({ kind }: { kind: OnboardingAnimationKind }) {
  switch (kind) {
    case 'reading':
      return <ReadingAnimationScene />;
    case 'dual_role':
      return <DualRoleAnimationScene />;
    case 'escrow_qris':
      return <EscrowQrisAnimationScene />;
    case 'verified_campus':
      return <VerifiedCampusAnimationScene />;
  }
}

export function OnboardingScreen({
  onComplete,
  onRunWithLoading,
}: OnboardingScreenProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);

  const step = ONBOARDING_STEPS[stepIndex];
  const isLast = isLastOnboardingStep(stepIndex);
  const progressPct = getOnboardingProgressPercent(stepIndex);

  const goToStep = (nextIndex: number) => {
    if (nextIndex === stepIndex) return;
    setDirection(nextIndex > stepIndex ? 1 : -1);
    setStepIndex(nextIndex);
  };

  const handleNext = () => {
    if (!isLast) {
      goToStep(getNextOnboardingStep(stepIndex));
    }
  };

  const handlePrev = () => {
    if (stepIndex > 0) {
      goToStep(getPrevOnboardingStep(stepIndex));
    }
  };

  const handleFinish = (targetMode: 'login' | 'signup') => {
    onRunWithLoading(
      targetMode === 'signup'
        ? 'Menyiapkan formulir pendaftaran kampus...'
        : 'Membuka layar masuk PustakaOne...',
      () => onComplete(targetMode),
      stepIndex
    );
  };

  return (
    <div
      data-testid="onboarding-screen"
      className="relative flex-1 flex flex-col overflow-hidden bg-alabaster"
    >
      {/* Subtle 100-Philosopher Editorial Doodle Background */}
      <PhilosophersDoodleBackground />

      {/* Top Navigation Row: Skip */}
      <div className="relative z-10 px-5 pt-3 pb-2 flex items-center justify-end shrink-0">
        <button
          type="button"
          onClick={() => handleFinish('login')}
          className="tactile px-3 py-1 rounded-full bg-surface/85 border border-hairline text-[11.5px] font-semibold text-slate-muted hover:text-obsidian hover:border-forest"
        >
          Lewati
        </button>
      </div>

      {/* Top Subtle 4-Segment Progress Bar */}
      <div className="relative z-10 px-5 pb-1 shrink-0">
        <div
          className="h-1 w-full rounded-full bg-obsidian/10 overflow-hidden"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPct}
          aria-label="Progres perkenalan aplikasi"
        >
          <motion.div
            className="h-full bg-forest rounded-full"
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
          />
        </div>
      </div>

      {/* Animated Illustration Stage */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-4 overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step.id}
            initial={{ opacity: 0, x: direction * 28, scale: 0.97 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: direction * -28, scale: 0.97 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="w-full"
          >
            <StepAnimationStage kind={step.animationKind} />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom Editorial Copy & Navigation Sheet */}
      <div className="relative z-10 bg-surface rounded-t-[28px] border-t border-hairline shadow-[var(--shadow-sheet)] px-5 pt-5 pb-6 flex flex-col justify-between shrink-0">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.26, ease: 'easeOut' }}
            className="space-y-2.5 min-h-[158px]"
          >
            <div className="flex items-center gap-2 text-[11px] font-bold text-terracotta tracking-tight">
              <span className="w-4 h-[1.5px] bg-terracotta/70 shrink-0" aria-hidden="true" />
              <span>{step.badge}</span>
            </div>

            <h1 className="font-serif text-[21px] font-bold text-obsidian leading-snug tracking-tight text-balance">
              {step.title}
            </h1>

            <p className="text-[12.5px] text-slate-muted leading-relaxed">
              {step.description}
            </p>

            <div className="pt-2.5 border-t border-hairline text-[11.5px] font-semibold text-forest">
              {step.highlight}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Interactive 4-Dot Stepper */}
        <div
          className="flex items-center justify-center gap-2 my-4"
          role="tablist"
          aria-label="Langkah Pengenalan"
        >
          {ONBOARDING_STEPS.map((item, idx) => {
            const active = idx === stepIndex;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Langkah ${item.stepNumber}: ${item.title}`}
                onClick={() => goToStep(idx)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  active
                    ? 'w-7 bg-forest'
                    : idx < stepIndex
                    ? 'w-2 bg-forest/45 hover:bg-forest/70'
                    : 'w-2 bg-obsidian/15 hover:bg-obsidian/30'
                }`}
              />
            );
          })}
        </div>

        {/* Action Buttons */}
        {!isLast ? (
          <div className="flex items-center gap-2.5">
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Langkah sebelumnya"
                className="tactile h-12 px-4 rounded-2xl bg-alabaster border border-hairline text-[13px] font-bold text-obsidian hover:border-forest inline-flex items-center justify-center gap-1.5 shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              className="tactile flex-1 h-12 rounded-2xl bg-forest hover:bg-forest-hover text-white text-[13.5px] font-bold inline-flex items-center justify-center gap-2 shadow-[var(--shadow-card)]"
            >
              <span>Lanjut</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => handleFinish('signup')}
              className="tactile w-full h-12 rounded-2xl bg-forest hover:bg-forest-hover text-white text-[13.5px] font-bold inline-flex items-center justify-center gap-2 shadow-[var(--shadow-card)]"
            >
              <span>Mulai Daftar Akun</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                className="tactile h-10 px-3.5 rounded-xl bg-alabaster border border-hairline text-[12px] font-bold text-slate-muted hover:text-obsidian inline-flex items-center justify-center gap-1 shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali</span>
              </button>
              <button
                type="button"
                onClick={() => handleFinish('login')}
                className="tactile flex-1 h-10 rounded-xl bg-alabaster border border-hairline hover:border-forest text-[12px] font-bold text-forest"
              >
                Sudah Punya Akun? Masuk
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
