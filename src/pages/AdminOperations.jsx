import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useRouteSession } from '../auth/AuthProvider.jsx';
import './AdminOperations.css';

const groups = ['CS-401 (Group A)', 'CS-402 (Group B)', 'SEC-310 (Group C)'];
const fieldClass = 'rounded border border-light-gray bg-off-white px-3 py-2 font-body text-body-sm text-deep-navy focus:border-brand-orange focus:outline-none';
const buttonClass = 'px-3 py-1.5 rounded bg-off-white hover:bg-light-gray text-deep-navy border border-light-gray font-label text-label-sm';

export default function AdminOperations() {
  const { user, signOut, apiFetch } = useRouteSession();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [section, setSection] = useState(() =>
    ['students', 'submissions', 'campaigns', 'audit', 'settings'].includes(searchParams.get('tab'))
      ? searchParams.get('tab')
      : 'students'
  );
  const [students, setStudents] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [auditEvents, setAuditEvents] = useState([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ name: '', email: '', group: groups[0] });
  const [createdSecret, setCreatedSecret] = useState(null);
  const [campaignOpen, setCampaignOpen] = useState(false);
  const [campaignForm, setCampaignForm] = useState({ campaignCode: '', title: '', description: '', campaignTrack: 'RedTeam' });
  const [assignCampaignModal, setAssignCampaignModal] = useState(null);
  const [selectedCampaignStudents, setSelectedCampaignStudents] = useState([]);
  const [language, setLanguage] = useState('en');
  const [groupFilter, setGroupFilter] = useState('all');
  const [studentStatusFilter, setStudentStatusFilter] = useState('all');
  const [studentPage, setStudentPage] = useState(1);
  const [studentSearch, setStudentSearch] = useState('');
  const [drawerStudent, setDrawerStudent] = useState(null);
  const [submissionQuery, setSubmissionQuery] = useState('');
  const [submissionStatusFilter, setSubmissionStatusFilter] = useState('all');
  const [submissionPage, setSubmissionPage] = useState(1);
  const [settings, setSettings] = useState({
    sequential: true,
    attempts: 5,
    timeout: 60,
    reviewMode: 'ManualAdmin',
    defaultLanguage: 'en',
  });
  const [toast, setToast] = useState('');
  const rtl = language === 'ar';
  const pageSize = 10;

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    document.title = 'Practon Cyber Labs — Admin Operations';
  }, [language, rtl]);

  const notify = message => {
    setToast(message);
    window.setTimeout(() => setToast(''), 4000);
  };

  const loadData = async () => {
    try {
      const [studentList, submissionList, campaignList, auditList, settingsData] = await Promise.all([
        apiFetch('/api/admin/students'),
        apiFetch('/api/admin/submissions?status='),
        apiFetch('/api/admin/campaigns'),
        apiFetch('/api/admin/audit-events?take=100'),
        apiFetch('/api/admin/settings'),
      ]);

      const mappedStudents = (Array.isArray(studentList) ? studentList : []).map(s => ({
        id: s.id,
        name: s.fullName || s.email,
        email: s.email,
        group: s.studentGroupId ? groups[(s.studentGroupId - 1) % groups.length] : groups[0],
        lastActive: s.lastLoginUtc ? new Date(s.lastLoginUtc).toLocaleString() : 'Never logged in',
        status: s.isActive ? 'Active' : 'Locked',
        mustChangePassword: s.mustChangePassword,
      }));
      setStudents(mappedStudents);

      const mappedSubmissions = (Array.isArray(submissionList) ? submissionList : []).map(sub => {
        const st = mappedStudents.find(x => x.id === sub.studentId);
        return {
          id: sub.id,
          student: st ? st.name : sub.studentId,
          lab: `${sub.labCode} — ${sub.labTitle}`,
          answer: sub.answerRedacted,
          time: new Date(sub.submittedUtc).toLocaleString(),
          attempt: sub.attemptNumber,
          status: sub.status,
          rowVersion: sub.rowVersion,
        };
      });
      setSubmissions(mappedSubmissions);
      setCampaigns(Array.isArray(campaignList) ? campaignList : []);
      setAuditEvents(Array.isArray(auditList) ? auditList : []);

      if (settingsData?.settings) {
        const s = settingsData.settings;
        setSettings({
          sequential: s.sequentialUnlock ?? true,
          attempts: s.attemptLimit ?? 5,
          timeout: s.sessionTimeout ?? 60,
          reviewMode: s.reviewMode || 'ManualAdmin',
          defaultLanguage: s.defaultLanguage || 'en',
        });
      }
    } catch (error) {
      notify(error.message);
    }
  };

  useEffect(() => {
    loadData();
  }, [apiFetch]);

  const tabs = [
    { id: 'students', icon: 'group', label: `Students (${students.length})` },
    { id: 'submissions', icon: 'fact_check', label: `Submissions (${submissions.length})` },
    { id: 'campaigns', icon: 'flag', label: `Campaigns (${campaigns.length})` },
    { id: 'audit', icon: 'history', label: 'Audit Log' },
    { id: 'settings', icon: 'settings', label: 'Settings' },
  ];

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
    if (submissionStatusFilter !== 'all' && submission.status !== submissionStatusFilter) return false;
    if (search && !submission.student.toLowerCase().includes(search) && !submission.lab.toLowerCase().includes(search)) return false;
    return true;
  }), [submissions, submissionQuery, submissionStatusFilter]);

  const submissionsPages = Math.max(1, Math.ceil(filteredSubmissions.length / 12));
  const currentSubmissionPage = Math.min(submissionPage, submissionsPages);
  const visibleSubmissions = filteredSubmissions.slice((currentSubmissionPage - 1) * 12, currentSubmissionPage * 12);

  const toggleLock = async student => {
    try {
      const endpoint = student.status === 'Active' ? 'suspend' : 'reactivate';
      await apiFetch(`/api/admin/students/${student.id}/${endpoint}`, { method: 'POST' });
      await loadData();
      notify(`${student.name} status updated.`);
    } catch (error) {
      notify(error.message);
    }
  };

  const createStudent = async event => {
    event.preventDefault();
    try {
      const result = await apiFetch('/api/admin/students', {
        method: 'POST',
        body: JSON.stringify({
          fullName: createForm.name,
          email: createForm.email,
          studentGroupId: null,
        }),
      });
      setCreatedSecret(result);
      setCreateOpen(false);
      setCreateForm({ name: '', email: '', group: groups[0] });
      await loadData();
      notify(`Account created for ${result.email}!`);
    } catch (error) {
      notify(error.message);
    }
  };

  const handleReviewDecision = async (submission, decision) => {
    try {
      const feedback = decision === 'approve'
        ? 'Approved via Admin Panel.'
        : window.prompt('Enter revision feedback for the student:');
      if (decision !== 'approve' && !feedback) return;

      const endpoint = decision === 'approve' ? 'approve' : 'request-revision';
      await apiFetch(`/api/admin/submissions/${submission.id}/${endpoint}`, {
        method: 'POST',
        body: JSON.stringify({
          feedback,
          expectedRowVersion: submission.rowVersion,
          reviewCommandId: crypto.randomUUID(),
        }),
      });
      await loadData();
      notify(decision === 'approve' ? 'Submission Approved, Points Recorded & Student Notified!' : 'Revision requested & Student Notified.');
    } catch (error) {
      notify(error.message);
    }
  };

  const createCampaign = async event => {
    event.preventDefault();
    try {
      await apiFetch('/api/admin/campaigns', {
        method: 'POST',
        body: JSON.stringify({
          campaignCode: campaignForm.campaignCode.trim(),
          title: campaignForm.title.trim(),
          description: campaignForm.description.trim() || null,
          campaignTrack: campaignForm.campaignTrack,
          tasks: [
            {
              taskCode: `${campaignForm.campaignCode.trim()}-T1`,
              title: 'Initial Reconnaissance & Enumeration',
              brief: 'Identify exposed services and document entry points.',
              stepOrder: 1,
              points: 50,
              isRequired: true,
            },
          ],
        }),
      });
      setCampaignOpen(false);
      setCampaignForm({ campaignCode: '', title: '', description: '', campaignTrack: 'RedTeam' });
      await loadData();
      notify('Campaign created in SQL Server.');
    } catch (error) {
      notify(error.message);
    }
  };

  const publishCampaign = async id => {
    try {
      await apiFetch(`/api/admin/campaigns/${id}/publish`, { method: 'POST' });
      await loadData();
      notify('Campaign published!');
    } catch (error) {
      notify(error.message);
    }
  };

  const assignCampaign = async event => {
    event.preventDefault();
    if (!assignCampaignModal || selectedCampaignStudents.length === 0) return;
    try {
      const res = await apiFetch(`/api/admin/campaigns/${assignCampaignModal.id}/assign`, {
        method: 'POST',
        body: JSON.stringify({ studentIds: selectedCampaignStudents }),
      });
      setAssignCampaignModal(null);
      setSelectedCampaignStudents([]);
      notify(`Campaign assigned to ${res.assigned} student(s).`);
    } catch (error) {
      notify(error.message);
    }
  };

  const saveSettings = async event => {
    event.preventDefault();
    try {
      await apiFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          sequentialUnlock: settings.sequential,
          maxAttempts: Number(settings.attempts),
          sessionTimeoutMinutes: Number(settings.timeout),
          defaultLanguage: settings.defaultLanguage,
          reviewMode: settings.reviewMode,
        }),
      });
      setLanguage(settings.defaultLanguage || language);
      await loadData();
      notify('Platform settings saved to SQL Server.');
    } catch (error) {
      notify(error.message);
    }
  };

  const openStudent = student => setDrawerStudent(student);
  const studentMeta = student => `${student.email} • ${student.group}`;

  return <div className="min-h-screen flex flex-col bg-off-white text-deep-navy"><div className="h-1.5 w-full practon-gradient-bar shrink-0" /><div className="flex-1 flex flex-col lg:flex-row">
    <aside className="w-full lg:w-64 bg-navy text-white flex flex-col justify-between shrink-0 border-b lg:border-b-0 lg:border-e border-navy-medium">
      <div className="p-gutter-lg flex flex-col gap-gutter-lg">
        <div className="flex items-center gap-gutter-sm">
          <OpsMark />
          <div className="flex flex-col">
            <span className="font-headline text-title-md">Cyber Labs Admin</span>
            <span className="font-label text-label-sm text-light-gray">Admin Role Verified</span>
          </div>
        </div>
        <nav aria-label="Admin sections" className="flex flex-row lg:flex-col gap-gutter-xs overflow-x-auto">
          <a href="/admin/panel" className="ops-nav-link"><span className="material-symbols-outlined text-title-md">dashboard</span>Overview</a>
          {tabs.map(tab => (
            <button key={tab.id} type="button" onClick={() => setSection(tab.id)} className={`flex items-center gap-gutter-sm px-3 py-2.5 rounded font-label text-label-lg whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${section === tab.id ? 'bg-brand-orange text-deep-navy font-bold' : 'text-white hover:bg-navy-medium'}`}>
              <span className="material-symbols-outlined text-title-md">{tab.icon}</span>{tab.label}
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
          <span className="w-8 h-8 rounded-full bg-deep-navy text-white font-label text-label-sm flex items-center justify-center">AD</span>
          <div className="flex flex-col">
            <span className="font-label text-label-lg">{user?.fullName || 'Administrator'}</span>
            <span className="font-body text-body-sm text-dark-gray">Platform Administrator</span>
          </div>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <button type="button" onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')} className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded bg-off-white hover:bg-light-gray text-deep-navy border border-light-gray font-label text-label-lg">
            <span className="material-symbols-outlined text-title-md">translate</span>{rtl ? 'English' : 'العربية'}
          </button>
          <button type="button" onClick={async () => { await signOut(); navigate('/login', { replace: true }); }} className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded bg-off-white hover:bg-light-gray text-deep-navy border border-light-gray font-label text-label-lg">
            <span className="material-symbols-outlined text-title-md">logout</span>Logout
          </button>
        </div>
      </header>

      <main className="flex-1 p-gutter-md sm:p-gutter-lg pb-24 max-w-7xl w-full mx-auto flex flex-col gap-gutter-lg">
        {createdSecret && (
          <div className="bg-deep-navy text-white rounded-lg p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md border border-brand-orange">
            <div>
              <div className="font-headline text-title-md text-brand-orange">One-Time Student Password Generated</div>
              <div className="font-body text-body-sm">Student: <strong>{createdSecret.email}</strong> • Password: <code className="bg-navy-medium px-2 py-0.5 rounded font-mono text-brand-orange">{createdSecret.oneTimePassword}</code></div>
            </div>
            <button type="button" onClick={() => setCreatedSecret(null)} className="px-3 py-1 rounded bg-brand-orange text-deep-navy font-label text-label-sm font-bold">Dismiss</button>
          </div>
        )}

        {section === 'students' && (
          <section className="flex flex-col gap-gutter-lg">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <div>
                <h1 className="font-headline text-headline-lg">Students ({students.length})</h1>
                <p className="font-body text-body-sm text-dark-gray">Live SQL Server student accounts managed via ASP.NET Core Identity.</p>
              </div>
              <button type="button" onClick={() => setCreateOpen(true)} className="practon-btn-primary px-gutter-md py-2 rounded font-label text-headline-md font-bold">+ Create Student</button>
            </div>
            <div className="bg-white border border-light-gray rounded-lg p-gutter-md grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
              <input type="search" value={studentSearch} onChange={e => { setStudentSearch(e.target.value); setStudentPage(1); }} placeholder="Search name or email..." className={fieldClass} />
              <select value={groupFilter} onChange={e => { setGroupFilter(e.target.value); setStudentPage(1); }} className={fieldClass}>
                <option value="all">All Groups (3)</option>
                {groups.map(group => <option key={group}>{group}</option>)}
              </select>
              <select value={studentStatusFilter} onChange={e => { setStudentStatusFilter(e.target.value); setStudentPage(1); }} className={fieldClass}>
                <option value="all">All Statuses</option>
                <option>Active</option>
                <option>Locked</option>
              </select>
            </div>
            <div className="bg-white border border-light-gray rounded-lg overflow-x-auto">
              <table className="w-full text-start border-collapse min-w-[860px]">
                <thead>
                  <tr className="border-b border-light-gray bg-off-white font-label text-label-sm text-dark-gray">
                    {['Name', 'Email', 'Group / Class', 'Password State', 'Last Active', 'Status', 'Actions'].map((header, index) => (
                      <th key={header} className={`p-3 ${index === 6 ? 'text-end' : 'text-start'}`}>{header}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-gray font-body text-body-sm">
                  {visibleStudents.map(student => (
                    <tr key={student.id}>
                      <td className="p-3 font-title text-title-md">{student.name}</td>
                      <td className="p-3 font-mono text-mono-sm text-dark-gray">{student.email}</td>
                      <td className="p-3">{student.group}</td>
                      <td className="p-3 font-mono text-mono-sm">{student.mustChangePassword ? 'Must Change' : 'Changed'}</td>
                      <td className="p-3 text-dark-gray">{student.lastActive}</td>
                      <td className="p-3">
                        <span className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${student.status === 'Active' ? 'bg-success-green text-white' : 'bg-error-coral/15 border border-error-coral/40'}`}>
                          {student.status}
                        </span>
                      </td>
                      <td className="p-3 text-end">
                        <div className="inline-flex items-center gap-1">
                          <button type="button" onClick={() => openStudent(student)} className={buttonClass}>Details</button>
                          <button type="button" onClick={() => toggleLock(student)} className={buttonClass}>{student.status === 'Active' ? 'Suspend' : 'Reactivate'}</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={currentStudentPage} pages={studentsPages} total={filteredStudents.length} noun="students" onChange={setStudentPage} />
          </section>
        )}

        {section === 'submissions' && (
          <section className="flex flex-col gap-gutter-md">
            <div>
              <h1 className="font-headline text-headline-lg">Lab Submissions & Manual Review</h1>
              <p className="font-body text-body-sm text-dark-gray">Review student answers, record points in ledger, and notify students.</p>
            </div>
            <div className="bg-white border border-light-gray rounded-lg p-gutter-md grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
              <input type="search" value={submissionQuery} onChange={e => { setSubmissionQuery(e.target.value); setSubmissionPage(1); }} placeholder="Filter by student or lab..." className={fieldClass} />
              <select value={submissionStatusFilter} onChange={e => { setSubmissionStatusFilter(e.target.value); setSubmissionPage(1); }} className={fieldClass}>
                <option value="all">All Statuses</option>
                <option value="PendingReview">PendingReview</option>
                <option value="Approved">Approved</option>
                <option value="NeedsRevision">NeedsRevision</option>
              </select>
            </div>
            <div className="bg-white border border-light-gray rounded-lg overflow-x-auto">
              <table className="w-full text-start border-collapse min-w-[760px]">
                <thead>
                  <tr className="border-b border-light-gray bg-off-white font-label text-label-sm text-dark-gray">
                    {['Student', 'Lab', 'Submitted Answer', 'Time', 'Attempt', 'Status', 'Review'].map((header, index) => (
                      <th key={header} className={`p-3 ${index === 6 ? 'text-end' : 'text-start'}`}>{header}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-gray font-body text-body-sm">
                  {visibleSubmissions.map(row => (
                    <tr key={row.id}>
                      <td className="p-3 font-title text-title-md">{row.student}</td>
                      <td className="p-3 font-mono text-mono-sm">{row.lab}</td>
                      <td className="p-3 font-mono text-mono-sm text-dark-gray">{row.answer}</td>
                      <td className="p-3 text-dark-gray">{row.time}</td>
                      <td className="p-3 font-mono text-mono-sm">#{row.attempt}</td>
                      <td className="p-3">
                        <span className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${row.status === 'Approved' ? 'bg-success-green text-white' : row.status === 'PendingReview' ? 'bg-brand-orange text-deep-navy font-bold' : 'bg-error-coral/15 border border-error-coral/40'}`}>
                          {row.status}
                        </span>
                      </td>
                      <td className="p-3 text-end">
                        {row.status === 'PendingReview' ? (
                          <div className="inline-flex items-center gap-1">
                            <button type="button" onClick={() => handleReviewDecision(row, 'approve')} className="px-2.5 py-1 rounded bg-success-green text-white font-label text-label-sm">Approve</button>
                            <button type="button" onClick={() => handleReviewDecision(row, 'revision')} className={buttonClass}>Revision</button>
                          </div>
                        ) : (
                          <span className="text-dark-gray font-label text-label-sm">Reviewed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={currentSubmissionPage} pages={submissionsPages} total={filteredSubmissions.length} noun="submissions" onChange={setSubmissionPage} />
          </section>
        )}

        {section === 'campaigns' && (
          <section className="flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <div>
                <h1 className="font-headline text-headline-lg">Training Campaigns ({campaigns.length})</h1>
                <p className="font-body text-body-sm text-dark-gray">Multi-step Red Team / Blue Team / Capstone tracks stored in SQL Server.</p>
              </div>
              <button type="button" onClick={() => setCampaignOpen(true)} className="practon-btn-primary px-gutter-md py-2 rounded font-label text-headline-md font-bold">+ Create Campaign</button>
            </div>
            <div className="bg-white border border-light-gray rounded-lg overflow-x-auto">
              <table className="w-full text-start border-collapse min-w-[760px]">
                <thead>
                  <tr className="border-b border-light-gray bg-off-white font-label text-label-sm text-dark-gray">
                    <th className="p-3 text-start">Code</th>
                    <th className="p-3 text-start">Title</th>
                    <th className="p-3 text-start">Track</th>
                    <th className="p-3 text-start">Tasks / Points</th>
                    <th className="p-3 text-start">Status</th>
                    <th className="p-3 text-end">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-gray font-body text-body-sm">
                  {campaigns.length === 0 ? (
                    <tr><td colSpan="6" className="p-gutter-lg text-center text-dark-gray">No campaigns created yet.</td></tr>
                  ) : (
                    campaigns.map(c => (
                      <tr key={c.id}>
                        <td className="p-3 font-mono text-mono-sm">{c.campaignCode}</td>
                        <td className="p-3 font-title text-title-md">{c.title}</td>
                        <td className="p-3">{c.campaignTrack}</td>
                        <td className="p-3 font-mono text-mono-sm">{c.tasksCount} tasks ({c.totalPoints} pts)</td>
                        <td className="p-3">
                          <span className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${c.status === 'Published' ? 'bg-success-green text-white' : 'bg-light-gray text-dark-gray'}`}>{c.status}</span>
                        </td>
                        <td className="p-3 text-end">
                          {c.status !== 'Published' ? (
                            <button type="button" onClick={() => publishCampaign(c.id)} className="px-3 py-1 rounded bg-success-green text-white font-label text-label-sm">Publish</button>
                          ) : (
                            <button type="button" onClick={() => { setAssignCampaignModal(c); setSelectedCampaignStudents([]); }} className="px-3 py-1 rounded bg-deep-navy text-white font-label text-label-sm">Assign</button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {section === 'audit' && (
          <section className="flex flex-col gap-gutter-md">
            <div>
              <h1 className="font-headline text-headline-lg">Security Audit Log ({auditEvents.length})</h1>
              <p className="font-body text-body-sm text-dark-gray">Immutable security and administrative event trail from SQL Server.</p>
            </div>
            <div className="bg-white border border-light-gray rounded-lg overflow-x-auto">
              <table className="w-full text-start border-collapse min-w-[760px]">
                <thead>
                  <tr className="border-b border-light-gray bg-off-white font-label text-label-sm text-dark-gray">
                    <th className="p-3 text-start">Time (UTC)</th>
                    <th className="p-3 text-start">Action</th>
                    <th className="p-3 text-start">Entity</th>
                    <th className="p-3 text-start">Outcome</th>
                    <th className="p-3 text-start">Metadata</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-gray font-body text-body-sm">
                  {auditEvents.map(ev => (
                    <tr key={ev.id}>
                      <td className="p-3 font-mono text-mono-sm text-dark-gray">{new Date(ev.createdUtc).toLocaleString()}</td>
                      <td className="p-3 font-title text-title-sm">{ev.action}</td>
                      <td className="p-3 font-mono text-mono-sm">{ev.entityType} ({ev.entityId})</td>
                      <td className="p-3"><span className="px-2 py-0.5 rounded-full bg-success-green text-white font-label text-label-sm">{ev.outcome}</span></td>
                      <td className="p-3 font-mono text-mono-sm text-dark-gray">{ev.metadataJson || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {section === 'settings' && (
          <section className="flex flex-col gap-gutter-md">
            <div>
              <h1 className="font-headline text-headline-lg">Platform Settings</h1>
              <p className="font-body text-body-sm text-dark-gray">Persisted directly in SQL Server PlatformSettings table.</p>
            </div>
            <form onSubmit={saveSettings} className="bg-white border border-light-gray rounded-lg p-gutter-xl flex flex-col gap-gutter-lg max-w-3xl">
              <label className="flex items-center justify-between gap-gutter-md border-b border-light-gray pb-gutter-md">
                <div>
                  <div className="font-title text-title-md">Sequential Lab Unlock</div>
                  <div className="font-body text-body-sm text-dark-gray">Require students to complete Lab N before unlocking Lab N+1.</div>
                </div>
                <input type="checkbox" checked={settings.sequential} onChange={e => setSettings(c => ({ ...c, sequential: e.target.checked }))} className="h-5 w-5 rounded border-mid-gray text-brand-orange" />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm">Attempts Limit per Lab</span>
                  <input type="number" min="1" max="20" value={settings.attempts} onChange={e => setSettings(c => ({ ...c, attempts: e.target.value }))} className="rounded border border-light-gray px-3 py-2 font-mono text-mono-sm" />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm">Session Timeout (minutes)</span>
                  <input type="number" min="5" max="240" value={settings.timeout} onChange={e => setSettings(c => ({ ...c, timeout: e.target.value }))} className="rounded border border-light-gray px-3 py-2 font-mono text-mono-sm" />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm">Default Platform Language</span>
                  <select value={settings.defaultLanguage} onChange={e => setSettings(c => ({ ...c, defaultLanguage: e.target.value }))} className="rounded border border-light-gray px-3 py-2 font-body text-body-sm">
                    <option value="en">English (LTR)</option>
                    <option value="ar">Arabic (RTL)</option>
                  </select>
                </label>
              </div>
              <div className="flex justify-end pt-gutter-md border-t border-light-gray">
                <button type="submit" className="practon-btn-primary px-gutter-lg py-2.5 rounded font-label text-headline-md font-bold">Save Settings</button>
              </div>
            </form>
          </section>
        )}
      </main>
    </div>
  </div>

    {toast && <div role="status" aria-live="polite" className="fixed bottom-6 end-6 z-50 flex items-center gap-gutter-sm rounded-md px-gutter-md py-3 shadow-lg border bg-deep-navy text-white border-navy-medium"><span className="material-symbols-outlined text-title-md text-brand-orange">check_circle</span><span className="font-body text-body-sm">{toast}</span></div>}

    {createOpen && (
      <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-deep-navy/60 p-gutter-md">
        <form onSubmit={createStudent} className="bg-white w-full max-w-lg rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between"><h2 className="font-headline text-headline-md">Create Student</h2><button type="button" onClick={() => setCreateOpen(false)} className="p-2"><span className="material-symbols-outlined">close</span></button></div>
          <label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-sm">Student name</span><input required value={createForm.name} onChange={e => setCreateForm(c => ({ ...c, name: e.target.value }))} className={fieldClass} /></label>
          <label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-sm">University email</span><input required type="email" value={createForm.email} onChange={e => setCreateForm(c => ({ ...c, email: e.target.value }))} className={fieldClass} /></label>
          <div className="flex justify-end gap-gutter-sm"><button type="button" onClick={() => setCreateOpen(false)} className={buttonClass}>Cancel</button><button type="submit" className="practon-btn-primary px-gutter-md py-2 rounded font-label text-label-lg">Create account</button></div>
        </form>
      </div>
    )}

    {campaignOpen && (
      <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-deep-navy/60 p-gutter-md">
        <form onSubmit={createCampaign} className="bg-white w-full max-w-lg rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between"><h2 className="font-headline text-headline-md">Create Training Campaign</h2><button type="button" onClick={() => setCampaignOpen(false)} className="p-2"><span className="material-symbols-outlined">close</span></button></div>
          <label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-sm">Campaign Code (e.g., CAMP-RED-01)</span><input required value={campaignForm.campaignCode} onChange={e => setCampaignForm(c => ({ ...c, campaignCode: e.target.value }))} className={fieldClass} /></label>
          <label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-sm">Title</span><input required value={campaignForm.title} onChange={e => setCampaignForm(c => ({ ...c, title: e.target.value }))} className={fieldClass} /></label>
          <label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-sm">Track</span><select value={campaignForm.campaignTrack} onChange={e => setCampaignForm(c => ({ ...c, campaignTrack: e.target.value }))} className={fieldClass}><option value="RedTeam">Red Team</option><option value="BlueTeam">Blue Team</option><option value="Capstone">Capstone</option></select></label>
          <label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-sm">Description</span><textarea rows={2} value={campaignForm.description} onChange={e => setCampaignForm(c => ({ ...c, description: e.target.value }))} className={fieldClass} /></label>
          <div className="flex justify-end gap-gutter-sm"><button type="button" onClick={() => setCampaignOpen(false)} className={buttonClass}>Cancel</button><button type="submit" className="practon-btn-primary px-gutter-md py-2 rounded font-label text-label-lg">Create Campaign</button></div>
        </form>
      </div>
    )}

    {assignCampaignModal && (
      <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-deep-navy/60 p-gutter-md">
        <form onSubmit={assignCampaign} className="bg-white w-full max-w-md rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between"><h2 className="font-headline text-headline-md">Assign {assignCampaignModal.campaignCode}</h2><button type="button" onClick={() => setAssignCampaignModal(null)} className="p-2"><span className="material-symbols-outlined">close</span></button></div>
          <div className="max-h-60 overflow-y-auto border border-light-gray rounded divide-y divide-light-gray">
            {students.map(st => (
              <label key={st.id} className="flex items-center gap-3 p-3 cursor-pointer hover:bg-off-white">
                <input type="checkbox" checked={selectedCampaignStudents.includes(st.id)} onChange={() => setSelectedCampaignStudents(prev => prev.includes(st.id) ? prev.filter(x => x !== st.id) : [...prev, st.id])} />
                <div><div className="font-title text-title-sm">{st.name}</div><div className="font-mono text-mono-sm text-dark-gray">{st.email}</div></div>
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-gutter-sm"><button type="button" onClick={() => setAssignCampaignModal(null)} className={buttonClass}>Cancel</button><button type="submit" className="practon-btn-primary px-gutter-md py-2 rounded font-label text-label-lg">Assign Selected</button></div>
        </form>
      </div>
    )}

    {drawerStudent && (
      <div role="dialog" aria-modal="true" onMouseDown={e => { if (e.target === e.currentTarget) setDrawerStudent(null); }} className="fixed inset-0 z-50 flex justify-end bg-deep-navy/60">
        <aside className="bg-white w-full max-w-xl h-full overflow-y-auto p-gutter-xl flex flex-col gap-gutter-md border-s border-light-gray">
          <div className="flex items-start justify-between border-b border-light-gray pb-gutter-md">
            <div><h2 className="font-headline text-headline-md">{drawerStudent.name}</h2><p className="font-body text-body-sm text-dark-gray">{studentMeta(drawerStudent)}</p></div>
            <button type="button" onClick={() => setDrawerStudent(null)} className="p-1.5 rounded hover:bg-off-white"><span className="material-symbols-outlined">close</span></button>
          </div>
          <div className="font-body text-body-sm"><strong>Account ID:</strong> <span className="font-mono text-mono-sm">{drawerStudent.id}</span></div>
          <div className="font-body text-body-sm"><strong>Status:</strong> {drawerStudent.status}</div>
        </aside>
      </div>
    )}
  </div>;
}

function Pagination({ page, pages, total, noun, onChange }) {
  return <div className="flex items-center justify-between gap-gutter-md"><span className="font-body text-body-sm text-dark-gray tabular-nums">Page {page} of {pages} ({total} {noun})</span><div className="flex items-center gap-gutter-sm"><button type="button" disabled={page <= 1} onClick={() => onChange(v => Math.max(1, v - 1))} className={`${buttonClass} disabled:opacity-50`}>Previous</button><button type="button" disabled={page >= pages} onClick={() => onChange(v => Math.min(pages, v + 1))} className={`${buttonClass} disabled:opacity-50`}>Next</button></div></div>;
}

function OpsMark() {
  return <div dir="ltr" className="shrink-0"><svg width="44" height="44" viewBox="0 0 96 96" fill="none" role="img" aria-label="Practon.co"><defs><linearGradient id="ops-ring-grad" x1="12" y1="8" x2="84" y2="88" gradientUnits="userSpaceOnUse"><stop stopColor="#FA6428" /><stop offset=".5" stopColor="#FC592D" /><stop offset="1" stopColor="#FD3846" /></linearGradient><linearGradient id="ops-arrow-grad"><stop stopColor="#FA6428" /><stop offset="1" stopColor="#FD3846" /></linearGradient></defs><circle cx="48" cy="48" r="38" stroke="url(#ops-ring-grad)" strokeWidth="7" fill="#fff" /><circle cx="48" cy="48" r="27" fill="#0F1632" /><path d="M39 62V34h12.5c6 0 10 3.5 10 9s-4 9-10 9H45v10h-6Z" fill="#fff" /><path d="M45 40v6h6c2.8 0 4.5-1.2 4.5-3S53.8 40 51 40h-6Z" fill="#0F1632" /><path d="M52 43h13m0 0-5-4.5m5 4.5L60 47.5" stroke="url(#ops-arrow-grad)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" /></svg></div>;
}