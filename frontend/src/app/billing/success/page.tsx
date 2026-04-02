import Link from "next/link";

export default function BillingSuccessPage() {
  return (
    <div className="max-w-md mx-auto px-4 py-16 text-center">
      <div className="text-6xl mb-6">🎉</div>
      <h1 className="text-3xl font-bold mb-4">Payment Successful!</h1>
      <p className="text-slate-400 mb-8">
        Your subscription is now active. Your credits will be available immediately.
      </p>
      <Link href="/dashboard" className="btn-primary inline-block">
        Go to Dashboard
      </Link>
    </div>
  );
}
