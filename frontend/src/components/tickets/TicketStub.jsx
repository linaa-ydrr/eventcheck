import { QRCodeSVG } from 'qrcode.react';
import { formatLongDate, formatTimeRange } from '../../lib/format';
import { CATEGORIES } from '../../lib/labels';
import EventPattern from '../events/EventPattern';

const NOTCH = 'absolute top-1/2 size-7 -translate-y-1/2 rounded-full bg-(--around)';

/** Billet avec sa découpe. « around » est la couleur du fond, visible dans les encoches. */
export default function TicketStub({ ticket, around = 'var(--color-paper)', children }) {
  const { event } = ticket;
  const isUsed = ticket.status === 'UTILISE';
  return (
    <article
      className="w-full max-w-sm overflow-hidden rounded-2xl bg-white text-ink"
      style={{ '--around': around }}
    >
      <EventPattern seed={event.id} type={event.event_type} className="h-20" />
      <div className="px-6 pt-5">
        <h2 className="text-2xl leading-tight">{event.title}</h2>
        <p className="mt-2">{formatLongDate(event.start_at)}</p>
        <p>{formatTimeRange(event.start_at, event.end_at)}</p>
        <p className="mt-1 text-muted">
          {event.venue}, {event.city}
        </p>
        <dl className="mt-4 flex gap-8">
          <div>
            <dt className="text-sm text-muted">Au nom de</dt>
            <dd className="font-semibold">{ticket.holder_name}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Catégorie</dt>
            <dd className="font-semibold">{CATEGORIES[ticket.category].label}</dd>
          </div>
        </dl>
      </div>
      <div className="relative py-5">
        <span className={`${NOTCH} -left-3.5`} />
        <span className={`${NOTCH} -right-3.5`} />
        <div className="mx-6 border-t-2 border-dashed border-line" />
      </div>
      <div className="flex flex-col items-center px-6 pb-6">
        <QRCodeSVG
          value={ticket.qr_token}
          size={224}
          marginSize={2}
          fgColor="#10204a"
          title="QR code du billet"
          className={`h-auto w-full max-w-56 ${isUsed ? 'opacity-20' : ''}`}
        />
        {children}
      </div>
    </article>
  );
}
