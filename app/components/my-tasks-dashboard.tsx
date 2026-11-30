'use client';

import { useCallback, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Filter,
  Flame,
  FolderOpen,
  Plus,
  Search,
  Sparkles,
  ArrowUpRight,
  TrendingUp,
  RotateCcw,
  Check,
  ChevronDown,
} from 'lucide-react';
import { localDate,dateAfterDays } from '../lib/local-date';
import type { Task, Workspace } from '../lib/workspace';

type Priority = 'urgent' | 'high' | 'medium' | 'low';

export type TaskWithContext = Task & {
  projectId: string;
  projectTitle: string;
};

interface MyTasksDashboardProps {
 preview?:boolean;
  data: Workspace;
  onUpdateTask: (projectId: string, taskId: string, stage: Task['stage'], done: boolean, priority?: Priority) => Promise<boolean>;
  onAddTask: (projectId: string, task: Omit<Task, 'id'>) => Promise<boolean>;
  onAddTasks: (projectId:string,tasks:Omit<Task,'id'>[])=>Promise<boolean>;
  onOpenSource?: (source: NonNullable<Task['source']>) => void;
  onOpenProject: (projectId: string) => void;
  onMakeJob?: (task: TaskWithContext) => void;
  onNotify: (msg: string) => void;
  saving?: boolean;
}

