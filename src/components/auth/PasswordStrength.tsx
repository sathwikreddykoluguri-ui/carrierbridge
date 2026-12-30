import React from 'react';
import { Check, Circle } from 'lucide-react';

export interface PasswordEvaluation {
  score: number; // 0..4
  label: string;
  barColor: string;
  valid: boolean;
  checks: Array<{ label: string; passed: boolean }>;
}

export function evaluatePasswordStrength(password: string): PasswordEvaluation {
  const checks = [
    { label: 'At least 8 characters', passed: password.length >= 8 },
    { label: 'Uppercase & lowercase letters', passed: /[a-z]/.test(password) && /[A-Z]/.test(password) },
    { label: 'At least one number', passed: /\d/.test(password) },
    { label: 'At least one symbol (!@#$...)', passed: /[^A-Za-z0-9]/.test(password) },
  ];

  const passedCount = checks.filter((c) => c.passed).length;
  const label =
    password.length === 0
      ? 'Enter a password'
      : passedCount <= 1
        ? 'Weak'
        : passedCount === 2
          ? 'Fair'
          : passedCount === 3
            ? 'Good'
            : 'Strong';

  const barColor =
    passedCount <= 1
      ? 'bg-rose-500'
      : passedCount === 2
        ? 'bg-amber-400'
        : passedCount === 3
          ? 'bg-cyan-400'
          : 'bg-emerald-400';

  return {
    score: passedCount,
    label,
    barColor,
    valid: checks[0].passed && checks[1].passed && checks[2].passed,
    checks,
  };
}

export const PasswordStrength: React.FC<{ password: string }> = ({ password }) => {
  const result = evaluatePasswordStrength(password);

  return (
    <div className="space-y-2.5 pt-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-400">Password strength</span>
        <span
          className={`font-medium ${
            password.length === 0
              ? 'text-slate-500'
              : result.score <= 1
                ? 'text-rose-300'
                : result.score === 2
                  ? 'text-amber-300'
                  : result.score === 3
                    ? 'text-cyan-300'
                    : 'text-emerald-300'
          }`}
        >
          {result.label}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((level) => (
          <div
            key={level}
            className={`h-1.5 rounded-full transition-colors duration-200 ${
              password.length > 0 && result.score >= level ? result.barColor : 'bg-slate-800'
            }`}
          />
        ))}
      </div>

      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px]">
        {result.checks.map((c) => (
          <li
            key={c.label}
            className={`flex items-center gap-1.5 ${c.passed ? 'text-emerald-300/90' : 'text-slate-500'}`}
          >
            {c.passed ? (
              <Check className="h-3 w-3 shrink-0" />
            ) : (
              <Circle className="h-2.5 w-2.5 shrink-0" />
            )}
            <span>{c.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};
