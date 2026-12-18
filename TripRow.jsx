// صف الرحلة بنفس Figma (Trip ٧:٤٧): الوقت + "متوقع"، المسار والمجدول + الحالة، والازدحام.
import CrowdIndicator from './CrowdIndicator';
import { DelayText } from './TripStatus';
import { arrivalTime, formatTime, isTripAvailable } from '../shared/tripUtils';
import { ChevronStartIcon } from '../shared/Icons';

export default function TripRow({ trip, now = Date.now(), onSelect, selected, actionLabel, onAction, actionVariant = 'outline' }) {
  const available = isTripAvailable(trip, now);
  const body = (
    <>
      <span className="rw-trip__time">{formatTime(arrivalTime(trip))}</span>
      <span className="rw-trip__line">{trip.route} · المجدول {formatTime(trip.scheduled)}</span>
      <span className="rw-trip__pill">{available && trip.crowding ? <CrowdIndicator level={trip.crowding} /> : null}</span>
      <span className="rw-trip__label">{trip.expected ? 'متوقع' : 'مجدول'}</span>
      <span className="rw-trip__status"><DelayText trip={trip} /></span>
    </>
  );

  const cls = `rw-trip${available ? '' : ' is-unavailable'}${selected ? ' is-selected' : ''}`;

  if (onAction) {
    return (
      <div className={`${cls} rw-trip--with-action`}>
        <div className="rw-trip__grid">{body}</div>
        <button type="button" className={`rw-btn rw-btn--${actionVariant} rw-trip__action`} onClick={() => onAction(trip)}>
          {actionLabel}
        </button>
      </div>
    );
  }

  return (
    <button type="button" className={cls} onClick={() => onSelect?.(trip)} aria-pressed={selected}>
      <span className="rw-trip__grid">{body}</span>
      {available && <span className="rw-trip__chevron"><ChevronStartIcon /></span>}
    </button>
  );
}
