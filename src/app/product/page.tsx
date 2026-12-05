import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowRight,
  CalendarCheck2,
  Check,
  CircleDollarSign,
  ClipboardList,
  Layers3,
  Ruler,
  Scissors,
  ShieldCheck,
  Users,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Designer Studio | Run your studio with clarity",
  description:
    "Manage customers, custom outfit orders, design, production, delivery, and payments in one connected studio workflow.",
};

const workflowSteps = [
  {
    number: "01",
    title: "Capture the customer and order",
    description:
      "Keep customer details, appointments, order dates, and every outfit together from the start.",
    icon: ClipboardList,
  },
  {
    number: "02",
    title: "Design with the details in reach",
    description:
      "Record measurements, notes, references, and approvals alongside the outfit they belong to.",
    icon: Ruler,
  },
  {
    number: "03",
    title: "Move work through production",
    description:
      "Assign production work, track dependencies, and see each outfit’s current stage.",
    icon: Scissors,
  },
  {
    number: "04",
    title: "Finish, deliver, and track payments",
    description:
      "Coordinate trials, alterations, quality checks, delivery, invoices, and payments.",
    icon: CalendarCheck2,
  },
];

const improvements = [
  {
    title: "Know what needs attention",
    description:
      "Role-based dashboards and deadline alerts help teams focus on assigned work and upcoming dates.",
    icon: ShieldCheck,
  },
  {
    title: "Keep the whole team aligned",
    description:
      "Designers, production masters, reception, and managers work from the same outfit status and history.",
    icon: Users,
  },
  {
    title: "Find customer details faster",
    description:
      "Measurements, order history, references, and payment records stay connected instead of scattered.",
    icon: Layers3,
  },
  {
    title: "See the business more clearly",
    description:
      "Track collected payments, pending balances, expenses, and studio activity from one place.",
    icon: CircleDollarSign,
  },
];

const stages = ["Design", "Production", "Finishing", "Delivery"];

