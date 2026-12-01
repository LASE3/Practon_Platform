import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useRouteSession } from '../auth/AuthProvider.jsx';
import './AdminOperations.css';

const groups = ['CS-401 (Group A)', 'CS-402 (Group B)', 'SEC-310 (Group C)'];
const firstNames = ['Tariq', 'Layla', 'Omar', 'Noor', 'Zaid', 'Salma', 'Yousef', 'Hana', 'Kareem', 'Dina'];
const lastNames = ['Al-Mansoor', 'Haddad', 'Khalil', 'Nassar', 'Darwish', 'Qasim', 'Farah', 'Saleh'];
const initialStudents = Array.from({ length: 40 }, (_, index) => {
  const first = firstNames[index % firstNames.length];
  const last = lastNames[index % lastNames.length];
  return {
    id: index + 1,
    name: `${first} ${last}`,
    email: `${first.toLowerCase()}.${last.toLowerCase().replace('-', '')}${index + 1}@practon.edu`,
    group: groups[index % groups.length],
    solved: Math.max(2, Math.min(135, (index * 7 + 14) % 135)),
    lastActive: index % 4 === 0 ? '12m ago' : index % 4 === 1 ? '2h ago' : 'Yesterday',
    status: index === 5 || index === 19 ? 'Locked' : 'Active',
  };
});
const initialRequests = [
  { id: 1, name: 'Layla Haddad', email: 'layla.haddad2@practon.edu', time: '8m ago' },
  { id: 2, name: 'Omar Khalil', email: 'omar.khalil3@practon.edu', time: '25m ago' },
];
const initialSubmissions = Array.from({ length: 240 }, (_, index) => {
  const student = initialStudents[index % initialStudents.length];
  return {
    id: index + 1,
    student: student.name,
    lab: `Lab ${((index * 3) % 135) + 1}`,
    system: `System ${(index % 11) + 1}`,
    time: index < 40 ? 'Today, 09:14' : index < 120 ? '2 days ago' : '12 days ago',
    dateBucket: index < 40 ? 'today' : index < 120 ? '7d' : 'old',
    attempt: (index % 4) + 1,
    result: index % 3 !== 0 ? 'Correct' : 'Wrong',
  };
});
const tabs = [
  { id: 'students', icon: 'group', label: 'Students (40)' },
  { id: 'submissions', icon: 'fact_check', label: 'Submissions' },
  { id: 'settings', icon: 'settings', label: 'Settings' },
];
const fieldClass = 'rounded border border-light-gray bg-off-white px-3 py-2 font-body text-body-sm text-deep-navy focus:border-brand-orange focus:outline-none';
const buttonClass = 'px-3 py-1.5 rounded bg-off-white hover:bg-light-gray text-deep-navy border border-light-gray font-label text-label-sm';

