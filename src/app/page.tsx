import EntryForm from "@/components/EntryForm";

export default function Home() {
  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-6 overflow-hidden">
      {/* animated background accents */}
      <div className="pointer-events-none absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full blur-3xl opacity-20"
           style={{ background: "radial-gradient(circle at 30% 30%, rgba(99,102,241,0.6), transparent 60%)" }} />
      <div className="pointer-events-none absolute -bottom-40 -right-40 w-[600px] h-[600px] rounded-full blur-3xl opacity-20"
           style={{ background: "radial-gradient(circle at 70% 70%, rgba(245,158,11,0.5), transparent 60%)" }} />

      <div className="relative w-full max-w-4xl text-center space-y-8">
        <h1 className="text-3xl md:text-5xl font-semibold tracking-tight">Sunrise/Sunset Seat Finder</h1>
        <p className="text-neutral-400">Choose source, destination, and time to reveal golden seats.</p>
        <EntryForm />
      </div>
    </div>
  );
}
