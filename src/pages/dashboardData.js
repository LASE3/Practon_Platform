const systemSeeds = [
  ['Web Injection Core', 'أساسيات حقن الويب', 'OWASP Injection', 'حقن الويب', 12],
  ['Auth & Session Security', 'أمن المصادقة والجلسات', 'Identity & Auth', 'الهوية والمصادقة', 12],
  ['XSS & DOM Security', 'البرمجة العابرة للمواقع', 'Client-Side Web', 'أمن المتصفح', 12],
  ['Access Control & IDOR', 'التحكم بالوصول و IDOR', 'Authorization', 'الصلاحيات', 12],
  ['SSRF & Cloud Metadata', 'تزوير طلبات الخادم', 'SSRF & Cloud', 'السحابة والخوادم', 12],
  ['API & GraphQL Security', 'اختبار واجهات البرمجة', 'API Security', 'أمن الواجهات', 12],
  ['Cryptographic Failures', 'إخفاقات التشفير', 'Applied Crypto', 'التشفير التطبيقي', 12],
  ['File Upload & Traversal', 'رفع الملفات واجتياز المسارات', 'Server Filesystem', 'نظام الملفات', 12],
  ['Deserialization & RCE', 'إلغاء التسلسل وتنفيذ الأوامر', 'Memory & Execution', 'تنفيذ الأوامر', 13],
  ['Linux Privilege Escalation', 'تصعيد الصلاحيات في لينكس', 'Host Security', 'أمن الأنظمة', 13],
  ['Active Directory Pivoting', 'الدليل النشط والتنقل الشبكي', 'Enterprise Range', 'شبكات المؤسسات', 13],
];
const vulnerabilityTitles = [
  'Error-Based SQL Injection', 'Union-Based Data Extraction', 'Blind Boolean SQLi',
  'Time-Based SQLi Automation', 'NoSQL Operator Injection', 'LDAP Filter Bypass',
  'Command Injection via Ping', 'XML External Entity (XXE)', 'XPath Query Manipulation',
  'SSTI in Jinja2 Templates', 'ORM Query Parameter Pollution', 'Second-Order SQL Injection',
  'Weak Password Policy Bypass', 'JWT None-Algorithm Forgery', 'Session Fixation Attack',
  'OAuth Redirect URI Manipulation', 'MFA Brute-Force Rate Bypass', 'Cookie Flag Misconfiguration',
  'Reflected XSS in Search', 'Stored XSS in Profile Bio', 'DOM-Based XSS via Hash',
  'CSP Bypass with JSONP', 'PostMessage Origin Spoofing', 'Prototype Pollution to XSS',
];

let nextLab = 1;
export const systems = systemSeeds.map(([name, nameAr, category, categoryAr, labCount], index) => {
  const id = index + 1;
  const labs = Array.from({ length: labCount }, (_, offset) => {
    const number = nextLab++;
    const difficulty = ['Easy', 'Medium', 'Hard'][offset % 3];
    const status = number <= 32 ? 'Completed' : number === 33 ? 'In Progress' : number === 34 ? 'Available' : 'Locked';
    return {
      number, systemId: id,
      title: `${vulnerabilityTitles[(number - 1) % vulnerabilityTitles.length]} (${category.split(' ')[0]} #${offset + 1})`,
      difficulty, points: difficulty === 'Easy' ? 100 : difficulty === 'Medium' ? 150 : 250, status,
    };
  });
  return { id, name, nameAr, category, categoryAr, labCount, labs, completedCount: labs.filter(lab => lab.status === 'Completed').length };
});
export const allLabs = systems.flatMap(system => system.labs);

export const dashboardText = {
  en: {
    brandTitle:'Cyber Labs', brandSub:'Practon University Range', studentName:'Tariq Al-Mansoor', logoutBtn:'Logout',
    heroEyebrow:'Student Labs Dashboard', heroWelcome:'Welcome back, Tariq',
    heroSubtitle:'11 vulnerable training systems and 135 sequential labs. Complete each lab to unlock the next challenge.',
    ringLabel:'Overall Progress', ringSub:'Labs completed', cardCompleted:'Labs Completed', of135:'of 135 total',
    cardInProgress:'In Progress', activeLab:'Lab 33 active', cardBadges:'Badges', earnedLabel:'Skill milestones',
    cardCerts:'Certificates', systemsMastered:'Systems mastered', systemsHeading:'Training Systems (11)',
    systemsSub:'Select any system to inspect its sequential vulnerability labs.', sequentialText:'Labs unlock in order (1 → 135)',
    startNow:'Start Now', continueBtn:'Continue', viewCourse:'View course', launchBtn:'Launch', lockedBtn:'Locked',
    labsWord:'labs', ptsWord:'pts', routeStubLabel:'Lab Detail Route Stub', backToDashboard:'Back to Dashboard',
    toggleLangLabel:'العربية', search:'Search labs...', allSystems:'All Systems (1–11)', allDifficulties:'All Difficulties',
    allStatuses:'All Statuses', completed:'Completed', inProgress:'In Progress', available:'Available', locked:'Locked',
    allTrainingLabs:'All Training Labs', noLabs:'No labs match the current filters.',
  },
  ar: {
    brandTitle:'مختبرات الأمن السيبراني', brandSub:'بيئة تدريب جامعة براكتون', studentName:'طارق المنصور', logoutBtn:'تسجيل الخروج',
    heroEyebrow:'لوحة مختبرات الطالب', heroWelcome:'مرحباً بعودتك، طارق',
    heroSubtitle:'11 نظاماً تدريبياً و135 مختبراً متسلسلاً. أكمل كل مختبر لفتح التحدي التالي.',
    ringLabel:'التقدم الإجمالي', ringSub:'مختبر مكتمل', cardCompleted:'المختبرات المكتملة', of135:'من أصل 135',
    cardInProgress:'قيد التنفيذ', activeLab:'المختبر 33 نشط', cardBadges:'الشارات', earnedLabel:'إنجازات المهارات',
    cardCerts:'الشهادات', systemsMastered:'أنظمة مُتقنة', systemsHeading:'أنظمة التدريب (11)',
    systemsSub:'اختر أي نظام لاستعراض مختبرات الثغرات المتسلسلة الخاصة به.', sequentialText:'تُفتح المختبرات بالترتيب (1 ← 135)',
    startNow:'ابدأ الآن', continueBtn:'متابعة', viewCourse:'عرض المسار', launchBtn:'تشغيل', lockedBtn:'مقفل',
    labsWord:'مختبراً', ptsWord:'نقطة', routeStubLabel:'مسار صفحة تفاصيل المختبر', backToDashboard:'العودة للوحة المختبرات',
    toggleLangLabel:'English', search:'ابحث في المختبرات...', allSystems:'كل الأنظمة (1–11)', allDifficulties:'كل مستويات الصعوبة',
    allStatuses:'كل الحالات', completed:'مكتمل', inProgress:'قيد التنفيذ', available:'متاح', locked:'مقفل',
    allTrainingLabs:'كل المختبرات التدريبية', noLabs:'لا توجد مختبرات تطابق عوامل التصفية الحالية.',
  },
};
