import { NextResponse } from 'next/server';
import dbConnect from '@/lib/connectDB';
import { Lead } from '@/models/lead';
import { Provider } from '@/models/providers';
import { Service } from '@/models/service';

async function getServiceCounts() {
  const counts = await Lead.aggregate([
    { $group: { _id: '$serviceId', count: { $sum: 1 } } },
    { $sort: { _id: 1 } }
  ]);

  const services = await Service.find().sort({ _id: 1 });
  return services.map((service) => ({
    serviceId: service._id,
    name: service.name,
    count: counts.find((c: any) => c._id === service._id)?.count || 0
  }));
}

export async function GET(req: Request) {
  await dbConnect();

  const stream = new ReadableStream({
    async start(controller) {
      let changeStream: any = null;
      let interval: ReturnType<typeof setInterval> | null = null;
      let closed = false;

      const onAbort = () => {
        closed = true;
        if (changeStream) {
          changeStream.close();
        }
        if (interval) {
          clearInterval(interval);
        }
        try {
          controller.close();
        } catch (err) {
          // controller may already be closed; ignore
        }
      };

      req.signal.addEventListener('abort', onAbort);

      const sendEvent = (data: any) => {
        if (closed) {
          return;
        }

        try {
          controller.enqueue(`data: ${JSON.stringify(data)}\n\n`);
        } catch (err) {
          console.warn('SSE enqueue failed', err);
        }
      };

      const sendDashboardData = async (type: string, leadData?: any) => {
        const [leads, providers, serviceCounts] = await Promise.all([
          Lead.find().sort({ createdAt: -1 }).limit(50).populate('assignedProviders'),
          Provider.find().sort({ _id: 1 }),
          getServiceCounts()
        ]);

        if (closed) {
          return;
        }

        if (type === 'INITIAL' || type === 'POLL') {
          sendEvent({ type, leads, providers, serviceCounts });
        } else if (type === 'UPDATE') {
          sendEvent({ type, lead: leadData, providers, serviceCounts });
        }
      };

      // Send initial data
      try {
        if (!req.signal.aborted) {
          await sendDashboardData('INITIAL');
        }
      } catch (err) {
        console.error('SSE Initial fetch error', err);
      }

      // Start MongoDB Change Stream
      // Note: This requires a Replica Set (e.g. MongoDB Atlas)
      try {
        changeStream = Lead.watch([], { fullDocument: 'updateLookup' });

        changeStream.on('change', async (change:any) => {
          if (change.operationType === 'insert' || change.operationType === 'update') {
            const newLead = await Lead.findById(change.documentKey._id).populate('assignedProviders');
            await sendDashboardData('UPDATE', newLead);
          }
        });
      } catch (error) {
        console.error('Change Stream Error (Likely no replica set):', error);
        // Fallback to polling every 5 seconds if Change Streams are not available
        interval = setInterval(async () => {
          try {
            await sendDashboardData('POLL');
          } catch (err) {
            console.error('Poll error', err);
          }
        }, 5000);
      }
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
    },
  });
}
