import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRouteSession } from '../auth/AuthProvider.jsx';
import './AdminPanel.css';

const navItems = [
  ['overview', 'dashboard', 'Overview'],
  ['systems', 'dns', 'Systems'],
  ['labs', 'science', 'Labs'],
];

export default function AdminPanel() {
  const { user, signOut, apiFetch } = useRouteSession();
  const navigate = useNavigate();
  const [section, setSection] = useState('overview');
  const [systems, setSystems] = useState([]);
  const [labs, setLabs] = useState([]);
  const [students, setStudents] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [language, setLanguage] = useState('en');
  const [studentPreview, setStudentPreview] = useState(false);
  const [toast, setToast] = useState(null);
  const [query, setQuery] = useState('');
  const [systemFilter, setSystemFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  // Modal states for creating/publishing/assigning labs & systems
  const [newLabOpen, setNewLabOpen] = useState(false);
  const [newLabForm, setNewLabForm] = useState({
    labCode: '',
    primarySystemId: '',
    track: 'Application',
    title: '',
    objective: '',
    taskDescription: '',
    difficulty: 'Beginner',
    points: 50,
    maxAttempts: 5,
  });

  const [assignModalLab, setAssignModalLab] = useState(null);
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [newSystemOpen, setNewSystemOpen] = useState(false);
  const [newSystemForm, setNewSystemForm] = useState({ systemCode: '', name: '', description: '' });

  const pageSize = 10;
  const rtl = language === 'ar';

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    document.title = 'Practon Cyber Labs — Admin Panel';
  }, [language, rtl]);

  const notify = message => {
    setToast(message);
    window.setTimeout(() => setToast(null), 3500);
  };

  const loadAll = async () => {
    try {
      const [sysData, labData, stuData, subData] = await Promise.all([
        apiFetch('/api/admin/systems'),
        apiFetch('/api/admin/labs'),
        apiFetch('/api/admin/students'),
        apiFetch('/api/admin/submissions?status='),
      ]);

      const sysList = Array.isArray(sysData) ? sysData : [];
      const labList = Array.isArray(labData) ? labData : [];
      const stuList = Array.isArray(stuData) ? stuData : [];
      const subList = Array.isArray(subData) ? subData : [];

      setSystems(sysList);
      setLabs(labList);
      setStudents(stuList);
      setSubmissions(subList);

      if (sysList.length > 0 && !newLabForm.primarySystemId) {
        setNewLabForm(prev => ({ ...prev, primarySystemId: String(sysList[0].id) }));
      }
    } catch (error) {
      notify(error.message);
    }
  };

  useEffect(() => {
    loadAll();
  }, [apiFetch]);

  const overviewStats = useMemo(() => {
    const totalStudents = students.length;
    const activeStudents = students.filter(s => s.isActive).length;
    const publishedLabs = labs.filter(l => l.publicationStatus === 'Published').length;
    const pendingReviews = submissions.filter(s => s.status === 'PendingReview').length;
    const approvedCount = submissions.filter(s => s.status === 'Approved').length;
    const completionRate = submissions.length > 0 ? Math.round((approvedCount / submissions.length) * 100) : 0;

    return {
      totalStudents,
      activeStudents,
      publishedLabs,
      pendingReviews,
      completionRate,
      approvedCount,
    };
  }, [students, labs, submissions]);

  const filteredLabs = useMemo(() => labs.filter(lab => {
    const q = query.trim().toLowerCase();
    const title = (lab.currentVersion?.title || '').toLowerCase();
    const code = (lab.labCode || '').toLowerCase();
    if (systemFilter !== 'all' && String(lab.primarySystemId) !== systemFilter) return false;
    if (difficultyFilter !== 'all' && lab.currentVersion?.difficulty !== difficultyFilter) return false;
    if (statusFilter !== 'all' && lab.publicationStatus !== statusFilter) return false;
    if (q && !title.includes(q) && !code.includes(q)) return false;
    return true;
  }), [labs, query, systemFilter, difficultyFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredLabs.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visibleLabs = filteredLabs.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleCreateSystem = async event => {
    event.preventDefault();
    try {
      await apiFetch('/api/admin/systems', {
        method: 'POST',
        body: JSON.stringify({
          systemCode: newSystemForm.systemCode.trim(),
          name: newSystemForm.name.trim(),
          description: newSystemForm.description.trim() || null,
          displayOrder: systems.length + 1,
        }),
      });
      setNewSystemOpen(false);
      setNewSystemForm({ systemCode: '', name: '', description: '' });
      await loadAll();
      notify('Training system created in SQL Server.');
    } catch (error) {
      notify(error.message);
    }
  };

  const handlePublishSystem = async systemId => {
    try {
      await apiFetch(`/api/admin/systems/${systemId}/publish`, { method: 'POST' });
      await loadAll();
      notify('System published successfully.');
    } catch (error) {
      notify(error.message);
    }
  };

  const handleCreateLab = async event => {
    event.preventDefault();
    try {
      await apiFetch('/api/admin/labs', {
        method: 'POST',
        body: JSON.stringify({
          labCode: newLabForm.labCode.trim(),
          primarySystemId: newLabForm.primarySystemId ? Number(newLabForm.primarySystemId) : null,
          track: newLabForm.track,
          displayOrder: labs.length + 1,
          title: newLabForm.title.trim(),
          objective: newLabForm.objective.trim(),
          taskDescription: newLabForm.taskDescription.trim(),
          difficulty: newLabForm.difficulty,
          points: Number(newLabForm.points) || 50,
          maxAttempts: Number(newLabForm.maxAttempts) || 5,
        }),
      });
      setNewLabOpen(false);
      setNewLabForm(prev => ({
        ...prev,
        labCode: '',
        title: '',
        objective: '',
        taskDescription: '',
      }));
      await loadAll();
      notify('New Lab & Version 1 created in SQL Server.');
    } catch (error) {
      notify(error.message);
    }
  };

  const handlePublishLab = async labId => {
    try {
      await apiFetch(`/api/admin/labs/${labId}/publish`, { method: 'POST' });
      await loadAll();
      notify('Lab published and ready for student assignment!');
    } catch (error) {
      notify(error.message);
    }
  };

  const openAssignModal = lab => {
    setAssignModalLab(lab);
    setSelectedStudentIds([]);
  };

  const toggleStudentSelection = studentId => {
    setSelectedStudentIds(prev =>
      prev.includes(studentId) ? prev.filter(id => id !== studentId) : [...prev, studentId]
    );
  };

  const handleAssignLab = async event => {
    event.preventDefault();
    if (!assignModalLab || selectedStudentIds.length === 0) {
      notify('Select at least one student to assign.');
      return;
    }
    try {
      const res = await apiFetch(`/api/admin/labs/${assignModalLab.id}/assign`, {
        method: 'POST',
        body: JSON.stringify({
          studentIds: selectedStudentIds,
          dueUtc: null,
        }),
      });
      setAssignModalLab(null);
      notify(`Lab assigned to ${res.assigned} student(s)!`);
    } catch (error) {
      notify(error.message);
    }
  };

  const displayName = user?.fullName || user?.name || 'Administrator';
  const initials = displayName.split(' ').map(part => part[0]).slice(0, 2).join('').toUpperCase() || 'AD';

  return <div className="min-h-screen flex flex-col bg-off-white text-deep-navy"><div className="h-1.5 w-full practon-gradient-bar shrink-0" />
    <div className="flex-1 flex flex-col lg:flex-row">
      <aside className="w-full lg:w-64 bg-navy text-white flex flex-col justify-between shrink-0 border-b lg:border-b-0 lg:border-e border-navy-medium">
        <div className="p-gutter-lg flex flex-col gap-gutter-lg">
          <div className="flex items-center gap-gutter-sm">
            <AdminMark />
            <div className="flex flex-col">
              <span className="font-headline text-title-md">Cyber Labs Admin</span>
              <span className="font-label text-label-sm text-light-gray">Admin Role Verified</span>
            </div>
          </div>
          <nav aria-label="Admin sections" className="flex flex-row lg:flex-col gap-gutter-xs overflow-x-auto">
            {navItems.map(([id, icon, label]) => (
              <button key={id} type="button" onClick={() => setSection(id)} className={`flex items-center gap-gutter-sm px-3 py-2.5 rounded font-label text-label-lg whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${section === id ? 'bg-brand-orange text-deep-navy font-bold' : 'text-white hover:bg-navy-medium'}`}>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">{icon}</span>{label}
              </button>
            ))}
            {[['group', 'Students'], ['fact_check', 'Submissions'], ['settings', 'Settings']].map(([icon, label]) => (
              <button key={label} type="button" onClick={() => navigate(`/admin/operations?tab=${label.toLowerCase()}`)} className="flex items-center justify-between gap-gutter-sm px-3 py-2.5 rounded text-white bg-deep-navy/40 hover:bg-navy-medium font-label text-label-lg whitespace-nowrap">
                <span className="flex items-center gap-gutter-sm"><span className="material-symbols-outlined text-title-md" aria-hidden="true">{icon}</span>{label}</span>
                <span className="font-label text-label-sm">Open</span>
              </button>
            ))}
          </nav>
        </div>
        <div className="hidden lg:flex p-gutter-lg border-t border-navy-medium items-center gap-gutter-xs font-label text-label-sm text-light-gray">
          <span className="material-symbols-outlined text-brand-orange text-title-md">shield_person</span>RBAC: ROLE_ADMIN
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-light-gray px-gutter-md sm:px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-8 h-8 rounded-full bg-deep-navy text-white font-label text-label-sm flex items-center justify-center">{initials}</span>
            <div className="flex flex-col">
              <span className="font-label text-label-lg">{displayName}</span>
              <span className="font-body text-body-sm text-dark-gray">Platform Administrator</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <label className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded bg-off-white border border-light-gray cursor-pointer">
              <input type="checkbox" checked={studentPreview} onChange={event => setStudentPreview(event.target.checked)} className="rounded border-mid-gray text-brand-orange focus:ring-brand-orange" />
              <span className="font-label text-label-sm">Preview student view</span>
            </label>
            <button type="button" onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')} className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded bg-off-white hover:bg-light-gray border border-light-gray font-label text-label-lg">
              <span className="material-symbols-outlined text-title-md">translate</span>{rtl ? 'English' : 'العربية'}
            </button>
            <button type="button" onClick={async () => { await signOut(); navigate('/login', { replace: true }); }} className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded bg-off-white hover:bg-light-gray border border-light-gray font-label text-label-lg">
              <span className="material-symbols-outlined text-title-md">logout</span>Logout
            </button>
          </div>
        </header>

        {studentPreview && (
          <div className="bg-deep-navy text-white px-gutter-lg py-2.5 flex items-center justify-between gap-gutter-md">
            <span className="font-body text-body-sm">Student preview active. Open student accounts to manage or test student logins.</span>
            <button type="button" onClick={() => { setStudentPreview(false); navigate('/admin/operations?tab=students'); }} className="underline font-label text-label-sm text-brand-orange">Open Student Accounts</button>
          </div>
        )}

        <main className="flex-1 p-gutter-md sm:p-gutter-lg max-w-7xl w-full mx-auto flex flex-col gap-gutter-lg">
          {section === 'overview' && (
            <section className="flex flex-col gap-gutter-lg">
              <div className="practon-gradient-bar rounded-lg p-gutter-lg text-white flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
                <div>
                  <h1 className="font-headline text-headline-lg">Platform Overview</h1>
                  <p className="font-headline text-headline-md font-bold">{systems.length} training systems • {overviewStats.publishedLabs} published labs</p>
                </div>
                <span className="px-3 py-1.5 rounded-full bg-deep-navy font-mono text-mono-sm">SQL Server Live</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
                <Kpi title="Total Students" value={overviewStats.totalStudents} />
                <Kpi title="Active Students" value={overviewStats.activeStudents} />
                <Kpi title="Pending Reviews" value={overviewStats.pendingReviews} dark />
                <Kpi title="Approved Solutions" value={overviewStats.approvedCount} dark />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
                <article className="bg-white border border-light-gray rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
                  <div className="flex items-center justify-between">
                    <h2 className="font-headline text-headline-md">Recent Submissions Queue</h2>
                    <button type="button" onClick={() => navigate('/admin/operations?tab=submissions')} className="underline font-label text-label-sm text-brand-orange">Open Review Queue</button>
                  </div>
                  {submissions.length === 0 ? (
                    <p className="font-body text-body-sm text-dark-gray">No student submissions recorded yet.</p>
                  ) : (
                    <table className="w-full text-start border-collapse">
                      <thead>
                        <tr className="border-b border-light-gray font-label text-label-sm text-dark-gray">
                          <th className="py-2 text-start">Lab</th>
                          <th className="py-2 text-start">Attempt</th>
                          <th className="py-2 text-end">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-light-gray font-body text-body-sm">
                        {submissions.slice(0, 5).map(sub => (
                          <tr key={sub.id}>
                            <td className="py-2.5 font-mono text-mono-sm">{sub.labCode}</td>
                            <td className="py-2.5">#{sub.attemptNumber}</td>
                            <td className="py-2.5 text-end">{sub.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </article>

                <article className="bg-white border border-light-gray rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
                  <div className="flex items-center justify-between">
                    <h2 className="font-headline text-headline-md">Active Training Systems</h2>
                    <button type="button" onClick={() => setSection('systems')} className="underline font-label text-label-sm text-brand-orange">Manage Systems</button>
                  </div>
                  <div className="divide-y divide-light-gray font-body text-body-sm">
                    {systems.slice(0, 5).map(sys => (
                      <div key={sys.id} className="py-2.5 flex items-center justify-between">
                        <div>
                          <div className="font-title text-title-md">{sys.name}</div>
                          <div className="font-mono text-mono-sm text-dark-gray">{sys.systemCode}</div>
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${sys.publicationStatus === 'Published' ? 'bg-success-green text-white' : 'bg-light-gray text-dark-gray'}`}>
                          {sys.publicationStatus}
                        </span>
                      </div>
                    ))}
                  </div>
                </article>
              </div>
            </section>
          )}

          {section === 'systems' && (
            <section className="flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-center justify-between gap-gutter-md">
                <div>
                  <h1 className="font-headline text-headline-lg">Training Systems ({systems.length})</h1>
                  <p className="font-body text-body-sm text-dark-gray">Create and publish fictional vulnerable systems in SQL Server.</p>
                </div>
                <button type="button" onClick={() => setNewSystemOpen(true)} className="practon-btn-primary px-gutter-md py-2.5 rounded font-label text-headline-md font-bold">+ Add System</button>
              </div>
              <div className="bg-white border border-light-gray rounded-lg overflow-x-auto">
                <table className="w-full text-start border-collapse min-w-[760px]">
                  <thead>
                    <tr className="border-b border-light-gray bg-off-white font-label text-label-sm text-dark-gray">
                      <th className="p-3 text-start">Code</th>
                      <th className="p-3 text-start">System Name</th>
                      <th className="p-3 text-start">Description</th>
                      <th className="p-3 text-start">Status</th>
                      <th className="p-3 text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-gray font-body text-body-sm">
                    {systems.map(sys => (
                      <tr key={sys.id}>
                        <td className="p-3 font-mono text-mono-sm">{sys.systemCode}</td>
                        <td className="p-3 font-title text-title-md">{sys.name}</td>
                        <td className="p-3 text-dark-gray">{sys.description || '—'}</td>
                        <td className="p-3">
                          <span className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${sys.publicationStatus === 'Published' ? 'bg-success-green text-white' : 'bg-light-gray text-dark-gray'}`}>
                            {sys.publicationStatus}
                          </span>
                        </td>
                        <td className="p-3 text-end">
                          {sys.publicationStatus !== 'Published' ? (
                            <button type="button" onClick={() => handlePublishSystem(sys.id)} className="px-3 py-1 rounded bg-success-green text-white font-label text-label-sm">Publish</button>
                          ) : (
                            <span className="text-dark-gray font-label text-label-sm">Published</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {section === 'labs' && (
            <section className="flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-center justify-between gap-gutter-md">
                <div>
                  <h1 className="font-headline text-headline-lg">Vulnerability Labs ({labs.length})</h1>
                  <p className="font-body text-body-sm text-dark-gray">Create labs, publish versions, and assign them to students.</p>
                </div>
                <button type="button" onClick={() => setNewLabOpen(true)} className="practon-btn-primary px-gutter-md py-2 rounded font-label text-headline-md font-bold">+ Create Lab</button>
              </div>

              <div className="bg-white border border-light-gray rounded-lg p-gutter-md grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-sm">
                <input type="search" value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} placeholder="Search labs..." aria-label="Search labs" className="rounded border border-light-gray bg-off-white px-3 py-2 font-body text-body-sm focus:border-brand-orange focus:outline-none" />
                <select value={systemFilter} onChange={event => { setSystemFilter(event.target.value); setPage(1); }} aria-label="Filter by system" className="rounded border border-light-gray bg-off-white px-3 py-2 font-body text-body-sm">
                  <option value="all">All Systems</option>
                  {systems.map(sys => <option key={sys.id} value={sys.id}>{sys.systemCode}: {sys.name}</option>)}
                </select>
                <select value={difficultyFilter} onChange={event => { setDifficultyFilter(event.target.value); setPage(1); }} aria-label="Filter by difficulty" className="rounded border border-light-gray bg-off-white px-3 py-2 font-body text-body-sm">
                  <option value="all">All Difficulties</option>
                  <option>Beginner</option>
                  <option>Easy</option>
                  <option>Medium</option>
                  <option>Hard</option>
                </select>
                <select value={statusFilter} onChange={event => { setStatusFilter(event.target.value); setPage(1); }} aria-label="Filter by status" className="rounded border border-light-gray bg-off-white px-3 py-2 font-body text-body-sm">
                  <option value="all">All Statuses</option>
                  <option value="Draft">Draft</option>
                  <option value="Published">Published</option>
                </select>
              </div>

              <div className="bg-white border border-light-gray rounded-lg overflow-x-auto">
                <table className="w-full text-start border-collapse min-w-[960px]">
                  <thead>
                    <tr className="border-b border-light-gray bg-off-white font-label text-label-sm text-dark-gray">
                      <th className="p-3 text-start">Code</th>
                      <th className="p-3 text-start">Title</th>
                      <th className="p-3 text-start">Track</th>
                      <th className="p-3 text-start">Difficulty</th>
                      <th className="p-3 text-start">Points</th>
                      <th className="p-3 text-start">Status</th>
                      <th className="p-3 text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-gray font-body text-body-sm">
                    {visibleLabs.length === 0 ? (
                      <tr><td colSpan="7" className="p-gutter-lg text-center text-dark-gray">No labs found.</td></tr>
                    ) : (
                      visibleLabs.map(lab => (
                        <tr key={lab.id}>
                          <td className="p-3 font-mono text-mono-sm">{lab.labCode}</td>
                          <td className="p-3 font-title text-title-md">{lab.currentVersion?.title || 'Untitled'}</td>
                          <td className="p-3 text-dark-gray">{lab.track}</td>
                          <td className="p-3"><span className="px-2 py-0.5 rounded-full bg-off-white border border-light-gray font-label text-label-sm">{lab.currentVersion?.difficulty || 'Beginner'}</span></td>
                          <td className="p-3 font-mono text-mono-sm">{lab.currentVersion?.points || 0}</td>
                          <td className="p-3">
                            <span className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${lab.publicationStatus === 'Published' ? 'bg-success-green text-white' : 'bg-light-gray text-dark-gray'}`}>
                              {lab.publicationStatus}
                            </span>
                          </td>
                          <td className="p-3 text-end">
                            <div className="inline-flex items-center gap-2">
                              {lab.publicationStatus !== 'Published' && (
                                <button type="button" onClick={() => handlePublishLab(lab.id)} className="px-2.5 py-1 rounded bg-success-green text-white font-label text-label-sm">Publish</button>
                              )}
                              {lab.publicationStatus === 'Published' && (
                                <button type="button" onClick={() => openAssignModal(lab)} className="px-3 py-1 rounded bg-deep-navy text-white font-label text-label-sm hover:bg-navy-medium">Assign to Students</button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between gap-gutter-md">
                <span className="font-body text-body-sm text-dark-gray tabular-nums">Page {currentPage} of {totalPages} ({filteredLabs.length} labs)</span>
                <div className="flex items-center gap-gutter-sm">
                  <button type="button" disabled={currentPage <= 1} onClick={() => setPage(v => Math.max(1, v - 1))} className="utility-button disabled:opacity-50">Previous</button>
                  <button type="button" disabled={currentPage >= totalPages} onClick={() => setPage(v => Math.min(totalPages, v + 1))} className="utility-button disabled:opacity-50">Next</button>
                </div>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>

    {toast && (
      <div role="status" aria-live="polite" className="fixed bottom-6 end-6 z-50 flex items-center gap-gutter-sm rounded-md px-gutter-md py-3 shadow-lg border bg-deep-navy text-white border-navy-medium">
        <span className="material-symbols-outlined text-title-md text-brand-orange">check_circle</span>
        <span className="font-body text-body-sm">{toast}</span>
      </div>
    )}

    {/* Modal: Create System */}
    {newSystemOpen && (
      <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-deep-navy/60 p-gutter-md">
        <form onSubmit={handleCreateSystem} className="bg-white w-full max-w-md rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-md">Create Training System</h2>
            <button type="button" onClick={() => setNewSystemOpen(false)} className="p-1"><span className="material-symbols-outlined">close</span></button>
          </div>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm">System Code (e.g., SYS-API-02)</span>
            <input required value={newSystemForm.systemCode} onChange={e => setNewSystemForm(p => ({ ...p, systemCode: e.target.value }))} className="rounded border border-light-gray px-3 py-2 font-mono text-mono-sm" />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm">System Name</span>
            <input required value={newSystemForm.name} onChange={e => setNewSystemForm(p => ({ ...p, name: e.target.value }))} className="rounded border border-light-gray px-3 py-2 font-body text-body-sm" />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm">Description</span>
            <textarea rows={2} value={newSystemForm.description} onChange={e => setNewSystemForm(p => ({ ...p, description: e.target.value }))} className="rounded border border-light-gray px-3 py-2 font-body text-body-sm" />
          </label>
          <div className="flex justify-end gap-gutter-sm">
            <button type="button" onClick={() => setNewSystemOpen(false)} className="px-4 py-2 rounded bg-off-white border border-light-gray font-label text-label-sm">Cancel</button>
            <button type="submit" className="practon-btn-primary px-4 py-2 rounded font-label text-label-lg font-bold">Create System</button>
          </div>
        </form>
      </div>
    )}

    {/* Modal: Create Lab */}
    {newLabOpen && (
      <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-deep-navy/60 p-gutter-md">
        <form onSubmit={handleCreateLab} className="bg-white w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-md">Create New Lab (Version 1)</h2>
            <button type="button" onClick={() => setNewLabOpen(false)} className="p-1"><span className="material-symbols-outlined">close</span></button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm">Lab Code (e.g., SQLI-02)</span>
              <input required value={newLabForm.labCode} onChange={e => setNewLabForm(p => ({ ...p, labCode: e.target.value }))} className="rounded border border-light-gray px-3 py-2 font-mono text-mono-sm" />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm">Primary System</span>
              <select value={newLabForm.primarySystemId} onChange={e => setNewLabForm(p => ({ ...p, primarySystemId: e.target.value }))} className="rounded border border-light-gray px-3 py-2 font-body text-body-sm">
                <option value="">-- Unassigned --</option>
                {systems.map(s => <option key={s.id} value={s.id}>{s.systemCode} - {s.name}</option>)}
              </select>
            </label>
          </div>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm">Lab Title</span>
            <input required value={newLabForm.title} onChange={e => setNewLabForm(p => ({ ...p, title: e.target.value }))} className="rounded border border-light-gray px-3 py-2 font-body text-body-sm" />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm">Track</span>
              <select value={newLabForm.track} onChange={e => setNewLabForm(p => ({ ...p, track: e.target.value }))} className="rounded border border-light-gray px-3 py-2 font-body text-body-sm">
                <option>Application</option>
                <option>API</option>
                <option>Infrastructure</option>
                <option>Database</option>
                <option>SOC</option>
              </select>
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm">Difficulty</span>
              <select value={newLabForm.difficulty} onChange={e => setNewLabForm(p => ({ ...p, difficulty: e.target.value }))} className="rounded border border-light-gray px-3 py-2 font-body text-body-sm">
                <option>Beginner</option>
                <option>Easy</option>
                <option>Medium</option>
                <option>Hard</option>
              </select>
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm">Points</span>
              <input type="number" min="10" step="10" value={newLabForm.points} onChange={e => setNewLabForm(p => ({ ...p, points: e.target.value }))} className="rounded border border-light-gray px-3 py-2 font-mono text-mono-sm" />
            </label>
          </div>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm">Objective</span>
            <textarea required rows={2} value={newLabForm.objective} onChange={e => setNewLabForm(p => ({ ...p, objective: e.target.value }))} className="rounded border border-light-gray px-3 py-2 font-body text-body-sm" />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm">Task Description</span>
            <textarea required rows={3} value={newLabForm.taskDescription} onChange={e => setNewLabForm(p => ({ ...p, taskDescription: e.target.value }))} className="rounded border border-light-gray px-3 py-2 font-body text-body-sm" />
          </label>
          <div className="flex justify-end gap-gutter-sm">
            <button type="button" onClick={() => setNewLabOpen(false)} className="px-4 py-2 rounded bg-off-white border border-light-gray font-label text-label-sm">Cancel</button>
            <button type="submit" className="practon-btn-primary px-4 py-2 rounded font-label text-label-lg font-bold">Save Draft Lab</button>
          </div>
        </form>
      </div>
    )}

    {/* Modal: Assign Lab to Students */}
    {assignModalLab && (
      <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-deep-navy/60 p-gutter-md">
        <form onSubmit={handleAssignLab} className="bg-white w-full max-w-md rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-md">Assign {assignModalLab.labCode}</h2>
            <button type="button" onClick={() => setAssignModalLab(null)} className="p-1"><span className="material-symbols-outlined">close</span></button>
          </div>
          <p className="font-body text-body-sm text-dark-gray">Select students to assign <strong>{assignModalLab.currentVersion?.title}</strong>:</p>
          <div className="max-h-60 overflow-y-auto border border-light-gray rounded divide-y divide-light-gray">
            {students.length === 0 ? (
              <p className="p-3 text-body-sm text-dark-gray">No students available.</p>
            ) : (
              students.map(st => (
                <label key={st.id} className="flex items-center gap-3 p-3 cursor-pointer hover:bg-off-white">
                  <input type="checkbox" checked={selectedStudentIds.includes(st.id)} onChange={() => toggleStudentSelection(st.id)} className="rounded text-brand-orange" />
                  <div className="flex flex-col">
                    <span className="font-title text-title-sm">{st.fullName || st.email}</span>
                    <span className="font-mono text-mono-sm text-dark-gray">{st.email}</span>
                  </div>
                </label>
              ))
            )}
          </div>
          <div className="flex justify-end gap-gutter-sm">
            <button type="button" onClick={() => setAssignModalLab(null)} className="px-4 py-2 rounded bg-off-white border border-light-gray font-label text-label-sm">Cancel</button>
            <button type="submit" className="practon-btn-primary px-4 py-2 rounded font-label text-label-lg font-bold">Assign Selected</button>
          </div>
        </form>
      </div>
    )}
  </div>;
}

function Kpi({ title, value, dark = false }) {
  return <article className={`${dark ? 'bg-deep-navy border-navy-medium text-white' : 'bg-white border-light-gray text-deep-navy'} border rounded-lg p-gutter-lg flex flex-col gap-gutter-sm`}><span className={`font-label text-label-lg ${dark ? 'text-light-gray' : 'text-dark-gray'}`}>{title}</span><span className="font-display text-display-md-mobile sm:text-display-md tabular-nums">{value}</span></article>;
}

function AdminMark() {
  return <div dir="ltr" className="shrink-0"><svg width="44" height="44" viewBox="0 0 96 96" fill="none" role="img" aria-label="Practon.co"><defs><linearGradient id="adm-ring-grad" x1="12" y1="8" x2="84" y2="88" gradientUnits="userSpaceOnUse"><stop stopColor="#FA6428" /><stop offset=".5" stopColor="#FC592D" /><stop offset="1" stopColor="#FD3846" /></linearGradient><linearGradient id="adm-arrow-grad"><stop stopColor="#FA6428" /><stop offset="1" stopColor="#FD3846" /></linearGradient></defs><circle cx="48" cy="48" r="38" stroke="url(#adm-ring-grad)" strokeWidth="7" fill="#fff" /><circle cx="48" cy="48" r="27" fill="#0F1632" /><path d="M39 62V34h12.5c6 0 10 3.5 10 9s-4 9-10 9H45v10h-6Z" fill="#fff" /><path d="M45 40v6h6c2.8 0 4.5-1.2 4.5-3S53.8 40 51 40h-6Z" fill="#0F1632" /><path d="M52 43h13m0 0-5-4.5m5 4.5L60 47.5" stroke="url(#adm-arrow-grad)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" /></svg></div>;
}