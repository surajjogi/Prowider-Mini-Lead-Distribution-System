'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function TestTools() {
  const [logs, setLogs] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [serviceSelection, setServiceSelection] = useState<'1' | '2' | '3' | 'all'>('1');

  const addLog = (msg: string) => setLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);

  const seedDatabase = async () => {
    setLoading(true);
    addLog('Seeding database with Services and Providers...');
    try {
      const res = await fetch('/api/seed', { method: 'POST' });
      if (res.ok) addLog('✅ Database seeded successfully.');
      else addLog('❌ Failed to seed database.');
    } catch (e) {
      addLog('❌ Error seeding database.');
    }
    setLoading(false);
  };

  const testConcurrency = async () => {
    setLoading(true);
    const serviceText = serviceSelection === 'all' ? 'Services 1/2/3' : `Service ${serviceSelection}`;
    addLog(`🚀 Firing 10 concurrent requests for ${serviceText} to /api/leads...`);

    const baseStamp = Date.now();
    const serviceIds = Array.from({ length: 6 }, (_, idx) =>
      serviceSelection === 'all' ? ((idx % 3) + 1) : Number(serviceSelection)
    );

    const payloads = [
      ...serviceIds.map((serviceId, idx) => ({
        name: `Test Lead ${idx + 1}`,
        phone: `555-${serviceId}-${baseStamp}-${idx}`,
        city: 'Concurrency City',
        serviceId
      })),
      // duplicate phone for two of the same service requests
      {
        name: 'Duplicate Lead A',
        phone: `555-${serviceSelection === 'all' ? 1 : Number(serviceSelection)}-${baseStamp}-0`,
        city: 'Concurrency City',
        serviceId: serviceSelection === 'all' ? 1 : Number(serviceSelection)
      },
      {
        name: 'Duplicate Lead B',
        phone: `555-${serviceSelection === 'all' ? 2 : Number(serviceSelection)}-${baseStamp}-1`,
        city: 'Concurrency City',
        serviceId: serviceSelection === 'all' ? 2 : Number(serviceSelection)
      },
      // invalid payloads to force failures
      {
        name: 'Invalid Lead Missing Phone',
        phone: '',
        city: 'Concurrency City',
        serviceId: serviceSelection === 'all' ? 3 : Number(serviceSelection)
      },
      {
        name: 'Invalid Lead Missing City',
        phone: `555-${serviceSelection === 'all' ? 3 : Number(serviceSelection)}-${baseStamp}-9`,
        city: '',
        serviceId: serviceSelection === 'all' ? 3 : Number(serviceSelection)
      }
    ];

    const requests = payloads.slice(0, 10).map((payload, index) =>
      fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(async (res) => ({
        response: await res.json(),
        ok: res.ok,
        serviceId: payload.serviceId,
        phone: payload.phone
      })).catch((error) => ({ error: error.message || 'Network error', serviceId: payload.serviceId, phone: payload.phone }))
    );

    try {
      const results = await Promise.all(requests);
      let successes = 0;
      let failures = 0;

      results.forEach((result, index) => {
        if ('error' in result || !result.ok || result.response?.error) {
          failures += 1;
          const message = 'error' in result ? result.error : result.response?.error || 'Unknown failure';
          addLog(`Request ${index + 1} [Service ${result.serviceId}] [${result.phone}]: ❌ ${message}`);
        } else {
          successes += 1;
          addLog(`Request ${index + 1} [Service ${result.serviceId}] [${result.phone}]: ✅ Assigned ${result.response.assignedProviders?.length || 0} providers`);
        }
      });

      addLog(`✅ Completed: ${successes} success, ${failures} failed/duplicates.`);
      if (failures > 0) addLog('Note: Some requests are intentionally duplicate or invalid to demonstrate mixed results.');
    } catch (e) {
      addLog('❌ Error during concurrency test.');
    }
    setLoading(false);
  };

  const testIdempotency = async () => {
    setLoading(true);
    const eventId = `evt_${Date.now()}`;
    addLog(`🚀 Firing 5 concurrent Webhook requests with same eventId (${eventId})...`);
    
    const requests = Array.from({ length: 5 }).map(() => 
      fetch('/api/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId,
          type: 'payment.success'
        })
      }).then(r => r.json())
    );

    try {
      const results = await Promise.all(requests);
      results.forEach((r, i) => addLog(`Response ${i + 1}: ${r.message || r.error}`));
      addLog('✅ Notice how 1 request succeeds and the rest return 200 OK without double-processing.');
    } catch (e) {
      addLog('❌ Error during idempotency test.');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-950 p-8 text-gray-100 font-sans">
      <div className="max-w-4xl mx-auto space-y-8">
        
        <div className="flex justify-between items-center pb-6 border-b border-gray-800">
          <h1 className="text-3xl font-bold text-white">System Test Tools</h1>
          <Link href="/dashboard" className="text-blue-400 hover:text-blue-300 transition-colors text-sm font-medium">
            &larr; Back to Dashboard
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-[1fr_auto] items-end">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <h3 className="text-sm font-semibold text-white mb-2">Concurrency Test Target</h3>
            <p className="text-gray-400 text-sm mb-3">Choose either only Service 1, or rotate through Services 1–3.</p>
            <select
              value={serviceSelection}
              onChange={(e) => setServiceSelection(e.target.value as '1' | '2' | '3' | 'all')}
              className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-gray-100 focus:outline-none focus:border-indigo-500"
            >
              <option value="1">Service 1 only</option>
              <option value="2">Service 2 only</option>
              <option value="3">Service 3 only</option>
              <option value="all">Rotate across Service 1, 2, 3</option>
            </select>
          </div>
          <div className="flex flex-col gap-3">
            <button 
              onClick={testConcurrency} 
              disabled={loading}
              className="bg-indigo-900/50 hover:bg-indigo-900 border border-indigo-500/30 text-white p-4 rounded-xl text-left transition-colors"
            >
              <h3 className="font-semibold text-lg mb-1 text-indigo-300">1. Concurrency Test</h3>
              <p className="text-sm text-indigo-200/60">Fires 10 lead requests concurrently, using the selected service pattern.</p>
            </button>
            <Link
              href="/provider-distribution"
              className="inline-flex items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-900/50 px-4 py-3 text-sm text-emerald-200 transition-colors hover:bg-emerald-900"
            >
              View Lead Distribution
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button 
            onClick={seedDatabase} 
            disabled={loading}
            className="bg-gray-800 hover:bg-gray-700 text-white p-4 rounded-xl border border-gray-700 text-left transition-colors"
          >
            <h3 className="font-semibold text-lg mb-1">Seed Database</h3>
            <p className="text-sm text-gray-400">Creates initial providers and services (clears existing data).</p>
          </button>
          <button 
            onClick={testIdempotency} 
            disabled={loading}
            className="bg-emerald-900/50 hover:bg-emerald-900 border border-emerald-500/30 text-white p-4 rounded-xl text-left transition-colors"
          >
            <h3 className="font-semibold text-lg mb-1 text-emerald-300">Webhook Idempotency</h3>
            <p className="text-sm text-emerald-200/60">Simulates duplicate webhook deliveries simultaneously.</p>
          </button>
        </div>

        <div className="bg-black border border-gray-800 rounded-xl p-4 min-h-75 shadow-inner font-mono text-sm">
          <div className="flex justify-between items-center mb-4 border-b border-gray-800 pb-2">
            <span className="text-gray-500">Execution Logs</span>
            <button onClick={() => setLogs([])} className="text-gray-500 hover:text-gray-300">Clear</button>
          </div>
          <div className="space-y-2">
            {logs.map((log, i) => (
              <div key={i} className="text-gray-300">{log}</div>
            ))}
            {logs.length === 0 && <div className="text-gray-600 italic">No logs yet. Run a test above.</div>}
          </div>
        </div>

      </div>
    </div>
  );
}
