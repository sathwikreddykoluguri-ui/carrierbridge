import React from 'react';
import { cn } from '../../utils/cn';

export const CareerBridgeLogo: React.FC<{ collapsed?: boolean; className?: string }> = ({
  collapsed = false,
  className,
}) => (
  <span className={cn('inline-flex items-center gap-2.5 whitespace-nowrap shrink-0', className)}>
    <svg
      width="28"
      height="28"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="cb-logo-grad" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#4F8CFF" />
          <stop offset="0.55" stopColor="#8B5CF6" />
          <stop offset="1" stopColor="#22D3EE" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="#0F172A" stroke="url(#cb-logo-grad)" strokeWidth="1.5" />
      <path
        d="M6 21C9.5 14 13.2 12 16 12C18.8 12 22.5 14 26 21"
        stroke="url(#cb-logo-grad)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path d="M9.5 21H22.5" stroke="#94A3B8" strokeOpacity="0.65" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="16" cy="12" r="2.6" fill="#22D3EE" />
    </svg>
    {!collapsed && (
      <span className="font-display text-lg font-bold tracking-tight text-white">CareerBridge</span>
    )}
  </span>
);
