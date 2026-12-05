import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useRouteSession } from '../auth/AuthProvider.jsx';
import './Lab.css';

export default function Lab() {
  const { user, signOut, apiFetch } = useRouteSession();
  const { labId } = useParams();
  const navigate = useNavigate();
  const numericLabId = Number(labId || 1);
  const [lang, setLang] = useState('en');
  const [labData, setLabData] = useState(null);
  const [revealed, setRevealed] = useState([]);
  const [confirming, setConfirming] = useState(null);
  const [env, setEnv] = useState('stopped');
  const [preview, setPreview] = useState(false);
  const [flag, setFlag] = useState('');
  const [evidenceText, setEvidenceText] = useState('');
  const [alert, setAlert] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const rtl = lang === 'ar';

  const loadLab = async () => {
    try {
      const data = await apiFetch(`/api/student/labs/${numericLabId}`);
      setLabData(data);
    } catch (error) {
      setAlert({ type: 'error', text: error.message });
    }
  };

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    document.title = labData?.version?.title
      ? `Practon Cyber Labs — ${labData.labCode}: ${labData.version.title}`
      : 'Practon Cyber Labs — Lab';
  }, [lang, rtl, labData]);

  useEffect(() => {
    loadLab();
  }, [apiFetch, numericLabId]);

  const version = labData?.version;
  const submissions = labData?.submissions || [];
  const latestSubmission = submissions[0];
  const completed = labData?.assignmentStatus === 'Completed' || latestSubmission?.status === 'Approved';
  const pendingReview = latestSubmission?.status === 'PendingReview';
  const attempts = submissions.length;
  const maxAttempts = version?.maxAttempts || 5;
  const hintsList = version?.hints || [];
  const stepsList = version?.steps || [];

  const beginEnvironment = action => {
    setEnv('starting');
    setPreview(false);
    window.setTimeout(() => {
      setEnv(action === 'reset' ? 'running' : 'running');
    }, 450);
  };

  const stopEnvironment = () => {
    setEnv('stopped');
    setPreview(false);
  };

  const launchEnvironment = () => {
    setPreview(true);
  };

  const revealHint = seq => {
    setRevealed(prev => [...new Set([...prev, seq])]);
    setConfirming(null);
  };

  const submitFlag = async event => {
    event.preventDefault();
    if (completed || pendingReview || submitting) return;
    if (!flag.trim()) {
      setAlert({ type: 'error', text: rtl ? 'أدخل الحل أو العلم قبل الإرسال.' : 'Please enter your answer or flag before submitting.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch(`/api/student/labs/${numericLabId}/submissions`, {
        method: 'POST',
        body: JSON.stringify({
          answer: flag.trim(),
          evidenceText: evidenceText.trim() || null,
          clientSubmissionId: crypto.randomUUID(),
        }),
      });
      setFlag('');
      setEvidenceText('');
      await loadLab();
      setAlert({
        type: 'success',
        text: rtl
          ? `تم إرسال الحل بنجاح (الحالة: ${res.status}). بانتظار مراجعة المشرف.`
          : `Submission recorded (Status: ${res.status}). Awaiting instructor manual review.`,
      });
    } catch (error) {
      setAlert({ type: 'error', text: error.message });
    } finally {
      setSubmitting(false);
    }
  };

  const buttonBase = 'px-3 py-2 rounded font-label text-label-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange';
  const envStopped = env === 'stopped';
  const envStarting = env === 'starting';
  const envRunning = env === 'running';
  const displayName = user?.fullName || user?.name || 'Student';

  return <div className="min-h-screen flex flex-col bg-off-white text-deep-navy">
    <div className="h-1.5 w-full practon-gradient-bar shrink-0" aria-hidden="true" />
    <header className="bg-navy text-white border-b border-navy-medium">
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md"><BrandMark /><Link to="/student/labs-dashboard" className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded bg-navy-medium hover:bg-deep-navy text-white border border-ui-gray/40 font-label text-label-lg transition-colors"><span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>{rtl ? 'العودة للمختبرات' : 'Back to labs'}</Link></div>
        <div className="flex items-center gap-gutter-sm sm:gap-gutter-md"><div className="hidden sm:flex items-center gap-gutter-sm px-3 py-1.5 rounded-full bg-navy-medium border border-deep-navy"><span className="font-body text-body-sm text-white">{displayName}</span></div><button type="button" aria-label="Switch language" onClick={() => setLang(lang === 'en' ? 'ar' : 'en')} className="inline-flex items-center gap-gutter-xs px-3 py-2 rounded bg-navy-medium hover:bg-deep-navy text-white border border-ui-gray/40 font-label text-label-lg transition-colors"><span className="material-symbols-outlined text-title-md" aria-hidden="true">translate</span>{rtl ? 'English' : 'العربية'}</button><button type="button" onClick={async () => { await signOut(); navigate('/login', { replace: true }); }} className="inline-flex items-center gap-gutter-xs px-3 py-2 rounded bg-navy-medium hover:bg-deep-navy text-white border border-ui-gray/40 font-label text-label-lg"><span className="material-symbols-outlined" aria-hidden="true">logout</span><span className="hidden sm:inline">Sign out</span></button></div>
      </div>
    </header>

    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md sm:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
      <section className="bg-white border border-light-gray rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <span className="px-2.5 py-1 rounded bg-deep-navy text-white font-mono text-mono-sm">{labData?.labCode || `Lab #${numericLabId}`}</span>
              <span className="px-2.5 py-1 rounded-full bg-off-white border border-light-gray font-label text-label-sm text-deep-navy">{labData?.systemName || 'Training System'}</span>
              <span className="px-2.5 py-1 rounded-full bg-off-white border border-light-gray font-label text-label-sm text-dark-gray">{labData?.track || 'Security'}</span>
            </div>
            <h1 className="font-headline text-headline-lg text-deep-navy">{version?.title || 'Loading lab...'}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
            <span className="px-3 py-1 rounded-full bg-off-white border border-light-gray font-label text-label-sm text-deep-navy">{version?.difficulty || 'Beginner'}</span>
            <span className="px-3 py-1 rounded-full bg-off-white border border-light-gray font-mono text-mono-sm text-deep-navy tabular-nums">{version?.points || 0} pts</span>
            <span className={`px-3 py-1 rounded-full font-label text-label-sm ${completed ? 'bg-success-green text-white' : pendingReview ? 'bg-brand-orange text-deep-navy font-bold' : 'bg-progress-orange/15 border border-progress-orange/40 text-deep-navy'}`}>
              {completed ? (rtl ? 'مكتمل' : 'Completed') : pendingReview ? (rtl ? 'قيد المراجعة' : 'Pending Review') : (rtl ? 'متاح' : 'Available')}
            </span>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <div className="lg:col-span-7 flex flex-col gap-gutter-md">
          <section className="bg-white border border-light-gray rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-md text-deep-navy">{rtl ? 'الهدف' : 'Objective'}</h2>
              <p className="font-body text-body-md text-dark-gray">{version?.objective || 'Complete the assigned lab scenario and submit your findings.'}</p>
            </div>
            <div className="border-t border-light-gray pt-gutter-md flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-md text-deep-navy">{rtl ? 'وصف المهمة' : 'Task Description'}</h2>
              <p className="font-body text-body-md text-dark-gray whitespace-pre-line">{version?.taskDescription || ''}</p>
              {version?.scopeAndRules && (
                <div className="bg-off-white border border-light-gray rounded p-gutter-md font-body text-body-sm text-deep-navy mt-2">
                  <strong>{rtl ? 'النطاق والقواعد:' : 'Scope & Rules:'}</strong> {version.scopeAndRules}
                </div>
              )}
              {stepsList.length > 0 && (
                <ol className="list-decimal ps-5 mt-2 flex flex-col gap-1 font-body text-body-sm text-dark-gray">
                  {stepsList.map(step => (
                    <li key={step.stepNumber}>{step.instruction}</li>
                  ))}
                </ol>
              )}
            </div>
          </section>

          {hintsList.length > 0 && (
            <section className="bg-white border border-light-gray rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-headline-md text-deep-navy">{rtl ? 'التلميحات' : 'Hints'}</h2>
                <span className="font-mono text-mono-sm text-dark-gray tabular-nums">{`${revealed.length} / ${hintsList.length} revealed`}</span>
              </div>
              <div className="flex flex-col gap-gutter-sm">
                {hintsList.map((hint, idx) => {
                  const id = hint.sequenceNumber || idx + 1;
                  const isRevealed = revealed.includes(id);
                  return (
                    <article key={id} className="border border-light-gray rounded-md p-gutter-md bg-off-white flex flex-col gap-gutter-sm">
                      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                        <span className="font-label text-label-lg text-deep-navy">{`Hint ${id}`}</span>
                        <button type="button" disabled={isRevealed} onClick={() => setConfirming(id)} className={`px-3 py-1.5 rounded border font-label text-label-sm ${isRevealed ? 'bg-light-gray text-deep-navy border-mid-gray cursor-not-allowed opacity-60' : 'bg-white hover:bg-light-gray text-deep-navy border-light-gray'}`}>
                          {isRevealed ? 'Revealed' : 'Reveal Hint'}
                        </button>
                      </div>
                      {confirming === id && (
                        <div className="flex items-center justify-between gap-gutter-sm bg-white border border-light-gray rounded p-gutter-sm">
                          <span className="font-body text-body-sm text-dark-gray">Reveal this hint?</span>
                          <div className="flex items-center gap-gutter-xs">
                            <button type="button" onClick={() => setConfirming(null)} className="px-2.5 py-1 rounded bg-off-white text-deep-navy border border-light-gray font-label text-label-sm">Cancel</button>
                            <button type="button" onClick={() => revealHint(id)} className="px-2.5 py-1 rounded bg-deep-navy text-white font-label text-label-sm">Confirm</button>
                          </div>
                        </div>
                      )}
                      {isRevealed && <p className="font-body text-body-sm text-dark-gray">{hint.hintText}</p>}
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {submissions.length > 0 && (
            <section className="bg-white border border-light-gray rounded-lg p-gutter-lg flex flex-col gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-deep-navy">{rtl ? 'سجل المحاولات' : 'Submission History'}</h2>
              <div className="divide-y divide-light-gray">
                {submissions.map(sub => (
                  <div key={sub.id} className="py-2 flex flex-col gap-1 font-body text-body-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-mono-sm">Attempt #{sub.attemptNumber}: {sub.answerPreview}</span>
                      <span className={`px-2 py-0.5 rounded-full font-label text-label-sm ${sub.status === 'Approved' ? 'bg-success-green text-white' : sub.status === 'PendingReview' ? 'bg-brand-orange text-deep-navy font-bold' : 'bg-error-coral/15 border border-error-coral/40'}`}>{sub.status}</span>
                    </div>
                    {sub.reviewerFeedback && <div className="text-dark-gray"><strong>Reviewer Feedback:</strong> {sub.reviewerFeedback}</div>}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <div className="lg:col-span-5 flex flex-col gap-gutter-md">
          <section className="bg-navy-medium text-white border border-navy rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-white">{rtl ? 'بيئة المختبر' : 'Lab Environment'}</h2>
              <span className="inline-flex items-center gap-gutter-xs px-2.5 py-1 rounded-full bg-deep-navy border border-ui-gray/40 font-label text-label-sm text-light-gray">
                <span className={`w-2 h-2 rounded-full ${envRunning ? 'bg-success-light' : envStarting ? 'bg-progress-orange' : 'bg-ui-gray'}`} aria-hidden="true" />
                <span>{envRunning ? 'Running' : envStarting ? 'Starting...' : 'Stopped'}</span>
              </span>
            </div>
            <div className="bg-deep-navy border border-navy rounded p-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-gray uppercase">Target Endpoint</span>
              <code className="font-mono text-mono-sm text-white">{envRunning ? `https://${(labData?.labCode || 'lab').toLowerCase()}.range.practon.local` : envStarting ? 'Provisioning isolated target...' : 'Start environment to assign target URL'}</code>
            </div>
            <div className="grid grid-cols-3 gap-gutter-sm">
              <button type="button" onClick={() => beginEnvironment('start')} disabled={!envStopped} className={`${buttonBase} text-white ${envStopped ? 'bg-success-green hover:opacity-90' : 'bg-success-green opacity-50 cursor-not-allowed'}`}>Start</button>
              <button type="button" onClick={stopEnvironment} disabled={!envRunning} className={`${buttonBase} bg-deep-navy text-light-gray border border-ui-gray/40 disabled:opacity-50 disabled:cursor-not-allowed`}>Stop</button>
              <button type="button" onClick={() => beginEnvironment('reset')} disabled={!envRunning} className={`${buttonBase} bg-deep-navy text-light-gray border border-ui-gray/40 disabled:opacity-50 disabled:cursor-not-allowed`}>Reset</button>
            </div>
            <button type="button" onClick={launchEnvironment} disabled={!envRunning} className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-3 rounded practon-btn-primary font-label text-headline-md font-bold disabled:opacity-50 disabled:cursor-not-allowed">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">open_in_new</span>Launch System
            </button>
            {preview && (
              <div className="bg-deep-navy border border-brand-orange/50 rounded p-gutter-md flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-brand-orange uppercase">Isolated Target Preview</span>
                <p className="font-body text-body-sm text-light-gray">Target simulated endpoint active. Inspect headers/endpoints as instructed in the task description and submit your captured flag and evidence below.</p>
              </div>
            )}
          </section>

          <section className="bg-white border border-light-gray rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-deep-navy">{rtl ? 'إرسال الحل' : 'Submit Answer & Evidence'}</h2>
              <span className="font-mono text-mono-sm text-dark-gray tabular-nums">{`Attempts: ${attempts} / ${maxAttempts}`}</span>
            </div>
            {alert && (
              <div role="alert" aria-live="assertive" className={`flex items-start gap-gutter-sm rounded-md border px-gutter-md py-3 ${alert.type === 'success' ? 'border-success-green bg-success-green text-white' : 'border-error-coral/40 bg-error-coral/10 text-deep-navy'}`}>
                <span className={`material-symbols-outlined text-title-md shrink-0 mt-0.5 ${alert.type === 'success' ? 'text-white' : 'text-error-coral'}`} aria-hidden="true">{alert.type === 'success' ? 'check_circle' : 'error'}</span>
                <span className="font-body text-body-sm flex-1">{alert.text}</span>
              </div>
            )}
            <form onSubmit={submitFlag} className="flex flex-col gap-gutter-md" noValidate>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-deep-navy">{rtl ? 'العلم أو الإجابة' : 'Flag / Answer'}</span>
                <input type="text" value={flag} onChange={event => setFlag(event.target.value)} disabled={completed || pendingReview} placeholder="FLAG{...}" className="w-full rounded border border-light-gray bg-white px-gutter-md py-3 font-mono text-mono-sm text-deep-navy placeholder:text-dark-gray focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20 focus:outline-none disabled:bg-off-white" />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-deep-navy">{rtl ? 'الدليل أو شرح الخطوات (اختياري)' : 'Evidence / Notes (Optional)'}</span>
                <textarea rows={3} value={evidenceText} onChange={event => setEvidenceText(event.target.value)} disabled={completed || pendingReview} placeholder={version?.evidenceInstructions || 'Describe how you found the vulnerability or paste HTTP header evidence...'} className="w-full rounded border border-light-gray bg-white px-gutter-md py-2 font-body text-body-sm text-deep-navy placeholder:text-dark-gray focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20 focus:outline-none disabled:bg-off-white" />
              </label>
              <button type="submit" disabled={completed || pendingReview || submitting} className="w-full practon-btn-primary rounded px-gutter-lg py-3 font-label text-headline-md font-bold transition-colors disabled:opacity-60">
                {completed ? 'Lab Approved' : pendingReview ? 'Pending Instructor Review' : submitting ? 'Submitting...' : 'Submit Flag'}
              </button>
            </form>
          </section>

          <nav aria-label="Lab navigation" className="grid grid-cols-1 gap-gutter-sm">
            <Link to="/student/labs-dashboard" className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-3 rounded bg-off-white hover:bg-light-gray text-deep-navy border border-light-gray font-label text-label-lg transition-colors">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">chevron_left</span>{rtl ? 'العودة للوحة المختبرات' : 'Back to Labs Dashboard'}
            </Link>
          </nav>
        </div>
      </div>
    </main>

    <footer className="border-t border-light-gray bg-white py-gutter-md px-gutter-md sm:px-gutter-lg"><div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-gutter-sm"><span className="inline-flex items-center gap-gutter-xs font-body text-body-sm text-dark-gray"><span className="material-symbols-outlined text-success-green text-title-md" aria-hidden="true">verified_user</span>Lab systems run in an isolated network.</span><span className="font-label text-label-sm text-dark-gray">Practon Cyber Labs</span></div></footer>
  </div>;
}

function BrandMark() {
  return <div dir="ltr" className="shrink-0"><svg width="40" height="40" viewBox="0 0 96 96" fill="none" role="img" aria-label="Practon.co"><defs><linearGradient id="lab-ring-grad" x1="12" y1="8" x2="84" y2="88" gradientUnits="userSpaceOnUse"><stop stopColor="#FA6428"/><stop offset=".5" stopColor="#FC592D"/><stop offset="1" stopColor="#FD3846"/></linearGradient><linearGradient id="lab-arrow-grad"><stop stopColor="#FA6428"/><stop offset="1" stopColor="#FD3846"/></linearGradient></defs><circle cx="48" cy="48" r="38" stroke="url(#lab-ring-grad)" strokeWidth="7" fill="#fff"/><circle cx="48" cy="48" r="27" fill="#0F1632"/><path d="M39 62V34h12.5c6 0 10 3.5 10 9s-4 9-10 9H45v10h-6Z" fill="#fff"/><path d="M45 40v6h6c2.8 0 4.5-1.2 4.5-3S53.8 40 51 40h-6Z" fill="#0F1632"/><path d="M52 43h13m0 0-5-4.5m5 4.5L60 47.5" stroke="url(#lab-arrow-grad)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/></svg></div>;
}