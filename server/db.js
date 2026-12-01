import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const dbFile = path.join(here, 'data', 'database.json');

export function hashSecret(value, salt = crypto.randomBytes(16).toString('hex')) {
  const digest = crypto.scryptSync(String(value), salt, 64).toString('hex');
  return `${salt}:${digest}`;
}

export function verifySecret(value, encoded) {
  if (!encoded || !encoded.includes(':')) return false;
  const [salt, expectedHex] = encoded.split(':');
  const actual = crypto.scryptSync(String(value), salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function makeSeed() {
  const seedSystems = [
    ['Web Injection Core','أساسيات حقن الويب','OWASP Injection','SQL, NoSQL, LDAP & SSTI','ghcr.io/practon/sys1-injection:2.4','Running',12],
    ['Auth & Session Security','أمن المصادقة والجلسات','Identity & Auth','JWT, OAuth & Session flaws','ghcr.io/practon/sys2-auth:1.9','Running',12],
    ['XSS & DOM Security','البرمجة العابرة للمواقع','Client-Side Web','Reflected, Stored & DOM XSS','ghcr.io/practon/sys3-xss:3.1','Running',12],
    ['Access Control & IDOR','التحكم بالوصول و IDOR','Authorization','Privilege & object access','ghcr.io/practon/sys4-idor:1.4','Stopped',12],
    ['SSRF & Cloud Metadata','تزوير طلبات الخادم','SSRF & Cloud','Internal network pivoting','ghcr.io/practon/sys5-ssrf:2.0','Running',12],
    ['API & GraphQL Security','اختبار واجهات البرمجة','API Security','REST & GraphQL abuse','ghcr.io/practon/sys6-api:1.7','Running',12],
    ['Cryptographic Failures','إخفاقات التشفير','Applied Crypto','Padding oracle & weak RNG','ghcr.io/practon/sys7-crypto:1.2','Stopped',12],
    ['File Upload & Traversal','رفع الملفات واجتياز المسارات','Server Filesystem','Arbitrary write & LFI','ghcr.io/practon/sys8-files:2.1','Running',12],
    ['Deserialization & RCE','إلغاء التسلسل وتنفيذ الأوامر','Memory & Execution','Java & PHP gadget chains','ghcr.io/practon/sys9-rce:1.5','Disabled',13],
    ['Linux Privilege Escalation','تصعيد الصلاحيات في لينكس','Host Security','SUID, capabilities & kernel','ghcr.io/practon/sys10-linux:3.0','Running',13],
    ['Active Directory Pivoting','الدليل النشط والتنقل الشبكي','Enterprise Range','Kerberoasting & BloodHound','ghcr.io/practon/sys11-ad:2.8','Running',13],
  ].map(([name,nameAr,category,desc,image,status,labCount], index) => ({ id:index+1,name,nameAr,category,desc,image,status,labCount }));

  const vulnTitles = ['Error-Based SQL Injection','Union-Based Data Extraction','Blind Boolean SQLi','Time-Based SQLi Automation','NoSQL Operator Injection','LDAP Filter Bypass','Command Injection via Ping','XML External Entity (XXE)','XPath Query Manipulation','SSTI in Jinja2 Templates','ORM Query Parameter Pollution','Second-Order SQL Injection','Weak Password Policy Bypass','JWT None-Algorithm Forgery','Session Fixation Attack','OAuth Redirect URI Manipulation','MFA Brute-Force Rate Bypass','Cookie Flag Misconfiguration','Reflected XSS in Search','Stored XSS in Profile Bio','DOM-Based XSS via Hash','CSP Bypass with JSONP','PostMessage Origin Spoofing','Prototype Pollution to XSS'];
  let number = 1;
  const labs = [];
  for (const system of seedSystems) {
    system.labs = [];
    for (let index = 0; index < system.labCount; index += 1) {
      const difficulty = ['Easy','Medium','Hard'][index % 3];
      const status = system.status === 'Disabled' ? 'Draft' : 'Published';
      const lab = {
        id:number, number, title:`${vulnTitles[(number-1)%vulnTitles.length]} (${system.category.split(' ')[0]} #${index+1})`,
        systemId:system.id, systemName:`System ${system.id}`, category:system.desc.split(',')[0], difficulty,
        points:difficulty==='Easy'?100:difficulty==='Medium'?150:250, status,
        enabled:system.status!=='Disabled', flagHash:hashSecret(number===7?'PRACTON{sql1_byp4ss_l0g1n_2026}':`PRACTON{practon_lab_${number}_2026}`),
      };
      system.labs.push(lab);
      labs.push(lab);
      number += 1;
    }
  }

  const groups = ['CS-401 (Group A)','CS-402 (Group B)','SEC-310 (Group C)'];
  const firstNames = ['Tariq','Layla','Omar','Noor','Zaid','Salma','Yousef','Hana','Kareem','Dina'];
  const lastNames = ['Al-Mansoor','Haddad','Khalil','Nassar','Darwish','Qasim','Farah','Saleh'];
  const students = Array.from({ length:40 }, (_, index) => {
    const first = firstNames[index%firstNames.length];
    const last = lastNames[index%lastNames.length];
    return {
      id:`stu-${index+1}`, name:`${first} ${last}`,
      email:index===0?'cyber@practon.edu':`${first.toLowerCase()}.${last.toLowerCase().replace('-','')}${index+1}@practon.edu`,
      role:'student', group:groups[index%groups.length], solved:index===0?6:Math.max(2,Math.min(135,(index*7+14)%135)),
      lastActive:index%4===0?'12m ago':index%4===1?'2h ago':'Yesterday', status:index===5||index===19?'Locked':'Active',
      passwordHash:hashSecret(index===0?'PractonLab#2026':'StudentLab#2026'), completedLabs:index===0?[1,2,3,4,5,6]:Array.from({length:Math.max(2,Math.min(135,(index*7+14)%135))},(_,i)=>i+1).filter(n=>n!==7),
    };
  });
  const admin = { id:'admin-1', name:'Dr. Rami Haddad', email:'admin@practon.edu', role:'admin', status:'Active', passwordHash:hashSecret('AdminSec#2026') };
  const locked = { id:'stu-locked', name:'Locked Demo', email:'locked@practon.edu', role:'student', group:groups[0], solved:0, lastActive:'Never', status:'Locked', passwordHash:hashSecret('Locked#2026'), completedLabs:[] };
  const submissions = Array.from({length:240},(_,index)=>{
    const student=students[index%students.length];
    return { id:`sub-${index+1}`, student:student.name, studentId:student.id, lab:`Lab ${((index*3)%135)+1}`, system:`System ${(index%11)+1}`, time:index<40?'Today, 09:14':index<120?'2 days ago':'12 days ago', dateBucket:index<40?'today':index<120?'7d':'old', attempt:index%4+1, result:index%3!==0?'Correct':'Wrong' };
  });
  return {
    version:1, users:[admin,...students,locked], systems:seedSystems, labs,
    resetRequests:[
      {id:'reset-1',name:'Layla Haddad',email:'layla.haddad2@practon.edu',time:'8m ago'},
      {id:'reset-2',name:'Omar Khalil',email:'omar.khalil3@practon.edu',time:'25m ago'},
    ], submissions,
    environments:{'7':{state:'stopped', targetUrl:'https://lab7.range.practon.local'}},
    userLabState:{}, settings:{sequentialUnlock:true,attemptLimit:5,sessionTimeout:30,badgeRule:'One badge per completed system',certificateRule:'Certificate per completed system',defaultLanguage:'en'},
  };
}

export function loadDb() {
  fs.mkdirSync(path.dirname(dbFile), { recursive:true });
  if (!fs.existsSync(dbFile)) saveDb(makeSeed());
  try {
    const data=JSON.parse(fs.readFileSync(dbFile,'utf8'));
    const demoStudent=data.users.find(user=>user.id==='stu-1');
    if(demoStudent&&!data.users.some(user=>user.email==='cyber@practon.edu')) {
      demoStudent.email='cyber@practon.edu';
      demoStudent.solved=6;
      demoStudent.completedLabs=[1,2,3,4,5,6];
      saveDb(data);
    }
    return data;
  }
  catch { const seed=makeSeed(); saveDb(seed); return seed; }
}

export function saveDb(db) {
  fs.mkdirSync(path.dirname(dbFile), { recursive:true });
  const temp = `${dbFile}.${process.pid}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(db,null,2), 'utf8');
  fs.renameSync(temp, dbFile);
}

export function publicUser(user) {
  if (!user) return null;
  const { passwordHash, completedLabs, ...safe } = user;
  return safe;
}
