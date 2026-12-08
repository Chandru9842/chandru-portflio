import React from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  BookOpenCheck,
  Briefcase,
  Code2,
  Cpu,
  GraduationCap,
  MailOpen,
  MessageSquareQuote,
  RefreshCw,
  Settings,
  Star,
  Terminal,
  Trophy,
  Type,
  User,
} from 'lucide-react';
import { AnalyticsMetric, MessageItem, ProjectItem } from '../../data/cmsMockData';

interface DashboardPageProps {
  analytics: AnalyticsMetric | null;
  messages: MessageItem[];
  projects: ProjectItem[];
  skillsCount: number;
  certificatesCount: number;
  articlesCount?: number;
  toolsCount?: number;
  experiencesCount?: number;
  educationCount?: number;
  achievementsCount?: number;
  testimonialsCount?: number;
  codingProfilesCount?: number;
  onNavigate: (page: string) => void;
  onRefresh: () => void;
  isRefreshing: boolean;
}

export default function DashboardPage({
  messages,
  projects,
  skillsCount,
  certificatesCount,
  articlesCount = 0,
  toolsCount = 0,
  experiencesCount = 0,
  educationCount = 0,
  achievementsCount = 0,
  testimonialsCount = 0,
  codingProfilesCount = 0,
  onNavigate,
  onRefresh,
  isRefreshing,
}: DashboardPageProps) {
  const unreadMessagesCount = (messages || []).filter((m) => !m?.isRead).length;
  const safeProjects = Array.isArray(projects) ? projects : [];

  const sectionCards = [
    { label: 'Projects', count: safeProjects.length, tab: 'Projects', icon: BookOpen },
    { label: 'Articles', count: articlesCount, tab: 'Articles & Blog', icon: BookOpenCheck },
    { label: 'Coding Profiles', count: codingProfilesCount, tab: 'Coding Profiles', icon: Code2 },
    { label: 'Skills', count: skillsCount, tab: 'Skills', icon: Cpu },
    { label: 'Tools', count: toolsCount, tab: 'Tools & Technologies', icon: Terminal },
    { label: 'Experience', count: experiencesCount, tab: 'Experience', icon: Briefcase },
    { label: 'Education', count: educationCount, tab: 'Education', icon: GraduationCap },
    { label: 'Certificates', count: certificatesCount, tab: 'Certificates', icon: Award },
    { label: 'Achievements', count: achievementsCount, tab: 'Achievements', icon: Trophy },
    { label: 'Testimonials', count: testimonialsCount, tab: 'Testimonials', icon: MessageSquareQuote },
    {
      label: 'Unread Inbox',
      count: unreadMessagesCount,
      tab: 'Messages',
      icon: MailOpen,
      highlight: unreadMessagesCount > 0,
    },
  ];

  const quickLinks = [
    {
      title: 'Projects Layout & Animations',
      desc: 'Switch Depth Deck, Hover Index, Accordion, 3D Bento, Cinema Stage, or 3D Ring',
      tab: 'Projects',
      icon: BookOpen,
    },
    {
      title: 'Articles Editorial Styles',
      desc: 'Switch Broadsheet, Folio Index, Spreads, Essay Deck, or Archive Grid',
      tab: 'Articles & Blog',
      icon: BookOpenCheck,
    },
    {
      title: 'About, Brand Logo & Portrait',
      desc: 'Update CHANDRU DEV logo, portrait photo, bio, and hero buttons',
      tab: 'Profile',
      icon: User,
    },
    {
      title: 'All Section Headings & Welcome',
      desc: 'Edit titles, subtitles, and configure the Welcome Screen',
      tab: 'Section Headings',
      icon: Type,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Portfolio Control Center</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Direct overview of every live section on your website. Click any card to edit content, layout style, or order.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => onNavigate('Settings')}
            className="px-3.5 py-2 rounded-xl bg-slate-900 border border-white/[0.08] text-xs font-medium text-slate-200 hover:bg-slate-800 flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5 text-emerald-400" />
            <span>Welcome &amp; Settings</span>
          </button>
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="px-3.5 py-2 rounded-xl bg-slate-900 border border-white/[0.08] text-xs font-medium text-slate-200 hover:bg-slate-800 flex items-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-emerald-400' : ''}`} />
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh Data'}</span>
          </button>
        </div>
      </div>

      {/* Quick Shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {quickLinks.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.title}
              type="button"
              onClick={() => onNavigate(item.tab)}
              className="text-left rounded-2xl bg-slate-900/75 hover:bg-slate-900 border border-white/[0.08] hover:border-emerald-500/40 p-4 transition-colors cursor-pointer group flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <Icon className="w-4 h-4" />
                </div>
                <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 transition-colors" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">{item.desc}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Live Website Sections Content Counts */}
      <div className="space-y-3">
        <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-400">
          Live Website Sections
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
          {sectionCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.label}
                type="button"
                onClick={() => onNavigate(card.tab)}
                className={`text-left rounded-xl p-3.5 border transition-colors cursor-pointer ${
                  card.highlight
                    ? 'bg-rose-500/10 border-rose-500/30 hover:border-rose-400/50'
                    : 'bg-slate-900/60 border-white/[0.07] hover:border-emerald-500/35 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <Icon
                    className={`w-4 h-4 ${
                      card.highlight ? 'text-rose-400' : 'text-emerald-400'
                    }`}
                  />
                  <span className="text-lg font-bold font-mono text-white tabular-nums">
                    {card.count}
                  </span>
                </div>
                <span className="text-xs font-medium text-slate-300 block truncate">
                  {card.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Projects & Recent Messages */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl bg-slate-900/60 border border-white/[0.08] p-5">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-xs font-mono font-bold uppercase text-slate-300 tracking-wider">
              Live Projects Order
            </h4>
            <button
              type="button"
              onClick={() => onNavigate('Projects')}
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
            >
              <span>Manage Projects</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2.5">
            {safeProjects.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No projects added yet.</p>
            ) : (
              safeProjects.slice(0, 5).map((project, idx) => (
                <div
                  key={project.id}
                  onClick={() => onNavigate('Projects')}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border border-white/[0.06] bg-slate-950/60 hover:border-emerald-500/30 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs font-mono font-bold text-emerald-400 w-6 shrink-0">
                      #{project.displayOrder || idx + 1}
                    </span>
                    {project.imageUrl ? (
                      <img
                        src={project.imageUrl}
                        alt={project.title}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-lg object-cover border border-white/[0.08] shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-slate-900 border border-white/[0.08] flex items-center justify-center text-slate-500 shrink-0">
                        <BookOpen className="w-4 h-4" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-100 truncate">{project.title}</p>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5">
                        {project.category || 'Engineering'} ·{' '}
                        {project.isVisible !== false ? 'Visible' : 'Hidden'}
                      </p>
                    </div>
                  </div>
                  <div className="hidden sm:flex gap-1.5 flex-wrap justify-end shrink-0">
                    {(project.skills || []).slice(0, 2).map((skill, index) => (
                      <span
                        key={index}
                        className="text-[10px] font-mono text-slate-400 bg-slate-900 border border-white/[0.07] px-2 py-0.5 rounded"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-slate-900/60 border border-white/[0.08] p-5">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-xs font-mono font-bold uppercase text-slate-300 tracking-wider">
              Recent Contact Messages
            </h4>
            <button
              type="button"
              onClick={() => onNavigate('Messages')}
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
            >
              <span>Open Inbox</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2.5">
            {(messages || []).length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">No messages received yet.</p>
            ) : (
              messages.slice(0, 4).map((msg) => (
                <div
                  key={msg.id}
                  onClick={() => onNavigate('Messages')}
                  className={`p-3 rounded-xl border transition-colors cursor-pointer text-left ${
                    !msg.isRead
                      ? 'bg-emerald-500/[0.06] border-emerald-500/25 hover:border-emerald-500/45'
                      : 'bg-slate-950/50 border-white/[0.06] hover:border-white/[0.15]'
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <p className="text-xs font-semibold text-white truncate">{msg.senderName}</p>
                    {msg.isStarred && (
                      <Star className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">{msg.subject}</p>
                  <p className="text-[11px] text-slate-500 line-clamp-2 mt-1 leading-relaxed">
                    {msg.messageContent}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
