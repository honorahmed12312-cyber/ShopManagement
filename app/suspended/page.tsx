import { Suspense } from 'react';
import { AlertTriangle, PhoneCall } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { LogoutButton } from '@/components/LogoutButton';

async function SuspendedContent() {
  const admin = await prisma.user.findFirst({
    where: { role: 'SUPER_ADMIN', isActive: true },
    select: { phone: true },
  });

  const supportPhone = admin?.phone || '';

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-rose-200 p-8 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">
          Subscription Expired / Account Suspended
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Aapki shop ka plan expire ho gaya hai ya temporary suspend hai. Dobara activate karwane ke liye Admin se rabta karein.
        </p>
        <p className="text-sm text-slate-700 font-semibold font-urdu">
          آپ کا اکاؤنٹ عارضی طور پر بند ہے۔ بحالی کے لیے ایڈمن سے رابطہ کریں۔
        </p>

        <div className="pt-2 flex flex-col gap-3">
          {supportPhone && (
            <a
              href={`tel:${supportPhone}`}
              className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#0F4C81] text-white font-semibold text-sm"
            >
              <PhoneCall className="w-4 h-4" />
              <span>Contact Support ({supportPhone})</span>
            </a>
          )}
          <LogoutButton className="justify-center bg-slate-200 hover:bg-slate-300 text-slate-800" />
        </div>
      </div>
    </div>
  );
}

export default function SuspendedPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-100 flex items-center justify-center text-slate-600 text-sm">
          Loading...
        </div>
      }
    >
      <SuspendedContent />
    </Suspense>
  );
}
