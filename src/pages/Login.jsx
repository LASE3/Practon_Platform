import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider.jsx';
import './Login.css';

const translations = {
  en: {
    panelEyebrow: 'Practon Cyber Labs', panelTitle: 'Hands-on university cybersecurity range', panelSubtitle: 'Practice offensive and defensive techniques inside isolated, instructor-managed environments.', statSystems: 'Vulnerable systems', statLabs: 'Vulnerability labs', tagline: 'LEARN • BUILD • ACHIEVE', accessBadgeText: 'Admin-provisioned access', formTitle: 'Sign in to your lab account', formSubtitle: 'Enter the credentials provided by your university administrator.', emailLabel: 'Email', passwordLabel: 'Password', forgotLink: 'Forgot password?', signInBtn: 'Sign in', signingInBtn: 'Signing in...', adminOnlyNote: 'Accounts are created by an administrator only. Need access? Contact your course instructor.', forgotTitle: 'Request password reset', forgotDesc: 'Password resets are reviewed and issued by your lab administrator. Submit your university email to notify them.', backToSignIn: 'Back to sign in', sendRequestBtn: 'Send admin request', forgotSuccess: 'Reset request sent to the lab administrator for ', errEmailRequired: 'Please enter your university email.', errEmailInvalid: 'Enter a valid email address.', errPasswordRequired: 'Please enter your password.', errWrongCreds: 'Invalid email or password.', errAttemptsLeft: 'attempts remaining before rate-limit lockout.', errRateLimited: 'Too many failed sign-in attempts. Account rate-limited for 30 seconds.', errLockedAccount: 'This account is locked by an administrator. Please contact your lab coordinator.', showPass: 'Show password', hidePass: 'Hide password', toggleLangLabel: 'العربية',
    changePassTitle: 'Set Your Personal Password', changePassDesc: 'First-time sign-in requires replacing your one-time password before accessing labs.', newPassLabel: 'New Password (min 12 chars, upper, lower, digit, symbol)', confirmPassLabel: 'Confirm New Password', savePassBtn: 'Save & Continue to Labs', savingPassBtn: 'Updating...', errPassMismatch: 'Passwords do not match.', errPassShort: 'Password must be at least 12 characters.'
  },
  ar: {
    panelEyebrow: 'مختبرات براكتون للأمن السيبراني', panelTitle: 'بيئة تدريب جامعية عملية للأمن السيبراني', panelSubtitle: 'تدرّب على تقنيات الهجوم والدفاع داخل أنظمة معزولة وتحت إشراف أكاديمي.', statSystems: 'نظاماً قابلاً للاختبار', statLabs: 'مختبراً للثغرات', tagline: 'تعلّم • ابنِ • أنجز', accessBadgeText: 'حسابات مُنشأة عبر المشرف فقط', formTitle: 'تسجيل الدخول إلى حساب المختبر', formSubtitle: 'أدخل بيانات الدخول المُسلّمة لك من مشرف القسم.', emailLabel: 'البريد الإلكتروني', passwordLabel: 'كلمة المرور', forgotLink: 'نسيت كلمة المرور؟', signInBtn: 'تسجيل الدخول', signingInBtn: 'جارٍ تسجيل الدخول...', adminOnlyNote: 'يتم إنشاء الحسابات بواسطة المشرف فقط. لطلب حساب تواصل مع مدرّس المادة.', forgotTitle: 'طلب إعادة تعيين كلمة المرور', forgotDesc: 'تُراجع طلبات إعادة التعيين عبر مشرف المختبر. أدخل بريدك الجامعي لإرسال إشعار له.', backToSignIn: 'العودة لتسجيل الدخول', sendRequestBtn: 'إرسال طلب للمشرف', forgotSuccess: 'تم إرسال طلب إعادة تعيين كلمة المرور إلى مشرف المختبر للبريد: ', errEmailRequired: 'يرجى إدخال البريد الإلكتروني الجامعي.', errEmailInvalid: 'يرجى إدخال بريد إلكتروني صحيح.', errPasswordRequired: 'يرجى إدخال كلمة المرور.', errWrongCreds: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.', errAttemptsLeft: 'محاولات متبقية قبل الحظر المؤقت.', errRateLimited: 'تم تجاوز الحد المسموح للمحاولات. تم تقييد الدخول لمدة 30 ثانية.', errLockedAccount: 'هذا الحساب مقفل من قِبل المشرف. يرجى التواصل مع منسق المختبر.', showPass: 'إظهار كلمة المرور', hidePass: 'إخفاء كلمة المرور', toggleLangLabel: 'English',
    changePassTitle: 'تعيين كلمة المرور الشخصية', changePassDesc: 'يتطلب الدخول الأول استبدال كلمة المرور المؤقتة بكلمة مرور جديدة قبل الوصول للمختبرات.', newPassLabel: 'كلمة المرور الجديدة (12 حرفاً على الأقل، حرف كبير وصغير ورقم ورمز)', confirmPassLabel: 'تأكيد كلمة المرور الجديدة', savePassBtn: 'حفظ والمتابعة للمختبرات', savingPassBtn: 'جارٍ الحفظ...', errPassMismatch: 'كلمتا المرور غير متطابقتين.', errPassShort: 'يجب أن تتكون كلمة المرور من 12 حرفاً على الأقل.'
  }
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Logo() {
  return <svg width="210" height="96" viewBox="0 0 210 96" fill="none" role="img" aria-labelledby="logo-title">
    <title id="logo-title">Practon.co</title>
    <defs>
      <linearGradient id="ring-grad" x1="12" y1="8" x2="84" y2="88" gradientUnits="userSpaceOnUse"><stop stopColor="#FA6428" /><stop offset=".5" stopColor="#FC592D" /><stop offset="1" stopColor="#FD3846" /></linearGradient>
      <linearGradient id="arrow-grad"><stop stopColor="#FA6428" /><stop offset="1" stopColor="#FD3846" /></linearGradient>
    </defs>
    <circle cx="48" cy="48" r="38" stroke="url(#ring-grad)" strokeWidth="6" fill="#fff" /><circle cx="48" cy="48" r="27" fill="#0F1632" />
    <path d="M39 62V34h12.5c6 0 10 3.5 10 9s-4 9-10 9H45v10h-6Z" fill="#fff" /><path d="M45 40v6h6c2.8 0 4.5-1.2 4.5-3s-1.7-3-4.5-3h-6Z" fill="#0F1632" />
    <path d="M52 43h13m0 0-5-4.5m5 4.5L60 47.5" stroke="url(#arrow-grad)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    <text x="98" y="55" fontFamily="Inter,sans-serif" fontSize="25" fontWeight="700" letterSpacing="-.6" fill="#0F1632">Practon</text><path d="M99 36h10l-3.5-3.5m3.5 3.5-3.5 3.5" stroke="url(#arrow-grad)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /><text x="190" y="55" fontFamily="Inter,sans-serif" fontSize="14" fontWeight="700" fill="#FA6428">.co</text>
  </svg>;
}

export default function Login() {
  const { signIn, apiFetch, refreshSession } = useAuth();
  const navigate = useNavigate();
  const [lang, setLang] = useState('en');
  const [view, setView] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pendingRole, setPendingRole] = useState('student');
  const [forgotEmail, setForgotEmail] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [authMessage, setAuthMessage] = useState('');
  const [forgotMessage, setForgotMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const t = translations[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  const clearFeedback = () => { setErrors({}); setAuthMessage(''); };

  const submitLogin = async (event) => {
    event.preventDefault();
    clearFeedback();
    const normalizedEmail = email.trim().toLowerCase();
    const nextErrors = {};
    if (!normalizedEmail) nextErrors.email = t.errEmailRequired;
    else if (!emailPattern.test(normalizedEmail)) nextErrors.email = t.errEmailInvalid;
    if (!password) nextErrors.password = t.errPasswordRequired;
    if (Object.keys(nextErrors).length) { setErrors(nextErrors); return; }

    setLoading(true);
    try {
      const loggedUser = await signIn({ email: normalizedEmail, password });
      setAttempts(0);
      if (loggedUser.mustChangePassword) {
        setPendingRole(loggedUser.role);
        setView('changePassword');
        return;
      }
      navigate(loggedUser.role === 'admin' ? '/admin/panel' : '/student/labs-dashboard', { replace: true });
    } catch (error) {
      if (error.status === 423) setAuthMessage(t.errLockedAccount);
      else if (error.status === 429) setAuthMessage(t.errRateLimited);
      else {
        const failed = attempts + 1;
        if (failed >= 5) { setAttempts(0); setAuthMessage(t.errRateLimited); }
        else { setAttempts(failed); setAuthMessage(error.message || `${t.errWrongCreds} (${5 - failed} ${t.errAttemptsLeft})`); }
      }
    } finally {
      setLoading(false);
    }
  };

  const submitChangePassword = async (event) => {
    event.preventDefault();
    clearFeedback();
    if (newPassword.length < 12) { setAuthMessage(t.errPassShort); return; }
    if (newPassword !== confirmPassword) { setAuthMessage(t.errPassMismatch); return; }

    setLoading(true);
    try {
      await apiFetch('/api/auth/change-initial-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword: password, newPassword }),
      });
      await refreshSession();
      navigate(pendingRole === 'admin' ? '/admin/panel' : '/student/labs-dashboard', { replace: true });
    } catch (error) {
      setAuthMessage(error.message || 'Could not update password.');
    } finally {
      setLoading(false);
    }
  };

  const startForgot = () => { setForgotEmail(email.trim()); setForgotMessage(''); setView('forgot'); };
  const submitForgot = async (event) => {
    event.preventDefault();
    setForgotMessage(`${t.forgotSuccess}${forgotEmail.trim()}`);
  };

  const inputClass = (invalid) => `w-full rounded border ${invalid ? 'border-error-coral' : 'border-light-gray'} bg-white ps-10 pe-gutter-md py-3 font-body text-body-md text-deep-navy placeholder:text-ui-gray focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20 focus:outline-none transition-colors duration-state-change`;

  return <div className="min-h-screen flex flex-col bg-off-white text-deep-navy">
    <div className="h-1.5 w-full practon-gradient-bar shrink-0" aria-hidden="true" />
    <main className="flex-1 flex flex-col items-center justify-center px-gutter-md py-gutter-xl sm:px-gutter-lg">
      <div className="w-full max-w-4xl bg-white border border-light-gray rounded-lg practon-card-shadow overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <aside className="hidden lg:flex lg:col-span-5 bg-deep-navy text-white p-gutter-xl flex-col justify-between">
          <div className="h-1 w-24 practon-gradient-bar rounded-full" aria-hidden="true" />
          <div className="flex flex-col gap-gutter-lg my-gutter-xl">
            <div className="flex flex-col gap-gutter-sm">
              <span className="font-label text-label-sm uppercase tracking-widest text-brand-orange">{t.panelEyebrow}</span>
              <h2 className="font-headline text-headline-lg text-white">{t.panelTitle}</h2>
              <p className="font-body text-body-md text-light-gray">{t.panelSubtitle}</p>
            </div>
            <div className="grid grid-cols-2 gap-gutter-md">
              <div className="bg-navy-medium border border-navy rounded-md p-gutter-md flex flex-col gap-gutter-xs"><span className="font-headline text-headline-lg text-white tabular-nums">11</span><span className="font-body text-body-sm text-light-gray">{t.statSystems}</span></div>
              <div className="bg-navy-medium border border-navy rounded-md p-gutter-md flex flex-col gap-gutter-xs"><span className="font-headline text-headline-lg text-white tabular-nums">135</span><span className="font-body text-body-sm text-light-gray">{t.statLabs}</span></div>
            </div>
          </div>
          <div className="pt-gutter-md border-t border-navy flex items-center justify-between gap-gutter-sm"><span className="font-label text-label-sm tracking-widest text-light-gray">{t.tagline}</span><span className="material-symbols-outlined text-brand-orange text-title-md" aria-hidden="true">shield_lock</span></div>
        </aside>

        <section className="lg:col-span-7 p-gutter-lg sm:p-gutter-xl flex flex-col justify-between gap-gutter-lg bg-white">
          <div className="flex items-center justify-between gap-gutter-md">
            <span className="inline-flex items-center gap-gutter-xs px-2.5 py-1 rounded-full bg-off-white border border-light-gray font-label text-label-sm text-dark-gray"><span className="material-symbols-outlined text-body-md text-brand-orange" aria-hidden="true">verified_user</span>{t.accessBadgeText}</span>
            <button type="button" onClick={() => setLang(lang === 'en' ? 'ar' : 'en')} aria-label="Switch language" className="inline-flex items-center justify-center gap-gutter-xs px-3 py-1.5 rounded bg-off-white hover:bg-light-gray text-deep-navy border border-light-gray font-label text-label-lg transition-colors"><span className="material-symbols-outlined text-title-md" aria-hidden="true">translate</span>{t.toggleLangLabel}</button>
          </div>
          <div className="flex flex-col items-center text-center gap-gutter-sm"><div dir="ltr"><Logo /></div><p className="font-label text-label-sm tracking-widest text-dark-gray uppercase">{t.tagline}</p></div>

          {view === 'login' && <div className="flex flex-col gap-gutter-md">
            <div className="text-center flex flex-col gap-gutter-xs"><h1 className="font-headline text-headline-lg text-deep-navy">{t.formTitle}</h1><p className="font-body text-body-sm text-dark-gray">{t.formSubtitle}</p></div>
            {authMessage && <div role="alert" aria-live="assertive" className="flex items-start gap-gutter-sm rounded-md border border-error-coral/40 bg-error-coral/10 px-gutter-md py-3 text-deep-navy"><span className="material-symbols-outlined text-error-coral text-title-md shrink-0" aria-hidden="true">error</span><span className="font-body text-body-sm flex-1">{authMessage}</span></div>}
            <form onSubmit={submitLogin} className="flex flex-col gap-gutter-md" noValidate>
              <label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-lg text-deep-navy">{t.emailLabel}</span><div className="relative flex items-center"><span className="material-symbols-outlined absolute start-3 text-ui-gray text-title-md pointer-events-none" aria-hidden="true">mail</span><input name="email" type="email" autoComplete="email" inputMode="email" value={email} onChange={e => setEmail(e.target.value)} aria-invalid={!!errors.email} aria-describedby="email-error" placeholder="admin@practon.local" className={inputClass(errors.email)} /></div>{errors.email && <span id="email-error" role="alert" className="font-body text-body-sm text-error-coral">{errors.email}</span>}</label>
              <div className="flex flex-col gap-gutter-xs"><div className="flex items-center justify-between gap-gutter-sm"><label htmlFor="password-input" className="font-label text-label-lg text-deep-navy">{t.passwordLabel}</label><button type="button" onClick={startForgot} className="font-label text-label-lg text-deep-navy hover:text-brand-orange underline underline-offset-4">{t.forgotLink}</button></div><div className="relative flex items-center"><span className="material-symbols-outlined absolute start-3 text-ui-gray text-title-md pointer-events-none" aria-hidden="true">lock</span><input id="password-input" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} aria-invalid={!!errors.password} aria-describedby="password-error" placeholder="••••••••••••" className={`${inputClass(errors.password)} pe-12`} /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? t.hidePass : t.showPass} aria-pressed={showPassword} className="absolute end-2 inline-flex items-center justify-center p-gutter-sm rounded text-dark-gray hover:text-deep-navy hover:bg-off-white"><span className="material-symbols-outlined text-title-md" aria-hidden="true">{showPassword ? 'visibility_off' : 'visibility'}</span></button></div>{errors.password && <span id="password-error" role="alert" className="font-body text-body-sm text-error-coral">{errors.password}</span>}</div>
              <button type="submit" disabled={loading} className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded practon-btn-primary font-label text-headline-md font-bold transition-opacity focus-visible:ring-2 focus-visible:ring-brand-orange disabled:opacity-60 disabled:cursor-not-allowed">{loading && <span className="material-symbols-outlined text-title-md animate-spin-fast" aria-hidden="true">progress_activity</span>}{loading ? t.signingInBtn : t.signInBtn}</button>
            </form>
            <p className="text-center font-body text-body-sm text-dark-gray">{t.adminOnlyNote}</p>
          </div>}

          {view === 'changePassword' && <div className="flex flex-col gap-gutter-md">
            <div className="text-center flex flex-col gap-gutter-xs"><h1 className="font-headline text-headline-lg text-deep-navy">{t.changePassTitle}</h1><p className="font-body text-body-sm text-dark-gray">{t.changePassDesc}</p></div>
            {authMessage && <div role="alert" aria-live="assertive" className="flex items-start gap-gutter-sm rounded-md border border-error-coral/40 bg-error-coral/10 px-gutter-md py-3 text-deep-navy"><span className="material-symbols-outlined text-error-coral text-title-md shrink-0" aria-hidden="true">error</span><span className="font-body text-body-sm flex-1">{authMessage}</span></div>}
            <form onSubmit={submitChangePassword} className="flex flex-col gap-gutter-md" noValidate>
              <label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-lg text-deep-navy">{t.newPassLabel}</span><div className="relative flex items-center"><span className="material-symbols-outlined absolute start-3 text-ui-gray text-title-md pointer-events-none" aria-hidden="true">vpn_key</span><input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="NewStrongPass@2026!" className={inputClass(false)} /></div></label>
              <label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-lg text-deep-navy">{t.confirmPassLabel}</span><div className="relative flex items-center"><span className="material-symbols-outlined absolute start-3 text-ui-gray text-title-md pointer-events-none" aria-hidden="true">lock_reset</span><input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="NewStrongPass@2026!" className={inputClass(false)} /></div></label>
              <button type="submit" disabled={loading} className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded practon-btn-primary font-label text-headline-md font-bold transition-opacity disabled:opacity-60">{loading ? t.savingPassBtn : t.savePassBtn}</button>
            </form>
          </div>}

          {view === 'forgot' && <div className="flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs"><h2 className="font-headline text-headline-md text-deep-navy">{t.forgotTitle}</h2><p className="font-body text-body-sm text-dark-gray">{t.forgotDesc}</p></div>
            {forgotMessage && <div role="status" aria-live="polite" className="flex items-start gap-gutter-sm rounded-md border border-success-green/30 bg-success-green/10 px-gutter-md py-3"><span className="material-symbols-outlined text-success-green" aria-hidden="true">check_circle</span><span className="font-body text-body-sm">{forgotMessage}</span></div>}
            <form onSubmit={submitForgot} className="flex flex-col gap-gutter-md"><label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-lg">{t.emailLabel}</span><input type="email" value={forgotEmail} onChange={e => setForgotEmail(e.target.value)} placeholder="cyber@practon.edu" className="w-full rounded border border-light-gray bg-white px-gutter-md py-3 font-body text-body-md focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20 focus:outline-none" /></label><div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm"><button type="button" onClick={() => setView('login')} className="inline-flex items-center justify-center px-gutter-md py-3 rounded bg-off-white hover:bg-light-gray text-deep-navy border border-light-gray font-label text-label-lg">{t.backToSignIn}</button><button type="submit" className="inline-flex items-center justify-center px-gutter-md py-3 rounded practon-btn-primary font-label text-title-md">{t.sendRequestBtn}</button></div></form>
          </div>}
        </section>
      </div>
    </main>
  </div>;
}