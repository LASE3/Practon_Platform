import { useEffect, useMemo, useState } from 'react';
import { dashboardText } from './dashboardData.js';
import { useNavigate } from 'react-router-dom';
import { useRouteSession } from '../auth/AuthProvider.jsx';
import './Dashboard.css';

function BrandMark() {
  return <svg width="40" height="40" viewBox="0 0 96 96" fill="none" role="img" aria-label="Practon.co">
    <defs>
      <linearGradient id="hdr-ring-grad" x1="12" y1="8" x2="84" y2="88" gradientUnits="userSpaceOnUse"><stop stopColor="#FA6428"/><stop offset=".5" stopColor="#FC592D"/><stop offset="1" stopColor="#FD3846"/></linearGradient>
      <linearGradient id="hdr-arrow-grad"><stop stopColor="#FA6428"/><stop offset="1" stopColor="#FD3846"/></linearGradient>
    </defs>
    <circle cx="48" cy="48" r="38" stroke="url(#hdr-ring-grad)" strokeWidth="7" fill="#fff"/><circle cx="48" cy="48" r="27" fill="#0F1632"/>
    <path d="M39 62V34h12.5c6 0 10 3.5 10 9s-4 9-10 9H45v10h-6Z" fill="#fff"/><path d="M45 40v6h6c2.8 0 4.5-1.2 4.5-3S53.8 40 51 40h-6Z" fill="#0F1632"/><path d="M52 43h13m0 0-5-4.5m5 4.5L60 47.5" stroke="url(#hdr-arrow-grad)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>;
}

