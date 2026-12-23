import React, { useState } from 'react';
import {
  ShieldAlert,
  Search,
  CheckCircle,
  AlertTriangle
} from 'lucide-react';
import api from '../services/api';

interface AnalysisResult {
  category: string;
  risk: string;
  explanation: string;
  action: string;
}

const ComplaintCentrePage: React.FC = () => {
  const [complaint, setComplaint] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const [result, setResult] =
    useState<AnalysisResult | null>(null);

  const analyzeComplaint = async () => {
    const description = complaint.trim();

    if (!description) {
      setError('Please describe the incident first.');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);
    setSaved(false);

    try {
      // 1. Analyze the complaint
      const analysisResponse = await api.post(
        '/complaints/analyze',
        {
          description: description
        }
      );

      if (
        !analysisResponse.data ||
        !analysisResponse.data.success ||
        !analysisResponse.data.data
      ) {
        setError('Unable to analyze the complaint.');
        return;
      }

      const analysis = analysisResponse.data.data;

      setResult({
        category: analysis.category || 'Other',
        risk: analysis.risk || 'MEDIUM',
        explanation:
          analysis.explanation ||
          'No explanation was returned.',
        action:
          analysis.action ||
          'Review the incident carefully.'
      });

      // 2. Convert analysis category to database incident type
      const category = String(
        analysis.category || ''
      ).toLowerCase();

      let incidentType = 'Other';

      if (category.includes('phishing')) {
        incidentType = 'Phishing';
      } else if (category.includes('malware')) {
        incidentType = 'Malware';
      } else if (category.includes('data breach')) {
        incidentType = 'Data Breach';
      } else if (category.includes('identity')) {
        incidentType = 'Identity Theft';
      }

      // 3. Save the complaint in MongoDB
      await api.post('/complaints', {
        incidentType: incidentType,
        description: description
      });

      // 4. Show saved confirmation
      setSaved(true);
    } catch (err: any) {
      console.error(
        '[COMPLAINT] Error:',
        err
      );

      if (err?.response?.status === 401) {
        setError(
          'Your session has expired. Please log in again.'
        );
      } else {
        setError(
          err?.response?.data?.error ||
            'Unable to submit the complaint.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const clearComplaint = () => {
    setComplaint('');
    setResult(null);
    setError('');
    setSaved(false);
  };

  return (
    <div className="min-h-full bg-slate-50 dark:bg-slate-950 px-6 py-8">
      <div className="max-w-4xl mx-auto">

        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-blue-100 dark:bg-blue-500/10 mb-4">
            <ShieldAlert className="w-7 h-7 text-blue-600 dark:text-blue-400" />
          </div>

          <h1 className="text-3xl font-semibold text-slate-900 dark:text-white">
            AI Complaint Centre
          </h1>

          <p className="mt-2 text-slate-500 dark:text-slate-400">
            Submit a suspicious message or security incident for analysis.
          </p>
        </div>

        {/* Complaint Form */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">

          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Describe the incident
          </label>

          <textarea
            value={complaint}
            onChange={(e) =>
              setComplaint(e.target.value)
            }
            placeholder="Example: I received a message asking me to verify my bank account and provide an OTP..."
            rows={7}
            className="w-full resize-none rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <div className="flex items-center justify-between mt-4">

            <span className="text-xs text-slate-400">
              {complaint.length} characters
            </span>

            <div className="flex gap-3">

              <button
                type="button"
                onClick={clearComplaint}
                disabled={loading}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition disabled:opacity-50"
              >
                Clear
              </button>

              <button
                type="button"
                onClick={analyzeComplaint}
                disabled={
                  !complaint.trim() ||
                  loading
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium transition"
              >
                <Search className="w-4 h-4" />

                {loading
                  ? 'Analyzing...'
                  : 'Analyze Complaint'}
              </button>

            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="mt-6 rounded-xl border border-red-200 dark:border-red-500/20 bg-red-50 dark:bg-red-500/10 p-4">
            <div className="flex items-start gap-3">

              <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0" />

              <p className="text-sm text-red-700 dark:text-red-400">
                {error}
              </p>

            </div>
          </div>
        )}

        {/* Analysis Result */}
        {result && (
          <div className="mt-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">

            <div className="flex items-center justify-between mb-6">

              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Analysis Result
              </h2>

              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  result.risk === 'HIGH' ||
                  result.risk === 'CRITICAL'
                    ? 'bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400'
                    : 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400'
                }`}
              >
                {result.risk} RISK
              </span>

            </div>

            {/* Category */}
            <div className="mb-5">

              <p className="text-xs uppercase tracking-wide text-slate-400 mb-1">
                Category
              </p>

              <p className="text-base font-medium text-slate-900 dark:text-white">
                {result.category}
              </p>

            </div>

            {/* Explanation */}
            <div className="mb-5">

              <p className="text-xs uppercase tracking-wide text-slate-400 mb-1">
                Explanation
              </p>

              <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
                {result.explanation}
              </p>

            </div>

            {/* Recommended Action */}
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4">

              <div className="flex gap-3">

                <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 shrink-0 mt-0.5" />

                <div>

                  <p className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
                    Recommended Action
                  </p>

                  <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
                    {result.action}
                  </p>

                </div>

              </div>

            </div>

            {/* Saved */}
            {saved && (
              <div className="flex items-center gap-2 mt-5 text-sm text-green-600 dark:text-green-400">

                <CheckCircle className="w-4 h-4" />

                <span>
                  Complaint submitted successfully and added to your case files.
                </span>

              </div>
            )}

            {/* Disclaimer */}
            <div className="flex items-start gap-2 mt-4 text-xs text-slate-400">

              <AlertTriangle className="w-4 h-4 shrink-0" />

              <span>
                This analysis is an automated security assessment and should
                not replace professional incident response.
              </span>

            </div>

          </div>
        )}

      </div>
    </div>
  );
};

export default ComplaintCentrePage;