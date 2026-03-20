import { redirect } from 'next/navigation';
import { currentUser } from '@clerk/nextjs/server';
import { Sidebar } from '@/components/layout/Sidebar';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await currentUser();

  if (!user) {
    redirect('/sign-in');
  }

  return (
    <div className="flex h-screen bg-[#0d0d0d]">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-[#111] border-b border-gray-800 flex items-center px-8">
          <div className="flex-1">
            <p className="text-sm text-gray-400">Dashboard</p>
            <h2 className="text-lg font-semibold text-white mt-0.5">
              Welcome back
            </h2>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-auto">
          <div className="p-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
