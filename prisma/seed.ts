import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const adminPasswordHash = await bcrypt.hash('Admin@12345', 10);
  const shopPasswordHash = await bcrypt.hash('Shop@12345', 10);

  // 1. Seed Super Admin
  await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      email: 'admin@shopportal.pk',
      passwordHash: adminPasswordHash,
      fullName: 'Super Admin',
      phone: '03000000000',
      role: 'SUPER_ADMIN',
      isActive: true,
    },
  });

  // 2. Seed Plans
  const trialPlan = await prisma.plan.upsert({
    where: { name: '7-Day Free Trial' },
    update: {},
    create: {
      name: '7-Day Free Trial',
      billingCycle: 'TRIAL',
      price: 0,
      durationDays: 7,
      description: '7 din ka free trial naye dokandaron ke liye',
    },
  });

  await prisma.plan.upsert({
    where: { name: 'Monthly Standard' },
    update: {},
    create: {
      name: 'Monthly Standard',
      billingCycle: 'MONTHLY',
      price: 1500,
      durationDays: 30,
      description: 'Rs. 1,500 mahana full shop hisab portal',
    },
  });

  await prisma.plan.upsert({
    where: { name: 'Yearly Pro' },
    update: {},
    create: {
      name: 'Yearly Pro',
      billingCycle: 'YEARLY',
      price: 15000,
      durationDays: 365,
      description: 'Rs. 15,000 salana (2 mahine free)',
    },
  });

  // 3. Seed Starter Template for Tuck Shops
  await prisma.starterTemplate.upsert({
    where: { name: 'Tuck Shop Starter Pack' },
    update: {},
    create: {
      name: 'Tuck Shop Starter Pack',
      category: 'Tuck Shop',
      description: 'Common daily items for Pakistani tuck shops and general stores',
      items: {
        create: [
          { nameEn: 'Sugar', nameUr: 'چینی', unit: 'kg', purchaseRate: 150, sellingRate: 170, defaultStock: 50 },
          { nameEn: 'Pampers', nameUr: 'پیمپرز', unit: 'Pack', purchaseRate: 800, sellingRate: 950, defaultStock: 12 },
          { nameEn: 'Milk Pack', nameUr: 'ملک پیک', unit: 'Pack', purchaseRate: 60, sellingRate: 75, defaultStock: 30 },
          { nameEn: 'Lays', nameUr: 'لیز', unit: 'Pack', purchaseRate: 30, sellingRate: 40, defaultStock: 40 },
          { nameEn: 'Colgate', nameUr: 'کولگیٹ', unit: 'Pcs', purchaseRate: 120, sellingRate: 150, defaultStock: 20 },
          { nameEn: 'Tea Pack', nameUr: 'چائے پتی', unit: 'Pack', purchaseRate: 400, sellingRate: 480, defaultStock: 10 },
          { nameEn: 'Oil 1L', nameUr: 'کوکنگ آئل', unit: 'Bottle', purchaseRate: 450, sellingRate: 520, defaultStock: 10 },
          { nameEn: 'Bread', nameUr: 'ڈبل روٹی', unit: 'Pack', purchaseRate: 80, sellingRate: 100, defaultStock: 20 },
          { nameEn: 'Biscuits', nameUr: 'بسکٹ', unit: 'Pack', purchaseRate: 100, sellingRate: 130, defaultStock: 15 },
          { nameEn: 'Mineral Water', nameUr: 'منرل واٹر', unit: 'Pcs', purchaseRate: 50, sellingRate: 70, defaultStock: 24 },
        ],
      },
    },
  });

  // 4. Seed Sample Tenant: Abbasi Tuck Shop
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30);

  const abbasiShop = await prisma.shop.upsert({
    where: { slug: 'abbasi-tuck-shop' },
    update: {},
    create: {
      name: 'Abbasi Tuck Shop',
      subtitle: 'Daily Hisab - Stock & Sales Register',
      slug: 'abbasi-tuck-shop',
      ownerName: 'Abbasi Sahab',
      phone: '03001234567',
      city: 'Rawalpindi',
      category: 'Tuck Shop',
      status: 'ACTIVE',
      planId: trialPlan.id,
      planExpiresAt: expiresAt,
      bilingualMode: true,
      lowStockThreshold: 5,
    },
  });

  await prisma.user.upsert({
    where: { username: '03001234567' },
    update: {},
    create: {
      username: '03001234567',
      passwordHash: shopPasswordHash,
      fullName: 'Abbasi Sahab',
      phone: '03001234567',
      role: 'SHOP_OWNER',
      isActive: true,
      shopId: abbasiShop.id,
    },
  });

  // 5. Keep Abbasi Tuck Shop clean (shopkeeper adds their own items via + Add Item)

  // 6. Seed 2nd Isolated Tenant: Al-Madina Kiryana Store (starts clean)
  const monthlyPlan = await prisma.plan.findUnique({
    where: { name: 'Monthly Standard' },
  });

  const madinaShop = await prisma.shop.upsert({
    where: { slug: 'al-madina-kiryana' },
    update: {},
    create: {
      name: 'Al-Madina Kiryana Store',
      subtitle: 'Daily Hisab - Stock & Sales Register',
      slug: 'al-madina-kiryana',
      ownerName: 'Haji Tariq',
      phone: '03111234567',
      city: 'Lahore',
      category: 'Kiryana Store',
      status: 'ACTIVE',
      planId: monthlyPlan?.id ?? trialPlan.id,
      planExpiresAt: expiresAt,
      bilingualMode: true,
      lowStockThreshold: 5,
    },
  });

  await prisma.user.upsert({
    where: { username: '03111234567' },
    update: {},
    create: {
      username: '03111234567',
      passwordHash: shopPasswordHash,
      fullName: 'Haji Tariq',
      phone: '03111234567',
      role: 'SHOP_OWNER',
      isActive: true,
      shopId: madinaShop.id,
    },
  });

  // 7. Seed Subscription Payment & Announcement if empty
  const paymentCount = await prisma.subscriptionPayment.count();
  if (paymentCount === 0 && monthlyPlan) {
    await prisma.subscriptionPayment.createMany({
      data: [
        {
          shopId: abbasiShop.id,
          planId: monthlyPlan.id,
          amount: 1500,
          method: 'EASYPAISA',
          status: 'PAID',
          referenceNo: 'EP-982341',
          paidAt: new Date(),
        },
        {
          shopId: madinaShop.id,
          planId: monthlyPlan.id,
          amount: 1500,
          method: 'JAZZCASH',
          status: 'PAID',
          referenceNo: 'JC-441209',
          paidAt: new Date(),
        },
      ],
    });
  }

  const announcementCount = await prisma.announcement.count();
  if (announcementCount === 0) {
    await prisma.announcement.create({
      data: {
        title: 'Welcome to Daily Hisab Portal',
        message: 'Rozana apni sale, purchase aur expenses darj karein — kisi madad ke liye support se rabta karein.',
        isActive: true,
      },
    });
  }

  console.log('Seed completed: admin / Admin@12345, Abbasi (03001234567), Madina (03111234567)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
