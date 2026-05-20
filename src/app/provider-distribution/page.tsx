'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface ServiceCount {
  serviceId: number;
  serviceName: string;
  count: number;
}

interface ProviderStat {
  _id: number;
  name: string;
  monthlyQuota: number;
  leadsReceivedThisMonth: number;
  assignedCount: number;
  serviceBreakdown: ServiceCount[];
}

interface DistributionResponse {
  totalLeads: number;
  totalAssignments: number;
  providerStats: ProviderStat[];
  services: { _id: number; name: string }[];
}

export default function ProviderDistributionPage() {
  const [data, setData] = useState<DistributionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDistribution = async () => {
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/provider-distribution');
      if (!res.ok) throw new Error(`Failed to load distribution: ${res.status}`);
      const json = await res.json();
      setData(json);
    } catch (err) {
      setError((err as Error).message || 'Unknown error');
    }

    setLoading(false);
  };

  useEffect(() => {
    loadDistribution();
  }, []);

  const totalAssignments = data?.totalAssignments || 0;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between pb-6 border-b border-slate-800">
          <div>
            <h1 className="text-3xl font-bold">Lead Distribution</h1>
            <p className="text-sm text-slate-400 mt-2 max-w-2xl">
              Track how concurrent lead requests distribute across providers and compare their service assignments.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={loadDistribution}
              disabled={loading}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Refresh Distribution
            </button>
            <Link
              href="/test-tools"
              className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-100 transition hover:border-slate-500"
            >
              Back to Test Tools
            </Link>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
          <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-xl shadow-slate-950/40">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold">Distribution Overview</h2>
                <p className="text-sm text-slate-400 mt-2">A quick summary of leads and provider assignments after your concurrency tests.</p>
              </div>
              <div className="rounded-2xl bg-slate-800 px-4 py-3 text-center">
                <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Total Assignments</p>
                <p className="mt-1 text-3xl font-semibold text-white">{loading ? '...' : totalAssignments}</p>
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-slate-950/80 p-4 border border-slate-800">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Leads Created</p>
                <p className="mt-3 text-3xl font-semibold text-white">{loading ? '...' : data?.totalLeads ?? 0}</p>
              </div>
              <div className="rounded-2xl bg-slate-950/80 p-4 border border-slate-800">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Providers</p>
                <p className="mt-3 text-3xl font-semibold text-white">{data?.providerStats.length ?? 0}</p>
              </div>
            </div>

            <div className="mt-6 rounded-3xl bg-slate-950/70 p-5 border border-slate-800">
              <h3 className="text-sm uppercase tracking-[0.2em] text-slate-500">Service Counts</h3>
              <div className="mt-4 space-y-3">
                {data?.services.map((service) => {
                  const serviceTotal = data.providerStats.reduce((sum, provider) => {
                    const breakdown = provider.serviceBreakdown.find((item) => item.serviceId === service._id);
                    return sum + (breakdown?.count || 0);
                  }, 0);
                  return (
                    <div key={service._id} className="flex items-center justify-between gap-3 rounded-2xl bg-slate-900 p-3">
                      <span className="text-sm text-slate-200">{service.name}</span>
                      <span className="text-sm font-semibold text-slate-100">{serviceTotal} assigned</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-xl shadow-slate-950/40">
            <h2 className="text-xl font-semibold">Top Providers</h2>
            <p className="text-sm text-slate-400 mt-2">See which providers are receiving the most load across your lead distribution.</p>

            <div className="mt-6 space-y-4">
              {loading ? (
                <div className="rounded-3xl bg-slate-950/80 p-6 text-center text-slate-400">Loading provider stats...</div>
              ) : error ? (
                <div className="rounded-3xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">{error}</div>
              ) : data?.providerStats.length ? (
                data.providerStats.map((provider) => {
                  const percent = totalAssignments ? Math.round((provider.assignedCount / totalAssignments) * 100) : 0;
                  return (
                    <div key={provider._id} className="rounded-3xl border border-slate-800 bg-slate-950/60 p-5">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm text-slate-400">Provider {provider._id}</p>
                          <h3 className="text-lg font-semibold text-white">{provider.name}</h3>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-slate-400">Assigned</p>
                          <p className="text-2xl font-semibold text-white">{provider.assignedCount}</p>
                        </div>
                      </div>

                      <div className="mt-4 rounded-full bg-slate-800 h-3 overflow-hidden">
                        <div className="h-3 rounded-full bg-emerald-500" style={{ width: `${percent}%` }} />
                      </div>
                      <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                        <span>{percent}% of total</span>
                        <span>{provider.leadsReceivedThisMonth}/{provider.monthlyQuota} quota</span>
                      </div>

                      <div className="mt-4 space-y-3">
                        {provider.serviceBreakdown.map((breakdown) => (
                          <div key={breakdown.serviceId} className="rounded-2xl bg-slate-900/90 p-3">
                            <div className="flex items-center justify-between gap-2 text-sm text-slate-200">
                              <span>{breakdown.serviceName}</span>
                              <span className="font-semibold text-slate-100">{breakdown.count}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="rounded-3xl bg-slate-950/80 p-6 text-center text-slate-400">No provider distribution data yet. Run a concurrency request first.</div>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6 text-sm text-slate-400">
          <p className="font-medium text-slate-200">Tip</p>
          <p className="mt-2">
            Run the concurrency test from <span className="text-slate-100">/test-tools</span>, then refresh this page to see how leads were distributed across providers and services.
          </p>
        </div>
      </div>
    </div>
  );
}
