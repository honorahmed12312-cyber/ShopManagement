export function TableRowsSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, i) => (
        <tr key={i} className="animate-pulse border-b border-slate-200/70">
          <td className="py-2.5 px-2.5"><div className="h-3.5 w-5 mx-auto rounded bg-slate-200/90" /></td>
          <td className="py-2.5 px-2.5"><div className="h-3.5 w-20 mx-auto rounded bg-slate-200/90" /></td>
          <td className="py-2.5 px-3"><div className="h-3.5 w-32 rounded bg-slate-200/90" /></td>
          <td className="py-2.5 px-2.5"><div className="h-3.5 w-14 mx-auto rounded bg-slate-200/90" /></td>
          <td className="py-2.5 px-2.5"><div className="h-3.5 w-16 mx-auto rounded bg-slate-200/90" /></td>
          <td className="py-2.5 px-2.5"><div className="h-3.5 w-16 mx-auto rounded bg-slate-200/90" /></td>
          <td className="py-2.5 px-2.5"><div className="h-3.5 w-16 mx-auto rounded bg-slate-200/90" /></td>
          <td className="py-2.5 px-2.5"><div className="h-3.5 w-16 mx-auto rounded bg-slate-200/90" /></td>
          <td className="py-2.5 px-2.5"><div className="h-3.5 w-14 mx-auto rounded bg-emerald-100" /></td>
          <td className="py-2.5 px-2.5"><div className="h-3.5 w-12 mx-auto rounded bg-emerald-100" /></td>
          <td className="py-2.5 px-2.5"><div className="h-3.5 w-14 mx-auto rounded bg-slate-200/90" /></td>
          <td className="py-2.5 px-2.5"><div className="h-3.5 w-12 mx-auto rounded bg-slate-200/90" /></td>
        </tr>
      ))}
    </>
  );
}

export function ShopPageSkeleton() {
  return (
    <div className="min-h-screen py-3 px-2.5 sm:px-5 relative overflow-x-hidden">
      <div className="max-w-[1460px] mx-auto glass-shell rounded-[26px] overflow-hidden animate-pulse">
        {/* Header Skeleton */}
        <div className="glass-header px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/20" />
            <div className="space-y-2">
              <div className="h-5 w-44 rounded-lg bg-white/25" />
              <div className="h-3 w-56 rounded bg-white/15" />
            </div>
          </div>
          <div className="h-9 w-44 rounded-xl bg-white/25" />
          <div className="flex items-center gap-2">
            <div className="h-9 w-24 rounded-xl bg-white/20" />
            <div className="h-9 w-20 rounded-xl bg-white/20" />
            <div className="h-9 w-20 rounded-xl bg-white/20" />
            <div className="h-9 w-20 rounded-xl bg-white/20" />
          </div>
        </div>

        <div className="p-3.5 sm:p-5 space-y-4">
          {/* 4 KPI Skeleton Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="glass-card rounded-2xl px-4 py-3 flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-slate-200/80 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-24 mx-auto rounded bg-slate-200/80" />
                  <div className="h-6 w-28 mx-auto rounded-lg bg-slate-300/70" />
                </div>
              </div>
            ))}
          </div>

          {/* Toolbar Skeleton */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="h-10 w-64 rounded-2xl bg-white/70 border border-white" />
            <div className="flex gap-2">
              <div className="h-10 w-24 rounded-2xl bg-sky-200/70" />
              <div className="h-10 w-24 rounded-2xl bg-sky-200/70" />
              <div className="h-10 w-24 rounded-2xl bg-sky-200/70" />
            </div>
            <div className="h-10 w-28 rounded-2xl bg-sky-300/70" />
          </div>

          {/* Table Skeleton */}
          <div className="glass-card rounded-2xl overflow-hidden">
            <div className="h-10 glass-panel-head" />
            <table className="w-full">
              <tbody>
                <TableRowsSkeleton rows={7} />
              </tbody>
            </table>
          </div>

          {/* Bottom 4 Panels Skeleton */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="glass-card rounded-2xl overflow-hidden h-56 flex flex-col">
                <div className="h-9 glass-panel-head" />
                <div className="p-4 flex-1 flex flex-col justify-center gap-3">
                  <div className="h-4 w-3/4 rounded bg-slate-200/80" />
                  <div className="h-4 w-1/2 rounded bg-slate-200/80" />
                  <div className="h-10 w-full rounded-xl bg-slate-200/70 mt-auto" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminPageSkeleton() {
  return (
    <div className="min-h-screen admin-aurora-bg flex animate-pulse">
      <div className="hidden lg:flex w-[260px] admin-sidebar-glass border-r p-4 flex-col gap-3 shrink-0">
        <div className="h-12 w-full rounded-2xl bg-white/[0.08] mb-3" />
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-10 w-full rounded-2xl bg-white/[0.05]" />
        ))}
      </div>
      <div className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
        <div className="admin-glass rounded-3xl h-28 w-full" />
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="admin-glass rounded-2xl p-5 space-y-3">
              <div className="h-3 w-20 rounded bg-white/[0.08]" />
              <div className="h-8 w-14 rounded-lg bg-white/[0.12]" />
            </div>
          ))}
        </div>
        <div className="admin-glass rounded-3xl p-5 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-10 w-full rounded-xl bg-white/[0.05]" />
          ))}
        </div>
      </div>
    </div>
  );
}
