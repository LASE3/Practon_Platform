import express from 'express';
import session from 'express-session';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadDb, saveDb, hashSecret, verifySecret, publicUser } from './db.js';

const app = express();
const port = Number(process.env.API_PORT || 3001);
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const loginFailures = new Map();
app.use(express.json({ limit:'2mb' }));
app.use(session({
  name:'practon.demo.sid', secret:process.env.SESSION_SECRET || 'local-demo-session-secret-change-before-deploy',
  resave:false, saveUninitialized:false, cookie:{ httpOnly:true, sameSite:'lax', secure:false, maxAge:8*60*60*1000 },
}));

const db = () => loadDb();
const persist = value => saveDb(value);
const fail = (res, status, message) => res.status(status).json({ error:message });
const needAuth = (req,res,next) => req.session.userId ? next() : fail(res,401,'Sign in is required.');
const needAdmin = (req,res,next) => {
  if (!req.session.userId) return fail(res,401,'Sign in is required.');
  const user=db().users.find(item=>item.id===req.session.userId);
  if (user?.role!=='admin') return fail(res,403,'Administrator access is required.');
  req.user=user; next();
};
const currentUser = req => db().users.find(user=>user.id===req.session.userId);
const getLab = (data,id) => data.labs.find(lab=>lab.id===Number(id)||lab.number===Number(id));
const cleanLab = ({flagHash,...lab}) => lab;
const findStudent = (data,id) => data.users.find(user=>user.role==='student'&&user.id===id);
const updateStudentSolved = (student, labNo) => {
  const done=new Set(student.completedLabs||[]); done.add(Number(labNo));
  student.completedLabs=[...done].sort((a,b)=>a-b); student.solved=student.completedLabs.length;
};

app.get('/api/health', (_req,res)=>res.json({ok:true,service:'Practon demo API'}));
app.get('/api/auth/me',(req,res)=>res.json({user:publicUser(currentUser(req))}));
app.post('/api/auth/login',(req,res)=>{
  const email=String(req.body?.email||'').trim().toLowerCase();
  const password=String(req.body?.password||'');
  const now=Date.now();
  const entry=loginFailures.get(email);
  if(entry?.until>now) return fail(res,429,'Too many failed sign-in attempts. Try again in 30 seconds.');
  const data=db(); const user=data.users.find(item=>item.email.toLowerCase()===email);
  if(user?.status==='Locked') return fail(res,423,'This account is locked by an administrator.');
  if(!user||!verifySecret(password,user.passwordHash)) {
    const count=(entry?.count||0)+1;
    loginFailures.set(email,count>=5?{count:0,until:now+30000}:{count,until:0});
    return fail(res,401,'Invalid email or password.');
  }
  loginFailures.delete(email);
  req.session.userId=user.id;
  user.lastActive='Just now'; persist(data);
  req.session.save(error=>error?fail(res,500,'Could not start session.'):res.json({user:publicUser(user)}));
});
app.post('/api/auth/password-reset',(req,res)=>{
  const email=String(req.body?.email||'').trim().toLowerCase();
  if(!/^\S+@\S+\.\S+$/.test(email)) return fail(res,400,'Enter a valid university email address.');
  const data=db(); const user=data.users.find(item=>item.email.toLowerCase()===email);
  if(user&&user.role==='student'&&!data.resetRequests.some(item=>item.email.toLowerCase()===email)) data.resetRequests.unshift({id:crypto.randomUUID(),name:user.name,email,time:'Just now'});
  persist(data); res.status(202).json({ok:true,email});
});
app.post('/api/auth/logout',(req,res)=>req.session.destroy(error=>{
  if(error) return fail(res,500,'Could not sign out.');
  res.clearCookie('practon.demo.sid',{sameSite:'lax'}); res.json({ok:true});
}));