export function MyTasksDashboard({
  data,
  onUpdateTask,
  onAddTask,
  onAddTasks,
  onOpenProject,
  onMakeJob,
  onOpenSource,
  preview=false,
  onNotify,
  saving = false,
}: MyTasksDashboardProps) {
  const [filterTab, setFilterTab] = useState<'all' | 'urgent' | 'today' | 'week' | 'done' | 'overdue' | 'upcoming'>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [aiSuggesting, setAiSuggesting] = useState(false);
  const [suggestions,setSuggestions]=useState<{projectId:string;tasks:Omit<Task,'id'>[]}|null>(null);

  // New task form state
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskProject, setNewTaskProject] = useState(data.jobs[0]?.id || '');
  const [newTaskPriority, setNewTaskPriority] = useState<Priority>('medium');
  const [newTaskDue, setNewTaskDue] = useState(localDate());
  const [newTaskAssignee, setNewTaskAssignee] = useState('');

  // Collect all tasks across all projects
  const allTasks: TaskWithContext[] = useMemo(() => {
    return data.jobs.flatMap((j) =>
      j.tasks.map((t) => ({
        ...t,
        priority: (t.priority as Priority) || 'medium',
        projectId: j.id,
        projectTitle: j.title,
      }))
    );
  }, [data.jobs]);

  const todayStr = useMemo(() => localDate(), []);

  // Compute date urgency relative to today
  const getUrgency = useCallback((task: Task) => {
    if (task.done) return { label: 'Completed', type: 'done', days: 0 };
    if (!task.due) return { label: 'No deadline', type: 'none', days: 0 };

    const dueTime = new Date(task.due + 'T23:59:59').getTime();
    const todayTime = new Date(todayStr + 'T23:59:59').getTime();
    const diffDays = Math.round((dueTime - todayTime) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      const past = Math.abs(diffDays);
      return {
        label: `Overdue by ${past} day${past > 1 ? 's' : ''}`,
        type: 'overdue',
        days: diffDays,
      };
    }
    if (diffDays === 0) {
      return { label: 'Due today', type: 'today', days: 0 };
    }
    if (diffDays === 1) {
      return { label: 'Due tomorrow', type: 'tomorrow', days: 1 };
    }
    if (diffDays <= 7) {
      return { label: `Due in ${diffDays} days`, type: 'week', days: diffDays };
    }
    return { label: `Due ${new Date(task.due).toLocaleDateString('en-ZA', { month: 'short', day: 'numeric' })}`, type: 'future', days: diffDays };
  }, [todayStr]);

  // Metrics summary
  const stats = useMemo(() => {
    const total = allTasks.length;
    const completed = allTasks.filter((t) => t.done).length;
    const active = allTasks.filter((t) => !t.done);
    const overdue = active.filter((t) => t.due && t.due < todayStr).length;
    const dueToday = active.filter((t) => t.due === todayStr).length;
    const urgentCount = active.filter((t) => t.priority === 'urgent' || t.priority === 'high' || (t.due && t.due <= todayStr)).length;
    const thisWeek=active.filter(t=>['today','tomorrow','week'].includes(getUrgency(t).type)).length;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

    return { total, completed, active: active.length, overdue, dueToday, urgentCount, thisWeek, rate };
  }, [allTasks, todayStr, getUrgency]);

  // Filtered tasks
  const filteredTasks = useMemo(() => {
    return allTasks.filter((t) => {
      // Search
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesTitle = t.title.toLowerCase().includes(query);
        const matchesProject = t.projectTitle.toLowerCase().includes(query);
        const member = data.members.find((m) => m.id === t.assignee);
        const matchesAssignee = member?.name.toLowerCase().includes(query);
        if (!matchesTitle && !matchesProject && !matchesAssignee) return false;
      }

      // Project filter
      if (projectFilter !== 'all' && t.projectId !== projectFilter) {
        return false;
      }

      // Priority filter
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) {
        return false;
      }

      // Tab filter
      const urgency = getUrgency(t);
      if(filterTab==='overdue')return !t.done&&!!t.due&&t.due<todayStr;
      if(filterTab==='upcoming')return !t.done&&!!t.due&&t.due>todayStr;
      if (filterTab === 'urgent') {
        return !t.done && (urgency.type === 'overdue' || urgency.type === 'today' || t.priority === 'urgent' || t.priority === 'high');
      }
      if (filterTab === 'today') {
        return !t.done && urgency.type === 'today';
      }
      if (filterTab === 'week') {
        return !t.done && (urgency.type === 'today' || urgency.type === 'tomorrow' || urgency.type === 'week');
      }
      if (filterTab === 'done') {
        return t.done;
      }
      // 'all' tab shows non-done first, or everything
      return true;
    }).sort((a, b) => {
      // Sort: not done first, then by priority (urgent > high > medium > low), then due date
      if (a.done !== b.done) return a.done ? 1 : -1;

      const priorityOrder: Record<Priority, number> = { urgent: 4, high: 3, medium: 2, low: 1 };
      const prioDiff = (priorityOrder[b.priority] || 2) - (priorityOrder[a.priority] || 2);
      if (prioDiff !== 0) return prioDiff;

      if (!a.due) return 1;
      if (!b.due) return -1;
      return a.due.localeCompare(b.due);
    });
  }, [allTasks, searchQuery, projectFilter, priorityFilter, filterTab, data.members, getUrgency]);

  // Priority badge styling
  const renderPriorityBadge = (priority: Priority = 'medium') => {
    switch (priority) {
      case 'urgent':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase bg-rose-100 text-rose-800 border border-rose-300">
            <Flame size={12} className="text-rose-600" />
            Urgent
          </span>
        );
      case 'high':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold tracking-wide uppercase bg-amber-100 text-amber-800 border border-amber-300">
            High
          </span>
        );
      case 'low':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-gray-100 text-gray-600 border border-gray-200">
            Low
          </span>
        );
      case 'medium':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-purple-50 text-purple-700 border border-purple-200">
            Medium
          </span>
        );
    }
  };

  // Due date badge styling
  const renderDueBadge = (urgency: ReturnType<typeof getUrgency>, dueDate: string) => {
    if (urgency.type === 'done') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-medium">
          <CheckCircle2 size={13} />
          Done
        </span>
      );
    }
    if (urgency.type === 'overdue') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 animate-pulse">
          <AlertCircle size={13} className="text-rose-600" />
          {urgency.label}
        </span>
      );
    }
    if (urgency.type === 'today') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-300">
          <Clock size={13} className="text-amber-600" />
          {urgency.label}
        </span>
      );
    }
    if (urgency.type === 'tomorrow' || urgency.type === 'week') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] text-purple-800 bg-purple-50 border border-purple-100 font-medium">
          <Calendar size={13} className="text-purple-600" />
          {urgency.label}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
        <Calendar size={13} />
        {dueDate ? urgency.label : 'No date set'}
      </span>
    );
  };

  // AI Task Suggester
  const handleAiSuggestTasks = async () => {
    if (data.jobs.length === 0) {
      onNotify('Create a project first before generating smart task recommendations.');
      return;
    }
    const targetProject = data.jobs.find((j) => j.id === (newTaskProject || data.jobs[0].id)) || data.jobs[0];
    setAiSuggesting(true);
    try {
      if(preview){onNotify('Open your private workspace to use live AI suggestions.');return;}const res = await fetch('/api/ai/task-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goal: targetProject.title + ' — ' + (targetProject.brief || 'Complete milestone deliverables'),
          business: data.brand.business || 'My Business',
        }),
      });
      const resJson = await res.json() as {error?:string;tasks?:{title:string;priority:Priority;daysFromNow:number;suggestedStage:Task['stage']}[]};
      if(!res.ok)throw Error(resJson.error||'Task suggestions are unavailable.');
      if(!Array.isArray(resJson.tasks)||!resJson.tasks.length)throw Error('No task suggestions were returned.');
      setSuggestions({projectId:targetProject.id,tasks:resJson.tasks.map((item:{title:string;priority:Priority;daysFromNow:number;suggestedStage:Task['stage']})=>({title:item.title,done:false,stage:item.suggestedStage,priority:item.priority,due:dateAfterDays(item.daysFromNow),start:todayStr,assignee:''}))});
    } catch(error) {
      onNotify(error instanceof Error?error.message:'Could not reach the task assistant.');
    } finally {
      setAiSuggesting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header with Title & Quick Add */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#e9e4ee]">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase font-bold tracking-wider text-[#70558e]">
              CENTRAL TASK COMMAND
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#eef7d2] text-[#42521d]">
              {stats.active} Active
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#27232d] mt-1">
            My Tasks & Deadlines
          </h2>
          <p className="text-xs text-[#746c7f] mt-0.5">
            Aggregated across all {data.jobs.length} project workspace{data.jobs.length === 1 ? '' : 's'}. Mark items done in one click.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            disabled={aiSuggesting || saving}
            onClick={handleAiSuggestTasks}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-full border border-purple-200 bg-purple-50 text-purple-900 hover:bg-purple-100 transition-colors shadow-xs disabled:opacity-50"
            title="Generate smart task recommendations with AI"
          >
            <Sparkles size={14} className="text-purple-600" />
            {aiSuggesting ? 'Thinking…' : 'AI Task Suggester'}
          </button>

          <button
            type="button"
            onClick={() => {
              if (data.jobs.length === 0) {
                onNotify('Create a project workspace first before adding individual tasks.');
                return;
              }
              setShowAddModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-full bg-[#70558e] text-white hover:bg-[#513b68] transition-colors shadow-xs"
          >
            <Plus size={15} />
            Add Task
          </button>
        </div>
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div
          onClick={() => setFilterTab('urgent')}
          className={`cursor-pointer rounded-2xl p-4 border transition-all ${
            filterTab === 'urgent'
              ? 'border-rose-400 bg-rose-50/50 shadow-sm'
              : 'border-[#e9e4ee] bg-white hover:border-rose-200'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-rose-700 font-semibold mb-2">
            <span className="flex items-center gap-1.5">
              <Flame size={15} className="text-rose-600" />
              Needs Attention
            </span>
            {stats.overdue > 0 && (
              <span className="px-1.5 py-0.2 rounded bg-rose-200 text-rose-900 text-[10px] font-bold">
                {stats.overdue} overdue
              </span>
            )}
          </div>
          <div className="text-2xl font-bold text-[#27232d]">{stats.urgentCount}</div>
          <div className="text-[11px] text-[#746c7f] mt-1">Overdue, due today or high priority</div>
        </div>

        <div
          onClick={() => setFilterTab('today')}
          className={`cursor-pointer rounded-2xl p-4 border transition-all ${
            filterTab === 'today'
              ? 'border-amber-400 bg-amber-50/50 shadow-sm'
              : 'border-[#e9e4ee] bg-white hover:border-amber-200'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-amber-800 font-semibold mb-2">
            <span className="flex items-center gap-1.5">
              <Clock size={15} className="text-amber-600" />
              Due Today
            </span>
          </div>
          <div className="text-2xl font-bold text-[#27232d]">{stats.dueToday}</div>
          <div className="text-[11px] text-[#746c7f] mt-1">Scheduled for delivery today</div>
        </div>

        <div
          onClick={() => setFilterTab('week')}
          className={`cursor-pointer rounded-2xl p-4 border transition-all ${
            filterTab === 'week'
              ? 'border-purple-400 bg-purple-50/50 shadow-sm'
              : 'border-[#e9e4ee] bg-white hover:border-purple-200'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-[#70558e] font-semibold mb-2">
            <span className="flex items-center gap-1.5">
              <Calendar size={15} className="text-[#70558e]" />
              This Week
            </span>
          </div>
          <div className="text-2xl font-bold text-[#27232d]">{stats.thisWeek}</div>
          <div className="text-[11px] text-[#746c7f] mt-1">Due in the next seven days</div>
        </div>

        <div
          onClick={() => setFilterTab('done')}
          className={`cursor-pointer rounded-2xl p-4 border transition-all ${
            filterTab === 'done'
              ? 'border-emerald-400 bg-emerald-50/50 shadow-sm'
              : 'border-[#e9e4ee] bg-white hover:border-emerald-200'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-emerald-800 font-semibold mb-2">
            <span className="flex items-center gap-1.5">
              <TrendingUp size={15} className="text-emerald-600" />
              Completion Rate
            </span>
            <span className="text-xs font-bold text-emerald-700">{stats.rate}%</span>
          </div>
          <div className="text-2xl font-bold text-[#27232d]">
            {stats.completed} <span className="text-xs font-normal text-[#746c7f]">/ {stats.total}</span>
          </div>
          <div className="text-[11px] text-[#746c7f] mt-1">Finished tasks</div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-[#e9e4ee] p-3 sm:p-4 shadow-2xs space-y-3">
        {/* Tab row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 p-1 bg-[#f6f5f8] rounded-xl overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => setFilterTab('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                filterTab === 'all'
                  ? 'bg-white text-[#27232d] shadow-2xs'
                  : 'text-[#746c7f] hover:text-[#27232d]'
              }`}
            >
              All Tasks ({stats.total})
            </button>
            <button
              type="button"
              onClick={() => setFilterTab('urgent')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                filterTab === 'urgent'
                  ? 'bg-rose-600 text-white shadow-2xs'
                  : 'text-rose-700 hover:bg-rose-50'
              }`}
            >
              Needs Attention ({stats.urgentCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterTab('today')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                filterTab === 'today'
                  ? 'bg-amber-500 text-white shadow-2xs'
                  : 'text-amber-800 hover:bg-amber-50'
              }`}
            >
              Due Today ({stats.dueToday})
            </button>
            <button
              type="button"
              onClick={() => setFilterTab('week')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                filterTab === 'week'
                  ? 'bg-[#70558e] text-white shadow-2xs'
                  : 'text-[#70558e] hover:bg-purple-50'
              }`}
            >
              This Week ({stats.thisWeek})
            </button>
            <button
              type="button"
              onClick={() => setFilterTab('done')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                filterTab === 'done'
                  ? 'bg-emerald-600 text-white shadow-2xs'
                  : 'text-emerald-700 hover:bg-emerald-50'
              }`}
            >
              Completed ({stats.completed})
            </button>
          </div>

          <div className="flex gap-2"><button type="button" className="btn small" onClick={()=>setFilterTab('overdue')}>Overdue</button><button type="button" className="btn small" onClick={()=>setFilterTab('upcoming')}>Upcoming</button></div>{/* Quick Search */}
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks, projects, owners…"
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#f6f5f8] border border-transparent rounded-xl focus:bg-white focus:border-purple-300 focus:outline-none transition-all"
            />
          </div>
        </div>

        {/* Dropdowns Row (Project & Priority) */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#f0ebf5] text-xs">
          <div className="flex items-center gap-1.5 text-[#746c7f]">
            <Filter size={13} />
            <span>Filter by:</span>
          </div>

          {/* Priority dropdown */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-2.5 py-1 bg-[#f6f5f8] border border-gray-200 rounded-lg text-xs font-medium text-slate-700 hover:bg-white"
          >
            <option value="all">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          {/* Project dropdown */}
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="px-2.5 py-1 bg-[#f6f5f8] border border-gray-200 rounded-lg text-xs font-medium text-slate-700 hover:bg-white max-w-[220px] truncate"
          >
            <option value="all">All Project Workspaces</option>
            {data.jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.title}
              </option>
            ))}
          </select>

          {(priorityFilter !== 'all' || projectFilter !== 'all' || searchQuery) && (
            <button
              type="button"
              onClick={() => {
                setPriorityFilter('all');
                setProjectFilter('all');
                setSearchQuery('');
              }}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#70558e] hover:underline ml-auto"
            >
              <RotateCcw size={12} />
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Task List */}
      <div className="bg-white rounded-2xl border border-[#e9e4ee] overflow-hidden shadow-2xs divide-y divide-[#f1edf5]">
        {filteredTasks.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center justify-center">
            <div className="w-12 h-12 rounded-full bg-[#f6f3f9] text-[#70558e] grid place-items-center mb-3">
              <CheckCircle2 size={24} />
            </div>
            <h3 className="text-base font-bold text-[#27232d]">No tasks found</h3>
            <p className="text-xs text-[#746c7f] max-w-sm mt-1 mb-4">
              {filterTab === 'urgent'
                ? 'Great job! There are no overdue or urgent tasks waiting for your attention right now.'
                : 'All clear or no tasks matching your filters. Add a new task to keep your next step crystal clear.'}
            </p>
            <button
              type="button"
              onClick={() => {
                if (data.jobs.length === 0) {
                  onNotify('Create a project workspace first.');
                  return;
                }
                setShowAddModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-full bg-[#70558e] text-white hover:bg-[#513b68]"
            >
              <Plus size={15} />
              Create Task
            </button>
          </div>
        ) : (
          filteredTasks.map((task) => {
            const urgency = getUrgency(task);
            const assigneeMember = data.members.find((m) => m.id === task.assignee);

            return (
              <div
                key={`${task.projectId}-${task.id}`}
                className={`p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 transition-colors ${
                  task.done ? 'bg-slate-50/70 opacity-75' : 'hover:bg-[#fbf9fc]'
                }`}
              >
                {/* Left section: Checkbox + Title + Project context */}
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  {/* One-click toggle checkbox */}
                  <button
                    type="button"
                    disabled={saving}
                    onClick={async () => {
                      const nextDone = !task.done;
                      const nextStage: Task['stage'] = nextDone ? 'done' : 'todo';
                      if(!await onUpdateTask(task.projectId, task.id, nextStage, nextDone))return;
                      onNotify(nextDone ? `Marked "${task.title}" as completed!` : `Reopened "${task.title}"`);
                    }}
                    className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center transition-all flex-shrink-0 cursor-pointer ${
                      task.done
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-gray-300 hover:border-[#70558e] bg-white'
                    }`}
                    aria-label={`Mark ${task.title} as ${task.done ? 'incomplete' : 'complete'}`}
                  >
                    {task.done && <Check size={13} strokeWidth={3} />}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`text-sm font-semibold truncate ${
                          task.done ? 'line-through text-gray-500' : 'text-[#27232d]'
                        }`}
                      >
                        {task.title}
                      </span>
                      {renderPriorityBadge(task.priority)}
                    </div>

                    <div className="flex items-center gap-3 text-xs text-[#746c7f] mt-1.5 flex-wrap">
                      {/* Project Link */}
                      {task.source&&onOpenSource&&<button className="text-btn" onClick={()=>onOpenSource(task.source!)}>Open {task.source.category} source ↗</button>}
                      <button
                        type="button"
                        onClick={() => onOpenProject(task.projectId)}
                        className="inline-flex items-center gap-1 hover:text-[#70558e] hover:underline font-medium text-slate-600"
                        title="Jump to project workspace"
                      >
                        <FolderOpen size={12} className="text-[#70558e]" />
                        <span className="truncate max-w-[150px] sm:max-w-[200px]">
                          {task.projectTitle}
                        </span>
                        <ArrowUpRight size={11} />
                      </button>

                      {data.jobs.filter(job=>job.linkedTaskIds?.includes(task.id)).map(job=><button key={job.id} className="text-btn" onClick={()=>onOpenProject(job.id)}>Job card: {job.title}</button>)}
                      {onMakeJob&&!data.jobs.some(job=>job.linkedTaskIds?.includes(task.id))&&<button className="text-btn" disabled={saving} onClick={()=>onMakeJob(task)}>Create linked job card</button>}
                      {/* Due date indicator */}
                      <span>•</span>
                      {renderDueBadge(urgency, task.due)}

                      {/* Assignee */}
                      {assigneeMember && (
                        <>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#70558e] bg-purple-50 px-2 py-0.5 rounded-full">
                            <span className="w-3.5 h-3.5 rounded-full bg-[#70558e] text-white text-[8px] font-bold grid place-items-center">
                              {assigneeMember.name[0]}
                            </span>
                            {assigneeMember.name}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right section: Stage switcher & Action Call-To-Action */}
                <div className="flex items-center gap-2.5 sm:self-center ml-8 sm:ml-0 flex-wrap">
                  {/* Stage selector */}
                  <div className="relative">
                    <select
                      value={task.done ? 'done' : task.stage}
                      disabled={saving}
                      onChange={async (e) => {
                        const newStage = e.target.value as Task['stage'];
                        const isDone = newStage === 'done';
                        if(!await onUpdateTask(task.projectId, task.id, newStage, isDone))return;
                        onNotify(`Updated status to ${newStage.replace('_', ' ')}`);
                      }}
                      className="text-xs bg-[#f6f5f8] hover:bg-white border border-[#e1d8eb] rounded-lg px-2.5 py-1.5 pr-7 text-slate-700 font-medium cursor-pointer focus:outline-none appearance-none"
                    >
                      <option value="todo">To do</option>
                      <option value="doing">In progress</option>
                      <option value="review">Review</option>
                      <option value="done">Completed</option>
                    </select>
                    <ChevronDown size={13} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                  </div>

                  {/* Primary CTA button: One click Mark Complete */}
                  {!task.done ? (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={async () => {
                        if(!await onUpdateTask(task.projectId, task.id, 'done', true))return;
                        onNotify(`Marked "${task.title}" as completed!`);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-600 hover:text-white transition-all shadow-2xs"
                    >
                      <Check size={13} strokeWidth={2.5} />
                      Mark Complete
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={async () => {
                        if(!await onUpdateTask(task.projectId, task.id, 'todo', false))return;
                        onNotify(`Reopened task "${task.title}"`);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 border border-dashed border-gray-300 rounded-lg hover:bg-gray-100 transition-colors"
                      title="Reopen task"
                    >
                      <RotateCcw size={12} />
                      Reopen
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {suggestions&&<section className="rounded-2xl border border-purple-200 bg-white p-5 space-y-4" aria-label="Review suggested tasks">
        <h3 className="font-bold text-lg">Review suggested tasks</h3>
        <p className="text-sm text-slate-600">Nothing is saved yet. Add these suggestions to your project, then edit them as needed.</p>
        <ul className="space-y-3">{suggestions.tasks.map((task,index)=><li key={index} className="border-b border-purple-100 pb-3"><strong>{task.title}</strong><p className="text-xs text-slate-600">{task.priority} · Due {task.due}</p></li>)}</ul>
        <div className="flex gap-3 flex-wrap"><button className="btn primary" disabled={saving} onClick={async()=>{if(await onAddTasks(suggestions.projectId,suggestions.tasks)){onNotify('Suggested tasks saved to your project.');setSuggestions(null)}}}>Add {suggestions.tasks.length} tasks to project</button><button className="btn" onClick={()=>setSuggestions(null)}>Discard suggestions</button></div>
      </section>}
      {/* Add Task Modal */}
      {showAddModal && (
        <div role="dialog" aria-modal="true" aria-label="Add task" className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs grid place-items-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-lg w-full max-h-[90dvh] overflow-y-auto shadow-2xl border border-[#e1d8eb] animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#f0ebf5]">
              <div>
                <span className="text-[10px] uppercase font-bold text-[#70558e] tracking-wider">
                  QUICK DISPATCH
                </span>
                <h3 className="text-lg font-bold text-[#27232d]">Add New Task</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-gray-400 hover:text-gray-700 text-lg p-1.5"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newTaskTitle.trim()) return;
                const saved=await onAddTask(newTaskProject, {
                  title: newTaskTitle.trim(),
                  done: false,
                  stage: 'todo',
                  priority: newTaskPriority,
                  due: newTaskDue,
                  start: todayStr,
                  assignee: newTaskAssignee,
                });
                if(!saved)return;
                onNotify(`Added task "${newTaskTitle}" to project.`);
                setNewTaskTitle('');
                setShowAddModal(false);
              }}
              className="space-y-4 mt-4"
            >
              <div>
                <label htmlFor="quick-task-title" className="block text-xs font-semibold text-slate-700 mb-1">
                  Task Title *
                </label>
                <input id="quick-task-title"
                  type="text"
                  required
                  maxLength={240}
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="e.g. Design hero flyer for weekend launch"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#ded5e7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#70558e]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="quick-task-project" className="block text-xs font-semibold text-slate-700 mb-1">
                    Project Workspace *
                  </label>
                  <select id="quick-task-project"
                    value={newTaskProject}
                    onChange={(e) => setNewTaskProject(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-[#ded5e7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#70558e]"
                  >
                    {!data.jobs.length&&<option value="">New general business workspace</option>}
                    {data.jobs.map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="quick-task-priority" className="block text-xs font-semibold text-slate-700 mb-1">
                    Priority Level
                  </label>
                  <select id="quick-task-priority"
                    value={newTaskPriority}
                    onChange={(e) => setNewTaskPriority(e.target.value as Priority)}
                    className="w-full px-3 py-2 text-xs bg-white border border-[#ded5e7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#70558e]"
                  >
                    <option value="urgent">Urgent (Immediate delivery)</option>
                    <option value="high">High priority</option>
                    <option value="medium">Medium standard</option>
                    <option value="low">Low priority</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="quick-task-due" className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Due Date
                  </label>
                  <input id="quick-task-due"
                    type="date"
                    value={newTaskDue}
                    onChange={(e) => setNewTaskDue(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-[#ded5e7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#70558e]"
                  />
                </div>

                <div>
                  <label htmlFor="quick-task-owner" className="block text-xs font-semibold text-slate-700 mb-1">
                    Assignee (Optional)
                  </label>
                  <select id="quick-task-owner"
                    value={newTaskAssignee}
                    onChange={(e) => setNewTaskAssignee(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-[#ded5e7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#70558e]"
                  >
                    <option value="">Unassigned</option>
                    {data.members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.role || 'Team'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#f0ebf5]">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:text-gray-900 rounded-full"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !newTaskTitle.trim()}
                  className="px-5 py-2 text-xs font-semibold bg-[#70558e] text-white rounded-full hover:bg-[#513b68] disabled:opacity-50 transition-colors shadow-xs"
                >
                  Save Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
