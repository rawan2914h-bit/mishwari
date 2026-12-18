// الشريط السفلي (Figma: Bottom Navigation) — يارا.
import { BellIcon, CalendarIcon, GearIcon, HomeIcon } from '../shared/Icons';

const TABS = [
  { id: 'home', label: 'الرئيسية', Icon: HomeIcon },
  { id: 'timetable', label: 'الجدول', Icon: CalendarIcon },
  { id: 'alerts', label: 'تنبيهاتي', Icon: BellIcon },
  { id: 'settings', label: 'الإعدادات', Icon: GearIcon },
];

export default function BottomNav({ active, onChange, badge }) {
  return (
    <nav className="rw-bottomnav" aria-label="التنقل الرئيسي">
      {TABS.map(({ id, label, Icon }) => (
        <button key={id} type="button" className={`rw-bottomnav__tab${active === id ? ' is-active' : ''}`}
          aria-current={active === id ? 'page' : undefined} onClick={() => onChange(id)}>
          <span className="rw-bottomnav__icon"><Icon />{id === 'alerts' && badge > 0 && <i className="rw-badge-dot" aria-label={`${badge} تنبيه مفعّل`} />}</span>
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}