app.get('/api/student/dashboard',needAuth,(req,res)=>{
  const user=currentUser(req); if(user.role!=='student') return fail(res,403,'Student access is required.');
  const data=db();
  const completed=new Set(user.completedLabs||[]); let nextLab=1; while(completed.has(nextLab)) nextLab++;
  const statusFor=lab=>completed.has(lab.id)?'Completed':lab.id===nextLab?'Available':'Locked';
  res.json({user:publicUser(user),completedLabs:user.completedLabs||[],systems:data.systems.map(system=>({...system,completedCount:system.labs.filter(number=>completed.has(number)).length})),labs:data.labs.map(lab=>({...cleanLab(lab),status:statusFor(lab)})),points:(user.completedLabs||[]).reduce((sum,n)=>sum+(getLab(data,n)?.points||0),0)});
});
app.get('/api/student/labs/:id',needAuth,(req,res)=>{
  const user=currentUser(req); if(user.role!=='student') return fail(res,403,'Student access is required.');
  const data=db(); const lab=getLab(data,req.params.id); if(!lab) return fail(res,404,'Lab not found.');
  const state=data.userLabState[user.id]?.[lab.id]||{revealedHints:[],attempts:0};
  const system=data.systems.find(item=>item.id===lab.systemId);
  const points=(user.completedLabs||[]).reduce((sum,number)=>sum+(getLab(data,number)?.points||0),0);
  res.json({lab:cleanLab(lab),system,completedLabs:user.completedLabs||[],points,state:{...state,completed:(user.completedLabs||[]).includes(lab.id)},environment:data.environments[String(lab.id)]||{state:'stopped',targetUrl:`https://lab${lab.id}.range.practon.local`}});
});
app.post('/api/student/labs/:id/hints/:hint',needAuth,(req,res)=>{
  const data=db(); const user=data.users.find(item=>item.id===req.session.userId); const lab=getLab(data,req.params.id);
  if(!lab) return fail(res,404,'Lab not found.');
  const hint=Number(req.params.hint); if(hint<1||hint>3) return fail(res,400,'Unknown hint.');
  data.userLabState[user.id]??={}; data.userLabState[user.id][lab.id]??={revealedHints:[],attempts:0};
  const current=data.userLabState[user.id][lab.id];
  if(hint>1&&!current.revealedHints.includes(hint-1)) return fail(res,409,'Reveal hints in order.');
  if(!current.revealedHints.includes(hint)) current.revealedHints.push(hint);
  persist(data); res.json({revealedHints:current.revealedHints});
});
app.post('/api/student/labs/:id/environment/:action',needAuth,(req,res)=>{
  const data=db(); const user=currentUser(req); if(user.role!=='student') return fail(res,403,'Student access is required.');
  const lab=getLab(data,req.params.id); if(!lab) return fail(res,404,'Lab not found.');
  const action=req.params.action;
  if(!['start','stop','reset','launch'].includes(action)) return fail(res,400,'Unknown environment action.');
  data.environments[String(lab.id)]??={state:'stopped',targetUrl:`https://lab${lab.id}.range.practon.local`};
  const env=data.environments[String(lab.id)];
  if(action==='start'||action==='reset') { env.state='running'; env.startedAt=new Date().toISOString(); }
  if(action==='stop') env.state='stopped';
  if(action==='launch'&&env.state!=='running') return fail(res,409,'Start the environment before launching the target.');
  if(action==='reset') { data.userLabState[user.id]??={}; data.userLabState[user.id][lab.id]={revealedHints:[],attempts:0}; }
  persist(data); res.json({environment:env,preview:action==='launch'});
});
app.post('/api/student/labs/:id/submit',needAuth,(req,res)=>{
  const data=db(); const user=data.users.find(item=>item.id===req.session.userId);
  if(user.role!=='student') return fail(res,403,'Student access is required.');
  const lab=getLab(data,req.params.id); if(!lab) return fail(res,404,'Lab not found.');
  data.userLabState[user.id]??={}; data.userLabState[user.id][lab.id]??={revealedHints:[],attempts:0};
  const state=data.userLabState[user.id][lab.id];
  const value=String(req.body?.flag||'').trim();
  if(!value) return fail(res,400,'Please enter a flag before submitting.');
  if((user.completedLabs||[]).includes(lab.id)) return res.json({correct:true,completed:true,points:lab.points,attempts:state.attempts||0});
  if((state.attempts||0)>=5) return fail(res,429,'Maximum attempts reached. Reset the lab environment to try again.');
  state.attempts=(state.attempts||0)+1;
  const correct=verifySecret(value,lab.flagHash);
  if(correct) {
    updateStudentSolved(user,lab.id);
    data.submissions.unshift({id:crypto.randomUUID(),student:user.name,studentId:user.id,lab:`Lab ${lab.number}`,system:`System ${lab.systemId}`,time:'Just now',dateBucket:'today',attempt:state.attempts,result:'Correct'});
    user.points=(user.points||0)+lab.points;
  } else {
    data.submissions.unshift({id:crypto.randomUUID(),student:user.name,studentId:user.id,lab:`Lab ${lab.number}`,system:`System ${lab.systemId}`,time:'Just now',dateBucket:'today',attempt:state.attempts,result:'Wrong'});
  }
  persist(data); res.json({correct,completed:correct,points:correct?lab.points:0,attempts:state.attempts,remaining:Math.max(0,5-state.attempts)});
});

