import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    // Fetch all the data in parallel
    const [filaments, gadgets, orders, expenses, revenues, machines] = await Promise.all([
      db.filament.findMany({ where: { isActive: true } }),
      db.gadgetItem.findMany(),
      db.order.findMany({ orderBy: { createdAt: 'desc' } }),
      db.expense.findMany(),
      db.revenueEntry.findMany(),
      db.machine.findMany({
        include: {
          _count: { select: { maintenances: true } },
        },
      }),
    ]);

    // Total filaments summary
    const totalFilaments = {
      count: filaments.length,
      totalRemaining: filaments.reduce((sum, f) => sum + f.weightRemaining, 0),
      totalValue: filaments.reduce((sum, f) => sum + f.price, 0) / 1000, // millimes → TND
    };

    // Total gadgets summary — find low stock items
    const lowStockItems = gadgets.filter(g => g.quantity < g.minQuantity);
    const totalGadgets = {
      count: gadgets.length,
      lowStockItems: lowStockItems.map(g => ({
        id: g.id,
        name: g.name,
        category: g.category,
        quantity: g.quantity,
        minQuantity: g.minQuantity,
        costPerUnit: g.costPerUnit,
        supplier: g.supplier,
        createdAt: g.createdAt.toISOString(),
        updatedAt: g.updatedAt.toISOString(),
      })),
    };

    // Total orders summary
    const pendingOrders = orders.filter(o => o.status === 'pending').length;
    const totalOrders = {
      count: orders.length,
      pendingOrders,
    };

    // Revenue & expenses (all time, in TND)
    const totalRevenue = revenues.reduce((sum, r) => sum + r.amount, 0);
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const profit = totalRevenue - totalExpenses;

    // Machines — map to client's expected format
    const mappedMachines = machines.map(m => {
      const purchasePriceTND = m.purchasePrice / 1000; // millimes → TND
      const paidPercentage = purchasePriceTND > 0 ? Math.min(100, (purchasePriceTND / purchasePriceTND) * 100) : 0;
      return {
        id: m.id,
        name: m.name,
        totalCostDinars: purchasePriceTND,
        paidAmountDinars: purchasePriceTND, // For now, assume fully paid (no separate paid tracking in schema)
        purchaseDate: m.purchaseDate.toISOString(),
        estimatedLifeHours: 10000, // Default estimate — not tracked in current schema
        totalUsageHours: m.totalHours,
        hourlyDepreciation: m.hourlyRate / 1000, // millimes → TND
        status: m.status,
        createdAt: m.createdAt.toISOString(),
        updatedAt: m.updatedAt.toISOString(),
        paidPercentage,
      };
    });

    // Recent orders (last 10)
    const recentOrders = orders.slice(0, 10).map(o => ({
      id: o.id,
      customerName: o.customerName,
      customerPhone: o.customerPhone,
      customerZone: o.customerZone,
      items: o.items,
      subtotal: o.subtotal,
      deliveryFee: o.deliveryFee,
      total: o.total,
      status: o.status,
      createdAt: o.createdAt.toISOString(),
      updatedAt: o.updatedAt.toISOString(),
    }));

    return NextResponse.json({
      totalFilaments,
      totalGadgets,
      totalOrders,
      totalRevenue,
      totalExpenses,
      profit,
      machines: mappedMachines,
      recentOrders,
    });
  } catch (error) {
    console.error('Error fetching dashboard:', error);
    return NextResponse.json({ error: 'Failed to fetch dashboard data' }, { status: 500 });
  }
}
