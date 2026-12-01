import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRouteSession } from '../auth/AuthProvider.jsx';
import { systems as baseSystems } from './dashboardData.js';
import './AdminPanel.css';

const systemMeta = [
  ['SQL, NoSQL, LDAP & SSTI','ghcr.io/practon/sys1-injection:2.4','Running'],
  ['JWT, OAuth & Session flaws','ghcr.io/practon/sys2-auth:1.9','Running'],
  ['Reflected, Stored & DOM XSS','ghcr.io/practon/sys3-xss:3.1','Running'],
  ['Privilege & object access','ghcr.io/practon/sys4-idor:1.4','Stopped'],
  ['Internal network pivoting','ghcr.io/practon/sys5-ssrf:2.0','Running'],
  ['REST & GraphQL abuse','ghcr.io/practon/sys6-api:1.7','Running'],
  ['Padding oracle & weak RNG','ghcr.io/practon/sys7-crypto:1.2','Stopped'],
  ['Arbitrary write & LFI','ghcr.io/practon/sys8-files:2.1','Running'],
  ['Java & PHP gadget chains','ghcr.io/practon/sys9-rce:1.5','Disabled'],
  ['SUID, capabilities & kernel','ghcr.io/practon/sys10-linux:3.0','Running'],
  ['Kerberoasting & BloodHound','ghcr.io/practon/sys11-ad:2.8','Running'],
];
const seededSystems = baseSystems.map(system => ({
  ...system,
  desc:systemMeta[system.id - 1][0],
  image:systemMeta[system.id - 1][1],
  status:systemMeta[system.id - 1][2],
}));
const initialLabs = seededSystems.flatMap(system => system.labs.map((_, index) => {
  const number = system.labs[index].number;
  const difficulty = ['Easy','Medium','Hard'][index % 3];
  return {
    number,
    title:`${system.name.split(' ')[0]} Lab #${index + 1}`,
    systemId:system.id,
    systemName:`System ${system.id}`,
    category:system.desc.split(',')[0],
    difficulty,
    points:difficulty === 'Easy' ? 10 : difficulty === 'Medium' ? 20 : 30,
    status:system.status === 'Disabled' ? 'Draft' : 'Published',
    enabled:system.status !== 'Disabled',
  };
}));
const navItems = [
  ['overview','dashboard','Overview'], ['systems','dns','Systems'], ['labs','science','Labs'],
];

