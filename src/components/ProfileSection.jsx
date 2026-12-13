import { motion } from 'framer-motion';
import { Briefcase, Compass, Edit3, GraduationCap, Medal, ShieldCheck } from 'lucide-react';
import {
  education as defaultEducation,
  experience as defaultExperience,
  profile as defaultProfile,
  qualifyingExams as defaultQualifyingExams,
} from '../data/cvData';

const INTEREST_COLORS = [
  '#5b8def',
  '#a855f7',
  '#22c55e',
  '#38bdf8',
  '#ec4899',
  '#eab308',
  '#6366f1',
];

export default function ProfileSection({ data, onEditSection }) {
  const profile = data?.profile || defaultProfile;
  const education = data?.education || defaultEducation;
  const experience = data?.experience || defaultExperience;
  const qualifyingExams = data?.qualifyingExams || defaultQualifyingExams;
  return (
    <section
      id="academic-profile"
      tabIndex={-1}
      className="border-t py-16 sm:py-24"
      style={{ borderColor: 'var(--border-subtle)' }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.4 }}
          className="mb-12 flex flex-wrap items-end justify-between gap-4"
        >
          <div className="max-w-2xl">
            <p
              className="font-mono text-xs font-bold uppercase tracking-widest"
              style={{ color: 'var(--accent-strong)' }}
            >
              About &amp; Background
            </p>
            <h2 className="fluid-section-title mt-2 font-extrabold tracking-tight">
              Research Interests, Qualifications &amp; Experience
            </h2>
          </div>
          {onEditSection && (
            <button
              type="button"
              onClick={() => onEditSection('education')}
              className="inline-flex min-h-10 items-center gap-2 rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--accent-border)',
                color: 'var(--accent-strong)',
              }}
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit About &amp; CV</span>
            </button>
          )}
        </motion.div>

        {/* Research Interests Card with Colorful Topic Dots */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.4 }}
          className="glass-card relative mb-12 overflow-hidden rounded-3xl p-6 sm:p-8"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full opacity-15 blur-2xl"
            style={{ background: 'radial-gradient(circle, #5b8def, transparent 70%)' }}
          />
          <div className="mb-5 flex items-center gap-3">
            <span
              className="glossy-squircle h-10 w-10"
              style={{ background: 'linear-gradient(135deg, #a9c3f7 0%, #2f62d6 100%)' }}
            >
              <Compass className="h-5 w-5 text-white" aria-hidden="true" />
            </span>
            <h3 className="text-lg font-bold">Research Interests</h3>
          </div>
          <ul className="flex flex-wrap gap-2.5" role="list">
            {profile.researchInterests.map((interest, idx) => (
              <li
                key={interest}
                className="inline-flex items-center gap-2.5 rounded-full px-4 py-2 text-sm font-medium"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: INTEREST_COLORS[idx % INTEREST_COLORS.length] }}
                />
                <span>{interest}</span>
              </li>
            ))}
          </ul>
        </motion.div>

        {/* Two-column Grid */}
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Education & Qualifying Exams */}
          <div className="space-y-8 lg:col-span-6">
            <div>
              <div className="mb-5 flex items-center gap-3">
                <span
                  className="glossy-squircle h-10 w-10"
                  style={{ background: 'linear-gradient(135deg, #7fa6f2 0%, #3a5bb8 100%)' }}
                >
                  <GraduationCap className="h-5 w-5 text-white" aria-hidden="true" />
                </span>
                <h3 className="text-xl font-bold">Educational Qualifications</h3>
              </div>

              <ol className="space-y-4" role="list">
                {education.map((item) => (
                  <motion.li
                    key={item.degree}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.35 }}
                    className="glass-card rounded-2xl p-5"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className="font-mono text-xs font-bold"
                        style={{ color: 'var(--accent-strong)' }}
                      >
                        {item.period}
                      </span>
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-xs font-bold"
                        style={{
                          backgroundColor: 'var(--accent-soft)',
                          color: 'var(--accent-strong)',
                          border: '1px solid var(--accent-border)',
                        }}
                      >
                        <Medal className="h-3 w-3" aria-hidden="true" />
                        {item.badge}
                      </span>
                    </div>
                    <h4 className="mt-2 text-base font-bold">{item.degree}</h4>
                    <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                      {item.institution}
                    </p>
                    <p className="mt-1.5 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                      {item.detail}
                    </p>
                  </motion.li>
                ))}
              </ol>
            </div>

            {/* Qualifying Examinations */}
            <div>
              <div className="mb-5 flex items-center gap-3">
                <span
                  className="glossy-squircle h-10 w-10"
                  style={{ background: 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)' }}
                >
                  <ShieldCheck className="h-5 w-5 text-white" aria-hidden="true" />
                </span>
                <h3 className="text-xl font-bold">Qualifying Examinations</h3>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                {qualifyingExams.map((item) => (
                  <motion.div
                    key={item.exam}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.35 }}
                    className="glass-card rounded-2xl p-4"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: item.featured
                        ? '1px solid var(--accent-border)'
                        : '1px solid var(--border-subtle)',
                    }}
                  >
                    <p
                      className="font-mono text-sm font-extrabold"
                      style={{ color: 'var(--accent-strong)' }}
                    >
                      {item.exam}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {item.result}
                    </p>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>

          {/* Teaching, Research & Internship */}
          <div className="lg:col-span-6">
            <div className="mb-5 flex items-center gap-3">
              <span
                className="glossy-squircle h-10 w-10"
                style={{ background: 'linear-gradient(135deg, #0ea5e9 0%, #2563eb 100%)' }}
              >
                <Briefcase className="h-5 w-5 text-white" aria-hidden="true" />
              </span>
              <h3 className="text-xl font-bold">Teaching, Research &amp; Internship</h3>
            </div>

            <ol
              className="relative space-y-5 border-s-2 ps-6"
              style={{ borderColor: 'var(--accent-border)' }}
              role="list"
            >
              {experience.map((exp) => (
                <motion.li
                  key={`${exp.title}-${exp.period}`}
                  initial={{ opacity: 0, x: 10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.35 }}
                  className="glass-card relative rounded-2xl p-5"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="absolute -start-[33px] top-6 h-3.5 w-3.5 rounded-full border-2"
                    style={{
                      backgroundColor: '#3a68d8',
                      borderColor: 'var(--bg-canvas)',
                      boxShadow: '0 0 12px rgb(127 166 242 / 0.65)',
                    }}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider"
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent-strong)',
                      }}
                    >
                      {exp.category}
                    </span>
                    <span className="font-mono text-xs" style={{ color: 'var(--text-muted)' }}>
                      {exp.period}
                    </span>
                  </div>
                  <h4 className="mt-2.5 text-base font-bold">{exp.title}</h4>
                  <p className="mt-0.5 text-sm font-semibold" style={{ color: 'var(--accent-cyan)' }}>
                    {exp.organization}
                  </p>
                  <ul className="mt-2.5 list-disc space-y-1 ps-4 text-sm" style={{ color: 'var(--text-secondary)' }}>
                    {exp.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                </motion.li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
