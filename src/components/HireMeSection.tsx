import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Mail,
  MapPin,
  Send,
  ShieldAlert,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import {
  buildGmailComposeUrl,
  buildMailtoUrl,
  ContactRoutingConfig,
  DEFAULT_RECIPIENT_EMAIL,
  dispatchPortfolioInquiry,
} from '../services/contactRoutingService';

interface HireMeSectionProps {
  contactConfig: ContactRoutingConfig;
  activeContactEmail: string;
  onSuccessToast?: (message: string) => void;
  onInquirySubmitted?: () => void;
}

const ROLE_QUICK_PRESETS = [
  'Full-Stack Engineer (MERN / TypeScript)',
  'Backend SDE (Java & Spring Boot)',
  'AI / LLM Engineering Intern',
  'Software Development Engineer (SDE-1)',
];

export default function HireMeSection({
  contactConfig,
  activeContactEmail,
  onSuccessToast,
  onInquirySubmitted,
}: HireMeSectionProps) {
  const [recruiterName, setRecruiterName] = useState('');
  const [workEmail, setWorkEmail] = useState('');
  const [company, setCompany] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [dispatchedEmail, setDispatchedEmail] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const recipientEmail = activeContactEmail || contactConfig.recipientEmail || DEFAULT_RECIPIENT_EMAIL;

  const { gmailUrl, mailtoUrl } = useMemo(() => {
    const cleanRole = targetRole.trim() || 'Software Engineering Role';
    const cleanCompany = company.trim();
    const subject = `Interview / Hiring Opportunity: ${cleanRole}${cleanCompany ? ` at ${cleanCompany}` : ''} — Chandru M`;
    const bodyLines = [
      'Hi Chandru,',
      '',
      details.trim() ||
        `I came across your portfolio and would love to discuss a ${cleanRole}${cleanCompany ? ` opportunity at ${cleanCompany}` : ' opportunity'}.`,
      '',
      recruiterName.trim() ? `Sender: ${recruiterName.trim()}` : '',
      workEmail.trim() ? `Work Email: ${workEmail.trim()}` : '',
      cleanCompany ? `Company / Organization: ${cleanCompany}` : '',
      targetRole.trim() ? `Target Role: ${targetRole.trim()}` : '',
    ].filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''));

    const body = bodyLines.join('\n').trim();
    return {
      gmailUrl: buildGmailComposeUrl(recipientEmail, subject, body),
      mailtoUrl: buildMailtoUrl(recipientEmail, subject, body),
    };
  }, [recipientEmail, recruiterName, workEmail, company, targetRole, details]);

  const handleCopyEmail = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(recipientEmail).catch(() => {});
    }
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2200);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recruiterName.trim() || !workEmail.trim() || !details.trim()) {
      setErrorMsg('Please fill in Recruiter / Sender Name, Work Email, and Message / Interview Details.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    setDispatchedEmail(null);

    try {
      const subject = targetRole.trim()
        ? `${targetRole.trim()}${company.trim() ? ` @ ${company.trim()}` : ''}`
        : `Direct Hire & Interview Inquiry${company.trim() ? ` (${company.trim()})` : ''}`;

      const result = await dispatchPortfolioInquiry(
        {
          name: recruiterName.trim(),
          email: workEmail.trim(),
          company: company.trim(),
          targetRole: targetRole.trim(),
          subject,
          message: details.trim(),
          source: 'hire-me',
        },
        {
          ...contactConfig,
          recipientEmail,
        }
      );

      setDispatchedEmail(result.dispatchedTo);
      setRecruiterName('');
      setWorkEmail('');
      setCompany('');
      setTargetRole('');
      setDetails('');

      onInquirySubmitted?.();
      onSuccessToast?.(`Dispatched to ${result.dispatchedTo}`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to dispatch request. Please try Open in Gmail or Direct Email below.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="hire-me"
      className="space-y-8 sm:space-y-10 scroll-mt-24"
      aria-labelledby="hire-me-heading"
    >
      {/* Section Header */}
      <div className="space-y-3">
        <div className="inline-flex items-center gap-2 text-xs font-mono text-emerald-400 uppercase tracking-widest font-bold">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span>Direct Recruiter &amp; Hiring Priority Lane</span>
        </div>

        <h2
          id="hire-me-heading"
          className="text-2xl sm:text-3xl font-extrabold font-luxury text-white tracking-wide"
        >
          Hire Me — Direct Recruiter &amp; Interview Desk
        </h2>
        <div className="h-0.5 w-14 bg-emerald-500/70 rounded" />

        {/* Availability & Target Role Badges */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold border border-emerald-500/35 bg-emerald-500/10 text-emerald-300">
            <UserCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Open to Work · 2027 CSE Graduate</span>
          </span>
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold border border-emerald-500/25 bg-emerald-500/[0.07] text-slate-200">
            <Briefcase className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Full-Stack / MERN / Java &amp; Spring Boot / AI &amp; LLM Roles</span>
          </span>
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold border border-white/[0.08] bg-slate-900/70 text-slate-300">
            <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Location: Bengaluru, Chennai &amp; Remote</span>
          </span>
        </div>
      </div>

      {/* Main Quick Hire & Interview Dispatch Card */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 border border-emerald-500/20 shadow-2xl relative overflow-hidden bg-gradient-to-br from-slate-900/95 via-slate-950/95 to-slate-900/90">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start relative z-10">
          {/* Left Executive Summary Column */}
          <div className="lg:col-span-4 space-y-5">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-400">
                <Sparkles className="w-3.5 h-3.5" />
                Quick Hire &amp; Interview Dispatch
              </span>
              <h3 className="text-lg sm:text-xl font-bold font-display text-white leading-snug">
                Fast-Track Interview Scheduling &amp; Role Discussions
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Hiring for SDE, Full-Stack, Backend Java/Spring Boot, or Applied AI/LLM roles? Send interview details directly to Chandru&apos;s inbox or compose immediately in Gmail.
              </p>
            </div>

            {/* Active Direct Recipient Box */}
            <div className="p-4 rounded-2xl bg-slate-950/90 border border-white/[0.07] space-y-2.5">
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 font-bold block">
                Active Direct Inbox
              </span>
              <div className="flex items-center justify-between gap-2">
                <a
                  href={mailtoUrl}
                  className="text-xs font-mono font-semibold text-emerald-400 hover:underline truncate"
                >
                  {recipientEmail}
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="px-2.5 py-1 rounded-lg border border-white/[0.08] bg-white/[0.04] hover:border-emerald-500/40 text-slate-300 hover:text-emerald-300 text-[10px] font-mono font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                  title="Copy active recipient email"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span className="text-emerald-400">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Typical response window: under 12 hours for interview invites &amp; technical assessments.
              </p>
            </div>

            {/* Quick Role Presets */}
            <div className="space-y-2">
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 font-bold block">
                Quick Target Role Presets
              </span>
              <div className="flex flex-wrap gap-1.5">
                {ROLE_QUICK_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setTargetRole(preset)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-medium border transition-colors cursor-pointer text-left ${
                      targetRole === preset
                        ? 'bg-emerald-600 text-white border-emerald-600 font-semibold'
                        : 'bg-slate-950/70 border-white/[0.08] text-slate-300 hover:border-emerald-500/45 hover:text-white'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Dispatch Form Column */}
          <form onSubmit={handleSubmit} className="lg:col-span-8 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="hire-recruiter-name"
                  className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-bold block"
                >
                  Recruiter / Sender Name <span className="text-emerald-400">*</span>
                </label>
                <input
                  id="hire-recruiter-name"
                  type="text"
                  required
                  value={recruiterName}
                  onChange={(e) => setRecruiterName(e.target.value)}
                  placeholder="e.g. Priya Sharma"
                  className="w-full bg-slate-950/85 border border-white/[0.09] rounded-xl px-4 py-3 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="hire-work-email"
                  className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-bold block"
                >
                  Work Email <span className="text-emerald-400">*</span>
                </label>
                <input
                  id="hire-work-email"
                  type="email"
                  required
                  value={workEmail}
                  onChange={(e) => setWorkEmail(e.target.value)}
                  placeholder="e.g. priya@company.com"
                  className="w-full bg-slate-950/85 border border-white/[0.09] rounded-xl px-4 py-3 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="hire-company"
                  className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1.5"
                >
                  <Building2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Company / Organization</span>
                </label>
                <input
                  id="hire-company"
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g. Atlassian, Zoho, Early-Stage AI Startup"
                  className="w-full bg-slate-950/85 border border-white/[0.09] rounded-xl px-4 py-3 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="hire-target-role"
                  className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1.5"
                >
                  <Briefcase className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Target Role</span>
                </label>
                <input
                  id="hire-target-role"
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="e.g. Full-Stack Engineer, Backend SDE, AI/LLM Intern"
                  className="w-full bg-slate-950/85 border border-white/[0.09] rounded-xl px-4 py-3 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="hire-details"
                  className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-bold block"
                >
                  Message / Interview Details <span className="text-emerald-400">*</span>
                </label>
                <span className="text-[10px] font-mono text-slate-400">
                  {details.length} characters
                </span>
              </div>
              <textarea
                id="hire-details"
                required
                rows={4}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Share role scope, tech stack, interview rounds, preferred time slots, or job link..."
                className="w-full bg-slate-950/85 border border-white/[0.09] rounded-xl px-4 py-3 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20 transition-all resize-none"
              />
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-950/40 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {dispatchedEmail && (
              <div className="p-4 rounded-2xl bg-emerald-950/50 border border-emerald-500/40 text-emerald-300 text-xs flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="font-bold text-sm text-white block">
                    Dispatched to {dispatchedEmail}
                  </span>
                  <p className="text-slate-300 leading-relaxed">
                    Your hiring request has been logged immediately and queued for email delivery. You can also follow up directly via Gmail or mailto below.
                  </p>
                </div>
              </div>
            )}

            {/* Action Buttons Row */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-1">
              <button
                type="submit"
                disabled={submitting}
                data-hire-primary-cta="true"
                className="flex-1 min-h-[46px] px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs sm:text-sm transition-all shadow-lg shadow-emerald-600/20 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Dispatching...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Send Direct Hire Request</span>
                  </>
                )}
              </button>

              <a
                href={gmailUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[46px] px-4 py-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 font-semibold text-xs sm:text-sm transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <ExternalLink className="w-4 h-4 shrink-0" />
                <span>Open in Gmail</span>
              </a>

              <a
                href={mailtoUrl}
                className="min-h-[46px] px-4 py-3 rounded-xl border border-white/[0.12] bg-slate-900/80 hover:border-emerald-500/45 text-slate-200 hover:text-emerald-300 font-semibold text-xs sm:text-sm transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Mail className="w-4 h-4 shrink-0" />
                <span>Direct Email (mailto:)</span>
              </a>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
