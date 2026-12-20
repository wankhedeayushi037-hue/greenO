import { useState } from 'react';
import { Leaf } from 'lucide-react';
import { BotanicalIllustrationId } from '../types/grocery';

interface BotanicalVisualProps {
  image?: string;
  illustration?: BotanicalIllustrationId;
  alt: string;
  className?: string;
}

export function BotanicalVisual({
  image,
  illustration,
  alt,
  className = '',
}: BotanicalVisualProps) {
  const [failed, setFailed] = useState(false);

  if (image && !failed) {
    return (
      <img
        src={image}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  if (illustration === 'herbs') {
    return (
      <div
        className={`w-full h-full bg-gradient-to-br from-[#EDF2DA] via-[#E4ECC6] to-[#D5E1AC] flex items-center justify-center p-6 ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg viewBox="0 0 240 180" className="w-full h-full max-w-[210px]" aria-hidden="true">
          <ellipse cx="120" cy="148" rx="68" ry="12" fill="#243114" fillOpacity="0.08" />
          <path d="M120 144 C120 108, 106 82, 86 52" stroke="#4A5D23" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          <path d="M120 144 C122 104, 132 72, 152 44" stroke="#5A7228" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          <path d="M120 144 C120 102, 120 74, 120 34" stroke="#3B4D1B" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          <path d="M86 52 C68 48, 60 66, 76 74 C88 79, 94 64, 86 52 Z" fill="#7C903F" />
          <path d="M98 84 C74 82, 70 102, 88 106 C100 108, 106 94, 98 84 Z" fill="#667B34" />
          <path d="M120 34 C104 42, 106 66, 120 68 C134 66, 136 42, 120 34 Z" fill="#8AA04B" />
          <path d="M152 44 C170 42, 174 62, 158 68 C144 72, 142 56, 152 44 Z" fill="#7C903F" />
          <path d="M140 86 C162 84, 166 104, 148 108 C134 110, 130 96, 140 86 Z" fill="#5A7228" />
          <path d="M104 124 L136 124" stroke="#A68B5B" strokeWidth="4" strokeLinecap="round" />
          <path d="M106 130 L134 130" stroke="#8C7144" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  if (illustration === 'microgreens') {
    return (
      <div
        className={`w-full h-full bg-gradient-to-br from-[#F1F5E3] via-[#E5EDD0] to-[#D4DFB4] flex items-center justify-center p-6 ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg viewBox="0 0 240 180" className="w-full h-full max-w-[210px]" aria-hidden="true">
          <rect x="46" y="114" width="148" height="32" rx="8" fill="#8C7144" fillOpacity="0.22" stroke="#6B5634" strokeWidth="2" />
          <rect x="54" y="106" width="132" height="12" rx="4" fill="#4A3C26" fillOpacity="0.82" />
          {[72, 92, 112, 132, 152, 168].map((x, idx) => (
            <g key={x}>
              <path
                d={`M${x} 106 Q${x + (idx % 2 === 0 ? -6 : 6)} 78 ${x + (idx % 2 === 0 ? -10 : 8)} ${54 + (idx % 3) * 6}`}
                stroke="#5A7228"
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
              />
              <ellipse
                cx={x + (idx % 2 === 0 ? -14 : 4)}
                cy={52 + (idx % 3) * 6}
                rx="8"
                ry="5"
                transform={`rotate(${idx % 2 === 0 ? -20 : 20} ${x} ${54})`}
                fill="#7C903F"
              />
              <ellipse
                cx={x + (idx % 2 === 0 ? -4 : 14)}
                cy={56 + (idx % 3) * 6}
                rx="7"
                ry="4.5"
                transform={`rotate(${idx % 2 === 0 ? 22 : -18} ${x} ${56})`}
                fill="#96AB52"
              />
            </g>
          ))}
        </svg>
      </div>
    );
  }

  if (illustration === 'honey') {
    return (
      <div
        className={`w-full h-full bg-gradient-to-br from-[#F4F5E6] via-[#ECEEC9] to-[#DCE1A6] flex items-center justify-center p-6 ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg viewBox="0 0 240 180" className="w-full h-full max-w-[210px]" aria-hidden="true">
          <ellipse cx="120" cy="150" rx="52" ry="10" fill="#243114" fillOpacity="0.09" />
          <rect x="78" y="54" width="84" height="90" rx="18" fill="#DDA13B" fillOpacity="0.88" stroke="#5A4520" strokeWidth="2.5" />
          <rect x="86" y="64" width="68" height="72" rx="12" fill="#EBB954" fillOpacity="0.55" />
          <rect x="88" y="38" width="64" height="18" rx="5" fill="#6E5530" />
          <rect x="86" y="80" width="68" height="36" rx="4" fill="#F8FAF0" stroke="#243114" strokeOpacity="0.15" />
          <path d="M104 94 H136 M110 103 H130" stroke="#4A5D23" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="176" cy="52" r="10" fill="#7C903F" fillOpacity="0.35" />
          <path d="M170 52 Q176 42 182 52 Q176 62 170 52 Z" fill="#667B34" />
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`w-full h-full bg-gradient-to-br from-[#EDF2DA] to-[#DCE4B8] flex flex-col items-center justify-center p-6 text-[#4A5D23] ${className}`}
      role="img"
      aria-label={alt}
    >
      <Leaf className="w-10 h-10 mb-2 opacity-75" aria-hidden="true" />
      <span className="text-xs font-medium text-center text-[#3D4E1D]">{alt}</span>
    </div>
  );
}
