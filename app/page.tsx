import { currentUser } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';

export default async function Home() {
  const user = await currentUser();

  if (user) {
    redirect('/dashboard');
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#0a0a0a]">
      <div className="text-center space-y-8">
        <h1 className="text-5xl font-bold text-white">Gigzs Forge</h1>
        <p className="text-xl text-gray-400 max-w-md mx-auto">
          Fine-tune LLMs with zero ML knowledge. Upload your data, deploy your model.
        </p>
        <div className="flex gap-4 justify-center pt-4">
          <Link
            href="/sign-in"
            className="px-8 py-3 bg-white text-black font-semibold rounded-lg hover:bg-gray-200 transition"
          >
            Sign In
          </Link>
          <Link
            href="/sign-up"
            className="px-8 py-3 border border-gray-600 text-white font-semibold rounded-lg hover:border-gray-400 transition"
          >
            Sign Up
          </Link>
        </div>
      </div>
    </div>
  );
}