export default function ProductPage() {
  return (
    <main className="min-h-screen bg-[#faf8f6] text-slate-950">
      <header className="border-b border-slate-200/70 bg-white/80">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link href="/product" className="flex items-center gap-2.5" aria-label="Designer Studio home">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-700 text-white">
              <Scissors className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-sm font-bold tracking-tight sm:text-base">Designer Studio</span>
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-7 text-sm text-slate-600 md:flex">
            <a href="#how-it-works" className="transition-colors hover:text-violet-700">How it works</a>
            <a href="#benefits" className="transition-colors hover:text-violet-700">What improves</a>
            <a href="#features" className="transition-colors hover:text-violet-700">Features</a>
          </nav>

          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-full bg-violet-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-violet-800"
          >
            Studio sign in
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <section className="relative isolate overflow-hidden">
        <div className="absolute -right-32 -top-20 -z-10 h-96 w-96 rounded-full bg-violet-200/50 blur-3xl" />
        <div className="absolute -bottom-40 left-0 -z-10 h-96 w-96 rounded-full bg-rose-100/70 blur-3xl" />

        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-28">
          <div>
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white/80 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-violet-800">
              <span className="h-2 w-2 rounded-full bg-violet-600" />
              Made for custom outfit studios
            </p>
            <h1 className="max-w-2xl text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Every outfit has a journey.
              <span className="mt-2 block text-violet-700">Keep the whole studio in step.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">
              Bring customer details, design work, production updates, fittings, delivery, and payments into one clear workflow.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 rounded-full bg-violet-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-800"
              >
                See how it works
                <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="/api/product/brochure"
                className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:border-violet-300 hover:text-violet-800"
              >
                Download brochure
              </a>
            </div>
            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-emerald-600" />Role-based workspaces</span>
              <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-emerald-600" />Outfit-by-outfit tracking</span>
              <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-emerald-600" />Customer portal</span>
            </div>
          </div>

          <div className="mx-auto w-full max-w-xl">
            <div className="rounded-[2rem] border border-white bg-white p-5 shadow-[0_30px_90px_-40px_rgba(67,42,110,0.35)] sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-700">One connected workflow</p>
                  <h2 className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">From first details to final delivery</h2>
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">Illustrative</span>
              </div>

              <div className="mt-7 rounded-2xl bg-slate-50 p-4 sm:p-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">Customer order</p>
                    <p className="mt-1 text-xs text-slate-500">Each outfit tracked independently</p>
                  </div>
                  <span className="rounded-full bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-800">3 outfits</span>
                </div>
                <div className="mt-6 grid grid-cols-4 gap-2">
                  {stages.map((stage, index) => (
                    <div key={stage} className="relative">
                      <div className={`mx-auto flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold ${index < 2 ? "bg-violet-700 text-white" : "bg-white text-slate-400 ring-1 ring-slate-200"}`}>
                        {index < 2 ? <Check className="h-4 w-4" aria-hidden="true" /> : `0${index + 1}`}
                      </div>
                      {index < stages.length - 1 && (
                        <div className={`absolute left-[calc(50%+1.25rem)] right-[calc(-50%+1.25rem)] top-[1.1rem] h-0.5 ${index === 0 ? "bg-violet-500" : "bg-slate-200"}`} />
                      )}
                      <p className="mt-2 text-center text-[10px] font-medium text-slate-600 sm:text-xs">{stage}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-slate-100 p-4">
                  <p className="text-xs text-slate-500">Team visibility</p>
                  <p className="mt-1 text-sm font-semibold">Clear next steps</p>
                </div>
                <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-4">
                  <p className="text-xs text-amber-800">Schedule awareness</p>
                  <p className="mt-1 text-sm font-semibold text-amber-950">Dates in one view</p>
                </div>
              </div>
            </div>
            <p className="mt-4 text-center text-xs text-slate-500">A simple view of the studio workflow—not live customer data.</p>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-8 bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-700">How it works</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">One outfit at a time. One shared process.</h2>
            <p className="mt-4 leading-7 text-slate-600">
              Keep work moving through clear stages, while the details stay attached to the customer and outfit.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {workflowSteps.map((step) => {
              const Icon = step.icon;
              return (
                <article key={step.number} className="rounded-3xl border border-slate-200 bg-[#fdfcfb] p-5 sm:p-6">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold tracking-widest text-violet-700">{step.number}</span>
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-100 text-violet-800">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                  </div>
                  <h3 className="mt-6 text-lg font-semibold leading-snug">{step.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-slate-600">{step.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section id="benefits" className="scroll-mt-8 py-16 sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-700">What improves</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Less chasing. More clarity.</h2>
            <p className="mt-4 leading-7 text-slate-600">
              Replace scattered notes and separate follow-ups with a shared view of customers, outfits, work stages, and dates.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {improvements.map((item) => {
              const Icon = item.icon;
              return (
                <article key={item.title} className="rounded-3xl border border-slate-200 bg-white p-5">
                  <Icon className="h-5 w-5 text-violet-700" aria-hidden="true" />
                  <h3 className="mt-4 font-semibold">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{item.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section id="features" className="scroll-mt-8 bg-slate-950 py-16 text-white sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-300">Built around studio work</p>
            <h2 className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">The practical details, all connected.</h2>
            <div className="mt-7 grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {[
                "Customer profiles and order history",
                "Measurements and reusable templates",
                "Design references and customer uploads",
                "Production dependencies and status history",
                "Trials, delivery dates, and deadline alerts",
                "Payments, invoices, and business summaries",
                "Employee attendance, salaries, and advances",
                "Secure customer portal links",
              ].map((feature) => (
                <p key={feature} className="flex items-start gap-2 text-sm text-slate-300">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                  {feature}
                </p>
              ))}
            </div>
          </div>
          <Link
            href="/login"
            className="inline-flex w-fit items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-violet-100"
          >
            Go to studio sign in
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white px-5 py-6 text-center text-xs text-slate-500">
        Designer Studio · A connected workflow for custom outfit teams
      </footer>
    </main>
  );
}
