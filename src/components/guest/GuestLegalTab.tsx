import React from 'react';
import { ArrowLeft } from 'lucide-react';

export type LegalPage = 'about' | 'privacy' | 'terms' | 'refund' | 'cookies' | 'faq';

interface Props {
  page: LegalPage;
  colors: Record<string, string>;
  onBack: () => void;
  onSignup: () => void;
  hideSignup?: boolean;
}

const UPDATED = 'December 2026';

const H: React.FC<{ children: React.ReactNode }> = ({ children }) => <h3 className="mt-6 text-[16px] font-bold">{children}</h3>;

export const GuestLegalTab: React.FC<Props> = ({ page, colors: C, onBack, onSignup, hideSignup }) => {
  const p = (t: string) => <p className="mt-2 text-[13px] leading-relaxed" style={{ color: C.text2 }}>{t}</p>;
  return (
    <article className="px-5 py-4 max-w-2xl mx-auto w-full">
      <button type="button" onClick={onBack} className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold cursor-pointer" style={{ color: C.accentText }}>
        <ArrowLeft size={16} /> Back
      </button>

      {page === 'about' && (
        <>
          <h2 className="text-xl font-extrabold tracking-tight">About VENUE</h2>
          {p('VENUE is a study platform for university students. It brings an AI tutor, course and GPA tools, past papers, community chat, free programming lessons, and internship and scholarship listings into one app.')}
          <H>Free to start</H>
          {p('The programming lessons, news and opportunity listings are open to everyone without an account. A free account adds your own courses, results and AI study help. Premium plans add higher daily limits and remove sponsor banners.')}
          <H>Who it is for</H>
          {p('VENUE is built for students who want one place to study, practise and plan their careers. It began with the University of Dar es Salaam and is designed to grow to more universities and countries.')}
          {!hideSignup && <button type="button" onClick={onSignup} className="gh-press mt-6 w-full rounded-2xl py-3.5 text-sm font-bold gh-white cursor-pointer" style={{ background: C.accent }}>Create a free account</button>}
        </>
      )}

      {page === 'privacy' && (
        <>
          <h2 className="text-xl font-extrabold tracking-tight">Privacy Policy</h2>
          <p className="mt-1 text-[12px]" style={{ color: C.muted }}>Last updated {UPDATED}</p>
          {p('This policy explains what VENUE collects, why, and the choices you have. Using the free pages without an account collects very little. Creating an account collects more, as described below.')}
          <H>What we collect</H>
          {p('Account data: your name, email address and sign-in method, handled by Google Firebase Authentication. Profile data you enter: university, programme, year, courses, results and study activity. Posts you share in Campus Feed (photos, videos, captions, comments and likes) with your name and university. Usage data: pages and features used, device and browser type, and approximate region, used to keep the app working and improve it.')}
          <H>On your device</H>
          {p('The free home stores small items on your device, such as your theme, your chosen career role and your visit streak. These stay on your device and are not sent to us.')}
          <H>How we use it</H>
          {p('To run your account, give AI study help, show your courses and results, process Premium payments you request, prevent abuse, and improve VENUE. We do not sell your personal data.')}
          <H>Advertising</H>
          {p('VENUE may show sponsor banners and ads, including ads served by Google AdSense. Ad partners may use cookies or similar technologies to show and measure ads. You can manage ad personalisation in your Google account settings, and you can remove sponsor banners with Premium.')}
          <H>Services we use</H>
          {p('We use Google Firebase (sign-in and database), Vercel (hosting), Render (server), Supabase (database for some listings) and Google Gemini (AI replies). These providers process data on our behalf under their own terms.')}
          <H>AI features</H>
          {p('Questions you send to the AI tutor are processed by a third-party AI service to produce an answer. Do not enter passwords or sensitive personal information into AI chats.')}
          <H>Your choices</H>
          {p('You can edit your profile, delete your account data from Settings, and ask for help through Help and Support inside the app. Contact us there for any privacy request.')}
          <H>Age</H>
          {p('VENUE is intended for university students and is not directed at children under 13.')}
          <H>Changes</H>
          {p('We may update this policy. The date above shows the latest version.')}
        </>
      )}

      {page === 'terms' && (
        <>
          <h2 className="text-xl font-extrabold tracking-tight">Terms of Use</h2>
          <p className="mt-1 text-[12px]" style={{ color: C.muted }}>Last updated {UPDATED}</p>
          {p('By using VENUE you agree to these terms. If you do not agree, please do not use the app.')}
          <H>Your account</H>
          {p('Give accurate information and keep your password private. You are responsible for activity on your account.')}
          <H>Acceptable use</H>
          {p('Do not misuse the app: no harassment, cheating, spam, scraping, attempts to break security, or uploading content you do not have the right to share.')}
          <H>Study help and accuracy</H>
          {p('The AI tutor and learning content are study aids. They can make mistakes. Check important facts against your course materials and lecturers. Your university decides your official courses, grades and policies.')}
          <H>Content you share</H>
          {p('You keep ownership of what you post. You allow VENUE to display it inside the app. We may remove content that breaks these terms.')}
          {p('Campus Feed: photos, videos, captions and comments you post are visible to other signed-in VENUE users together with your name, university and programme. Post only content you own or have permission to share, and never post anyone else\'s private information. Nudity, sexual content, bullying, hate, threats, scams and spam are not allowed. Anyone can report a post; posts that are reported repeatedly are hidden, and we may remove posts and suspend accounts. You can delete your own posts at any time.')}
          <H>Premium</H>
          {p('Premium plans are paid for a fixed period (1 day, 1 week, 1 month or one semester) and give higher limits and no sponsor banners. Prices are shown in TZS before you pay. Premium does not renew automatically: it ends when the period ends and you are never charged again unless you choose to pay again.')}
          <H>Refunds</H>
          {p('See the Refund Policy for when you can ask for your money back.')}
          <H>Opportunities and links</H>
          {p('Internship, scholarship and job listings and sponsor links lead to third parties. VENUE does not guarantee any offer. Check each opportunity before you apply or share personal details.')}
          <H>Changes and availability</H>
          {p('We may change or pause features, and update these terms. Continued use means you accept the updated terms.')}
        </>
      )}

      {page === 'faq' && (
        <>
          <h2 className="text-xl font-extrabold tracking-tight">Frequently asked questions</h2>
          <p className="mt-1 text-[12px]" style={{ color: C.muted }}>Last updated {UPDATED}</p>
          {([
            ['Is VENUE free?', 'Yes. Lessons, search, career guides and opportunities are free without an account. Premium adds higher limits and no sponsor banners.'],
            ['How much is Premium?', 'TZS 300 for a day, TZS 800 for a week, TZS 1,500 for a month and TZS 4,500 for a semester.'],
            ['Does Premium renew by itself?', 'No. It is a one-time payment and ends when the period ends. There is nothing to cancel.'],
            ['How do I get a refund?', 'Open Help and Support in the app within 7 days of paying and send the plan, amount and payment reference. See the Refund Policy.'],
            ['How do I contact you?', 'Through Help and Support inside the app after you sign in.'],
            ['How do I delete my account?', 'Open Edit Profile in the app and choose Delete account. Your account data is removed.'],
            ['Who can sign up?', 'Anyone aged 13 or older.'],
            ['Does VENUE share my data?', 'We do not sell your data. Read the Privacy Policy for what is stored and why.'],
          ] as const).map(([q, a]) => (
            <details key={q} className="mt-3 rounded-xl px-3.5 py-3" style={{ background: C.card, border: `1px solid ${C.border}` }}>
              <summary className="cursor-pointer text-[14px] font-semibold">{q}</summary>
              {p(a)}
            </details>
          ))}
        </>
      )}

      {page === 'refund' && (
        <>
          <h2 className="text-xl font-extrabold tracking-tight">Refund Policy</h2>
          <p className="mt-1 text-[12px]" style={{ color: C.muted }}>Last updated {UPDATED}</p>
          {p('Premium is a one-time payment for a fixed period. It is not a subscription and does not renew automatically, so there is nothing to cancel. When your period ends, Premium simply stops.')}
          <H>When you can get a refund</H>
          {p('If you paid and Premium was not activated on your account, or you were charged twice for the same plan, we will activate it or refund the extra payment.')}
          {p('If Premium stopped working because of a fault on our side, we will fix it or extend your period. If we cannot, we will refund the unused part.')}
          <H>When we cannot refund</H>
          {p('Plans that have been used normally for their period are not refundable. Mistaken purchases are reviewed case by case.')}
          <H>How to ask</H>
          {p('Open Help and Support in the app within 7 days of paying. Include the plan, the amount and the payment reference. We reply inside the app.')}
        </>
      )}

      {page === 'cookies' && (
        <>
          <h2 className="text-xl font-extrabold tracking-tight">Cookie Policy</h2>
          <p className="mt-1 text-[12px]" style={{ color: C.muted }}>Last updated {UPDATED}</p>
          {p('Cookies and local storage are small items saved in your browser. VENUE uses two kinds.')}
          <H>Needed to work</H>
          {p('Sign-in, your theme, your chosen career role, your visit streak and your cookie choice. These are not used for advertising.')}
          <H>Advertising</H>
          {p('If ads are shown, Google AdSense and its partners may set cookies to show and measure ads. Where the law requires your consent (for example in the European Economic Area and the United Kingdom), Google shows its own consent message and respects your choice.')}
          <H>Change your choice</H>
          {p('You can manage ad personalisation in your Google account at adssettings.google.com, or clear this site\'s data in your browser settings.')}
        </>
      )}
    </article>
  );
};
