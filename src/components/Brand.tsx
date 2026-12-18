import { useId } from 'react';

/**
 * 박달 저스트유도짐(JUST JUDO)의 실제 인스타그램 프로필 엠블럼을 바탕으로
 * 재현한 원형 배지 — 검은 바탕, 파란 타원 링, 흰 브러시 'J' + 외곽선 'UST'.
 */
export function JustJudoEmblem({
  size = 40,
  className,
  decorative = false,
}: {
  size?: number;
  className?: string;
  decorative?: boolean;
}) {
  const ringId = `jj-ring-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : '저스트유도짐 JUST JUDO 엠블럼'}
      aria-hidden={decorative || undefined}
      focusable="false"
    >
      <defs>
        <path
          id={ringId}
          d="M 4.7 32.6 A 27.3 17.4 0 1 1 59.3 32.6 A 27.3 17.4 0 1 1 4.7 32.6"
        />
      </defs>
      <circle cx="32" cy="32" r="32" fill="#06070a" />
      <ellipse cx="32" cy="32.6" rx="27.3" ry="17.4" fill="none" stroke="#2f6fe0" strokeWidth="1.5" />
      <text
        fontSize="2.6"
        fontWeight="700"
        letterSpacing="0.5"
        fill="#dfe7f6"
        fontFamily="Arial, 'Liberation Sans', sans-serif"
      >
        <textPath href={`#${ringId}`} startOffset="0">
          JUST JUDO GYM · JUST JUDO GYM · JUST JUDO GYM · JUST JUDO GYM ·
        </textPath>
      </text>
      <path
        fill="#ffffff"
        d="M11.2 18.2 C13.4 16.4 16.6 16.4 18.2 18.4 L19.3 33.2 C19.8 39.4 16.6 44.2 11.6 44 C8.4 43.9 6.2 42.2 5.5 40 C7.4 41.3 9.8 41.5 11.9 40.7 C14.4 39.7 15.6 37.3 15.5 33.7 L14.6 24 C13.2 23.3 11.9 21 11.2 18.2 Z"
      />
      <text
        x="19.5"
        y="41"
        fontFamily="'Arial Black', Impact, 'Liberation Sans', sans-serif"
        fontWeight="900"
        fontStyle="italic"
        fontSize="18"
        fill="none"
        stroke="#ffffff"
        strokeWidth="1.1"
        letterSpacing="-0.6"
        transform="skewX(-6)"
      >
        UST
      </text>
    </svg>
  );
}

const strokeProps = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 4,
  strokeLinecap: 'butt' as const,
  strokeLinejoin: 'round' as const,
};

/**
 * 저스트유도짐 실제 워드마크(둥근 기하학 산세리프 'Just Judo')를
 * 선(스트로크)으로 재현한 벡터. 색은 currentColor 를 따른다.
 */
export function JustJudoWordmark({
  width = 160,
  className,
  title,
}: {
  width?: number;
  className?: string;
  title?: string;
}) {
  const height = Math.round((width * 44) / 186);
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 186 44"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
      {...strokeProps}
    >
      {/* Just */}
      <g transform="translate(2 0)">
        <path d="M16 8 V30 A8 8 0 0 1 0 30" />
      </g>
      <g transform="translate(24 0)">
        <path d="M2 19 V29 A7.5 7.5 0 0 0 17 29 M17 19 V40" />
      </g>
      <g transform="translate(46 0)">
        <path d="M15 24 C15 21 12.5 19.5 9 19.5 C5 19.5 2.5 21.3 2.5 24 C2.5 26.7 5 27.7 9 28.5 C13 29.3 15.5 30.5 15.5 33.5 C15.5 36.8 12.5 39 8.5 39 C4.5 39 1.5 37.2 1.5 34" />
      </g>
      <g transform="translate(64 0)">
        <path d="M6 8 V40 M1 19 H13" />
      </g>
      {/* Judo */}
      <g transform="translate(94 0)">
        <path d="M16 8 V30 A8 8 0 0 1 0 30" />
      </g>
      <g transform="translate(116 0)">
        <path d="M2 19 V29 A7.5 7.5 0 0 0 17 29 M17 19 V40" />
      </g>
      <g transform="translate(138 0)">
        <circle cx="9" cy="29.5" r="8.5" />
        <path d="M17.5 8 V40" />
      </g>
      <g transform="translate(160 0)">
        <circle cx="9" cy="29.5" r="8.5" />
      </g>
    </svg>
  );
}
