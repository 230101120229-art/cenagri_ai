import AgroMindLogo from '../../components/Brand/AgroMindLogo';

const corePillars = [
  {
    title: 'Live Market Intelligence',
    text: 'Farmers get mandi prices and trend signals in one place so daily selling decisions are faster and data-backed.',
  },
  {
    title: 'AI Advisory Workflows',
    text: 'From soil and weather inputs to actionable recommendations, the platform converts complex signals into practical steps.',
  },
  {
    title: 'End-to-End Operations',
    text: 'Storage, transport, buyers, alerts, and dashboards are connected so post-harvest coordination becomes simple.',
  },
];

const About = () => {
  const creatorPhoto = '/creator-abhinandan.jpg';

  return (
    <div className="space-y-10 pb-6">
      <section className="rounded-3xl bg-gradient-to-r from-slate-900 via-teal-900 to-emerald-900 px-6 py-14 text-white shadow-xl">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div>
            <p className="mb-3 inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-bold tracking-[0.08em] uppercase text-cyan-100">
              About CenAgri AI
            </p>
            <h1 className="text-4xl font-black leading-tight sm:text-5xl">
              Building practical AI tools for real farm decisions
            </h1>
            <p className="mt-4 max-w-2xl text-cyan-100">
              CenAgri AI is focused on helping farmers and agri-stakeholders act faster with connected insights across
              pricing, advisory, quality, storage, transport, and market operations.
            </p>
          </div>
          <div className="rounded-2xl border border-white/20 bg-white/10 p-6 backdrop-blur">
            <AgroMindLogo size={86} showWordmark={false} />
            <p className="mt-4 text-sm leading-relaxed text-cyan-100">
              We design for field reality first: low-friction flows, multilingual UX, and decision support that saves
              time in daily farm operations.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-1">
        <h2 className="text-2xl font-black text-slate-900">What We Focus On</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {corePillars.map((pillar) => (
            <article key={pillar.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-lg font-black text-slate-900">{pillar.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{pillar.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl rounded-2xl border border-cyan-200 bg-cyan-50 px-6 py-6">
        <h2 className="text-xl font-black text-slate-900">Contact</h2>
        <p className="mt-2 text-sm text-slate-700">
          For product support, partnerships, or onboarding help, reach us at{' '}
          <a className="font-semibold text-teal-700 hover:text-teal-800" href="mailto:support@cenagri.ai">
            support@cenagri.ai
          </a>
          .
        </p>
      </section>

      <section className="mx-auto max-w-6xl rounded-2xl border border-slate-200 bg-white px-6 py-6 shadow-sm">
        <h2 className="text-2xl font-black text-slate-900">About the Creator</h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-700">
          This platform is created by Abhinandan Sharma from Supaul, Bihar, with a focus on building practical digital
          tools for agriculture and rural users. The goal is to make technology useful for daily decisions at field
          level, not just attractive in demos.
        </p>

        <div className="mt-5 grid gap-6 lg:grid-cols-[180px_1fr] lg:items-start">
          <div className="mx-auto w-full max-w-[180px]">
            <img
              src={creatorPhoto}
              alt="Abhinandan Sharma"
              className="h-44 w-44 rounded-2xl border border-slate-200 object-cover shadow-sm"
              onError={(event) => {
                event.currentTarget.src = 'https://ui-avatars.com/api/?name=Abhinandan+Sharma&background=115e59&color=ffffff&size=256';
              }}
            />
            <p className="mt-2 text-center text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">Creator Profile</p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Role</p>
              <p className="mt-2 text-sm font-semibold text-slate-900">Abhinandan Sharma - Founder, Product Builder, Developer</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Location</p>
              <p className="mt-2 text-sm font-semibold text-slate-900">Supaul, Bihar, India</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Instagram</p>
              <p className="mt-2 text-sm font-semibold text-slate-900">
                <a
                  href="https://instagram.com/official_abhinandan_sharma"
                  target="_blank"
                  rel="noreferrer"
                  className="text-teal-700 hover:text-teal-800"
                >
                  @official_abhinandan_sharma
                </a>
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default About;