export default function AdminOperations() {
  const { user, signOut, apiFetch } = useRouteSession();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [section, setSection] = useState(() => ['students', 'submissions', 'settings'].includes(searchParams.get('tab')) ? searchParams.get('tab') : 'students');
  const [students, setStudents] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ name: "", email: "", group: groups[0], password: "Welcome#2026" });
  const [requests, setRequests] = useState([]);
  const [language, setLanguage] = useState('en');
  const [studentQuery, setStudentQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const [studentStatusFilter, setStudentStatusFilter] = useState('all');
  const [studentPage, setStudentPage] = useState(1);
  const [studentSearch, setStudentSearch] = useState('');
  const [drawerStudent, setDrawerStudent] = useState(null);
  const [confirmStudent, setConfirmStudent] = useState(null);
  const [submissionQuery, setSubmissionQuery] = useState('');
  const [submissionSystem, setSubmissionSystem] = useState('all');
  const [submissionResult, setSubmissionResult] = useState('all');
  const [submissionDate, setSubmissionDate] = useState('all');
  const [submissionPage, setSubmissionPage] = useState(1);
  const [settings, setSettings] = useState({ sequential: true, attempts: 5, timeout: 30, badge: 'One badge per completed system', certificate: 'Certificate per completed system', defaultLanguage: 'en' });
  const [toast, setToast] = useState('');
  const rtl = language === 'ar';
  const pageSize = 10;

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    document.title = 'Practon Cyber Labs — Admin Operations';
  }, [language, rtl]);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch('/api/admin/students'),
      apiFetch('/api/admin/reset-requests'),
      apiFetch('/api/admin/submissions?page=1&pageSize=1000'),
      apiFetch('/api/admin/settings'),
    ]).then(([studentData, requestData, submissionData, settingsData]) => {
      if (!active) return;
      setStudents(studentData.students || []);
      setRequests(requestData.requests || []);
      setSubmissions(submissionData.submissions || []);
      const saved = settingsData.settings || {};
      setSettings({ sequential: saved.sequentialUnlock ?? true, attempts: saved.attemptLimit ?? 5, timeout: saved.sessionTimeout ?? 30, badge: saved.badgeRule || 'One badge per completed system', certificate: saved.certificateRule || 'Certificate per completed system', defaultLanguage: saved.defaultLanguage || 'en' });
    }).catch(error => notify(error.message));
    return () => { active = false; };
  }, [apiFetch]);

  const notify = message => {
    setToast(message);
    window.setTimeout(() => setToast(''), 2800);
  };
  const filteredStudents = useMemo(() => students.filter(student => {
    const search = studentSearch.trim().toLowerCase();
    if (groupFilter !== 'all' && student.group !== groupFilter) return false;
    if (studentStatusFilter !== 'all' && student.status !== studentStatusFilter) return false;
    if (search && !student.name.toLowerCase().includes(search) && !student.email.toLowerCase().includes(search)) return false;
    return true;
  }), [students, studentSearch, groupFilter, studentStatusFilter]);
  const studentsPages = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
  const currentStudentPage = Math.min(studentPage, studentsPages);
  const visibleStudents = filteredStudents.slice((currentStudentPage - 1) * pageSize, currentStudentPage * pageSize);

  const filteredSubmissions = useMemo(() => submissions.filter(submission => {
    const search = submissionQuery.trim().toLowerCase();
    if (submissionSystem !== 'all' && submission.system !== submissionSystem) return false;
    if (submissionResult !== 'all' && submission.result !== submissionResult) return false;
    if (submissionDate === 'today' && submission.dateBucket !== 'today') return false;
    if (submissionDate === '7d' && submission.dateBucket === 'old') return false;
    if (search && !submission.student.toLowerCase().includes(search) && !submission.lab.toLowerCase().includes(search)) return false;
    return true;
  }), [submissions, submissionQuery, submissionSystem, submissionResult, submissionDate]);
  const submissionsPages = Math.max(1, Math.ceil(filteredSubmissions.length / 12));
  const currentSubmissionPage = Math.min(submissionPage, submissionsPages);
  const visibleSubmissions = filteredSubmissions.slice((currentSubmissionPage - 1) * 12, currentSubmissionPage * 12);

  const toggleLock = async student => {
    try {
      const result = await apiFetch(`/api/admin/students/${student.id}/status`, { method: 'PATCH' });
      setStudents(current => current.map(item => item.id === student.id ? result.student : item));
      notify(`${student.name} is now ${result.student.status}.`);
    } catch (error) { notify(error.message); }
  };
  const exportSubmissions = async () => {
    try {
      const response = await fetch('/api/admin/submissions.csv', { credentials: 'same-origin' });
      if (!response.ok) throw new Error('Could not export submissions.');
      const blob = await response.blob(); const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'practon-submissions.csv'; anchor.click(); URL.revokeObjectURL(url);
      notify('Exported submissions to CSV.');
    } catch (error) { notify(error.message); }
  };
  const importStudents = async event => {
    const file = event.target.files?.[0]; if (!file) return;
    try {
      const lines = (await file.text()).split(/\r?\n/).filter(Boolean);
      const parse = line => line.split(',').map(value => value.trim().replace(/^"|"$/g, ''));
      const header = parse(lines.shift() || '').map(value => value.toLowerCase());
      const rows = lines.map(line => { const values = parse(line); return Object.fromEntries(header.map((key, index) => [key, values[index] || ''])); });
      const result = await apiFetch('/api/admin/students/import', { method: 'POST', body: JSON.stringify({ students: rows }) });
      setStudents(current => [...result.created.map(row => row.student), ...current]);
      notify(`Imported ${result.created.length} students; skipped ${result.skipped.length}.`);
    } catch (error) { notify(error.message); }
    event.target.value = '';
  };
  const createStudent = async event => {
    event.preventDefault();
    try {
      const result = await apiFetch('/api/admin/students', { method: 'POST', body: JSON.stringify(createForm) });
      setStudents(current => [result.student, ...current]); setCreateOpen(false);
      setCreateForm({ name: '', email: '', group: groups[0], password: 'Welcome#2026' });
      notify(`Account created for ${result.student.email}. Temporary password: ${result.temporaryPassword}`);
    } catch (error) { notify(error.message); }
  };
  const issueReset = async request => {
    try {
      await apiFetch(`/api/admin/reset-requests/${request.id}/issue`, { method: 'POST' });
      setRequests(current => current.filter(item => item.id !== request.id));
      notify(`Password reset issued for ${request.email}.`);
    } catch (error) { notify(error.message); }
  };
  const saveSettings = async event => {
    event.preventDefault();
    try {
      const result = await apiFetch('/api/admin/settings', { method: 'PUT', body: JSON.stringify({ sequentialUnlock: settings.sequential, attemptLimit: Number(settings.attempts), sessionTimeout: Number(settings.timeout), badgeRule: settings.badge, certificateRule: settings.certificate, defaultLanguage: settings.defaultLanguage }) });
      setLanguage(result.settings.defaultLanguage || language);
      notify('Platform settings saved.');
    } catch (error) { notify(error.message); }
  };
  const removeStudent = async () => {
    if (!confirmStudent) return;
    try {
      await apiFetch(`/api/admin/students/${confirmStudent.id}`, { method: 'DELETE' });
      setStudents(current => current.filter(student => student.id !== confirmStudent.id));
      notify('Student account deleted.'); setConfirmStudent(null);
    } catch (error) { notify(error.message); }
  };

  const openStudent = student => setDrawerStudent(student);
  const studentMeta = student => `${student.email} • ${student.group} • ${student.solved} / 135 labs`;
  const progressForSystem = (solved, system) => Math.min(100, Math.max(0, Math.round(((solved - (system - 1) * 12) / (system <= 8 ? 12 : 13)) * 100)));

  return <div className="min-h-screen flex flex-col bg-off-white text-deep-navy"><div className="h-1.5 w-full practon-gradient-bar shrink-0" /><div className="flex-1 flex flex-col lg:flex-row">
    <aside className="w-full lg:w-64 bg-navy text-white flex flex-col justify-between shrink-0 border-b lg:border-b-0 lg:border-e border-navy-medium"><div className="p-gutter-lg flex flex-col gap-gutter-lg"><div className="flex items-center gap-gutter-sm"><OpsMark /><div className="flex flex-col"><span className="font-headline text-title-md">Cyber Labs Admin</span><span className="font-label text-label-sm text-light-gray">Admin Role Verified</span></div></div><nav aria-label="Admin sections" className="flex flex-row lg:flex-col gap-gutter-xs overflow-x-auto"><a href="/admin/panel" className="ops-nav-link"><span className="material-symbols-outlined text-title-md">dashboard</span>Overview</a><a href="/admin/panel" className="ops-nav-link"><span className="material-symbols-outlined text-title-md">dns</span>Systems</a><a href="/admin/panel" className="ops-nav-link"><span className="material-symbols-outlined text-title-md">science</span>Labs</a>{tabs.map(tab => <button key={tab.id} type="button" onClick={() => setSection(tab.id)} className={`flex items-center gap-gutter-sm px-3 py-2.5 rounded font-label text-label-lg whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${section === tab.id ? 'bg-brand-orange text-deep-navy font-bold' : 'text-white hover:bg-navy-medium'}`}><span className="material-symbols-outlined text-title-md">{tab.icon}</span>{tab.label}</button>)}</nav></div><div className="hidden lg:flex p-gutter-lg border-t border-navy-medium items-center gap-gutter-xs font-label text-label-sm text-light-gray"><span className="material-symbols-outlined text-brand-orange text-title-md">shield_person</span>RBAC: ROLE_ADMIN</div></aside>

    <div className="flex-1 flex flex-col min-w-0"><header className="bg-white border-b border-light-gray px-gutter-md sm:px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md"><div className="flex items-center gap-gutter-sm"><span className="w-8 h-8 rounded-full bg-deep-navy text-white font-label text-label-sm flex items-center justify-center">RH</span><div className="flex flex-col"><span className="font-label text-label-lg">Dr. Rami Haddad</span><span className="font-body text-body-sm text-dark-gray">Platform Administrator</span></div></div><div className="flex items-center gap-gutter-sm"><button type="button" onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')} className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded bg-off-white hover:bg-light-gray text-deep-navy border border-light-gray font-label text-label-lg"><span className="material-symbols-outlined text-title-md">translate</span>{rtl ? 'English' : 'العربية'}</button><button type="button" onClick={async () => { await signOut(); navigate("/login", { replace: true }); }} className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded bg-off-white hover:bg-light-gray text-deep-navy border border-light-gray font-label text-label-lg"><span className="material-symbols-outlined text-title-md">logout</span>Logout</button></div></header>

      <main className="flex-1 p-gutter-md sm:p-gutter-lg pb-24 max-w-7xl w-full mx-auto flex flex-col gap-gutter-lg">
        {section === 'students' && <section className="flex flex-col gap-gutter-lg"><div className="flex flex-wrap items-center justify-between gap-gutter-md"><div><h1 className="font-headline text-headline-lg">Students ({students.length})</h1><p className="font-body text-body-sm text-dark-gray">Admin-provisioned accounts across 3 university classes/groups.</p></div><div className="flex flex-wrap items-center gap-gutter-sm"><label className="utility-button cursor-pointer">Bulk Import CSV<input type="file" accept=".csv,text/csv" onChange={importStudents} className="hidden" /></label><button type="button" onClick={() => setCreateOpen(true)} className="practon-btn-primary px-gutter-md py-2 rounded font-label text-headline-md font-bold">+ Create Student</button></div></div>
          <article className="bg-white border border-light-gray rounded-lg p-gutter-md flex flex-col gap-gutter-sm"><div className="flex items-center justify-between gap-gutter-sm"><h2 className="font-headline text-title-md flex items-center gap-gutter-xs"><span className="material-symbols-outlined text-brand-orange text-title-md">mark_email_unread</span>Forgot Password Requests</h2><span className="px-2.5 py-0.5 rounded-full bg-deep-navy text-white font-mono text-mono-sm">{requests.length} pending</span></div><div className="flex flex-col divide-y divide-light-gray">{requests.length === 0 ? <p className="py-2 font-body text-body-sm text-dark-gray">No pending password reset requests.</p> : requests.map(request => <div key={request.id} className="py-2 flex flex-wrap items-center justify-between gap-gutter-sm"><div className="font-body text-body-sm"><strong>{request.name}</strong> ({request.email}) • <span className="text-dark-gray">{request.time}</span></div><button type="button" onClick={() => issueReset(request)} className="px-3 py-1 rounded bg-success-green text-white font-label text-label-sm">Issue Reset Link</button></div>)}</div></article>
          <div className="bg-white border border-light-gray rounded-lg p-gutter-md grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm"><input type="search" value={studentSearch} onChange={event => { setStudentSearch(event.target.value); setStudentPage(1); }} placeholder="Search name or email..." aria-label="Search students" className={fieldClass} /><select value={groupFilter} onChange={event => { setGroupFilter(event.target.value); setStudentPage(1); }} aria-label="Filter by group" className={fieldClass}><option value="all">All Groups (3)</option>{groups.map(group => <option key={group}>{group}</option>)}</select><select value={studentStatusFilter} onChange={event => { setStudentStatusFilter(event.target.value); setStudentPage(1); }} aria-label="Filter by status" className={fieldClass}><option value="all">All Statuses</option><option>Active</option><option>Locked</option></select></div>
          <div className="bg-white border border-light-gray rounded-lg overflow-x-auto"><table className="w-full text-start border-collapse min-w-[860px]"><thead><tr className="border-b border-light-gray bg-off-white font-label text-label-sm text-dark-gray">{['Name', 'Email', 'Group / Class', 'Progress', 'Last Active', 'Status', 'Actions'].map((header, index) => <th key={header} className={`p-3 ${index === 6 ? 'text-end' : 'text-start'}`}>{header}</th>)}</tr></thead><tbody className="divide-y divide-light-gray font-body text-body-sm">{visibleStudents.map(student => <tr key={student.id}><td className="p-3 font-title text-title-md">{student.name}</td><td className="p-3 font-mono text-mono-sm text-dark-gray">{student.email}</td><td className="p-3">{student.group}</td><td className="p-3 font-mono text-mono-sm">{student.solved} / 135</td><td className="p-3 text-dark-gray">{student.lastActive}</td><td className="p-3"><span className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${student.status === 'Active' ? 'bg-success-green text-white' : 'bg-error-coral/15 border border-error-coral/40'}`}>{student.status}</span></td><td className="p-3 text-end"><div className="inline-flex items-center gap-1"><button type="button" onClick={() => openStudent(student)} className={buttonClass}>Details</button><button type="button" onClick={() => toggleLock(student)} className={buttonClass}>{student.status === 'Active' ? 'Lock' : 'Unlock'}</button><button type="button" onClick={() => setConfirmStudent(student)} className="px-2 py-1 rounded bg-error-coral text-deep-navy font-label text-label-sm font-bold">Delete</button></div></td></tr>)}</tbody></table></div>
          <Pagination page={currentStudentPage} pages={studentsPages} total={filteredStudents.length} noun="students" onChange={setStudentPage} />
        </section>}

        {section === 'submissions' && <section className="flex flex-col gap-gutter-md"><div className="flex flex-wrap items-center justify-between gap-gutter-md"><div><h1 className="font-headline text-headline-lg">Flag Submissions Log</h1><p className="font-body text-body-sm text-dark-gray">240 recent flag attempts across all 11 systems.</p></div><button type="button" onClick={exportSubmissions} className={buttonClass}>CSV Export</button></div>
          <div className="bg-white border border-light-gray rounded-lg p-gutter-md grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-sm"><input type="search" value={submissionQuery} onChange={event => { setSubmissionQuery(event.target.value); setSubmissionPage(1); }} placeholder="Filter by student or lab..." aria-label="Filter submissions" className={fieldClass} /><select value={submissionSystem} onChange={event => { setSubmissionSystem(event.target.value); setSubmissionPage(1); }} aria-label="Filter by system" className={fieldClass}><option value="all">All Systems (1–11)</option>{Array.from({ length: 11 }, (_, index) => <option key={index + 1}>System {index + 1}</option>)}</select><select value={submissionResult} onChange={event => { setSubmissionResult(event.target.value); setSubmissionPage(1); }} aria-label="Filter by result" className={fieldClass}><option value="all">All Results</option><option>Correct</option><option>Wrong</option></select><select value={submissionDate} onChange={event => { setSubmissionDate(event.target.value); setSubmissionPage(1); }} aria-label="Filter by date range" className={fieldClass}><option value="all">All Time</option><option value="today">Today</option><option value="7d">Last 7 Days</option></select></div>
          <div className="bg-white border border-light-gray rounded-lg overflow-x-auto"><table className="w-full text-start border-collapse min-w-[760px]"><thead><tr className="border-b border-light-gray bg-off-white font-label text-label-sm text-dark-gray">{['Student', 'Lab', 'System', 'Time', 'Attempt', 'Result'].map((header, index) => <th key={header} className={`p-3 ${index === 5 ? 'text-end' : 'text-start'}`}>{header}</th>)}</tr></thead><tbody className="divide-y divide-light-gray font-body text-body-sm">{visibleSubmissions.map(row => <tr key={row.id}><td className="p-3 font-title text-title-md">{row.student}</td><td className="p-3 font-mono text-mono-sm">{row.lab}</td><td className="p-3 text-dark-gray">{row.system}</td><td className="p-3 text-dark-gray">{row.time}</td><td className="p-3 font-mono text-mono-sm">#{row.attempt}</td><td className="p-3 text-end"><span className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${row.result === 'Correct' ? 'bg-success-green text-white' : 'bg-error-coral/15 border border-error-coral/40'}`}>{row.result}</span></td></tr>)}</tbody></table></div>
          <Pagination page={currentSubmissionPage} pages={submissionsPages} total={filteredSubmissions.length} noun="submissions" onChange={setSubmissionPage} />
        </section>}

        {section === 'settings' && <section className="flex flex-col gap-gutter-md"><div><h1 className="font-headline text-headline-lg">Platform Settings</h1><p className="font-body text-body-sm text-dark-gray">Configure lab progression, attempt limits, badges, certificates, and session security.</p></div><form onSubmit={saveSettings} className="bg-white border border-light-gray rounded-lg p-gutter-xl flex flex-col gap-gutter-lg max-w-3xl"><label className="flex items-center justify-between gap-gutter-md border-b border-light-gray pb-gutter-md"><div><div className="font-title text-title-md">Sequential Lab Unlock</div><div className="font-body text-body-sm text-dark-gray">Require students to complete Lab N before unlocking Lab N+1 (1 → 135).</div></div><input type="checkbox" checked={settings.sequential} onChange={event => setSettings(current => ({ ...current, sequential: event.target.checked }))} className="h-5 w-5 rounded border-mid-gray text-brand-orange focus:ring-brand-orange" /></label><div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md"><label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-sm">Attempts Limit per Lab</span><input type="number" min="1" max="20" value={settings.attempts} onChange={event => setSettings(current => ({ ...current, attempts: event.target.value }))} className="rounded border border-light-gray px-3 py-2 font-mono text-mono-sm" /></label><label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-sm">Session Timeout (minutes)</span><input type="number" min="5" max="240" value={settings.timeout} onChange={event => setSettings(current => ({ ...current, timeout: event.target.value }))} className="rounded border border-light-gray px-3 py-2 font-mono text-mono-sm" /></label><label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-sm">Badge Award Rule</span><select value={settings.badge} onChange={event => setSettings(current => ({ ...current, badge: event.target.value }))} className="rounded border border-light-gray px-3 py-2 font-body text-body-sm"><option>One badge per completed system</option><option>One badge every 15 solved labs</option></select></label><label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-sm">Certificate Award Rule</span><select value={settings.certificate} onChange={event => setSettings(current => ({ ...current, certificate: event.target.value }))} className="rounded border border-light-gray px-3 py-2 font-body text-body-sm"><option>Certificate per completed system</option><option>Certificate per 10 completed labs</option></select></label><label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-sm">Default Platform Language</span><select value={settings.defaultLanguage} onChange={event => setSettings(current => ({ ...current, defaultLanguage: event.target.value }))} className="rounded border border-light-gray px-3 py-2 font-body text-body-sm"><option value="en">English (LTR)</option><option value="ar">Arabic (RTL)</option></select></label></div><div className="flex justify-end pt-gutter-md border-t border-light-gray"><button type="submit" className="practon-btn-primary px-gutter-lg py-2.5 rounded font-label text-headline-md font-bold">Save Settings</button></div></form></section>}
      </main></div></div>

    {toast && <div role="status" aria-live="polite" className="fixed bottom-6 end-6 z-50 flex items-center gap-gutter-sm rounded-md px-gutter-md py-3 shadow-lg border bg-deep-navy text-white border-navy-medium"><span className="material-symbols-outlined text-title-md text-brand-orange">check_circle</span><span className="font-body text-body-sm">{toast}</span></div>}
    {createOpen && <div role="dialog" aria-modal="true" aria-labelledby="create-student-title" className="fixed inset-0 z-50 flex items-center justify-center bg-deep-navy/60 p-gutter-md"><form onSubmit={createStudent} className="bg-white w-full max-w-lg rounded-lg p-gutter-xl flex flex-col gap-gutter-md"><div className="flex items-center justify-between"><h2 id="create-student-title" className="font-headline text-headline-md">Create Student</h2><button type="button" onClick={() => setCreateOpen(false)} aria-label="Close" className="p-2"><span className="material-symbols-outlined">close</span></button></div><label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-sm">Student name</span><input required value={createForm.name} onChange={event => setCreateForm(current => ({ ...current, name: event.target.value }))} className={fieldClass} /></label><label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-sm">University email</span><input required type="email" value={createForm.email} onChange={event => setCreateForm(current => ({ ...current, email: event.target.value }))} className={fieldClass} /></label><label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-sm">Class / group</span><select value={createForm.group} onChange={event => setCreateForm(current => ({ ...current, group: event.target.value }))} className={fieldClass}>{groups.map(group => <option key={group}>{group}</option>)}</select></label><label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-sm">Temporary password</span><input required value={createForm.password} onChange={event => setCreateForm(current => ({ ...current, password: event.target.value }))} className={fieldClass} /></label><div className="flex justify-end gap-gutter-sm"><button type="button" onClick={() => setCreateOpen(false)} className={buttonClass}>Cancel</button><button type="submit" className="practon-btn-primary px-gutter-md py-2 rounded font-label text-label-lg">Create account</button></div></form></div>}
    {drawerStudent && <div role="dialog" aria-modal="true" aria-labelledby="student-drawer-title" onMouseDown={event => { if (event.target === event.currentTarget) setDrawerStudent(null); }} className="fixed inset-0 z-50 flex justify-end bg-deep-navy/60"><aside className="bg-white w-full max-w-xl h-full overflow-y-auto p-gutter-xl flex flex-col gap-gutter-md border-s border-light-gray"><div className="flex items-start justify-between border-b border-light-gray pb-gutter-md"><div><h2 id="student-drawer-title" className="font-headline text-headline-md">{drawerStudent.name}</h2><p className="font-body text-body-sm text-dark-gray">{studentMeta(drawerStudent)}</p></div><button type="button" onClick={() => setDrawerStudent(null)} aria-label="Close drawer" className="p-1.5 rounded hover:bg-off-white"><span className="material-symbols-outlined">close</span></button></div><div className="grid grid-cols-2 gap-gutter-sm"><div className="bg-deep-navy text-white rounded-md p-gutter-md"><div className="font-label text-label-sm text-light-gray">Badges Earned</div><div className="font-headline text-headline-lg">{Math.floor(drawerStudent.solved / 12)}</div></div><div className="bg-deep-navy text-white rounded-md p-gutter-md"><div className="font-label text-label-sm text-light-gray">Certificates</div><div className="font-headline text-headline-lg">{Math.floor(drawerStudent.solved / 24)}</div></div></div><div className="flex flex-col gap-gutter-sm"><h3 className="font-title text-title-md">Progress per System (11)</h3>{Array.from({ length: 11 }, (_, index) => { const id = index + 1; const pct = progressForSystem(drawerStudent.solved, id); return <div key={id} className="flex flex-col gap-1"><div className="flex justify-between font-body text-body-sm"><span>System {id}</span><span className="font-mono text-mono-sm">{pct}%</span></div><div className="w-full h-2 rounded-full bg-light-gray overflow-hidden"><div className="h-full bg-progress-orange rounded-full" style={{ width: `${pct}%` }} /></div></div>; })}</div></aside></div>}
    {confirmStudent && <div role="dialog" aria-modal="true" aria-labelledby="confirm-student-title" className="fixed inset-0 z-50 flex items-center justify-center bg-deep-navy/60 p-gutter-md"><div className="bg-white border border-light-gray rounded-lg max-w-md w-full p-gutter-xl flex flex-col gap-gutter-md"><h3 id="confirm-student-title" className="font-headline text-headline-md">Delete Student Account?</h3><p className="font-body text-body-md text-dark-gray">This permanently removes {confirmStudent.name}'s progress and credentials.</p><div className="flex justify-end gap-gutter-sm"><button type="button" onClick={() => setConfirmStudent(null)} className="px-4 py-2 rounded bg-off-white border border-light-gray font-label text-label-lg">Cancel</button><button type="button" onClick={removeStudent} className="px-4 py-2 rounded bg-error-coral text-white font-label text-headline-md font-bold">Delete</button></div></div></div>}
  </div>;
}

