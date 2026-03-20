'use client';

import { SignUp } from '@clerk/nextjs';

export default function SignUpPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#0a0a0a]">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-white">Gigzs Forge</h1>
      </div>
      <SignUp />
    </div>
  );
}
