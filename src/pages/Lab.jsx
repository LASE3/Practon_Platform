import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useRouteSession } from '../auth/AuthProvider.jsx';
import './Lab.css';

const VALID_FLAG = 'PRACTON{sql1_byp4ss_l0g1n_2026}';
const copy = {
  en: {
    backToLabs:'Back to labs', studentName:'Tariq Al-Mansoor', points:'320 pts', systemBadge:'System 2: Auth & Session Security', categoryChip:'SQL Injection', labTitle:'Lab 7: SQL Injection in Login Form', diffChip:'Medium', sysProgressLabel:'System 2 Progress:', completed:'7 / 12 completed', objectiveHeading:'Objective', objectiveBody:"Exploit an unsanitized SQL query in the target portal's authentication endpoint to bypass password verification and retrieve the administrator session flag.", taskHeading:'Task Description', taskBody1:'The target application builds its login query by concatenating the submitted username directly into a SQL statement without parameterized bindings.', taskBody2:'Start the lab container on the right, authenticate as the administrator account without knowing its password, and copy the flag displayed on the admin dashboard.', hintsHeading:'Hints', revealHint:'Reveal Hint', confirmHintText:'Reveal this hint?', cancel:'Cancel', confirm:'Confirm', revealedCount:n=>`${n} / 3 revealed`, hint1Title:'Hint 1 — Commenting out the password check', hint1:'Try closing the single quote in the email field and appending a SQL comment (--) so the password clause is ignored.', hint2Title:'Hint 2 — Targeting the admin row', hint2:"Use admin@practon.local' -- as the email input with any non-empty password.", hint3Title:'Hint 3 — Flag format verification', hint3:'Demo flag for testing:', resourcesHeading:'Learning Resources', envHeading:'Lab Environment', targetUrlLabel:'Target Endpoint', start:'Start', stop:'Stop', reset:'Reset', launchSystemBtn:'Launch System', stopped:'Stopped', starting:'Starting...', running:'Running', startPrompt:'Start environment to assign target URL', provisioning:'Provisioning isolated container...', previewTitle:'Isolated Target Preview', previewText:'Target container running at', previewInstruction:'Bypass login to capture flag:', flagHeading:'Submit Flag', attempts:n=>`Attempts: ${n} / 5`, flagInputLabel:'Flag', submitFlagBtn:'Submit Flag', enterFlag:'Please enter a flag before submitting.', correctFlag:'Correct flag! +20 points added. Lab 8 is now unlocked.', maxAttempts:'Maximum attempts reached. Reset the lab environment or review Hint 3.', incorrect:n=>`Incorrect flag. ${n} attempts remaining.`, prevLabBtn:'Previous Lab', nextLabBtn:'Next Lab', footerSecurityNote:'Lab systems run in an isolated network.', toggleLangLabel:'العربية', completedStatus:'Completed', completeCount:'8 / 12 completed', nextLab:'Next Lab', menuBook:'OWASP SQL Injection Prevention Cheat Sheet', parameterGuide:'Parameterized Queries & Prepared Statements Guide', targetPreviewText:'Isolated practice only. This page simulates lab controls and does not connect to a live target.'
  },
  ar: {
    backToLabs:'العودة للمختبرات', studentName:'طارق المنصور', points:'320 نقطة', systemBadge:'النظام 2: أمن المصادقة والجلسات', categoryChip:'حقن SQL', labTitle:'المختبر 7: حقن SQL في نموذج تسجيل الدخول', diffChip:'متوسط', sysProgressLabel:'تقدم النظام 2:', completed:'7 / 12 مكتمل', objectiveHeading:'الهدف', objectiveBody:'استغلال استعلام SQL غير مُعقّم في نقطة المصادقة لتجاوز التحقق من كلمة المرور واستخراج علم جلسة المشرف.', taskHeading:'وصف المهمة', taskBody1:'يبني التطبيق المستهدف استعلام الدخول بدمج البريد الإلكتروني مباشرة دون استعلامات مُعدّة مسبقاً.', taskBody2:'شغّل حاوية المختبر على اليسار، وسجّل الدخول كمشرف دون معرفة كلمة المرور، ثم انسخ العلم الظاهر في لوحة المشرف.', hintsHeading:'التلميحات', revealHint:'إظهار التلميح', confirmHintText:'هل تريد إظهار هذا التلميح؟', cancel:'إلغاء', confirm:'تأكيد', revealedCount:n=>`${n} / 3 تم إظهارها`, hint1Title:'التلميح 1 — تعطيل التحقق من كلمة المرور', hint1:'أغلق علامة الاقتباس في حقل البريد وأضف تعليق SQL (--) لتجاهل شرط كلمة المرور.', hint2Title:'التلميح 2 — استهداف حساب المشرف', hint2:"استخدم admin@practon.local' -- كقيمة للبريد مع أي كلمة مرور غير فارغة.", hint3Title:'التلميح 3 — التحقق من صيغة العلم', hint3:'العلم التجريبي للاختبار:', resourcesHeading:'مصادر التعلم', envHeading:'بيئة المختبر', targetUrlLabel:'نقطة النهاية المستهدفة', start:'تشغيل', stop:'إيقاف', reset:'إعادة ضبط', launchSystemBtn:'تشغيل النظام', stopped:'متوقف', starting:'جارٍ التشغيل...', running:'يعمل', startPrompt:'ابدأ البيئة لتعيين عنوان الهدف', provisioning:'جارٍ تجهيز الحاوية المعزولة...', previewTitle:'معاينة الهدف المعزول', previewText:'الحاوية تعمل على', previewInstruction:'تجاوز تسجيل الدخول للحصول على العلم:', flagHeading:'إرسال العلم', attempts:n=>`المحاولات: ${n} / 5`, flagInputLabel:'العلم', submitFlagBtn:'إرسال العلم', enterFlag:'أدخل العلم قبل الإرسال.', correctFlag:'العلم صحيح! أُضيفت 20 نقطة وتم فتح المختبر 8.', maxAttempts:'تم بلوغ الحد الأقصى للمحاولات. أعد ضبط البيئة أو راجع التلميح 3.', incorrect:n=>`العلم غير صحيح. تبقت ${n} محاولات.`, prevLabBtn:'المختبر السابق', nextLabBtn:'المختبر التالي', footerSecurityNote:'تعمل أنظمة المختبرات داخل شبكة معزولة.', toggleLangLabel:'English', completedStatus:'مكتمل', completeCount:'8 / 12 مكتمل', nextLab:'المختبر التالي', menuBook:'دليل OWASP لمنع حقن SQL', parameterGuide:'دليل الاستعلامات المجهزة والمعاملات', targetPreviewText:'تدريب معزول فقط. تحاكي هذه الصفحة أدوات المختبر ولا تتصل بهدف مباشر.'
  }
};