export default function Dashboard() {
  const { user, signOut, apiFetch } = useRouteSession();
  const navigate = useNavigate();
  const [lang, setLang] = useState('en');
  const [selectedSystemId, setSelectedSystemId] = useState(1);
  const [systemFilter, setSystemFilter] = useState('1');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [systems, setSystems] = useState([]);
  const [allLabs, setAllLabs] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [notifications, setNotifications] = useState({ unreadCount: 0, items: [] });
  const [notifOpen, setNotifOpen] = useState(false);
  const [stats, setStats] = useState({ assignedLabs: 0, completedLabs: 0, pendingReviews: 0, totalPoints: 0 });
  const t = dashboardText[lang];
  const isArabic = lang === 'ar';

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isArabic ? 'rtl' : 'ltr';
    document.title = 'Practon Cyber Labs — Student Labs Dashboard';
  }, [lang, isArabic]);

  const loadStudentPortal = async () => {
    try {
      const [dashData, sysList, campList, notifData] = await Promise.all([
        apiFetch('/api/student/dashboard'),
        apiFetch('/api/student/systems'),
        apiFetch('/api/student/campaigns'),
        apiFetch('/api/notifications'),
      ]);

      setStats({
        assignedLabs: dashData.assignedLabs || 0,
        completedLabs: dashData.completedLabs || 0,
        pendingReviews: dashData.pendingReviews || 0,
        totalPoints: dashData.totalPoints || 0,
      });

      setCampaigns(Array.isArray(campList) ? campList : []);
      setNotifications({
        unreadCount: notifData?.unreadCount || 0,
        items: notifData?.items || [],
      });

      const formattedSystems = (Array.isArray(sysList) ? sysList : []).map(s => ({
        id: s.id,
        code: s.code,
        name: s.name,
        nameAr: s.name,
        category: s.code,
        categoryAr: s.code,
        labCount: s.assignedLabsCount || 0,
        completedCount: s.completedLabsCount || 0,
      }));
      setSystems(formattedSystems);

      const labsPerSystem = await Promise.all(
        formattedSystems.map(s =>
          apiFetch(`/api/student/systems/${s.id}/labs`).then(labs =>
            (Array.isArray(labs) ? labs : []).map(l => ({
              id: l.labId,
              number: l.labCode,
              systemId: s.id,
              title: l.version?.title || l.labCode,
              difficulty: l.version?.difficulty || 'Beginner',
              points: l.version?.points || 0,
              status:
                l.assignmentStatus === 'Completed'
                  ? 'Completed'
                  : l.assignmentStatus === 'InProgress'
                  ? 'In Progress'
                  : 'Available',
            }))
          )
        )
      );
      const flattened = labsPerSystem.flat();
      setAllLabs(flattened);
      if (flattened.length > 0) {
        setSelectedSystemId(flattened[0].systemId);
        setSystemFilter(String(flattened[0].systemId));
      }
    } catch (error) {
      console.error('Could not load student dashboard:', error);
    }
  };

  useEffect(() => {
    loadStudentPortal();
  }, [apiFetch]);

  const markAllRead = async () => {
    try {
      await apiFetch('/api/notifications/read-all', { method: 'POST' });
      setNotifications(prev => ({
        unreadCount: 0,
        items: prev.items.map(i => ({ ...i, isRead: true })),
      }));
    } catch (error) {
      console.error(error);
    }
  };

  const filteredLabs = useMemo(() => allLabs.filter(lab => {
    if (systemFilter !== 'all' && String(lab.systemId) !== systemFilter) return false;
    if (difficultyFilter !== 'all' && lab.difficulty !== difficultyFilter) return false;
    if (statusFilter !== 'all' && lab.status !== statusFilter) return false;
    const normalizedQuery = query.trim().toLowerCase();
    if (normalizedQuery && !lab.title.toLowerCase().includes(normalizedQuery) && !String(lab.number).toLowerCase().includes(normalizedQuery)) return false;
    return true;
  }), [allLabs, systemFilter, difficultyFilter, statusFilter, query]);

  const chooseSystem = id => {
    setSelectedSystemId(id);
    setSystemFilter(String(id));
    document.getElementById('labs-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const selectedSystem = systems.find(system => system.id === Number(systemFilter));
  const solvedCount = stats.completedLabs;
  const totalAssigned = Math.max(stats.assignedLabs, 1);
  const displayName = user?.fullName || user?.name || 'Student';
  const initials = displayName.split(' ').map(part => part[0]).slice(0, 2).join('').toUpperCase() || 'ST';

  const labsHeading = systemFilter === 'all'
    ? t.allTrainingLabs
    : `System ${selectedSystem?.id || ''} — ${isArabic ? selectedSystem?.nameAr : selectedSystem?.name || ''}`;
  const labsSubheading = `${filteredLabs.length} ${t.labsWord}`;

  const statusText = status => ({ Completed: t.completed, 'In Progress': t.inProgress, Available: t.available, Locked: t.locked })[status] || status;
  const statusStyle = status => ({
    Completed: 'bg-success-green text-white border-success-green',
    'In Progress': 'bg-progress-orange/15 text-deep-navy border-progress-orange/40',
    Available: 'bg-deep-navy text-white border-deep-navy',
    Locked: 'bg-off-white text-dark-gray border-mid-gray',
  })[status] || 'bg-off-white text-dark-gray border-mid-gray';

  return <div className="min-h-screen flex flex-col bg-off-white text-deep-navy">
    <div className="h-1.5 w-full practon-gradient-bar shrink-0" aria-hidden="true" />
    <header className="bg-navy text-white border-b border-navy-medium relative">
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm"><div dir="ltr" className="shrink-0"><BrandMark /></div><div className="flex flex-col"><span className="font-headline text-title-md text-white">{t.brandTitle}</span><span className="font-label text-label-sm text-light-gray">{t.brandSub}</span></div></div>
        <div className="flex items-center gap-gutter-sm sm:gap-gutter-md">
          {/* Notification Bell */}
          <div className="relative">
            <button type="button" onClick={() => setNotifOpen(o => !o)} aria-label="Notifications" className="relative inline-flex items-center justify-center p-2 rounded bg-navy-medium hover:bg-deep-navy text-white border border-ui-gray/40">
              <span className="material-symbols-outlined text-title-md">notifications</span>
              {notifications.unreadCount > 0 && (
                <span className="absolute -top-1 -end-1 px-1.5 py-0.2 rounded-full bg-brand-orange text-deep-navy font-mono text-xs font-bold">
                  {notifications.unreadCount}
                </span>
              )}
            </button>
            {notifOpen && (
              <div className="absolute end-0 mt-2 w-80 bg-white text-deep-navy border border-light-gray rounded-lg shadow-xl z-50 p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between border-b border-light-gray pb-2">
                  <span className="font-headline text-title-sm">Notifications</span>
                  {notifications.unreadCount > 0 && (
                    <button type="button" onClick={markAllRead} className="text-xs underline text-brand-orange font-label">Mark all read</button>
                  )}
                </div>
                <div className="max-h-64 overflow-y-auto divide-y divide-light-gray">
                  {notifications.items.length === 0 ? (
                    <p className="py-4 text-center text-body-sm text-dark-gray">No notifications yet.</p>
                  ) : (
                    notifications.items.map(item => (
                      <div key={item.id} onClick={() => { setNotifOpen(false); if (item.targetPath) navigate(item.targetPath); }} className={`py-2 px-1 cursor-pointer hover:bg-off-white ${!item.isRead ? 'bg-brand-orange/5' : ''}`}>
                        <div className="font-title text-title-sm">{item.title}</div>
                        <div className="font-body text-xs text-dark-gray">{item.message}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-gutter-sm px-gutter-sm py-1.5 rounded-full bg-navy-medium border border-deep-navy"><span className="w-7 h-7 rounded-full bg-deep-navy text-white font-label text-label-sm flex items-center justify-center">{initials}</span><span className="hidden sm:inline font-body text-body-sm text-white">{displayName}</span><span className="hidden md:inline font-mono text-mono-sm text-brand-orange">{stats.totalPoints} {t.ptsWord}</span></div>
          <button type="button" onClick={() => setLang(lang === 'en' ? 'ar' : 'en')} aria-label="Switch language" className="inline-flex items-center gap-gutter-xs px-3 py-2 rounded bg-navy-medium hover:bg-deep-navy text-white border border-ui-gray/40 font-label text-label-lg transition-colors"><span className="material-symbols-outlined text-title-md">translate</span>{t.toggleLangLabel}</button>
          <button type="button" onClick={async () => { await signOut(); navigate('/login', { replace: true }); }} className="inline-flex items-center gap-gutter-xs px-3 py-2 rounded bg-deep-navy hover:bg-navy-medium text-white border border-ui-gray/40 font-label text-label-lg"><span className="material-symbols-outlined text-title-md">logout</span><span className="hidden sm:inline">{t.logoutBtn}</span></button>
        </div>
      </div>
    </header>

    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md sm:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
      <section className="practon-hero-gradient rounded-lg p-gutter-lg sm:p-gutter-xl text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-gutter-lg">
        <div className="flex flex-col gap-gutter-sm max-w-2xl"><span className="inline-flex w-fit items-center gap-gutter-xs px-3 py-1 rounded-full bg-deep-navy text-white font-label text-label-sm uppercase tracking-wider">{t.heroEyebrow}</span><h1 className="font-display text-display-md-mobile sm:text-display-md text-white">{isArabic ? `مرحباً بعودتك، ${displayName}` : `Welcome back, ${displayName.split(' ')[0]}`}</h1><p className="font-headline text-headline-md font-bold text-white">{t.heroSubtitle}</p></div>
        <div className="bg-deep-navy rounded-md p-gutter-md sm:p-gutter-lg flex items-center gap-gutter-md shrink-0"><div className="relative w-24 h-24 flex items-center justify-center"><svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96" aria-hidden="true"><defs><linearGradient id="ring-progress-grad"><stop stopColor="#FA6428"/><stop offset=".5" stopColor="#FC592D"/><stop offset="1" stopColor="#FD3846"/></linearGradient></defs><circle cx="48" cy="48" r="38" stroke="#152344" strokeWidth="8" fill="none"/><circle cx="48" cy="48" r="38" stroke="url(#ring-progress-grad)" strokeWidth="8" strokeLinecap="round" fill="none" strokeDasharray="238.76" strokeDashoffset={238.76 * (1 - solvedCount / totalAssigned)}/></svg><div className="absolute inset-0 flex flex-col items-center justify-center"><span className="font-headline text-headline-md text-white tabular-nums">{Math.round((solvedCount / totalAssigned) * 100)}%</span></div></div><div className="flex flex-col gap-gutter-xs"><span className="font-label text-label-sm text-light-gray uppercase">{t.ringLabel}</span><span className="font-headline text-headline-lg text-white tabular-nums">{solvedCount} / {stats.assignedLabs}</span><span className="font-body text-body-sm text-light-gray">Assigned Labs</span></div></div>
      </section>

      <section aria-label="Training summary" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        <SummaryCard title={t.cardCompleted} icon="check_circle" iconClass="text-success-green" number={String(solvedCount)} note={`of ${stats.assignedLabs}`}/>
        <SummaryCard title={t.cardInProgress} icon="pending" iconClass="text-progress-orange" number={String(stats.pendingReviews)} note="Pending Review"/>
        <SummaryCard dark title="Total Points" icon="military_tech" iconClass="text-brand-orange" number={String(stats.totalPoints)} note={t.ptsWord}/>
        <SummaryCard dark title="Assigned Campaigns" icon="flag" iconClass="text-success-light" number={String(campaigns.length)} note="Tracks"/>
      </section>

      {campaigns.length > 0 && (
        <section className="bg-white border border-light-gray rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
          <div>
            <h2 className="font-headline text-headline-lg text-deep-navy">Assigned Campaigns</h2>
            <p className="font-body text-body-sm text-dark-gray">Structured multi-stage Red Team / Blue Team operational tracks.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            {campaigns.map(c => (
              <article key={c.id} className="border border-light-gray rounded-lg p-gutter-md bg-off-white flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded bg-deep-navy text-white font-mono text-mono-sm">{c.campaignCode}</span>
                  <span className="font-label text-label-sm text-brand-orange font-bold">{c.campaignTrack}</span>
                </div>
                <h3 className="font-headline text-title-md">{c.title}</h3>
                {c.description && <p className="font-body text-body-sm text-dark-gray">{c.description}</p>}
                <div className="text-xs text-dark-gray font-mono">{c.tasks?.length || 0} tasks • Status: {c.status}</div>
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm"><div><h2 className="font-headline text-headline-lg text-deep-navy">{t.systemsHeading}</h2><p className="font-body text-body-sm text-dark-gray">{t.systemsSub}</p></div><span className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded-full bg-white border border-light-gray font-label text-label-sm text-deep-navy"><span className="material-symbols-outlined text-body-md text-brand-orange">lock_open</span>{t.sequentialText}</span></div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-md items-stretch">{systems.map(system => { const pct = system.labCount ? Math.round((system.completedCount / system.labCount) * 100) : 0; const selected = selectedSystemId === system.id; return <article key={system.id} className={`bg-white rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md border transition-colors ${selected ? 'border-brand-orange ring-2 ring-brand-orange/20' : 'border-light-gray'}`}><div className="flex flex-col gap-gutter-sm"><div className="flex items-center justify-between gap-gutter-sm"><span className="px-2.5 py-1 rounded-full bg-off-white border border-light-gray font-label text-label-sm">System {system.id}</span><span className="font-label text-label-sm text-dark-gray">{isArabic ? system.categoryAr : system.category}</span></div><h3 className="font-headline text-headline-md">{isArabic ? system.nameAr : system.name}</h3><div className="flex items-center justify-between font-body text-body-sm text-dark-gray"><span>{system.labCount} {t.labsWord}</span><span>{system.completedCount}/{system.labCount} ({pct}%)</span></div><div className="w-full h-2 rounded-full bg-light-gray overflow-hidden"><div className="h-full bg-progress-orange rounded-full" style={{ width: `${pct}%` }}/></div></div><div className="grid grid-cols-2 gap-gutter-sm"><button type="button" onClick={() => chooseSystem(system.id)} className="practon-btn-primary rounded px-3 py-2.5 font-label text-headline-md font-bold">{t.startNow}</button><button type="button" onClick={() => chooseSystem(system.id)} className="bg-off-white hover:bg-light-gray border border-light-gray rounded px-3 py-2.5 font-label text-label-lg">{t.viewCourse}</button></div></article>; })}</div>
      </section>

      <section id="labs-section" className="bg-white border border-light-gray rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-col gap-gutter-md border-b border-light-gray pb-gutter-md"><div><h2 className="font-headline text-headline-lg">{labsHeading}</h2><p className="font-body text-body-sm text-dark-gray">{labsSubheading}</p></div><div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-sm"><input type="search" aria-label={t.search} placeholder={t.search} value={query} onChange={event => setQuery(event.target.value)} className="rounded border border-light-gray bg-off-white px-3 py-2 font-body text-body-sm"/><select aria-label={t.allSystems} value={systemFilter} onChange={event => { setSystemFilter(event.target.value); if (event.target.value !== 'all') setSelectedSystemId(Number(event.target.value)); }} className="rounded border border-light-gray bg-off-white px-3 py-2 font-body text-body-sm"><option value="all">{t.allSystems}</option>{systems.map(system => <option key={system.id} value={system.id}>System {system.id}: {isArabic ? system.nameAr : system.name}</option>)}</select><select aria-label={t.allDifficulties} value={difficultyFilter} onChange={event => setDifficultyFilter(event.target.value)} className="rounded border border-light-gray bg-off-white px-3 py-2 font-body text-body-sm"><option value="all">{t.allDifficulties}</option><option>Beginner</option><option>Easy</option><option>Medium</option><option>Hard</option></select><select aria-label={t.allStatuses} value={statusFilter} onChange={event => setStatusFilter(event.target.value)} className="rounded border border-light-gray bg-off-white px-3 py-2 font-body text-body-sm"><option value="all">{t.allStatuses}</option><option value="Completed">{t.completed}</option><option value="In Progress">{t.inProgress}</option><option value="Available">{t.available}</option><option value="Locked">{t.locked}</option></select></div></div>
        <div className="flex flex-col divide-y divide-light-gray">{filteredLabs.length ? filteredLabs.map(lab => <div key={lab.id} className="py-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"><div className="flex items-start sm:items-center gap-gutter-md"><span className="px-2.5 py-1 rounded bg-off-white border border-light-gray font-mono text-mono-sm shrink-0">{lab.number}</span><div className="flex flex-col gap-gutter-xs"><span className={`font-title text-title-md ${lab.status === 'Locked' ? 'text-dark-gray' : 'text-deep-navy'}`}>{lab.title}</span><div className="flex flex-wrap items-center gap-gutter-sm"><span className="px-2 py-0.5 rounded-full bg-off-white border border-light-gray font-label text-label-sm text-dark-gray">{lab.difficulty}</span><span className="font-mono text-mono-sm text-dark-gray">{lab.points} {t.ptsWord}</span><span className={`px-2.5 py-0.5 rounded-full border font-label text-label-sm ${statusStyle(lab.status)}`}>{statusText(lab.status)}</span></div></div></div>{lab.status === 'Locked' ? <button type="button" disabled className="inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded bg-off-white text-dark-gray border border-mid-gray font-label text-label-lg cursor-not-allowed"><span className="material-symbols-outlined">lock</span>{t.lockedBtn}</button> : <button type="button" onClick={() => navigate(`/student/labs/${lab.id}`)} className="practon-btn-primary inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2 rounded font-label text-headline-md font-bold">{t.launchBtn}<span className="material-symbols-outlined">arrow_forward</span></button>}</div>) : <p className="py-gutter-lg text-center font-body text-body-md text-dark-gray">{t.noLabs}</p>}</div>
      </section>
    </main>
  </div>;
}
function SummaryCard({ title, icon, iconClass, number, note, dark = false }) {
  return <article className={`${dark ? 'bg-deep-navy border-navy-medium text-white' : 'bg-white border-light-gray'} border rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md`}><div className="flex items-center justify-between gap-gutter-sm"><span className={`font-label text-label-lg ${dark ? 'text-light-gray' : 'text-dark-gray'}`}>{title}</span><span className={`material-symbols-outlined ${iconClass} text-headline-md`} aria-hidden="true">{icon}</span></div><div className="flex items-center justify-between gap-gutter-sm"><span className={`font-display text-display-md-mobile sm:text-display-md ${dark ? 'text-white' : 'text-deep-navy'} tabular-nums`}>{number}</span><span className={`font-body text-body-sm ${dark ? 'text-light-gray' : 'text-dark-gray'}`}>{note}</span></div></article>;
}