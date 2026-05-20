import { NextResponse } from 'next/server';
import dbConnect from '@/lib/connectDB';
import { Lead } from '@/models/lead';
import { Provider } from '@/models/providers';
import { Service } from '@/models/service';

export async function GET() {
  await dbConnect();

  try {
    const [providers, services, totalLeads] = await Promise.all([
      Provider.find().sort({ _id: 1 }).lean(),
      Service.find().sort({ _id: 1 }).lean(),
      Lead.countDocuments()
    ]);

    const totalAssignmentsResult = await Lead.aggregate([
      { $unwind: { path: '$assignedProviders', preserveNullAndEmptyArrays: true } },
      { $match: { assignedProviders: { $ne: null } } },
      { $group: { _id: null, count: { $sum: 1 } } }
    ]);

    const assignmentCounts = await Lead.aggregate([
      { $unwind: { path: '$assignedProviders', preserveNullAndEmptyArrays: true } },
      { $match: { assignedProviders: { $ne: null } } },
      { $group: { _id: '$assignedProviders', count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);

    const breakdown = await Lead.aggregate([
      { $unwind: { path: '$assignedProviders', preserveNullAndEmptyArrays: true } },
      { $match: { assignedProviders: { $ne: null } } },
      { $group: { _id: { provider: '$assignedProviders', serviceId: '$serviceId' }, count: { $sum: 1 } } },
      { $sort: { '_id.provider': 1, '_id.serviceId': 1 } }
    ]);

    const totalAssignments = totalAssignmentsResult?.[0]?.count || 0;

    const providerStats = providers.map((provider) => {
      const stats = assignmentCounts.find((item: any) => item._id === provider._id);
      const serviceBreakdown = services.map((service) => {
        const breakdownItem = breakdown.find(
          (item: any) => item._id.provider === provider._id && item._id.serviceId === service._id
        );
        return {
          serviceId: service._id,
          serviceName: service.name,
          count: breakdownItem?.count || 0
        };
      });

      return {
        _id: provider._id,
        name: provider.name,
        monthlyQuota: provider.monthlyQuota,
        leadsReceivedThisMonth: provider.leadsReceivedThisMonth,
        assignedCount: stats?.count || 0,
        serviceBreakdown
      };
    });

    return NextResponse.json({ totalLeads, totalAssignments, providerStats, services });
  } catch (error: any) {
    console.error('Provider distribution error:', error);
    return NextResponse.json({ error: error.message || 'Unable to load distribution' }, { status: 500 });
  }
}
