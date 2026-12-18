// مؤشر الازدحام بنفس شكل Figma: كبسولة ٨٠×٢٨ فيها ٣ أعمدة + نص.
// ما يعتمد على اللون وحده: عدد الأعمدة المعبأة + الكلمة + aria-label.
import { CROWDING } from '../shared/tripUtils';

export default function CrowdIndicator({ level }) {
  const info = CROWDING[level];

  if (!info) {
    return (
      <span className="rw-crowd rw-crowd--unknown" role="img" aria-label="درجة الازدحام غير معروفة">
        <span className="rw-crowd__bars" aria-hidden="true"><i /><i /><i /></span>
        <span className="rw-crowd__label">غير معروف</span>
      </span>
    );
  }

  return (
    <span className={`rw-crowd rw-crowd--${level}`} role="img" aria-label={`درجة الازدحام: ${info.label}`}>
      <span className="rw-crowd__bars" aria-hidden="true">
        {[1, 2, 3].map((i) => <i key={i} className={i <= info.level ? 'is-filled' : ''} />)}
      </span>
      <span className="rw-crowd__label">{info.label}</span>
    </span>
  );
}
