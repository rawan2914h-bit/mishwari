// بطاقة "الازدحام" في تفاصيل الرحلة (Figma: 03 Trip Details › Crowding Card).
import CrowdIndicator from './CrowdIndicator';
import { CROWDING } from '../shared/tripUtils';

export default function CrowdingCard({ trip, onShowLessCrowded }) {
  const info = CROWDING[trip.crowding];
  return (
    <section className="rw-card rw-crowdcard" aria-labelledby="rw-crowd-title">
      <div className="rw-crowdcard__head">
        <h2 id="rw-crowd-title">الازدحام</h2>
        <CrowdIndicator level={trip.crowding} />
      </div>
      <p className="rw-crowdcard__text">{info ? info.sentence : 'ما فيه بيانات ازدحام مباشرة لهذي الرحلة'}</p>
      {info && info.level > 1 && (
        <button type="button" className="rw-link rw-link--chevron" onClick={onShowLessCrowded}>
          عرض رحلات أقل ازدحاماً <span className="rw-chevron" aria-hidden="true" />
        </button>
      )}
    </section>
  );
}