const hints = [
  { titleKey:'hint1Title', bodyKey:'hint1' },
  { titleKey:'hint2Title', bodyKey:'hint2' },
  { titleKey:'hint3Title', bodyKey:'hint3' },
];

export default function Lab() {
  const { user, signOut, apiFetch } = useRouteSession();
  const { labId } = useParams();
  const navigate = useNavigate();
  const labNumber = Number(labId || 7);
  const [lang, setLang] = useState('en');
  const [labData, setLabData] = useState(null);
  const [revealed, setRevealed] = useState([]);
  const [confirming, setConfirming] = useState(null);
  const [env, setEnv] = useState('stopped');
  const [preview, setPreview] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [flag, setFlag] = useState('');
  const [alert, setAlert] = useState(null);
  const [completed, setCompleted] = useState(false);
  const t = copy[lang];
  const rtl = lang === 'ar';
  const lab = labData?.lab;
  const system = labData?.system;
  const expectedFlag = labNumber === 7 ? VALID_FLAG : `PRACTON{practon_lab_${labNumber}_2026}`;
  const systemCompleted = system?.labs?.filter(number => (labData?.completedLabs || []).includes(number)).length || 0;
  const systemTotal = system?.labCount || 12;

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    document.title = lab ? `Practon Cyber Labs — Lab ${lab.number}: ${lab.title}` : 'Practon Cyber Labs — Lab';
  }, [lang, rtl, lab]);

  useEffect(() => {
    let active = true;
    apiFetch(`/api/student/labs/${labNumber}`).then(data => {
      if (!active) return;
      setLabData(data);
      setRevealed(data.state?.revealedHints || []);
      setAttempts(data.state?.attempts || 0);
      setCompleted(Boolean(data.state?.completed));
      setEnv(data.environment?.state || 'stopped');
    }).catch(error => setAlert({ type:'error', text:error.message }));
    return () => { active = false; };
  }, [apiFetch, labNumber]);

  const beginEnvironment = async action => {
    setEnv('starting');
    setPreview(false);
    try {
      const data = await apiFetch(`/api/student/labs/${labNumber}/environment/${action}`, { method:'POST' });
      if (action === 'reset') { setAttempts(0); setRevealed([]); }
      window.setTimeout(() => setEnv(data.environment.state), 350);
    } catch (error) {
      setEnv('stopped');
      setAlert({ type:'error', text:error.message });
    }
  };
  const stopEnvironment = async () => {
    try {
      const data = await apiFetch(`/api/student/labs/${labNumber}/environment/stop`, { method:'POST' });
      setEnv(data.environment.state); setPreview(false);
    } catch (error) { setAlert({ type:'error', text:error.message }); }
  };
  const launchEnvironment = async () => {
    try {
      await apiFetch(`/api/student/labs/${labNumber}/environment/launch`, { method:'POST' });
      setPreview(true);
    } catch (error) { setAlert({ type:'error', text:error.message }); }
  };
  const revealHint = async id => {
    try {
      const data = await apiFetch(`/api/student/labs/${labNumber}/hints/${id}/reveal`, { method:'POST' });
      setRevealed(data.revealedHints || []);
      setConfirming(null);
    } catch (error) { setAlert({ type:'error', text:error.message }); }
  };
  const submitFlag = async event => {
    event.preventDefault();
    if (completed) return;
    if (!flag.trim()) { setAlert({ type:'error', text:t.enterFlag }); return; }
    try {
      const result = await apiFetch(`/api/student/labs/${labNumber}/submit`, { method:'POST', body:JSON.stringify({ flag:flag.trim() }) });
      setAttempts(result.attempts || 0);
      if (result.correct) {
        setCompleted(true);
        setLabData(current=>current?{...current,points:(current.points||0)+result.points}:current);
        setLabData(current=>current?{...current,completedLabs:[...new Set([...(current.completedLabs||[]),labNumber])]}:current);
        setAlert({ type:'success', text:t.correctFlag.replace('+20', `+${result.points}`) });
      } else {
        setAlert({ type:'error', text:result.remaining===0?t.maxAttempts:t.incorrect(result.remaining) });
      }
    } catch (error) { setAlert({ type:'error', text:error.message }); }
  };
  const buttonBase = 'px-3 py-2 rounded font-label text-label-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange';
  const envStopped = env === 'stopped';
  const envStarting = env === 'starting';
  const envRunning = env === 'running';

  return <div className="min-h-screen flex flex-col bg-off-white text-deep-navy">
    <div className="h-1.5 w-full practon-gradient-bar shrink-0" aria-hidden="true" />
    <header className="bg-navy text-white border-b border-navy-medium">
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md"><BrandMark /><Link to="/student/labs-dashboard" className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded bg-navy-medium hover:bg-deep-navy text-white border border-ui-gray/40 font-label text-label-lg transition-colors"><span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>{t.backToLabs}</Link></div>
        <div className="flex items-center gap-gutter-sm sm:gap-gutter-md"><div className="hidden sm:flex items-center gap-gutter-sm px-3 py-1.5 rounded-full bg-navy-medium border border-deep-navy"><span className="font-body text-body-sm text-white">{user?.name || t.studentName}</span><span className="text-ui-gray" aria-hidden="true">•</span><span className="font-mono text-mono-sm text-brand-orange tabular-nums">{labData?.points ?? 0} pts</span></div><button type="button" aria-label="Switch language" onClick={() => setLang(lang === 'en' ? 'ar' : 'en')} className="inline-flex items-center gap-gutter-xs px-3 py-2 rounded bg-navy-medium hover:bg-deep-navy text-white border border-ui-gray/40 font-label text-label-lg transition-colors"><span className="material-symbols-outlined text-title-md" aria-hidden="true">translate</span>{t.toggleLangLabel}</button><button type="button" onClick={async()=>{await signOut();navigate('/login',{replace:true});}} className="inline-flex items-center gap-gutter-xs px-3 py-2 rounded bg-navy-medium hover:bg-deep-navy text-white border border-ui-gray/40 font-label text-label-lg"><span className="material-symbols-outlined" aria-hidden="true">logout</span><span className="hidden sm:inline">Sign out</span></button></div>
      </div>
    </header>

    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md sm:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
      <section className="bg-white border border-light-gray rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md"><div className="flex flex-col gap-gutter-sm"><div className="flex flex-wrap items-center gap-gutter-sm"><span className="px-2.5 py-1 rounded bg-deep-navy text-white font-mono text-mono-sm">{`Lab ${lab?.number || labNumber}`}</span><span className="px-2.5 py-1 rounded-full bg-off-white border border-light-gray font-label text-label-sm text-deep-navy">{`System ${lab?.systemId || 1}: ${system?.name || t.systemBadge}`}</span><span className="px-2.5 py-1 rounded-full bg-off-white border border-light-gray font-label text-label-sm text-dark-gray">{lab?.category || t.categoryChip}</span></div><h1 className="font-headline text-headline-lg text-deep-navy">{lab?.number === 7 ? t.labTitle : `Lab ${lab?.number || labNumber}: ${lab?.title || t.labTitle}`}</h1></div><div className="flex flex-wrap items-center gap-gutter-sm shrink-0"><span className="px-3 py-1 rounded-full bg-off-white border border-light-gray font-label text-label-sm text-deep-navy">{lab?.difficulty || t.diffChip}</span><span className="px-3 py-1 rounded-full bg-off-white border border-light-gray font-mono text-mono-sm text-deep-navy tabular-nums">{lab?.points || 20} pts</span><span className={`px-3 py-1 rounded-full font-label text-label-sm ${completed ? 'bg-success-green text-white' : 'bg-progress-orange/15 border border-progress-orange/40 text-deep-navy'}`}>{completed ? t.completedStatus : t.inProgress}</span></div></div>
        <div className="pt-gutter-sm border-t border-light-gray flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"><div className="flex items-center gap-gutter-sm"><span className="font-label text-label-sm text-dark-gray">{t.sysProgressLabel}</span><span className="font-mono text-mono-sm text-deep-navy tabular-nums">{`${systemCompleted} / ${systemTotal} completed`}</span></div><div className="w-full sm:w-72 h-2.5 rounded-full bg-light-gray overflow-hidden"><div className="h-full practon-gradient-bar rounded-full transition-all" style={{ width:`${Math.round(systemCompleted / systemTotal * 100)}%` }} /></div></div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <div className="lg:col-span-7 flex flex-col gap-gutter-md">
          <section className="bg-white border border-light-gray rounded-lg p-gutter-lg flex flex-col gap-gutter-md"><div className="flex flex-col gap-gutter-xs"><h2 className="font-headline text-headline-md text-deep-navy">{t.objectiveHeading}</h2><p className="font-body text-body-md text-dark-gray">{t.objectiveBody}</p></div><div className="border-t border-light-gray pt-gutter-md flex flex-col gap-gutter-xs"><h2 className="font-headline text-headline-md text-deep-navy">{t.taskHeading}</h2><p className="font-body text-body-md text-dark-gray">{t.taskBody1}</p><pre className="bg-off-white border border-light-gray rounded p-gutter-md font-mono text-mono-sm text-deep-navy overflow-x-auto">SELECT id, role FROM users WHERE email = '$email' AND password = '$password';</pre><p className="font-body text-body-sm text-dark-gray">{t.taskBody2}</p></div></section>

          <section className="bg-white border border-light-gray rounded-lg p-gutter-lg flex flex-col gap-gutter-md"><div className="flex items-center justify-between gap-gutter-sm"><h2 className="font-headline text-headline-md text-deep-navy">{t.hintsHeading}</h2><span className="font-mono text-mono-sm text-dark-gray tabular-nums">{t.revealedCount(revealed.length)}</span></div><div className="flex flex-col gap-gutter-sm">{hints.map((hint, index) => { const id = index + 1; const isRevealed = revealed.includes(id); const canReveal = id === 1 || revealed.includes(id - 1); return <article key={id} className="border border-light-gray rounded-md p-gutter-md bg-off-white flex flex-col gap-gutter-sm"><div className="flex flex-wrap items-center justify-between gap-gutter-sm"><span className="font-label text-label-lg text-deep-navy">{t[hint.titleKey]}</span><button type="button" disabled={!canReveal || isRevealed} onClick={() => setConfirming(id)} className={`px-3 py-1.5 rounded border font-label text-label-sm ${!canReveal || isRevealed ? 'bg-light-gray text-deep-navy border-mid-gray cursor-not-allowed opacity-60' : 'bg-white hover:bg-light-gray text-deep-navy border-light-gray'}`}>{isRevealed ? t.completedStatus : `${t.revealHint} ${id}`}</button></div>{confirming === id && <div className="flex items-center justify-between gap-gutter-sm bg-white border border-light-gray rounded p-gutter-sm"><span className="font-body text-body-sm text-dark-gray">{t.confirmHintText}</span><div className="flex items-center gap-gutter-xs"><button type="button" onClick={() => setConfirming(null)} className="px-2.5 py-1 rounded bg-off-white text-deep-navy border border-light-gray font-label text-label-sm">{t.cancel}</button><button type="button" onClick={() => revealHint(id)} className="px-2.5 py-1 rounded bg-deep-navy text-white font-label text-label-sm">{t.confirm}</button></div></div>}{isRevealed && <p className="font-body text-body-sm text-dark-gray">{t[hint.bodyKey]}{id === 3 && <> <code className="font-mono text-deep-navy">{expectedFlag}</code></>}</p>}</article>; })}</div></section>

          <section className="bg-white border border-light-gray rounded-lg p-gutter-lg flex flex-col gap-gutter-sm"><h2 className="font-headline text-headline-md text-deep-navy">{t.resourcesHeading}</h2><ul className="flex flex-col gap-gutter-xs"><li><a href="https://owasp.org/www-community/attacks/SQL_Injection" target="_blank" rel="noreferrer" className="inline-flex items-center gap-gutter-xs font-body text-body-md text-deep-navy hover:text-brand-orange underline underline-offset-4"><span className="material-symbols-outlined text-title-md" aria-hidden="true">menu_book</span>OWASP SQL Injection Prevention Cheat Sheet</a></li><li><a href="https://cheatsheetseries.owasp.org/cheatsheets/Query_Parameterization_Cheat_Sheet.html" target="_blank" rel="noreferrer" className="inline-flex items-center gap-gutter-xs font-body text-body-md text-deep-navy hover:text-brand-orange underline underline-offset-4"><span className="material-symbols-outlined text-title-md" aria-hidden="true">code</span>{t.parameterGuide}</a></li></ul></section>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-gutter-md">
          <section className="bg-navy-medium text-white border border-navy rounded-lg p-gutter-lg flex flex-col gap-gutter-md"><div className="flex items-center justify-between gap-gutter-sm"><h2 className="font-headline text-headline-md text-white">{t.envHeading}</h2><span className="inline-flex items-center gap-gutter-xs px-2.5 py-1 rounded-full bg-deep-navy border border-ui-gray/40 font-label text-label-sm text-light-gray"><span className={`w-2 h-2 rounded-full ${envRunning ? 'bg-success-light' : envStarting ? 'bg-progress-orange' : 'bg-ui-gray'}`} aria-hidden="true"/><span>{envRunning ? t.running : envStarting ? t.starting : t.stopped}</span></span></div>
            <div className="bg-deep-navy border border-navy rounded p-gutter-md flex flex-col gap-gutter-xs"><span className="font-label text-label-sm text-light-gray uppercase">{t.targetUrlLabel}</span><code className="font-mono text-mono-sm text-white">{envRunning ? (labData?.environment?.targetUrl || `https://lab${labNumber}.range.practon.local`) : envStarting ? t.provisioning : t.startPrompt}</code></div>
            <div className="grid grid-cols-3 gap-gutter-sm"><button type="button" onClick={() => beginEnvironment('start')} disabled={!envStopped} className={`${buttonBase} text-white ${envStopped ? 'bg-success-green hover:opacity-90' : 'bg-success-green opacity-50 cursor-not-allowed'}`}>{t.start}</button><button type="button" onClick={stopEnvironment} disabled={!envRunning} className={`${buttonBase} bg-deep-navy text-light-gray border border-ui-gray/40 disabled:opacity-50 disabled:cursor-not-allowed`}>{t.stop}</button><button type="button" onClick={() => beginEnvironment('reset')} disabled={!envRunning} className={`${buttonBase} bg-deep-navy text-light-gray border border-ui-gray/40 disabled:opacity-50 disabled:cursor-not-allowed`}>{t.reset}</button></div>
            <button type="button" onClick={launchEnvironment} disabled={!envRunning} className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-3 rounded practon-btn-primary font-label text-headline-md font-bold disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"><span className="material-symbols-outlined text-title-md" aria-hidden="true">open_in_new</span>{t.launchSystemBtn}</button>
            {preview && <div className="bg-deep-navy border border-brand-orange/50 rounded p-gutter-md flex flex-col gap-gutter-xs"><span className="font-label text-label-sm text-brand-orange uppercase">{t.previewTitle}</span><p className="font-body text-body-sm text-light-gray">{t.previewText} <code className="font-mono text-white">https://lab7.range.practon.local</code>. {t.previewInstruction} <code className="font-mono text-white">{expectedFlag}</code></p><p className="text-xs text-light-gray">{t.targetPreviewText}</p></div>}
          </section>

          <section className="bg-white border border-light-gray rounded-lg p-gutter-lg flex flex-col gap-gutter-md"><div className="flex items-center justify-between gap-gutter-sm"><h2 className="font-headline text-headline-md text-deep-navy">{t.flagHeading}</h2><span className="font-mono text-mono-sm text-dark-gray tabular-nums">{t.attempts(attempts)}</span></div>{alert && <div role="alert" aria-live="assertive" className={`flex items-start gap-gutter-sm rounded-md border px-gutter-md py-3 ${alert.type === 'success' ? 'border-success-green bg-success-green text-white' : 'border-error-coral/40 bg-error-coral/10 text-deep-navy'}`}><span className={`material-symbols-outlined text-title-md shrink-0 mt-0.5 ${alert.type === 'success' ? 'text-white' : 'text-error-coral'}`} aria-hidden="true">{alert.type === 'success' ? 'check_circle' : 'error'}</span><span className="font-body text-body-sm flex-1">{alert.text}</span></div>}<form onSubmit={submitFlag} className="flex flex-col gap-gutter-md" noValidate><label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-lg text-deep-navy">{t.flagInputLabel}</span><input type="text" value={flag} onChange={event => setFlag(event.target.value)} placeholder="PRACTON{...}" className="w-full rounded border border-light-gray bg-white px-gutter-md py-3 font-mono text-mono-sm text-deep-navy placeholder:text-dark-gray focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20 focus:outline-none" /></label><button type="submit" disabled={completed} className="w-full practon-btn-primary rounded px-gutter-lg py-3 font-label text-headline-md font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange focus-visible:ring-offset-2 disabled:opacity-60">{t.submitFlagBtn}</button></form></section>

          <nav aria-label="Lab navigation" className="grid grid-cols-2 gap-gutter-sm"><Link to="/student/labs-dashboard" className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-3 rounded bg-off-white hover:bg-light-gray text-deep-navy border border-light-gray font-label text-label-lg transition-colors"><span className="material-symbols-outlined text-title-md" aria-hidden="true">chevron_left</span>{t.prevLabBtn}</Link><button type="button" onClick={() => navigate(`/student/labs/${labNumber + 1}`)} disabled={!completed} className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-3 rounded bg-deep-navy text-white font-label text-label-lg disabled:bg-light-gray disabled:text-dark-gray disabled:border disabled:border-mid-gray disabled:cursor-not-allowed">{t.nextLab}<span className="material-symbols-outlined text-title-md" aria-hidden="true">chevron_right</span></button></nav>
        </div>
      </div>
    </main>

    <footer className="border-t border-light-gray bg-white py-gutter-md px-gutter-md sm:px-gutter-lg"><div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-gutter-sm"><span className="inline-flex items-center gap-gutter-xs font-body text-body-sm text-dark-gray"><span className="material-symbols-outlined text-success-green text-title-md" aria-hidden="true">verified_user</span>{t.footerSecurityNote}</span><span className="font-label text-label-sm text-dark-gray">Practon Cyber Labs</span></div></footer>
  </div>;
}

function BrandMark() {
  return <div dir="ltr" className="shrink-0"><svg width="40" height="40" viewBox="0 0 96 96" fill="none" role="img" aria-label="Practon.co"><defs><linearGradient id="lab-ring-grad" x1="12" y1="8" x2="84" y2="88" gradientUnits="userSpaceOnUse"><stop stopColor="#FA6428"/><stop offset=".5" stopColor="#FC592D"/><stop offset="1" stopColor="#FD3846"/></linearGradient><linearGradient id="lab-arrow-grad"><stop stopColor="#FA6428"/><stop offset="1" stopColor="#FD3846"/></linearGradient></defs><circle cx="48" cy="48" r="38" stroke="url(#lab-ring-grad)" strokeWidth="7" fill="#fff"/><circle cx="48" cy="48" r="27" fill="#0F1632"/><path d="M39 62V34h12.5c6 0 10 3.5 10 9s-4 9-10 9H45v10h-6Z" fill="#fff"/><path d="M45 40v6h6c2.8 0 4.5-1.2 4.5-3S53.8 40 51 40h-6Z" fill="#0F1632"/><path d="M52 43h13m0 0-5-4.5m5 4.5L60 47.5" stroke="url(#lab-arrow-grad)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/></svg></div>;
}

