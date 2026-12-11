import { useId } from 'react';

interface ApolloEmblemProps {
  className?: string;
}

export function ApolloEmblem({ className = 'w-8 h-8' }: ApolloEmblemProps) {
  const uniqueId = useId();
  const laurelId = `apollo-laurel-${uniqueId.replace(/:/g, '')}`;

  return (
    <svg
      className={className}
      viewBox="0 0 200 185"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Apollo Emblem PustakaOne"
    >
      <g fill="#E85D35">
        <path d="M72 110 A28 28 0 0 1 128 110 C117 111 107 114 100 120 C93 114 83 111 72 110 Z" />
        <path d="M72 106 L42 98 L75 101 Z" />
        <path d="M75 99 L49 80 L80 94 Z" />
        <path d="M80 92 L61 66 L86 88 Z" />
        <path d="M86 86 L76 57 L91 84 Z" />
        <path d="M128 106 L158 98 L125 101 Z" />
        <path d="M125 99 L151 80 L120 94 Z" />
        <path d="M120 92 L139 66 L114 88 Z" />
        <path d="M114 86 L124 57 L109 84 Z" />
        <path d="M88 94 C82 81 77 66 81 54 C83 47 92 47 93 53 C94 57 90 59 87 57 C85 65 88 78 94 90 Z" />
        <path d="M112 94 C118 81 123 66 119 54 C117 47 108 47 107 53 C106 57 110 59 113 57 C115 65 112 78 106 90 Z" />
        <rect x="85" y="59" width="30" height="3.2" rx="1.6" />
        <rect x="93.2" y="54" width="2.4" height="36" rx="1.2" />
        <rect x="98.8" y="51" width="2.4" height="39" rx="1.2" />
        <rect x="104.4" y="54" width="2.4" height="36" rx="1.2" />
        <circle cx="94.4" cy="53" r="2.2" />
        <circle cx="100" cy="50" r="2.5" />
        <circle cx="105.6" cy="53" r="2.2" />
      </g>
      <g fill="#1B4332">
        <path d="M51 110 C67 108 85 112 97 122 L97 154 C85 145 67 142 51 144 Z" />
        <path d="M149 110 C133 108 115 112 103 122 L103 154 C115 145 133 142 149 144 Z" />
        <path d="M44 116 L48 116 L48 148 C65 146 83 149 98 158 L98 163 C82 154 64 152 44 154 Z" />
        <path d="M156 116 L152 116 L152 148 C135 146 117 149 102 158 L102 163 C118 154 136 152 156 154 Z" />
      </g>
      <g id={laurelId} fill="#1B4332">
        <path
          d="M42 149 C20 121 22 76 52 46 C61 38 71 33 81 31"
          fill="none"
          stroke="#1B4332"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path d="M35 138 C24 131 19 121 22 112 C28 119 33 128 35 138 Z" />
        <path d="M27 118 C17 109 14 97 19 88 C24 96 28 107 27 118 Z" />
        <path d="M26 96 C19 85 19 72 26 64 C29 74 30 85 26 96 Z" />
        <path d="M32 74 C28 62 31 49 40 43 C41 53 39 64 32 74 Z" />
        <path d="M45 54 C45 42 52 32 63 29 C60 39 54 48 45 54 Z" />
        <path d="M38 134 C35 123 37 112 43 105 C45 115 44 125 38 134 Z" />
        <path d="M31 112 C30 100 34 89 42 84 C42 94 38 104 31 112 Z" />
        <path d="M31 89 C33 77 39 68 48 64 C46 74 40 83 31 89 Z" />
        <path d="M39 67 C43 56 51 48 61 47 C56 56 48 63 39 67 Z" />
        <path d="M54 48 C61 38 71 33 82 34 C74 42 64 47 54 48 Z" />
      </g>
      <use href={`#${laurelId}`} transform="translate(200 0) scale(-1 1)" />
    </svg>
  );
}
