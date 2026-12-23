import React, { useState } from 'react';
import {
  Search,
  ShieldAlert,
  ShieldOff,
} from 'lucide-react';

import { PageContainer } from '@/components/layout/PageContainer';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import api from '../services/api';

export default function ThreatIntelPage() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  const executeLookup = async (searchQuery: string) => {
    if (!searchQuery.trim()) return;

    setLoading(true);
    setError('');
    setResult(null);

    const q = searchQuery.trim();

    let type = 'domain';

    // IPv4
    if (/^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/.test(q)) {
      type = 'ip';
    }

    // CVE
    else if (/^CVE-\d{4}-\d{4,7}$/i.test(q)) {
      type = 'cve';
    }

    // File hash
    else if (
      q.length === 32 ||
      q.length === 40 ||
      q.length === 64
    ) {
      type = 'hash';
    }

    // URL
    else if (
      q.startsWith('http://') ||
      q.startsWith('https://')
    ) {
      type = 'url';
    }

    try {
      const res = await api.get(
        `/threats/lookup?query=${encodeURIComponent(q)}&type=${type}`
      );

      setResult(res.data.data);
    } catch (err: any) {
      const message =
        err?.response?.data?.error ||
        'Unable to retrieve threat intelligence. Please try again.';

      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeLookup(query);
  };

  return (
    <PageContainer className="p-4 md:p-8 max-w-6xl mx-auto min-h-[calc(100vh-6rem)]">

      {/* PAGE HEADER */}
      <div className="max-w-3xl mx-auto text-center pt-8 md:pt-12">

        <h1 className="text-3xl md:text-4xl font-bold text-white">
          Threat Intelligence
        </h1>

        <p className="mt-3 text-slate-400 text-sm md:text-base">
          Search CVEs, IP addresses, domains, URLs, or file hashes.
        </p>

        {/* SEARCH */}
        <form
          onSubmit={handleSubmit}
          className="mt-8"
        >
          <div className="flex items-center gap-2">

            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />

              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Enter CVE, IP, Domain, URL..."
                className="
                  h-12
                  pl-12
                  pr-4
                  bg-slate-950
                  border-white/10
                  text-white
                  placeholder:text-slate-500
                  rounded-xl
                  focus-visible:ring-1
                  focus-visible:ring-blue-500
                "
              />
            </div>

            <Button
              type="submit"
              disabled={loading || !query.trim()}
              className="
                h-12
                px-6
                rounded-xl
                bg-blue-600
                hover:bg-blue-500
                text-white
                font-semibold
              "
            >
              {loading ? 'Analyzing...' : 'Analyze'}
            </Button>

          </div>
        </form>
      </div>

      {/* ERROR */}
      {error && (
        <Card className="max-w-3xl mx-auto mt-8 bg-red-500/5 border-red-500/20">
          <CardContent className="p-4 flex items-center gap-3 text-red-400">
            <ShieldOff className="w-5 h-5 shrink-0" />

            <p className="text-sm">
              {error}
            </p>
          </CardContent>
        </Card>
      )}

      {/* RESULT */}
      {result && (
        <Card className="max-w-3xl mx-auto mt-10 bg-slate-950 border-white/10 rounded-2xl">

          <CardContent className="p-6 md:p-8">

            {/* CVE HEADER */}
            <div className="flex items-start gap-4">

              <div className="p-3 rounded-xl bg-red-500/10">
                <ShieldAlert className="w-6 h-6 text-red-400" />
              </div>

              <div>
                <h2 className="text-2xl font-bold text-white">
                  {result.indicator}
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                  {result.source || 'Threat Intelligence Source'}
                </p>
              </div>

            </div>

            {/* SEVERITY + CVSS */}
            {result.type === 'cve' && (
              <>

                <div className="flex flex-wrap gap-3 mt-6">

                  <div
                    className={`
                      px-4 py-2 rounded-lg
                      text-sm font-bold
                      ${
                        result.severity === 'CRITICAL'
                          ? 'bg-red-500/10 text-red-400'
                          : result.severity === 'HIGH'
                          ? 'bg-orange-500/10 text-orange-400'
                          : result.severity === 'MEDIUM'
                          ? 'bg-yellow-500/10 text-yellow-400'
                          : 'bg-slate-500/10 text-slate-400'
                      }
                    `}
                  >
                    {result.severity || 'UNKNOWN'}
                  </div>

                  {result.cvss !== null &&
                    result.cvss !== undefined && (
                      <div className="px-4 py-2 rounded-lg bg-slate-900 text-sm text-slate-300">
                        CVSS {result.cvssVersion || ''} —{' '}
                        <span className="text-white font-bold">
                          {Number(result.cvss).toFixed(1)}
                        </span>
                      </div>
                    )}

                </div>

                {/* DESCRIPTION */}
                <div className="mt-8">

                  <h3 className="text-sm font-semibold text-white">
                    Vulnerability Description
                  </h3>

                  <p className="mt-3 text-sm text-slate-300 leading-7">
                    {result.description ||
                      'No vulnerability description is available.'}
                  </p>

                </div>

                {/* CWE */}
                <div className="mt-8">

                  <h3 className="text-sm font-semibold text-white">
                    Weakness
                  </h3>

                  <p className="mt-2 text-sm text-slate-400">
                    {result.cwe || 'Not available'}
                  </p>

                </div>

                {/* REFERENCES */}
                {result.references &&
                  result.references.length > 0 && (
                    <div className="mt-8">

                      <h3 className="text-sm font-semibold text-white">
                        References
                      </h3>

                      <div className="mt-3 space-y-2">

                        {result.references.map(
                          (ref: any, index: number) => (
                            <a
                              key={`${ref.url}-${index}`}
                              href={ref.url}
                              target="_blank"
                              rel="noreferrer"
                              className="
                                flex items-center justify-between
                                gap-3
                                p-3
                                rounded-lg
                                bg-slate-900
                                border border-white/5
                                text-sm
                                text-slate-300
                                hover:text-blue-400
                                hover:border-blue-500/30
                                transition
                              "
                            >
                              <span className="truncate">
                                {ref.title || 'External Reference'}
                              </span>

                              <span className="text-slate-500 shrink-0">↗</span>
                            </a>
                          )
                        )}

                      </div>

                    </div>
                  )}

              </>
            )}

          </CardContent>
        </Card>
      )}

    </PageContainer>
  );
}