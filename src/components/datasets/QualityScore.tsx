'use client';

import { AlertCircle, CheckCircle, AlertTriangle } from 'lucide-react';

interface QualityBreakdown {
  volume: {
    score: number;
    max: number;
    issues: string[];
  };
  deduplication: {
    score: number;
    max: number;
    duplicate_count: number;
    issues: string[];
  };
  avg_length: {
    score: number;
    max: number;
    avg_chars: number;
    issues: string[];
  };
  format: {
    score: number;
    max: number;
    issues: string[];
  };
}

interface QualityScoreProps {
  overallScore: number;
  breakdown: QualityBreakdown;
  totalExamples: number;
  recommendations: string[];
  isLoading?: boolean;
}

export function QualityScore({
  overallScore,
  breakdown,
  totalExamples,
  recommendations,
  isLoading = false,
}: QualityScoreProps) {
  const categories = [
    {
      name: 'Volume',
      key: 'volume' as const,
      color: 'text-blue-400',
      bgColor: 'bg-blue-900',
    },
    {
      name: 'Deduplication',
      key: 'deduplication' as const,
      color: 'text-green-400',
      bgColor: 'bg-green-900',
    },
    {
      name: 'Avg Length',
      key: 'avg_length' as const,
      color: 'text-yellow-400',
      bgColor: 'bg-yellow-900',
    },
    {
      name: 'Format',
      key: 'format' as const,
      color: 'text-purple-400',
      bgColor: 'bg-purple-900',
    },
  ];

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-400';
    if (score >= 60) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getScoreBg = (score: number) => {
    if (score >= 80) return 'bg-green-900';
    if (score >= 60) return 'bg-yellow-900';
    return 'bg-red-900';
  };

  const circumference = 2 * Math.PI * 45;
  const strokeDashoffset =
    circumference - (overallScore / 100) * circumference;

  if (isLoading) {
    return (
      <div className="bg-[#111] border border-gray-800 rounded-lg p-8">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-2 border-purple-500 border-t-transparent" />
        </div>
        <p className="text-center text-gray-400 mt-4">Analyzing dataset...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Overall Score Circle */}
      <div className="bg-[#111] border border-gray-800 rounded-lg p-8">
        <div className="flex flex-col items-center">
          <div className="relative w-40 h-40 mb-4">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
              {/* Background circle */}
              <circle
                cx="60"
                cy="60"
                r="45"
                fill="none"
                stroke="#333"
                strokeWidth="8"
              />
              {/* Score circle */}
              <circle
                cx="60"
                cy="60"
                r="45"
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className={`transition-all duration-500 ${getScoreColor(
                  overallScore
                )}`}
              />
            </svg>

            {/* Score text in center */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`text-4xl font-bold ${getScoreColor(overallScore)}`}>
                {overallScore}
              </span>
              <span className="text-xs text-gray-500">/ 100</span>
            </div>
          </div>

          <h3 className="text-lg font-semibold text-white text-center">
            Quality Score
          </h3>
          <p className="text-sm text-gray-400 text-center mt-2">
            {totalExamples} examples analyzed
          </p>

          {/* Quality Label */}
          <div className="mt-4">
            {overallScore >= 80 && (
              <div className="flex items-center gap-2 px-3 py-1 bg-green-900 bg-opacity-30 rounded-full">
                <CheckCircle size={16} className="text-green-400" />
                <span className="text-sm text-green-300 font-medium">
                  Excellent Quality
                </span>
              </div>
            )}
            {overallScore >= 60 && overallScore < 80 && (
              <div className="flex items-center gap-2 px-3 py-1 bg-yellow-900 bg-opacity-30 rounded-full">
                <AlertTriangle size={16} className="text-yellow-400" />
                <span className="text-sm text-yellow-300 font-medium">
                  Good Quality
                </span>
              </div>
            )}
            {overallScore < 60 && (
              <div className="flex items-center gap-2 px-3 py-1 bg-red-900 bg-opacity-30 rounded-full">
                <AlertCircle size={16} className="text-red-400" />
                <span className="text-sm text-red-300 font-medium">
                  Needs Improvement
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="bg-[#111] border border-gray-800 rounded-lg p-8">
        <h3 className="text-lg font-semibold text-white mb-6">Breakdown</h3>

        <div className="space-y-6">
          {categories.map((category) => {
            const data = breakdown[category.key];
            const percentage = (data.score / data.max) * 100;

            return (
              <div key={category.key}>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-sm font-medium ${category.color}`}>
                    {category.name}
                  </span>
                  <span className="text-sm text-gray-400">
                    {data.score} / {data.max}
                  </span>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-gray-800 rounded-full h-2 overflow-hidden mb-2">
                  <div
                    className={`h-full ${category.bgColor} transition-all duration-500`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>

                {/* Issues */}
                {data.issues.length > 0 && (
                  <div className="space-y-1">
                    {data.issues.map((issue, idx) => (
                      <p
                        key={idx}
                        className="text-xs text-gray-500 leading-relaxed"
                      >
                        • {issue}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <div className="bg-[#111] border border-gray-800 rounded-lg p-8">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <AlertTriangle size={20} className="text-yellow-400" />
            Recommendations
          </h3>

          <ul className="space-y-3">
            {recommendations.map((rec, idx) => (
              <li
                key={idx}
                className="flex gap-3 text-sm text-gray-300 leading-relaxed"
              >
                <span className="text-yellow-400 font-bold flex-shrink-0 mt-0.5">
                  {idx + 1}.
                </span>
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
