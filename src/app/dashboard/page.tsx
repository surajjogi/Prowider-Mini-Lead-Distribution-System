'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function Dashboard() {
  const [leads, setLeads] = useState<any[]>([]);
  const [providers, setProviders] = useState<any[]>([]);
  const [serviceCounts, setServiceCounts] = useState<any[]>([]);
  const [status, setStatus] = useState('Connecting...');

  useEffect(() => {
    const eventSource = new EventSource('/api/dashboard/stream');

    eventSource.onopen = () => {
      setStatus('Connected (Real-time)');
    };

    eventSource.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'INITIAL' || data.type === 'POLL') {
        setLeads(data.leads || []);
        setProviders(data.providers || []);
        setServiceCounts(data.serviceCounts || []);
      } else if (data.type === 'UPDATE') {
        setLeads((prev) => {
          const filtered = prev.filter(l => l._id !== data.lead._id);
          return [data.lead, ...filtered];
        });
        setProviders(data.providers || []);
        setServiceCounts(data.serviceCounts || []);
      }
    };

    eventSource.onerror = () => {
      setStatus('Disconnected - Retrying...');
      eventSource.close();
    };

    return () => {
      eventSource.close();
    };
  }, []);

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-8">
        
        <div className="flex justify-between items-center pb-6 border-b border-gray-800">
          <div>
            <h1 className="text-3xl font-bold text-white">Provider Dashboard</h1>
            <p className="text-gray-400 mt-1">
              Live Connection Status: 
              <span className={`ml-2 text-xs font-semibold px-2 py-1 rounded-full ${status.includes('Connected') ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'}`}>
                {status}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/request-service" className="bg-gray-800 hover:bg-gray-700 text-sm px-4 py-2 rounded-lg transition-colors border border-gray-700">
              New Service Request
            </Link>
            <Link href="/test-tools" className="bg-indigo-600 hover:bg-indigo-500 text-white text-sm px-4 py-2 rounded-lg transition-colors shadow-lg shadow-indigo-900/20">
              Test Tools
            </Link>
            <Link href="/provider-distribution" className="bg-emerald-600 hover:bg-emerald-500 text-white text-sm px-4 py-2 rounded-lg transition-colors shadow-lg shadow-emerald-900/20">
              Lead Distribution
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          <div className="lg:col-span-1 bg-gray-900 border border-gray-800 rounded-2xl p-6 shadow-xl">
            <h2 className="text-xl font-semibold mb-6 flex items-center">
              <svg className="w-5 h-5 mr-2 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path></svg>
              Provider Quotas
            </h2>
            <div className="space-y-4">
              {providers.map((p) => (
                <div key={p._id} className="bg-gray-800/50 p-4 rounded-xl border border-gray-800/50">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-medium">Provider {p._id}</span>
                    <span className="text-xs text-gray-400">{p.leadsReceivedThisMonth} / {p.monthlyQuota} leads</span>
                  </div>
                  <div className="w-full bg-gray-950 rounded-full h-1.5">
                    <div 
                      className={`h-1.5 rounded-full ${p.leadsReceivedThisMonth >= p.monthlyQuota ? 'bg-rose-500' : 'bg-indigo-500'}`} 
                      style={{ width: `${Math.min(100, (p.leadsReceivedThisMonth / p.monthlyQuota) * 100)}%` }}
                    ></div>
                  </div>
                </div>
              ))}
              {providers.length === 0 && <p className="text-gray-500 text-sm">No providers found. Run a test script to seed them.</p>}
            </div>

            <div className="mt-8 bg-gray-800/50 p-4 rounded-2xl border border-gray-800/50">
              <h3 className="text-sm font-semibold text-gray-200 mb-4">Service Lead Counts</h3>
              <div className="space-y-3">
                {serviceCounts.map((service) => (
                  <div key={service.serviceId} className="flex justify-between text-sm text-gray-300">
                    <span>{service.name || `Service ${service.serviceId}`}</span>
                    <span>{service.count} lead{service.count === 1 ? '' : 's'}</span>
                  </div>
                ))}
                {serviceCounts.length === 0 && <p className="text-gray-500 text-sm">No service data available yet.</p>}
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 bg-gray-900 border border-gray-800 rounded-2xl p-6 shadow-xl">
            <h2 className="text-xl font-semibold mb-6 flex items-center">
              <svg className="w-5 h-5 mr-2 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path></svg>
              Recent Leads
            </h2>
            <div className="space-y-4">
              {leads.map((lead) => (
                <div key={lead._id} className="bg-gray-800/30 border border-gray-800 rounded-xl p-5 hover:border-gray-700 transition-colors">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-semibold text-lg text-white">{lead.name}</h3>
                      <p className="text-sm text-gray-400">{lead.phone} • {lead.city}</p>
                    </div>
                    <span className="bg-blue-500/10 text-blue-400 text-xs font-medium px-2.5 py-1 rounded-lg border border-blue-500/20">
                      Service {lead.serviceId}
                    </span>
                  </div>
                  <div className="pt-3 border-t border-gray-800">
                    <p className="text-xs text-gray-500 mb-2 font-medium">Assigned To (3 Providers):</p>
                    <div className="flex flex-wrap gap-2">
                      {lead.assignedProviders?.map((p: any) => (
                        <span key={p._id} className="bg-gray-700 text-gray-300 text-xs px-2 py-1 rounded-md">
                          Provider {p._id}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
              {leads.length === 0 && (
                <div className="text-center py-12">
                  <p className="text-gray-500">No leads have been generated yet.</p>
                </div>
              )}
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
}
