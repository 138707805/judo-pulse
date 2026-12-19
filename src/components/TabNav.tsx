import type { TabId } from '../types';
import { CalendarIcon, ChatIcon, RulesIcon, ShareIcon } from './Icons';

interface TabNavProps {
  active: TabId;
  onChange: (tab: TabId) => void;
}

export const TABS: { id: TabId; label: string }[] = [
  { id: 'schedule', label: '대회 일정' },
  { id: 'rules', label: '규칙 변경' },
  { id: 'ask', label: '질문하기' },
  { id: 'gift', label: '공유·설치' },
];

function TabIcon({ id }: { id: TabId }) {
  if (id === 'schedule') return <CalendarIcon size={22} />;
  if (id === 'rules') return <RulesIcon size={22} />;
  if (id === 'ask') return <ChatIcon size={22} />;
  return <ShareIcon size={22} />;
}

export function TabNav({ active, onChange }: TabNavProps) {
  return (
    <nav className="tabbar" aria-label="화면 전환">
      <div className="tabbar-inner">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`tab-btn${active === t.id ? ' is-active' : ''}`}
            aria-current={active === t.id ? 'page' : undefined}
            onClick={() => onChange(t.id)}
          >
            <TabIcon id={t.id} />
            <span>{t.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
