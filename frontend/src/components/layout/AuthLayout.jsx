import EventPattern from '../events/EventPattern';

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="grid lg:min-h-[70vh] lg:grid-cols-2">
      <div className="mx-auto w-full max-w-md px-4 py-10 sm:py-16">
        <h1 className="text-4xl">{title}</h1>
        <p className="mt-2 text-muted">{subtitle}</p>
        <div className="mt-8">{children}</div>
      </div>
      <EventPattern seed={12} type="CONFERENCE" className="hidden h-full lg:block" />
    </div>
  );
}
