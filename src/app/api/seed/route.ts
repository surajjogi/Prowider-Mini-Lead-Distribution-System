import { NextResponse } from 'next/server';
import dbConnect from '@/lib/connectDB';
import { Provider } from '@/models/providers';
import { Service } from '@/models/service';
import { ALL_PROVIDER_IDS } from '@/lib/config';

export async function POST() {
  await dbConnect();

  try {
  
    await Provider.deleteMany({});
    await Service.deleteMany({});

    // Seed Services
    const services = [
      { _id: 1, name: 'Plumbing' },
      { _id: 2, name: 'Electrical' },
      { _id: 3, name: 'HVAC' }
    ];
    await Service.insertMany(services);

    // Seed Providers
    const providers = ALL_PROVIDER_IDS.map(id => ({
      _id: id,
      name: `Provider ${id}`,
      monthlyQuota: 10,
      leadsReceivedThisMonth: 0,
      lastAssignedAt: null
    }));
    await Provider.insertMany(providers);

    return NextResponse.json({ message: 'Seeded successfully' }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
