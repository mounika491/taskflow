import React, { useCallback, useEffect, useState } from 'react';
import { Activity, ArrowUpRight, CalendarDays, Check, CheckCircle2, ChevronDown, Circle, Command, LayoutDashboard, ListTodo, LogOut, Menu, Plus, Search, Sparkles, Trash2, X } from 'lucide-react';
import { api } from './api.js';

const emptyTask = { title: '', description: '', status: 'todo', priority: 'medium', dueDate: '' };
const statusLabels = { todo: 'To do', 'in-progress': 'In progress', done: 'Done' };
const statusColors = { todo: 'status-todo', 'in-progress': 'status-progress', done: 'status-done' };

function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try { onAuth(await api[mode](form)); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return <main className="auth-page">
    <div className="auth-art"><div className="auth-brand"><span className="brand-mark"><Command size={19} /></span> taskflow</div><div className="art-copy"><span className="eyebrow">A LITTLE MORE CLARITY</span><h1>Make room<br />for good work.</h1><p>A calmer way to keep your team moving, one thoughtful step at a time.</p><div className="art-orbit"><span className="orbit-dot dot-one" /><span className="orbit-dot dot-two" /><span className="orbit-dot dot-three" /><div className="orbit-center"><Sparkles size={30} /></div></div><div className="art-caption">Your work, in a better flow <ArrowUpRight size={15} /></div></div><div className="art-footer">BUILT FOR TEAMS THAT CARE ABOUT THE DETAILS</div></div>
    <section className="auth-panel"><div className="auth-mobile-brand"><span className="brand-mark"><Command size={17} /></span> taskflow</div><div className="auth-form-wrap"><span className="eyebrow">{mode === 'login' ? 'WELCOME BACK' : 'GET STARTED'}</span><h2>{mode === 'login' ? 'Good to see you.' : 'Let’s get you set up.'}</h2><p className="auth-subtitle">{mode === 'login' ? 'Sign in to pick up where you left off.' : 'Create an account for your team workspace.'}</p>
      <form className="auth-form" onSubmit={submit}>{mode === 'register' && <label>Your name<input autoComplete="name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Mounika" required maxLength={80} /></label>}<label>Email address<input type="email" autoComplete="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="you@company.com" required /></label><label>Password<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="At least 8 characters" required minLength={8} maxLength={128} /></label>
        {error && <p className="form-error" role="alert">{error}</p>}<button className="button button-primary auth-submit" disabled={busy}>{busy ? 'One moment…' : mode === 'login' ? 'Sign in' : 'Create account'} <ArrowUpRight size={16} /></button></form>
      <p className="auth-switch">{mode === 'login' ? 'New to TaskFlow?' : 'Already have an account?'} <button onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>{mode === 'login' ? 'Create an account' : 'Sign in'}</button></p><p className="auth-terms">By continuing, you agree to keep the work kind and the details clear.</p></div><span className="auth-corner">01 / FOCUS</span></section>
  </main>;
}

function TaskDialog({ task, onClose, onSave, onDelete }) {
  const [form, setForm] = useState(task ? { ...task, dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '' } : emptyTask);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try { await onSave({ ...form, dueDate: form.dueDate || null }); onClose(); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return <div className="dialog-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}><section className="task-dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><header className="dialog-header"><div><span className="eyebrow">{task ? 'TASK DETAILS' : 'NEW TASK'}</span><h2 id="dialog-title">{task ? 'Edit task' : 'What needs doing?'}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={19} /></button></header><form onSubmit={submit} className="task-form"><label>Task name<input autoFocus maxLength={160} required placeholder="Give this task a clear name" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></label><label>Notes <span className="optional">OPTIONAL</span><textarea rows="3" maxLength={4000} placeholder="Add a little context…" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></label><div className="form-row"><label>Status<select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}><option value="todo">To do</option><option value="in-progress">In progress</option><option value="done">Done</option></select></label><label>Priority<select value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label></div><label>Due date <span className="optional">OPTIONAL</span><input type="date" value={form.dueDate || ''} onChange={e => setForm({ ...form, dueDate: e.target.value })} /></label>{error && <p className="form-error" role="alert">{error}</p>}<footer className="dialog-actions">{task && <button type="button" className="button button-danger-ghost" onClick={onDelete}><Trash2 size={15} /> Delete</button>}<span className="action-spacer" /><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={busy}>{busy ? 'Saving…' : task ? 'Save changes' : 'Create task'}</button></footer></form></section></div>;
}

