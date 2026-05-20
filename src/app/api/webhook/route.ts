import { NextResponse } from 'next/server';
import dbConnect from '@/lib/connectDB';
import { WebhookEvent } from '@/models/webHookEvents';
import { Provider } from '@/models/providers';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { eventId, type } = body;

    if (!eventId || type !== 'payment.success') {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    await dbConnect();

    try {
 
      const newEvent = new WebhookEvent({ eventId });
      await newEvent.save();
    } catch (error: any) {
      if (error.code === 11000) {

        return NextResponse.json({ message: 'Webhook already processed' }, { status: 200 });
      }
      throw error;
    }


    await Provider.updateMany({}, { $set: { leadsReceivedThisMonth: 0 } });

    return NextResponse.json({ message: 'Quotas reset successfully' }, { status: 200 });

  } catch (error: any) {
    console.error('Webhook Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
