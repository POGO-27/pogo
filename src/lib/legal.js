export const LEGAL_OPERATOR = "[OPERATOR NAME]";
export const LEGAL_CONTACT = "[CONTACT EMAIL]";
export const LEGAL_LOCATION = "[COUNTRY / REGION]";
export const LEGAL_UPDATED = "13 December 2026";

export const LEGAL_DOCS = [
  {
    slug: "terms",
    title: "Terms and Conditions",
    intro:
      "These terms describe the agreement between you and the individual operator of Pogo. Pogo is a personal planning tool, not a professional advisory service.",
    sections: [
      {
        heading: "Who operates Pogo",
        body: `Pogo is operated by ${LEGAL_OPERATOR}, an individual, not a registered company, based in ${LEGAL_LOCATION}. Contact: ${LEGAL_CONTACT}. These placeholders must be completed before public launch.`,
      },
      {
        heading: "Your account",
        body: "You need an account to use Pogo. Keep your password private and tell us if you believe your account has been accessed by someone else. You are responsible for activity performed with your account.",
      },
      {
        heading: "Acceptable use",
        body: "Use Pogo for your own personal planning. Do not attempt to access another person's records, disrupt the service, or upload unlawful material.",
      },
      {
        heading: "Your content",
        body: "Everything you enter belongs to you. Pogo stores it so it can show it back to you, and does not sell it or use it for advertising.",
      },
      {
        heading: "Availability and changes",
        body: "Pogo is provided as-is. Features may change, and the service may occasionally be unavailable for maintenance. There is no guarantee of uninterrupted availability.",
      },
      {
        heading: "Ending your use",
        body: "You can delete your data at any time from Settings. The operator may suspend an account that abuses the service.",
      },
      {
        heading: "Liability",
        body: "Pogo helps you organize your life but does not guarantee that you will meet a deadline, pay a bill on time, or avoid a missed appointment. To the extent permitted by law, the operator is not liable for indirect losses arising from use of the app.",
      },
      {
        heading: "Governing law",
        body: "Governing law is [GOVERNING LAW], which must be confirmed by the operator with legal advice before launch.",
      },
    ],
  },
  {
    slug: "privacy",
    title: "Privacy Policy",
    intro:
      "This policy describes what Pogo actually stores, where it is stored, and the choices you have. It reflects the implementation of the app, not a template promise.",
    sections: [
      {
        heading: "What is collected",
        body: "Your email address and name (from sign-up), plus anything you choose to enter: tasks, projects, events, notes, journal entries, habits, goals, shopping lists, bills, trips, important dates, wishlist items, documents and focus sessions. Settings such as timezone, theme and notification preferences are also stored.",
      },
      {
        heading: "Where it is stored",
        body: "Account records are held in the application's Supabase database. Uploaded files are held in a private Supabase Storage bucket. Access is restricted to the authenticated account that owns each file. When a file is opened, Pogo requests a signed download link that expires after five minutes.",
      },
      {
        heading: "Access",
        body: "Every personal record carries an owner and is readable, editable and deletable only by that owner. There is no shared workspace and no public profile.",
      },
      {
        heading: "Email",
        body: "Account registration and password reset emails are initiated through Supabase Auth and depend on its configured email delivery service. Optional Pogo reminder emails are currently disabled. Pogo does not send marketing or promotional emails. The planned limit of two emails per user per calendar day is not yet implemented.",
      },
      {
        heading: "Analytics and cookies",
        body: "Pogo keeps your theme, session and preferences in your browser's local storage and the platform's session cookie. No advertising or third-party tracking pixels are used by the app itself.",
      },
      {
        heading: "Retention and deletion",
        body: "Data stays until you delete it. Deleting your data in Settings removes your records from the live database. Copies may remain in encrypted backups for the provider's backup window before being overwritten; this policy does not claim immediate erasure from backups.",
      },
      {
        heading: "Your choices",
        body: "You can export a copy of your data, delete your data, turn off optional notifications, and change your timezone and appearance at any time from Settings.",
      },
      {
        heading: "Contact",
        body: `Privacy questions: ${LEGAL_CONTACT} (placeholder to be replaced by the operator before launch).`,
      },
    ],
  },
  {
    slug: "cookies",
    title: "Cookie Policy",
    intro: "A short, accurate description of the browser storage Pogo uses.",
    sections: [
      {
        heading: "Strictly necessary",
        body: "The platform sets a session cookie so you stay signed in. Without it, Pogo cannot keep you logged in between pages.",
      },
      {
        heading: "Preferences",
        body: "Your theme choice, reduced-motion preference and similar display settings are kept in local storage on your device.",
      },
      {
        heading: "No advertising cookies",
        body: "Pogo does not use advertising cookies, cross-site trackers or third-party analytics pixels in the application itself.",
      },
      {
        heading: "Managing storage",
        body: "Clearing your browser storage signs you out and resets display preferences. You can do this at any time in your browser settings.",
      },
    ],
  },
  {
    slug: "disclaimer",
    title: "Disclaimer",
    intro: "Pogo is an organizational aid. It is not a professional adviser.",
    sections: [
      {
        heading: "Not financial, medical or legal advice",
        body: "Bills and subscriptions are tracked for your own reference only. Pogo does not process payments, connect to bank accounts, or provide financial, medical, legal or tax advice.",
      },
      {
        heading: "Reminders are best effort",
        body: "Reminders depend on your device, browser permissions and the app being available. Do not rely on Pogo as the only safeguard for critical deadlines.",
      },
      {
        heading: "Documents",
        body: "Uploaded files are stored in private account-restricted storage. Keep your own copies of legally important documents; Pogo is not a guaranteed document archive.",
      },
      {
        heading: "No guarantee of availability",
        body: "The service is provided without warranties of any kind to the extent permitted by law.",
      },
    ],
  },
  {
    slug: "acceptable-use",
    title: "Acceptable Use Policy",
    intro: "To keep Pogo safe for everyone, a few things are not allowed.",
    sections: [
      {
        heading: "Not allowed",
        body: "Attempting to access another person's records; probing, scanning or disrupting the service; uploading malware; using Pogo for unlawful activity; automating requests in a way that degrades service for others; using the app to send unsolicited email.",
      },
      {
        heading: "Content",
        body: "Only upload documents you have the right to store. Do not use Pogo to store material that is illegal in your jurisdiction.",
      },
      {
        heading: "Rate limits",
        body: "Pogo's optional reminder emails are currently disabled. Account-related emails may be sent through Supabase Auth. The planned limit of two emails per user per calendar day is not yet implemented. Additional protective limits may apply to abuse-prone operations.",
      },
      {
        heading: "Enforcement",
        body: "Accounts that break these rules may be suspended. You can report abuse to the operator at the contact address once it is published.",
      },
    ],
  },
  {
    slug: "accessibility",
    title: "Accessibility Statement",
    intro: "What Pogo does today for accessibility, and what is still to be verified.",
    sections: [
      {
        heading: "Implemented",
        body: "Semantic landmarks and headings, visible focus outlines, keyboard-operable controls, labelled icon buttons, colour contrast tuned for the cream palette, a dark theme, and a reduced-motion setting that also respects the operating system preference.",
      },
      {
        heading: "Known limitations",
        body: "Drag-and-drop ordering has a keyboard-free alternative only through the sort menu; charts do not yet expose a data table alternative; the illustrated mascot carries descriptive alternative text but no audio description.",
      },
      {
        heading: "Standards",
        body: "Pogo aims to meet WCAG 2.2 level AA. No independent audit has been completed, so this statement does not claim certification.",
      },
      {
        heading: "Feedback",
        body: "Accessibility feedback is welcome once the operator's contact address is published.",
      },
    ],
  },
];

export const findDoc = (slug) => LEGAL_DOCS.find((d) => d.slug === slug);