function TaskRow({ task, onEdit, onToggle }) {
  const overdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'done';
  const due = task.dueDate ? new Date(`${task.dueDate.slice(0, 10)}T00:00:00`).toLocaleDateString('en', { month: 'short', day: 'numeric' }) : null;
  return <article className={`task-row ${task.status === 'done' ? 'task-row-done' : ''}`}><button className={`task-check ${task.status === 'done' ? 'checked' : ''}`} onClick={() => onToggle(task)} aria-label={task.status === 'done' ? 'Mark as to do' : 'Mark as done'}>{task.status === 'done' ? <Check size={14} /> : task.status === 'in-progress' ? <span /> : null}</button><button className="task-main" onClick={() => onEdit(task)}><span className="task-title">{task.title}</span>{task.description && <span className="task-description">{task.description}</span>}</button><span className={`priority-label priority-${task.priority}`}><i />{task.priority}</span><span className={`status-pill ${statusColors[task.status]}`}><i />{statusLabels[task.status]}</span><span className={`task-date ${overdue ? 'date-overdue' : ''}`}>{due ? <><CalendarDays size={13} />{due}</> : <span className="no-date">—</span>}</span><button className="row-edit" onClick={() => onEdit(task)}>Edit</button></article>;
}

function App() {
  const [session, setSession] = useState(() => {
    try { return JSON.parse(localStorage.getItem('taskflow-session')) || null; } catch { return null; }
  });
  const [tasks, setTasks] = useState([]);
  const [summary, setSummary] = useState({ counts: { todo: 0, 'in-progress': 0, done: 0 }, overdue: [] });
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [dialog, setDialog] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mobileNav, setMobileNav] = useState(false);

  const load = useCallback(async () => {
    if (!session?.token) return;
    setLoading(true); setError('');
    try {
      const filters = {};
      if (filter !== 'all') filters.status = filter;
      if (search.trim()) filters.q = search.trim();
      const [taskData, stats] = await Promise.all([api.tasks(session.token, filters), api.summary(session.token)]);
      setTasks(taskData.tasks); setSummary(stats);
    } catch (err) {
      setError(err.message);
      if (/token|auth/i.test(err.message)) logout();
    } finally { setLoading(false); }
  }, [session, filter, search]);

  useEffect(() => { const timer = setTimeout(load, 180); return () => clearTimeout(timer); }, [load]);

  function login(value) { localStorage.setItem('taskflow-session', JSON.stringify(value)); setSession(value); }
  function logout() { localStorage.removeItem('taskflow-session'); setSession(null); setTasks([]); }
  async function saveTask(values) {
    if (dialog.task) await api.updateTask(session.token, dialog.task._id, values);
    else await api.createTask(session.token, values);
    await load();
  }
  async function removeTask() {
    if (!dialog.task || !window.confirm(`Delete “${dialog.task.title}”?`)) return;
    try { await api.deleteTask(session.token, dialog.task._id); setDialog(null); await load(); }
    catch (err) { setError(err.message); }
  }
  async function toggleTask(task) {
    try { await api.updateTask(session.token, task._id, { status: task.status === 'done' ? 'todo' : 'done' }); await load(); }
    catch (err) { setError(err.message); }
  }

  const visibleTasks = tasks;
  const today = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());
  const donePercent = summary.counts.todo + summary.counts['in-progress'] + summary.counts.done
    ? Math.round(summary.counts.done / (summary.counts.todo + summary.counts['in-progress'] + summary.counts.done) * 100) : 0;
  if (!session) return <AuthScreen onAuth={login} />;

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}><div className="side-brand"><span className="brand-mark"><Command size={18} /></span><span>taskflow</span><span className="brand-spark">✳</span></div><div className="workspace"><div className="workspace-avatar">{session.user.name.slice(0, 1).toUpperCase()}</div><div className="workspace-copy"><strong>{session.user.name}’s space</strong><span>Personal workspace</span></div><ChevronDown size={15} /></div><div className="side-label">WORKSPACE</div><button className="nav-item nav-active" onClick={() => { setFilter('all'); setMobileNav(false); }}><LayoutDashboard size={17} />Overview<span className="nav-active-mark" /></button><button className="nav-item" onClick={() => { setFilter('all'); setMobileNav(false); }}><ListTodo size={17} />All tasks<span className="nav-count">{summary.counts.todo + summary.counts['in-progress'] + summary.counts.done}</span></button><div className="side-label side-label-spaced">YOUR FLOW</div><button className={`nav-item ${filter === 'todo' ? 'nav-selected' : ''}`} onClick={() => { setFilter('todo'); setMobileNav(false); }}><Circle size={16} />To do<span className="nav-count">{summary.counts.todo}</span></button><button className={`nav-item ${filter === 'in-progress' ? 'nav-selected' : ''}`} onClick={() => { setFilter('in-progress'); setMobileNav(false); }}><Activity size={16} />In progress<span className="nav-count">{summary.counts['in-progress']}</span></button><button className={`nav-item ${filter === 'done' ? 'nav-selected' : ''}`} onClick={() => { setFilter('done'); setMobileNav(false); }}><CheckCircle2 size={16} />Completed<span className="nav-count">{summary.counts.done}</span></button><div className="sidebar-bottom"><div className="sidebar-nudge"><span className="nudge-icon"><Sparkles size={15} /></span><strong>One thing at a time.</strong><p>Small steps add up to meaningful progress.</p><div className="nudge-progress"><span style={{ width: `${donePercent}%` }} /></div><small>{donePercent}% of your tasks complete</small></div><button className="profile-button" onClick={logout}><span className="profile-avatar">{session.user.name.slice(0, 1).toUpperCase()}</span><span className="profile-info"><strong>{session.user.name}</strong><small>{session.user.email}</small></span><LogOut size={16} /></button></div></aside>
    {mobileNav && <button className="mobile-scrim" onClick={() => setMobileNav(false)} aria-label="Close navigation" />}
    <main className="main-area"><header className="topbar"><div className="breadcrumb"><button className="mobile-menu icon-button" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Menu size={19} /></button><span>Workspace</span><span className="crumb-slash">/</span><strong>Overview</strong></div><div className="topbar-right"><span className="date-today"><CalendarDays size={14} />{today}</span><span className="top-avatar">{session.user.name.slice(0, 1).toUpperCase()}</span></div></header>
      <div className="content-wrap"><section className="welcome-row"><div><span className="eyebrow">YOUR DAY, AT A GLANCE</span><h1>Let’s make progress<span className="title-period">.</span></h1><p>Good work happens one focused task at a time.</p></div><button className="button button-primary new-task-button" onClick={() => setDialog({ task: null })}><Plus size={17} />New task</button></section>
        {error && <div className="notice-error" role="alert"><span>{error}</span><button className="icon-button" onClick={() => setError('')} aria-label="Dismiss"><X size={16} /></button></div>}
        <section className="stats-grid"><article className="stat-card stat-total"><div className="stat-top"><span>Tasks in motion</span><span className="stat-icon"><ListTodo size={17} /></span></div><strong>{summary.counts.todo + summary.counts['in-progress'] + summary.counts.done}</strong><div className="stat-foot"><span className="stat-line" /><span>across your workspace</span></div></article><article className="stat-card"><div className="stat-top"><span>Still to do</span><span className="stat-icon stat-icon-amber"><Circle size={16} /></span></div><strong>{summary.counts.todo}</strong><div className="stat-foot"><span className="stat-dot dot-amber" />Ready when you are</div></article><article className="stat-card"><div className="stat-top"><span>In progress</span><span className="stat-icon stat-icon-blue"><Activity size={17} /></span></div><strong>{summary.counts['in-progress']}</strong><div className="stat-foot"><span className="stat-dot dot-blue" />Moving forward</div></article><article className="stat-card"><div className="stat-top"><span>Completed</span><span className="stat-icon stat-icon-green"><CheckCircle2 size={17} /></span></div><strong>{summary.counts.done}</strong><div className="stat-foot"><span className="stat-dot dot-green" />{donePercent}% of total tasks</div></article></section>
        <section className="tasks-section"><div className="section-heading"><div><span className="eyebrow">THE IMPORTANT THINGS</span><h2>{filter === 'all' ? 'Your tasks' : statusLabels[filter]}</h2></div><button className="button button-secondary" onClick={() => setDialog({ task: null })}><Plus size={16} />Add task</button></div><div className="task-toolbar"><div className="filter-tabs"><button className={filter === 'all' ? 'tab-active' : ''} onClick={() => setFilter('all')}>All <span>{summary.counts.todo + summary.counts['in-progress'] + summary.counts.done}</span></button><button className={filter === 'todo' ? 'tab-active' : ''} onClick={() => setFilter('todo')}>To do</button><button className={filter === 'in-progress' ? 'tab-active' : ''} onClick={() => setFilter('in-progress')}>In progress</button><button className={filter === 'done' ? 'tab-active' : ''} onClick={() => setFilter('done')}>Done</button></div><label className="search-box"><Search size={15} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Find a task" aria-label="Find a task" />{search && <button onClick={() => setSearch('')} aria-label="Clear search"><X size={13} /></button>}<kbd>⌘ K</kbd></label></div>
          <div className="task-list"><div className="list-header"><span className="list-title-label">TASK</span><span>PRIORITY</span><span>STATUS</span><span>DUE DATE</span><span /></div>{loading && !tasks.length ? <div className="list-empty"><span className="loading-ring" /><p>Bringing things into focus…</p></div> : visibleTasks.length ? visibleTasks.map(task => <TaskRow key={task._id} task={task} onEdit={task => setDialog({ task })} onToggle={toggleTask} />) : <div className="list-empty"><span className="empty-icon"><Sparkles size={20} /></span><h3>{search ? 'Nothing found just yet.' : filter === 'all' ? 'A clear space to begin.' : 'Nothing in this section.'}</h3><p>{search ? 'Try another search, or clear the field to see all your tasks.' : filter === 'all' ? 'Add one small thing you’d like to move forward today.' : 'You can move tasks here as your day takes shape.'}</p>{!search && <button className="button button-primary" onClick={() => setDialog({ task: null })}><Plus size={16} />Add your first task</button>}</div>}</div>
        </section>
        <footer className="page-footer"><span><Sparkles size={13} /> Small steps count.</span><span>Made for a more thoughtful workday</span></footer>
      </div>
    </main>
    {dialog && <TaskDialog task={dialog.task} onClose={() => setDialog(null)} onSave={saveTask} onDelete={removeTask} />}
  </div>;
}

export default App;
