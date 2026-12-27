export interface GuestRole {
  id: string;
  group: string;
  title: string;
  summary: string;
  /** ids from LEARN_TRACKS to start with, in order */
  path: string[];
  /** Opportunity type to look for */
  opportunityType: string;
  skills: string[];
}

export const GUEST_ROLES: GuestRole[] = [
  { id: 'data-analyst', group: 'Data and statistics', title: 'Data Analyst', summary: 'Collects and cleans data, finds patterns and explains them so that others can decide.', path: ['basics', 'python'], opportunityType: 'Internship', skills: ['Statistics', 'Python', 'Spreadsheets'] },
  { id: 'data-scientist', group: 'Data and statistics', title: 'Data Scientist', summary: 'Builds models that predict outcomes, using statistics and programming.', path: ['basics', 'python'], opportunityType: 'Fellowship', skills: ['Probability', 'Python', 'Machine learning'] },
  { id: 'statistician', group: 'Data and statistics', title: 'Statistician', summary: 'Designs surveys and experiments and draws careful conclusions from the results.', path: ['basics', 'python'], opportunityType: 'Job', skills: ['Inference', 'Sampling', 'Modelling'] },
  { id: 'actuary', group: 'Data and statistics', title: 'Actuary', summary: 'Uses mathematics and statistics to measure risk for insurance and pensions.', path: ['basics', 'python'], opportunityType: 'Training', skills: ['Probability', 'Calculus', 'Finance'] },
  { id: 'python-dev', group: 'Software', title: 'Python Developer', summary: 'Writes programs and tools in Python, from scripts to web back ends.', path: ['basics', 'python'], opportunityType: 'Internship', skills: ['Python', 'Problem solving', 'Git'] },
  { id: 'web-dev', group: 'Software', title: 'Web Developer', summary: 'Builds websites and web apps that run in the browser.', path: ['basics', 'html', 'css', 'js'], opportunityType: 'Internship', skills: ['HTML', 'CSS', 'JavaScript'] },
  { id: 'frontend-dev', group: 'Software', title: 'Front-End Developer', summary: 'Turns designs into fast, usable screens people see and tap.', path: ['html', 'css', 'js'], opportunityType: 'Job', skills: ['CSS', 'JavaScript', 'Accessibility'] },
  { id: 'backend-dev', group: 'Software', title: 'Back-End Developer', summary: 'Builds the servers and databases behind apps.', path: ['basics', 'python', 'js'], opportunityType: 'Job', skills: ['APIs', 'Databases', 'Security'] },
  { id: 'it-support', group: 'IT and design', title: 'IT Support Specialist', summary: 'Keeps computers, networks and accounts working for an organisation.', path: ['basics'], opportunityType: 'Attachment', skills: ['Troubleshooting', 'Networks', 'Communication'] },
  { id: 'ux-designer', group: 'IT and design', title: 'UX Designer', summary: 'Researches users and designs apps that are easy to understand.', path: ['basics', 'html', 'css'], opportunityType: 'Internship', skills: ['Research', 'Layout', 'Prototyping'] },
  { id: 'researcher', group: 'Study and research', title: 'Research Assistant', summary: 'Helps run studies, analyse results and write reports at a university or institute.', path: ['basics', 'python'], opportunityType: 'Fellowship', skills: ['Writing', 'Data analysis', 'Reading papers'] },
  { id: 'teacher', group: 'Study and research', title: 'Maths and Science Teacher', summary: 'Explains difficult ideas clearly and helps students pass exams.', path: ['basics'], opportunityType: 'Job', skills: ['Subject knowledge', 'Explaining', 'Planning'] },
];