app.get('/api/admin/overview',needAdmin,(_req,res)=>{
  const data=db();
  const studentUsers=data.users.filter(user=>user.role==='student');
  const correct=data.submissions.filter(row=>row.result==='Correct').length;
  res.json({students:studentUsers.length,activeStudents:studentUsers.filter(user=>user.status==='Active').length,completionRate:64.2,solvedToday:data.submissions.filter(row=>row.dateBucket==='today'&&row.result==='Correct').length,systems:data.systems.length,labs:data.labs.length,correctSubmissions:correct});
});
app.get('/api/admin/systems',needAdmin,(_req,res)=>res.json({systems:db().systems.map(({labs,...system})=>({...system,labCount:labs.length}))}));
app.post('/api/admin/systems',needAdmin,(req,res)=>{
  const data=db(); const id=Math.max(0,...data.systems.map(item=>item.id))+1;
  const system={id,name:String(req.body?.name||`New Training System ${id}`),nameAr:'نظام تدريبي جديد',category:'New Category',desc:String(req.body?.desc||'New training system'),image:String(req.body?.image||'practon/new-system:1.0'),status:'Stopped',labCount:0,labs:[]};
  data.systems.push(system); persist(data); res.status(201).json({system});
});
app.patch('/api/admin/systems/:id',needAdmin,(req,res)=>{
  const data=db(); const system=data.systems.find(item=>item.id===Number(req.params.id)); if(!system)return fail(res,404,'System not found.');
  if(req.body?.status&&['Running','Stopped','Disabled'].includes(req.body.status))system.status=req.body.status;
  if(typeof req.body?.name==='string')system.name=req.body.name;
  persist(data);res.json({system:{...system,labCount:system.labs.length}});
});
app.delete('/api/admin/systems/:id',needAdmin,(req,res)=>{
  const data=db(); const id=Number(req.params.id); const index=data.systems.findIndex(item=>item.id===id); if(index<0)return fail(res,404,'System not found.');
  data.systems.splice(index,1); data.labs=data.labs.filter(lab=>lab.systemId!==id); data.systems.forEach(system=>{system.labs=system.labs.filter(lab=>lab.systemId!==id);});
  persist(data);res.json({ok:true});
});
app.get('/api/admin/labs',needAdmin,(req,res)=>{
  const data=db(); let labs=[...data.labs];
  const {search='',system='all',difficulty='all',enabled='all'}=req.query;
  if(system!=='all')labs=labs.filter(lab=>String(lab.systemId)===String(system));
  if(difficulty!=='all')labs=labs.filter(lab=>lab.difficulty===difficulty);
  if(enabled==='enabled')labs=labs.filter(lab=>lab.enabled);
  if(enabled==='disabled')labs=labs.filter(lab=>!lab.enabled);
  if(search)labs=labs.filter(lab=>lab.title.toLowerCase().includes(String(search).toLowerCase())||`lab ${lab.number}`.includes(String(search).toLowerCase()));
  res.json({labs:labs.map(cleanLab),total:labs.length});
});
app.post('/api/admin/labs',needAdmin,(req,res)=>{
  const data=db(); const number=Math.max(0,...data.labs.map(lab=>lab.number))+1; const system=data.systems.find(item=>item.id===Number(req.body?.systemId))||data.systems[0];
  const difficulty=['Easy','Medium','Hard'].includes(req.body?.difficulty)?req.body.difficulty:'Easy';
  const lab={id:number,number,title:String(req.body?.title||`New Lab #${number}`),systemId:system?.id||1,systemName:`System ${system?.id||1}`,category:system?.desc?.split(',')[0]||'Training',difficulty,points:Number(req.body?.points)||100,status:'Published',enabled:req.body?.enabled!==false,flagHash:hashSecret(String(req.body?.flag||`PRACTON{practon_lab_${number}_2026}`))};
  data.labs.push(lab); system?.labs.push(number); if(system)system.labCount=system.labs.length; persist(data);res.status(201).json({lab:cleanLab(lab)});
});
app.put('/api/admin/labs/:id',needAdmin,(req,res)=>{
  const data=db(); const lab=getLab(data,req.params.id); if(!lab)return fail(res,404,'Lab not found.');
  for(const key of ['title','difficulty','points','enabled']) if(req.body?.[key]!==undefined)lab[key]=key==='points'?Number(req.body[key]):req.body[key];
  if(req.body?.flag)lab.flagHash=hashSecret(String(req.body.flag));
  persist(data);res.json({lab:cleanLab(lab)});
});
app.patch('/api/admin/labs/bulk',needAdmin,(req,res)=>{
  const data=db(); const ids=new Set((req.body?.ids||[]).map(Number)); const enabled=Boolean(req.body?.enabled); let updated=0;
  data.labs.forEach(lab=>{if(ids.has(lab.number)){lab.enabled=enabled;updated++;}});persist(data);res.json({updated});
});
app.get('/api/admin/students',needAdmin,(req,res)=>{
  const data=db();let students=data.users.filter(user=>user.role==='student').map(publicUser);const {search='',group='all',status='all'}=req.query;
  if(group!=='all')students=students.filter(user=>user.group===group);if(status!=='all')students=students.filter(user=>user.status===status);
  if(search)students=students.filter(user=>user.name.toLowerCase().includes(String(search).toLowerCase())||user.email.toLowerCase().includes(String(search).toLowerCase()));
  res.json({students,total:students.length});
});
app.post('/api/admin/students',needAdmin,(req,res)=>{
  const data=db();const name=String(req.body?.name||'').trim();const email=String(req.body?.email||'').trim().toLowerCase();if(!name||!/^\S+@\S+\.\S+$/.test(email))return fail(res,400,'Enter a student name and a valid email.');
  if(data.users.some(user=>user.email.toLowerCase()===email))return fail(res,409,'An account with that email already exists.');
  const password=String(req.body?.password||'Welcome#2026');const student={id:crypto.randomUUID(),name,email,role:'student',group:groups.includes(req.body?.group)?req.body.group:groups[0],solved:0,lastActive:'Never',status:'Active',passwordHash:hashSecret(password),completedLabs:[]};data.users.push(student);persist(data);res.status(201).json({student:publicUser(student),temporaryPassword:password});
});
app.post('/api/admin/students/import',needAdmin,(req,res)=>{
  const data=db(); const rows=Array.isArray(req.body?.students)?req.body.students:[]; const created=[]; const skipped=[];
  for(const row of rows){
    const name=String(row?.name||'').trim(); const email=String(row?.email||'').trim().toLowerCase();
    if(!name||!/^\S+@\S+\.\S+$/.test(email)||data.users.some(user=>user.email.toLowerCase()===email)){skipped.push(email||name||'empty row');continue;}
    const password=String(row.password||'Welcome#2026');
    const student={id:crypto.randomUUID(),name,email,role:'student',group:groups.includes(row.group)?row.group:groups[0],solved:0,lastActive:'Never',status:'Active',passwordHash:hashSecret(password),completedLabs:[]};
    data.users.push(student); created.push({student:publicUser(student),temporaryPassword:password});
  }
  persist(data);res.status(201).json({created,skipped});
});
app.patch('/api/admin/students/:id/status',needAdmin,(req,res)=>{
  const data=db();const user=findStudent(data,req.params.id);if(!user)return fail(res,404,'Student not found.');user.status=user.status==='Active'?'Locked':'Active';persist(data);res.json({student:publicUser(user)});
});
app.delete('/api/admin/students/:id',needAdmin,(req,res)=>{
  const data=db();const index=data.users.findIndex(user=>user.role==='student'&&user.id===req.params.id);if(index<0)return fail(res,404,'Student not found.');const [user]=data.users.splice(index,1);data.submissions=data.submissions.filter(row=>row.studentId!==user.id);delete data.userLabState[user.id];persist(data);res.json({ok:true});
});
app.get('/api/admin/reset-requests',needAdmin,(_req,res)=>res.json({requests:db().resetRequests}));
app.post('/api/admin/reset-requests/:id/issue',needAdmin,(req,res)=>{
  const data=db();const index=data.resetRequests.findIndex(item=>item.id===req.params.id);if(index<0)return fail(res,404,'Reset request not found.');const [request]=data.resetRequests.splice(index,1);persist(data);res.json({request});
});
app.get('/api/admin/submissions',needAdmin,(req,res)=>{
  const data=db();let rows=[...data.submissions];const {search='',system='all',result='all',date='all',page=1,pageSize=12}=req.query;
  if(system!=='all')rows=rows.filter(row=>row.system===system);if(result!=='all')rows=rows.filter(row=>row.result===result);if(date==='today')rows=rows.filter(row=>row.dateBucket==='today');if(date==='7d')rows=rows.filter(row=>row.dateBucket!=='old');
  if(search)rows=rows.filter(row=>row.student.toLowerCase().includes(String(search).toLowerCase())||row.lab.toLowerCase().includes(String(search).toLowerCase()));
  const total=rows.length;const p=Math.max(1,Number(page)||1);const size=Math.max(1,Math.min(1000,Number(pageSize)||12));res.json({submissions:rows.slice((p-1)*size,p*size),total,page:p,pageSize:size,totalPages:Math.max(1,Math.ceil(total/size))});
});
app.get('/api/admin/submissions.csv',needAdmin,(_req,res)=>{
  const data=db();const quote=value=>`"${String(value??'').replaceAll('"','""')}"`;const content=[['Student','Lab','System','Time','Attempt','Result'],...data.submissions.map(row=>[row.student,row.lab,row.system,row.time,row.attempt,row.result])].map(row=>row.map(quote).join(',')).join('\r\n');res.type('text/csv').attachment('practon-submissions.csv').send(content);
});
app.get('/api/admin/settings',needAdmin,(_req,res)=>res.json({settings:db().settings}));
app.put('/api/admin/settings',needAdmin,(req,res)=>{
  const data=db();data.settings={...data.settings,...req.body};persist(data);res.json({settings:data.settings});
});

app.use('/api',(req,res)=>fail(res,404,`Unknown API route: ${req.method} ${req.path}`));
app.use(express.static(path.join(projectRoot,'dist')));
app.get('/{*splat}',(_req,res)=>res.sendFile(path.join(projectRoot,'dist','index.html')));
app.use((error,_req,res,_next)=>{console.error(error);res.status(500).json({error:'Unexpected demo API error.'});});
app.listen(port,()=>console.log(`Practon demo API listening at http://localhost:${port}`));