export default function AdminPanel() {
  const { user, signOut, apiFetch } = useRouteSession();
  const navigate = useNavigate();
  const [section, setSection] = useState('overview');
  const [systems, setSystems] = useState(seededSystems);
  const [labs, setLabs] = useState(initialLabs);
  const [language, setLanguage] = useState('en');
  const [studentPreview, setStudentPreview] = useState(false);
  const [toast, setToast] = useState(null);
  const [query, setQuery] = useState('');
  const [systemFilter, setSystemFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [enabledFilter, setEnabledFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState([]);
  const [drawerLab, setDrawerLab] = useState(null);
  const [deleteSystem, setDeleteSystem] = useState(null);
  const [form, setForm] = useState({ title:'', difficulty:'Easy', points:10, enabled:true });
  const [isNewLab, setIsNewLab] = useState(false);
  const [overview, setOverview] = useState({ students:0, activeStudents:0, completionRate:0, solvedToday:0, systems:0, labs:0 });
  const pageSize = 10;
  const rtl = language === 'ar';

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    document.title = 'Practon Cyber Labs — Admin Panel';
  }, [language, rtl]);

  useEffect(() => {
    let active = true;
    Promise.all([apiFetch('/api/admin/overview'), apiFetch('/api/admin/systems'), apiFetch('/api/admin/labs')])
      .then(([overviewData, systemData, labData]) => {
        if (!active) return;
        setOverview(overviewData);
        setSystems(systemData.systems.map(system => ({ ...system, desc:system.desc || system.category, image:system.image || '—' })));
        setLabs(labData.labs.map(lab => ({ ...lab, systemName:lab.systemName || `System ${lab.systemId}`, enabled:lab.enabled !== false, status:lab.enabled === false ? 'Draft' : 'Published' })));
      })
      .catch(error => notify(error.message));
    return () => { active = false; };
  }, [apiFetch]);

  const notify = message => {
    setToast(message);
    window.setTimeout(() => setToast(null), 2800);
  };

  const filteredLabs = useMemo(() => labs.filter(lab => {
    const q = query.trim().toLowerCase();
    if (systemFilter !== 'all' && String(lab.systemId) !== systemFilter) return false;
    if (difficultyFilter !== 'all' && lab.difficulty !== difficultyFilter) return false;
    if (enabledFilter === 'enabled' && !lab.enabled) return false;
    if (enabledFilter === 'disabled' && lab.enabled) return false;
    if (q && !lab.title.toLowerCase().includes(q) && !`lab ${lab.number}`.includes(q)) return false;
    return true;
  }), [labs, query, systemFilter, difficultyFilter, enabledFilter]);
  const totalPages = Math.max(1, Math.ceil(filteredLabs.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visibleLabs = filteredLabs.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const changeSystemStatus = async (id, action) => {
    try {
      const status = action === 'stop' ? 'Stopped' : action === 'reset' ? 'Stopped' : 'Running';
      const result = await apiFetch(`/api/admin/systems/${id}`, { method:'PATCH', body:JSON.stringify({ status }) });
      setSystems(current => current.map(system => system.id === id ? { ...system, ...result.system } : system));
      notify(`System ${id} ${action} command saved.`);
    } catch (error) { notify(error.message); }
  };
  const openEdit = lab => {
    setIsNewLab(false);
    setDrawerLab(lab.number);
    setForm({ title:lab.title, difficulty:lab.difficulty, points:lab.points, enabled:lab.enabled });
  };
  const openNewLab = () => {
    setIsNewLab(true);
    setDrawerLab(null);
    setForm({ title:'', difficulty:'Easy', points:10, enabled:true });
  };
  const saveLab = async event => {
    event.preventDefault();
    try {
      const payload = { title:form.title, difficulty:form.difficulty, points:Number(form.points)||10, enabled:form.enabled };
      if (isNewLab) {
        const result = await apiFetch('/api/admin/labs', { method:'POST', body:JSON.stringify(payload) });
        setLabs(current => [...current, { ...result.lab, systemName:result.lab.systemName || `System ${result.lab.systemId}` }]);
        notify(`Lab ${result.lab.number} added to the JSON database.`);
      } else {
        const result = await apiFetch(`/api/admin/labs/${drawerLab}`, { method:'PUT', body:JSON.stringify(payload) });
        setLabs(current => current.map(lab => lab.number === drawerLab ? { ...lab, ...result.lab } : lab));
        notify(`Lab ${drawerLab} saved to the JSON database.`);
      }
      setDrawerLab(null);
    } catch (error) { notify(error.message); }
  };
  const toggleSelected = (number, checked) => setSelected(current => checked ? [...new Set([...current, number])] : current.filter(item => item !== number));
  const bulkSetEnabled = async enabled => {
    if (!selected.length) { notify('Select at least one lab first.'); return; }
    try {
      const result = await apiFetch('/api/admin/labs/bulk', { method:'PATCH', body:JSON.stringify({ ids:selected, enabled }) });
      setLabs(current => current.map(lab => selected.includes(lab.number) ? { ...lab, enabled, status:enabled?'Published':'Draft' } : lab));
      setSelected([]);
      notify(`${result.updated} selected labs ${enabled ? 'enabled' : 'disabled'} in the JSON database.`);
    } catch (error) { notify(error.message); }
  };
  const exportCsv = () => {
    const header = 'number,title,system,difficulty,points,status,enabled';
    const rows = labs.map(lab => [lab.number,`"${lab.title.replaceAll('"','""')}"`,lab.systemId,lab.difficulty,lab.points,lab.status,lab.enabled].join(','));
    const url = URL.createObjectURL(new Blob([[header,...rows].join('\n')], { type:'text/csv' }));
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'practon-labs.csv'; anchor.click(); URL.revokeObjectURL(url);
    notify('Exported labs to CSV.');
  };
  const importCsv = async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const rows = (await file.text()).split(/\r?\n/).filter(Boolean);
      if (rows.length < 2) throw new Error('The CSV has no lab rows.');
      const headers = rows.shift().split(',').map(value=>value.trim().toLowerCase());
      const column = name => headers.indexOf(name);
      let imported = 0;
      for (const row of rows) {
        const cols = row.match(/("(?:[^"]|"")*"|[^,]*)(,|$)/g)?.filter(Boolean).map(value=>value.replace(/,$/,'').replace(/^"|"$/g,'').replaceAll('""','"')) || [];
        const title = cols[column('title')];
        if (!title) continue;
        const existingNumber = Number(cols[column('number')]);
        const existing = labs.find(lab=>lab.number===existingNumber);
        const systemId = Number(cols[column('system')]) || 1;
        const payload = { title, systemId, difficulty:cols[column('difficulty')] || 'Easy', points:Number(cols[column('points')]) || 100, enabled:(cols[column('enabled')]||'true').toLowerCase()!=='false' };
        if (existing) await apiFetch(`/api/admin/labs/${existing.number}`, { method:'PUT', body:JSON.stringify(payload) });
        else await apiFetch('/api/admin/labs', { method:'POST', body:JSON.stringify(payload) });
        imported++;
      }
      const result = await apiFetch('/api/admin/labs');
      setLabs(result.labs.map(lab=>({...lab,systemName:lab.systemName||`System ${lab.systemId}`,status:lab.enabled===false?'Draft':'Published'})));
      notify(`${imported} lab rows imported from ${file.name}.`);
    } catch (error) { notify(`CSV import failed: ${error.message}`); }
    event.target.value = '';
  };
  const doDeleteSystem = async () => {
    if (!deleteSystem) return;
    try {
      await apiFetch(`/api/admin/systems/${deleteSystem.id}`, { method:'DELETE' });
      setSystems(current => current.filter(system => system.id !== deleteSystem.id));
      setLabs(current => current.filter(lab=>lab.systemId!==deleteSystem.id));
      notify(`System ${deleteSystem.id} and its labs were deleted.`);
      setDeleteSystem(null);
    } catch (error) { notify(error.message); }
  };
  const addSystem = async () => {
    const name = window.prompt('Name for the new training system:', `Training System ${systems.length + 1}`);
    if (!name?.trim()) return;
    try {
      const result = await apiFetch('/api/admin/systems', { method:'POST', body:JSON.stringify({ name:name.trim() }) });
      setSystems(current=>[...current,{...result.system,desc:result.system.desc||result.system.category,image:result.system.image||'—'}]);
      notify(`${name.trim()} added to the JSON database.`);
    } catch (error) { notify(error.message); }
  };
  const selectAllVisible = checked => setSelected(current => checked ? [...new Set([...current, ...visibleLabs.map(lab => lab.number)])] : current.filter(number => !visibleLabs.some(lab => lab.number === number)));

  return <div className="min-h-screen flex flex-col bg-off-white text-deep-navy"><div className="h-1.5 w-full practon-gradient-bar shrink-0" />
    <div className="flex-1 flex flex-col lg:flex-row">
      <aside className="w-full lg:w-64 bg-navy text-white flex flex-col justify-between shrink-0 border-b lg:border-b-0 lg:border-e border-navy-medium"><div className="p-gutter-lg flex flex-col gap-gutter-lg"><div className="flex items-center gap-gutter-sm"><AdminMark /><div className="flex flex-col"><span className="font-headline text-title-md">Cyber Labs Admin</span><span className="font-label text-label-sm text-light-gray">Admin Role Verified</span></div></div><nav aria-label="Admin sections" className="flex flex-row lg:flex-col gap-gutter-xs overflow-x-auto">{navItems.map(([id, icon, label]) => <button key={id} type="button" onClick={() => setSection(id)} className={`flex items-center gap-gutter-sm px-3 py-2.5 rounded font-label text-label-lg whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${section === id ? 'bg-brand-orange text-deep-navy font-bold' : 'text-white hover:bg-navy-medium'}`}><span className="material-symbols-outlined text-title-md" aria-hidden="true">{icon}</span>{label}</button>)}{[['group','Students'],['fact_check','Submissions'],['settings','Settings']].map(([icon,label]) => <button key={label} type="button" onClick={()=>navigate(`/admin/operations?tab=${label.toLowerCase()}`)} className="flex items-center justify-between gap-gutter-sm px-3 py-2.5 rounded text-white bg-deep-navy/40 hover:bg-navy-medium font-label text-label-lg whitespace-nowrap"><span className="flex items-center gap-gutter-sm"><span className="material-symbols-outlined text-title-md" aria-hidden="true">{icon}</span>{label}</span><span className="font-label text-label-sm">Open</span></button>)}</nav></div><div className="hidden lg:flex p-gutter-lg border-t border-navy-medium items-center gap-gutter-xs font-label text-label-sm text-light-gray"><span className="material-symbols-outlined text-brand-orange text-title-md">shield_person</span>RBAC: ROLE_ADMIN</div></aside>

      <div className="flex-1 flex flex-col min-w-0"><header className="bg-white border-b border-light-gray px-gutter-md sm:px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md"><div className="flex items-center gap-gutter-sm"><span className="w-8 h-8 rounded-full bg-deep-navy text-white font-label text-label-sm flex items-center justify-center">{(user?.name||'Admin').split(' ').map(part=>part[0]).slice(0,2).join('')}</span><div className="flex flex-col"><span className="font-label text-label-lg">{user?.name || 'Administrator'}</span><span className="font-body text-body-sm text-dark-gray">Platform Administrator</span></div></div><div className="flex flex-wrap items-center gap-gutter-sm"><label className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded bg-off-white border border-light-gray cursor-pointer"><input type="checkbox" checked={studentPreview} onChange={event => setStudentPreview(event.target.checked)} className="rounded border-mid-gray text-brand-orange focus:ring-brand-orange"/><span className="font-label text-label-sm">Preview student view</span></label><button type="button" onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')} className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded bg-off-white hover:bg-light-gray border border-light-gray font-label text-label-lg"><span className="material-symbols-outlined text-title-md">translate</span>{rtl ? 'English' : 'العربية'}</button><button type="button" onClick={async()=>{await signOut();navigate('/login',{replace:true});}} className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded bg-off-white hover:bg-light-gray border border-light-gray font-label text-label-lg"><span className="material-symbols-outlined text-title-md">logout</span>Logout</button></div></header>
        {studentPreview && <div className="bg-deep-navy text-white px-gutter-lg py-2.5 flex items-center justify-between gap-gutter-md"><span className="font-body text-body-sm">Student preview banner is active. Sign in with the student demo account to open the student dashboard.</span><button type="button" onClick={()=>{setStudentPreview(false);navigate('/admin/operations?tab=students');}} className="underline font-label text-label-sm text-brand-orange">Open Student Accounts</button></div>}

        <main className="flex-1 p-gutter-md sm:p-gutter-lg max-w-7xl w-full mx-auto flex flex-col gap-gutter-lg">
          {section === 'overview' && <section className="flex flex-col gap-gutter-lg"><div className="practon-gradient-bar rounded-lg p-gutter-lg text-white flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"><div><h1 className="font-headline text-headline-lg">Platform Overview</h1><p className="font-headline text-headline-md font-bold">11 vulnerable systems • 135 active labs</p></div><span className="px-3 py-1.5 rounded-full bg-deep-navy font-mono text-mono-sm">Fall Semester 2026</span></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md"><Kpi title="Total Students" value={overview.students}/><Kpi title="Active Students" value={overview.activeStudents}/><Kpi title="Completion Rate" value={`${overview.completionRate}%`} dark/><Kpi title="Labs Solved Today" value={overview.solvedToday} dark/></div>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg"><article className="lg:col-span-6 bg-white border border-light-gray rounded-lg p-gutter-lg flex flex-col gap-gutter-md"><div className="flex items-center justify-between"><h2 className="font-headline text-headline-md">Labs solved per day</h2><span className="font-label text-label-sm text-dark-gray">Last 7 days</span></div><div className="w-full overflow-x-auto"><svg viewBox="0 0 460 200" className="w-full h-48" role="img" aria-label="Labs solved per day line chart"><line x1="40" y1="30" x2="440" y2="30" stroke="#E8EAEC"/><line x1="40" y1="75" x2="440" y2="75" stroke="#E8EAEC"/><line x1="40" y1="120" x2="440" y2="120" stroke="#E8EAEC"/><line x1="40" y1="165" x2="440" y2="165" stroke="#CACACD"/><text x="10" y="34" fontSize="11" fill="#5F5F61">120</text><text x="16" y="79" fontSize="11" fill="#5F5F61">80</text><text x="16" y="124" fontSize="11" fill="#5F5F61">40</text><text x="22" y="169" fontSize="11" fill="#5F5F61">0</text><polyline fill="none" stroke="#FA6428" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" points="55,110 118,92 181,102 244,64 307,78 370,52 433,66"/>{[[55,110],[118,92],[181,102],[244,64],[307,78],[370,52],[433,66]].map(([x,y])=><circle key={x} cx={x} cy={y} r="4" fill="#FA6428"/>)}{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((day,i)=><text key={day} x={45+i*63} y="185" fontSize="11" fill="#5F5F61">{day}</text>)}</svg></div></article>
              <article className="lg:col-span-6 bg-white border border-light-gray rounded-lg p-gutter-lg flex flex-col gap-gutter-md"><h2 className="font-headline text-headline-md">Hardest labs (lowest solve rate)</h2><div className="overflow-x-auto"><table className="w-full text-start border-collapse"><thead><tr className="border-b border-light-gray font-label text-label-sm text-dark-gray"><th className="py-2 text-start">Lab</th><th className="py-2 text-start">System</th><th className="py-2 text-end">Solve Rate</th></tr></thead><tbody className="divide-y divide-light-gray font-body text-body-sm">{[['Lab 129: Kerberoasting Ticket Crack','System 11','11.4%'],['Lab 118: Kernel Dirty Pipe Escalation','System 10','14.8%'],['Lab 104: Java Gadget Chain RCE','System 9','18.2%'],['Lab 82: Padding Oracle Attack','System 7','22.5%'],['Lab 66: GraphQL Batching Auth Bypass','System 6','26.9%']].map(row=><tr key={row[0]}>{row.map((cell,i)=><td key={cell} className={`py-2.5 ${i===1?'text-dark-gray':''} ${i===2?'text-end font-mono tabular-nums':''}`}>{cell}</td>)}</tr>)}</tbody></table></div></article></div>
          </section>}

          {section === 'systems' && <section className="flex flex-col gap-gutter-md"><div className="flex flex-wrap items-center justify-between gap-gutter-md"><div><h1 className="font-headline text-headline-lg">Training Systems ({systems.length})</h1><p className="font-body text-body-sm text-dark-gray">Manage container status, launch URLs, and lab counts across all systems.</p></div><button type="button" onClick={addSystem} className="practon-btn-primary px-gutter-md py-2.5 rounded font-label text-headline-md font-bold">+ Add System</button></div><div className="bg-white border border-light-gray rounded-lg overflow-x-auto"><table className="w-full text-start border-collapse min-w-[920px]"><thead><tr className="border-b border-light-gray bg-off-white font-label text-label-sm text-dark-gray">{['System','Container Image / URL','Labs','Status','Container Controls','Actions'].map((h,i)=><th key={h} className={`p-3 ${i===5?'text-end':'text-start'}`}>{h}</th>)}</tr></thead><tbody className="divide-y divide-light-gray font-body text-body-sm">{systems.map(system=><tr key={system.id}><td className="p-3"><div className="font-title text-title-md">System {system.id}: {system.name}</div><div className="text-body-sm text-dark-gray">{system.desc}</div></td><td className="p-3 font-mono text-mono-sm text-dark-gray">{system.image}</td><td className="p-3 font-mono text-mono-sm">{system.labCount}</td><td className="p-3"><span className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${system.status==='Running'?'bg-success-green text-white':system.status==='Stopped'?'bg-off-white text-deep-navy border border-mid-gray':'bg-light-gray text-dark-gray'}`}>{system.status}</span></td><td className="p-3"><div className="flex items-center gap-1">{['start','stop','reset'].map(action=><button key={action} type="button" onClick={()=>changeSystemStatus(system.id,action)} className="px-2 py-1 rounded bg-off-white hover:bg-light-gray border border-light-gray font-label text-label-sm capitalize">{action}</button>)}</div></td><td className="p-3 text-end"><button type="button" onClick={()=>setDeleteSystem(system)} className="px-2.5 py-1 rounded bg-error-coral text-white font-label text-label-sm">Delete</button></td></tr>)}</tbody></table></div></section>}

          {section === 'labs' && <section className="flex flex-col gap-gutter-md"><div className="flex flex-wrap items-center justify-between gap-gutter-md"><div><h1 className="font-headline text-headline-lg">Vulnerability Labs ({labs.length})</h1><p className="font-body text-body-sm text-dark-gray">Search, filter, bulk toggle, import/export CSV, and edit lab settings.</p></div><div className="flex flex-wrap items-center gap-gutter-sm"><button type="button" onClick={()=>bulkSetEnabled(true)} className="utility-button">Bulk Enable</button><button type="button" onClick={()=>bulkSetEnabled(false)} className="utility-button">Bulk Disable</button><label className="utility-button cursor-pointer">CSV Import<input type="file" accept=".csv,text/csv" onChange={importCsv} className="hidden"/></label><button type="button" onClick={exportCsv} className="utility-button">CSV Export</button><button type="button" onClick={openNewLab} className="practon-btn-primary px-gutter-md py-2 rounded font-label text-headline-md font-bold">+ Add Lab</button></div></div>
            <div className="bg-white border border-light-gray rounded-lg p-gutter-md grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-sm"><input type="search" value={query} onChange={event=>{setQuery(event.target.value);setPage(1);}} placeholder="Search 135 labs..." aria-label="Search labs" className="rounded border border-light-gray bg-off-white px-3 py-2 font-body text-body-sm focus:border-brand-orange focus:outline-none"/><select value={systemFilter} onChange={event=>{setSystemFilter(event.target.value);setPage(1);}} aria-label="Filter by system" className="rounded border border-light-gray bg-off-white px-3 py-2 font-body text-body-sm"><option value="all">All Systems (1–11)</option>{systems.map(system=><option key={system.id} value={system.id}>System {system.id}: {system.name}</option>)}</select><select value={difficultyFilter} onChange={event=>{setDifficultyFilter(event.target.value);setPage(1);}} aria-label="Filter by difficulty" className="rounded border border-light-gray bg-off-white px-3 py-2 font-body text-body-sm"><option value="all">All Difficulties</option><option>Easy</option><option>Medium</option><option>Hard</option></select><select value={enabledFilter} onChange={event=>{setEnabledFilter(event.target.value);setPage(1);}} aria-label="Filter by enabled state" className="rounded border border-light-gray bg-off-white px-3 py-2 font-body text-body-sm"><option value="all">All States</option><option value="enabled">Enabled Only</option><option value="disabled">Disabled Only</option></select></div>
            <div className="bg-white border border-light-gray rounded-lg overflow-x-auto"><table className="w-full text-start border-collapse min-w-[1120px]"><thead><tr className="border-b border-light-gray bg-off-white font-label text-label-sm text-dark-gray"><th className="p-3 w-8"><input type="checkbox" aria-label="Select all visible labs" checked={visibleLabs.length>0&&visibleLabs.every(lab=>selected.includes(lab.number))} onChange={event=>selectAllVisible(event.target.checked)} className="rounded border-mid-gray text-brand-orange"/></th>{['#','Title','System','Category','Difficulty','Points','Status','Enabled','Actions'].map((label,index)=><th key={label} className={`p-3 ${index===8?'text-end':'text-start'}`}>{label}</th>)}</tr></thead><tbody className="divide-y divide-light-gray font-body text-body-sm">{visibleLabs.length===0?<tr><td colSpan="10" className="p-gutter-lg text-center text-dark-gray">No labs match the selected filters.</td></tr>:visibleLabs.map(lab=><tr key={lab.number}><td className="p-3"><input type="checkbox" checked={selected.includes(lab.number)} onChange={event=>toggleSelected(lab.number,event.target.checked)} className="lab-row-check rounded border-mid-gray text-brand-orange" aria-label={`Select lab ${lab.number}`}/></td><td className="p-3 font-mono text-mono-sm">{lab.number}</td><td className="p-3 font-title text-title-md">{lab.title}</td><td className="p-3 text-dark-gray">{lab.systemName}</td><td className="p-3 text-dark-gray">{lab.category}</td><td className="p-3"><span className="px-2 py-0.5 rounded-full bg-off-white border border-light-gray font-label text-label-sm">{lab.difficulty}</span></td><td className="p-3 font-mono text-mono-sm">{lab.points}</td><td className="p-3">{lab.status}</td><td className="p-3"><span className={`px-2 py-0.5 rounded-full font-label text-label-sm ${lab.enabled?'bg-success-green text-white':'bg-light-gray text-dark-gray'}`}>{lab.enabled?'Yes':'No'}</span></td><td className="p-3 text-end"><button type="button" onClick={()=>openEdit(lab)} className="utility-button">Edit</button></td></tr>)}</tbody></table></div>
            <div className="flex items-center justify-between gap-gutter-md"><span className="font-body text-body-sm text-dark-gray tabular-nums">Page {currentPage} of {totalPages} ({filteredLabs.length} labs)</span><div className="flex items-center gap-gutter-sm"><button type="button" disabled={currentPage<=1} onClick={()=>setPage(value=>Math.max(1,value-1))} className="utility-button disabled:opacity-50">Previous</button><button type="button" disabled={currentPage>=totalPages} onClick={()=>setPage(value=>Math.min(totalPages,value+1))} className="utility-button disabled:opacity-50">Next</button></div></div>
          </section>}
        </main>
      </div>
    </div>

    {toast && <div role="status" aria-live="polite" className="fixed bottom-6 end-6 z-50 flex items-center gap-gutter-sm rounded-md px-gutter-md py-3 shadow-lg border bg-deep-navy text-white border-navy-medium"><span className="material-symbols-outlined text-title-md">check_circle</span><span className="font-body text-body-sm">{toast}</span></div>}
    {(drawerLab !== null || isNewLab) && <div role="dialog" aria-modal="true" aria-labelledby="drawer-title" className="fixed inset-0 z-50 flex justify-end bg-deep-navy/60"><div className="bg-white w-full max-w-lg h-full overflow-y-auto p-gutter-xl flex flex-col gap-gutter-md border-s border-light-gray"><div className="flex items-center justify-between border-b border-light-gray pb-gutter-md"><h2 id="drawer-title" className="font-headline text-headline-md">{isNewLab?'Add New Lab':`Edit Lab ${drawerLab}`}</h2><button type="button" onClick={()=>setDrawerLab(null)} aria-label="Close drawer" className="p-1.5 rounded hover:bg-off-white"><span className="material-symbols-outlined">close</span></button></div><form onSubmit={saveLab} className="flex flex-col gap-gutter-md"><label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-sm">Title</span><input autoFocus required value={form.title} onChange={event=>setForm(current=>({...current,title:event.target.value}))} className="rounded border border-light-gray px-3 py-2 font-body text-body-sm"/></label><div className="grid grid-cols-2 gap-gutter-sm"><label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-sm">Difficulty</span><select value={form.difficulty} onChange={event=>setForm(current=>({...current,difficulty:event.target.value}))} className="rounded border border-light-gray px-3 py-2"><option>Easy</option><option>Medium</option><option>Hard</option></select></label><label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-sm">Points</span><input type="number" min="10" step="10" value={form.points} onChange={event=>setForm(current=>({...current,points:event.target.value}))} className="rounded border border-light-gray px-3 py-2 font-mono text-mono-sm"/></label></div><label className="inline-flex items-center gap-gutter-xs"><input type="checkbox" checked={form.enabled} onChange={event=>setForm(current=>({...current,enabled:event.target.checked}))} className="rounded border-mid-gray text-brand-orange"/><span className="font-label text-label-sm">Enabled for students</span></label><div className="flex justify-end gap-gutter-sm pt-gutter-md border-t border-light-gray"><button type="button" onClick={()=>setDrawerLab(null)} className="px-4 py-2 rounded bg-off-white border border-light-gray font-label text-label-lg">Cancel</button><button type="submit" className="practon-btn-primary px-4 py-2 rounded font-label text-headline-md font-bold">Save Lab</button></div></form></div></div>}
    {deleteSystem && <div role="dialog" aria-modal="true" aria-labelledby="confirm-title" className="fixed inset-0 z-50 flex items-center justify-center bg-deep-navy/60 p-gutter-md"><div className="bg-white border border-light-gray rounded-lg max-w-md w-full p-gutter-xl flex flex-col gap-gutter-md"><h3 id="confirm-title" className="font-headline text-headline-md">Delete System {deleteSystem.id}?</h3><p className="font-body text-body-md text-dark-gray">This will remove the training system and unassign its labs.</p><div className="flex justify-end gap-gutter-sm"><button type="button" onClick={()=>setDeleteSystem(null)} className="px-4 py-2 rounded bg-off-white border border-light-gray font-label text-label-lg">Cancel</button><button type="button" onClick={doDeleteSystem} className="px-4 py-2 rounded bg-error-coral text-white font-label text-headline-md font-bold">Delete</button></div></div></div>}
  </div>;
}

function Kpi({ title, value, dark = false }) {
  return <article className={`${dark?'bg-deep-navy border-navy-medium text-white':'bg-white border-light-gray text-deep-navy'} border rounded-lg p-gutter-lg flex flex-col gap-gutter-sm`}><span className={`font-label text-label-lg ${dark?'text-light-gray':'text-dark-gray'}`}>{title}</span><span className="font-display text-display-md-mobile sm:text-display-md tabular-nums">{value}</span></article>;
}

function AdminMark() {
  return <div dir="ltr" className="shrink-0"><svg width="44" height="44" viewBox="0 0 96 96" fill="none" role="img" aria-label="Practon.co"><defs><linearGradient id="adm-ring-grad" x1="12" y1="8" x2="84" y2="88" gradientUnits="userSpaceOnUse"><stop stopColor="#FA6428"/><stop offset=".5" stopColor="#FC592D"/><stop offset="1" stopColor="#FD3846"/></linearGradient><linearGradient id="adm-arrow-grad"><stop stopColor="#FA6428"/><stop offset="1" stopColor="#FD3846"/></linearGradient></defs><circle cx="48" cy="48" r="38" stroke="url(#adm-ring-grad)" strokeWidth="7" fill="#fff"/><circle cx="48" cy="48" r="27" fill="#0F1632"/><path d="M39 62V34h12.5c6 0 10 3.5 10 9s-4 9-10 9H45v10h-6Z" fill="#fff"/><path d="M45 40v6h6c2.8 0 4.5-1.2 4.5-3S53.8 40 51 40h-6Z" fill="#0F1632"/><path d="M52 43h13m0 0-5-4.5m5 4.5L60 47.5" stroke="url(#adm-arrow-grad)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/></svg></div>;
}

