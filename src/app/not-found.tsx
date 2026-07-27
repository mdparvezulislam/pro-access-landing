export const dynamic = 'force-dynamic';
export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-[#020617] text-white">
      <h1 className="text-4xl font-bold mb-2">404</h1>
      <h2 className="text-xl font-semibold mb-4">Page Not Found</h2>
      <p className="text-sm opacity-80 mb-6 max-w-md">
        The page you are looking for does not exist or has been moved.
      </p>
      <a
        href="/"
        className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-black font-bold rounded-xl transition-all"
      >
        Back to Home
      </a>
    </div>
  );
}
