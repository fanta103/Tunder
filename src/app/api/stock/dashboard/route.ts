import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    // Total revenue from delivered orders (total is already in millimes)
    const deliveredOrders = await db.order.findMany({
      where: { status: 'delivered' },
      select: { total: true, items: true, createdAt: true },
    });

    const totalRevenue = deliveredOrders.reduce((sum, o) => sum + o.total, 0);

    // Orders by status
    const ordersByStatus = await db.order.groupBy({
      by: ['status'],
      _count: { status: true },
    });

    const orderStatusCounts = ordersByStatus.reduce(
      (acc, item) => {
        acc[item.status] = item._count.status;
        return acc;
      },
      {} as Record<string, number>
    );

    // Low stock products (stock < 3)
    const lowStockProducts = await db.product.findMany({
      where: { stock: { lt: 3 } },
      select: { id: true, name: true, stock: true, img: true },
    });

    // Low filament alerts: fetch active filaments and filter in JS
    // (can't do cross-column comparison in Prisma easily)
    const allActiveFilaments = await db.filament.findMany({
      where: { isActive: true },
    });
    const lowFilamentAlerts = allActiveFilaments.filter(
      (f) => f.weightRemaining < f.alertThreshold
    );

    // Top 5 selling products (parse items JSON from delivered orders)
    const productSales: Record<number, number> = {};
    for (const order of deliveredOrders) {
      try {
        const items = typeof order.items === 'string' ? JSON.parse(order.items) : order.items;
        if (Array.isArray(items)) {
          for (const item of items) {
            const productId = item.productId || item.id;
            const quantity = item.quantity || 1;
            if (productId) {
              productSales[productId] = (productSales[productId] || 0) + quantity;
            }
          }
        }
      } catch {
        // skip unparseable items
      }
    }

    const topProductIds = Object.entries(productSales)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([id]) => parseInt(id));

    const topProducts = topProductIds.length > 0
      ? await db.product.findMany({
          where: { id: { in: topProductIds } },
          select: { id: true, name: true, price: true, img: true },
        })
      : [];

    const topSellingProducts = topProducts.map((p) => ({
      ...p,
      totalSold: productSales[p.id] || 0,
    }));

    // Monthly revenue trend (last 6 months)
    const now = new Date();
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const monthlyOrders = deliveredOrders.filter(
      (o) => new Date(o.createdAt) >= sixMonthsAgo
    );

    const monthlyRevenue: { month: string; revenue: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59);
      const monthKey = monthStart.toLocaleString('en', { year: 'numeric', month: 'short' });

      const monthTotal = monthlyOrders
        .filter((o) => {
          const d = new Date(o.createdAt);
          return d >= monthStart && d <= monthEnd;
        })
        .reduce((sum, o) => sum + o.total, 0);

      monthlyRevenue.push({ month: monthKey, revenue: monthTotal });
    }

    return NextResponse.json({
      totalRevenue,
      orderStatusCounts,
      lowStockProducts,
      lowFilamentAlerts,
      topSellingProducts,
      monthlyRevenue,
    });
  } catch (error) {
    console.error('Error fetching dashboard:', error);
    return NextResponse.json({ error: 'Failed to fetch dashboard data' }, { status: 500 });
  }
}