function Pagination({ page, pages, total, noun, onChange }) {
  return <div className="flex items-center justify-between gap-gutter-md"><span className="font-body text-body-sm text-dark-gray tabular-nums">Page {page} of {pages} ({total} {noun})</span><div className="flex items-center gap-gutter-sm"><button type="button" disabled={page <= 1} onClick={() => onChange(value => Math.max(1, value - 1))} className={`${buttonClass} disabled:opacity-50`}>Previous</button><button type="button" disabled={page >= pages} onClick={() => onChange(value => Math.min(pages, value + 1))} className={`${buttonClass} disabled:opacity-50`}>Next</button></div></div>;
}

function OpsMark() {
  return <div dir="ltr" className="shrink-0"><svg width="44" height="44" viewBox="0 0 96 96" fill="none" role="img" aria-label="Practon.co"><defs><linearGradient id="ops-ring-grad" x1="12" y1="8" x2="84" y2="88" gradientUnits="userSpaceOnUse"><stop stopColor="#FA6428" /><stop offset=".5" stopColor="#FC592D" /><stop offset="1" stopColor="#FD3846" /></linearGradient><linearGradient id="ops-arrow-grad"><stop stopColor="#FA6428" /><stop offset="1" stopColor="#FD3846" /></linearGradient></defs><circle cx="48" cy="48" r="38" stroke="url(#ops-ring-grad)" strokeWidth="7" fill="#fff" /><circle cx="48" cy="48" r="27" fill="#0F1632" /><path d="M39 62V34h12.5c6 0 10 3.5 10 9s-4 9-10 9H45v10h-6Z" fill="#fff" /><path d="M45 40v6h6c2.8 0 4.5-1.2 4.5-3S53.8 40 51 40h-6Z" fill="#0F1632" /><path d="M52 43h13m0 0-5-4.5m5 4.5L60 47.5" stroke="url(#ops-arrow-grad)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" /></svg></div>;
}
