export const DAILY_TIPS = [
  { tag: 'Maths', text: 'The derivative of sin x is cos x, and the derivative of cos x is −sin x.' },
  { tag: 'Study', text: 'Study in 25-minute blocks with 5-minute breaks. Short sprints beat long, tired sessions.' },
  { tag: 'Python', text: 'Use enumerate(items) to get the index and the value in one loop.' },
  { tag: 'Statistics', text: 'The standard deviation is the square root of the variance, so it is in the same units as your data.' },
  { tag: 'Study', text: 'Test yourself instead of re-reading. Past papers show you what you really know.' },
  { tag: 'Maths', text: 'Integration by parts: ∫u dv = uv − ∫v du. Pick u so that it gets simpler when differentiated.' },
  { tag: 'Python', text: 'List comprehensions turn a loop into one line: [x*x for x in range(5)].' },
  { tag: 'Career', text: 'Apply early. Many internships and scholarships fill up before the deadline.' },
  { tag: 'Statistics', text: 'Correlation does not prove causation. Look for a lurking variable first.' },
  { tag: 'Study', text: 'Sleep before an exam beats a late-night cram. Memory is stored while you sleep.' },
  { tag: 'Maths', text: 'To check a limit, try substituting first. Only use L’Hôpital when you get 0/0 or ∞/∞.' },
  { tag: 'HTML', text: 'Use semantic tags like <header>, <nav> and <main>. They help screen readers and search engines.' },
  { tag: 'CSS', text: 'Flexbox is for one direction (a row or a column). Grid is for rows and columns together.' },
  { tag: 'Career', text: 'Keep your CV to one page and put your strongest projects at the top.' },
];


export const todaysTip = () => DAILY_TIPS[Math.floor(Date.now() / 86400000) % DAILY_TIPS.length];
