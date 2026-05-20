import { NextResponse } from 'next/server';
import dbConnect from '@/lib/connectDB';
import { Lead } from '@/models/lead';
import { Provider } from '@/models/providers';
import { MANDATORY_PROVIDERS, ALL_PROVIDER_IDS, FAIR_POOLS } from '@/lib/config';
import { acquireDbLock, releaseDbLock } from '@/lib/dbMutex';
import mongoose from 'mongoose';


export async function POST(req: Request) {
  try {
    const { name, phone, city, serviceId } = await req.json();

    if (!name || !phone || !city || !serviceId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    await dbConnect();

    let assignedProviderIds: number[] = [];
    let isDuplicate = false;

//lock using unique id mongodb based validation
    await acquireDbLock('lead_assignment_lock', 10000);

    try {
      //  Determine mandatory providers
      const mandatoryProviderIds = MANDATORY_PROVIDERS[serviceId] || [];

      // Fetch eligible mandatory providers (under quota)
      const eligibleMandatoryProviders = await Provider.find({
        _id: { $in: mandatoryProviderIds },
        $expr: { $lt: ['$leadsReceivedThisMonth', '$monthlyQuota'] }
      });

      const selectedMandatoryIds = eligibleMandatoryProviders.map(p => p._id);

     
      const remainingSlots = 3 - selectedMandatoryIds.length;

      //  Determine fair pool providers 
      const fairPoolIds = FAIR_POOLS[serviceId] || [];

      // fetch eligible fair pool provider
      const eligibleFairPoolProviders = await Provider.find({
        _id: { $in: fairPoolIds },
        $expr: { $lt: ['$leadsReceivedThisMonth', '$monthlyQuota'] }
      }).sort({ lastAssignedAt: 1 }); // Round robin based on oldest lastAssignedAt

      const selectedFairPoolIds = eligibleFairPoolProviders
        .slice(0, remainingSlots)
        .map(p => p._id);

      assignedProviderIds = [...selectedMandatoryIds, ...selectedFairPoolIds];

      if (assignedProviderIds.length !== 3) {
        throw new Error('Not enough eligible providers to assign exactly 3');
      }

      //  Create the Lead
      const newLead = new Lead({
        name,
        phone,
        city,
        serviceId,
        assignedProviders: assignedProviderIds
      });

      await newLead.save();

      
      await Provider.updateMany(
        { _id: { $in: assignedProviderIds } },
        {
          $inc: { leadsReceivedThisMonth: 1 },
          $set: { lastAssignedAt: new Date() }
        }
      );
    } catch (error: any) {
      if (error.code === 11000) {
       
        isDuplicate = true;
      } else {
        throw error;
      }
    } finally {
      await releaseDbLock('lead_assignment_lock');
    }

    if (isDuplicate) {
      return NextResponse.json({ error: 'A lead with this phone number and service already exists.' }, { status: 409 });
    }

    return NextResponse.json({ success: true, assignedProviders: assignedProviderIds }, { status: 201 });

  } catch (error: any) {
    console.error('Lead Assignment Error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
