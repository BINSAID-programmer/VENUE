#!/usr/bin/env python3
"""Parse one programme's course tables from the UDSM prospectus text (pdftotext -layout).
usage: parse_prospectus_section.py TEXT START END ID "NAME" DEPT  -> JSON programme on stdout, notes on stderr.
Only rows that carry a code, a title, a status and credits are kept. Anything doubtful goes to needsReview."""
import json, re, sys

ORD = {'first': 1, 'second': 2, 'third': 3, 'fourth': 4, '1st': 1, '2nd': 2, '3rd': 3, '4th': 4}
HDR = re.compile(r'(first|second|third|fourth|1st|2nd|3rd|4th)\s+year\s*[:\-]?\s*semester\s*(ii|i|1|2)', re.I)
ROW = re.compile(r'^\s*([A-Z]{2,3})\s?(\d{3})\*{0,3}\s+(.*?)(?:\s{2,}|\s+)(Core|Elective|Compulsory|C|E)\s+(\d{1,2})\s*$')
ROW_NOCRED = re.compile(r'^\s*([A-Z]{2,3})\s?(\d{3})\*{0,3}\s+(.*?)\s{2,}(Core|Elective|C|E)\s*$')
TOTAL = re.compile(r'^\s*Total(?:\s+[Cc]redits)?\s+(\d{1,3})\s*$')
YEARONLY = re.compile(r'^\s*(first|second|third|fourth|1st|2nd|3rd|4th)\s+year\s*$', re.I)
SEMONLY = re.compile(r'^\s*semester\s*(ii|i|1|2)\s*$', re.I)
STATUS = {'core': 'Core', 'c': 'Core', 'compulsory': 'Core', 'elective': 'Elective', 'e': 'Elective'}

def main():
    path, a, b, pid, name, dept = sys.argv[1:7]
    lines = open(path).read().split('\n')[int(a) - 1:int(b)]
    year = sem = None
    courses, review, seen = [], [], set()
    sem_core = {}
    totals = {}
    last = None
    for raw in lines:
        m = HDR.search(raw)
        if m:
            year = ORD[m.group(1).lower()]
            sem = 1 if m.group(2).lower() in ('i', '1') else 2
            last = None
            continue
        my = YEARONLY.match(raw)
        if my:
            year = ORD[my.group(1).lower()]
            sem = 1
            last = None
            continue
        ms = SEMONLY.match(raw)
        if ms:
            sem = 1 if ms.group(1).lower() in ('i', '1') else 2
            last = None
            continue
        if year is None:
            continue
        t = TOTAL.match(raw)
        if t:
            totals[(year, sem)] = totals.get((year, sem), []) + [int(t.group(1))]
            last = None
            continue
        r = ROW.match(raw)
        if r:
            code = f'{r.group(1)} {r.group(2)}'
            title = re.sub(r'\s+', ' ', r.group(3)).strip()
            c = {'code': code, 'title': title, 'credits': int(r.group(5)), 'yearOfStudy': year, 'semester': sem, 'status': STATUS[r.group(4).lower()]}
            if code in seen:
                review.append(f'Duplicate row skipped: {code} {title}')
                last = None
                continue
            seen.add(code)
            courses.append(c)
            last = c
            continue
        n = ROW_NOCRED.match(raw)
        if n:
            review.append(f'Left out: {n.group(1)} {n.group(2)} {re.sub(chr(92)+"s+", " ", n.group(3)).strip()} (no credits in the PDF)')
            last = None
            continue
        s = raw.strip()
        # wrapped title line: indented text with no code and no numbers
        if last and s and re.match(r'^[A-Za-z][A-Za-z ,&/\-\(\)\']+$', s) and not re.match(r'^(Total|Code|Status|A [Ss]tudent|Year|Semester|Undergraduate|Prospectus)', s) and len(s) < 60 and raw.startswith(' ' * 6):
            last['title'] = (last['title'] + ' ' + s).strip()
            continue
        last = None
    # sanity: does Core credits per semester match a printed Total?
    for key, tl in totals.items():
        core = sum(c['credits'] for c in courses if (c['yearOfStudy'], c['semester']) == key and c['status'] == 'Core')
        # the printed total is Core plus the electives a student must pick, so it may exceed Core by 1-2 electives
        if not any(t >= core and (t - core) % 12 == 0 and t - core <= 24 for t in tl):
            review.append(f'Year {key[0]} semester {key[1]}: Core credits add up to {core} but the PDF total says {tl[0]}; a course may be missing, check this semester')
    out = {'programmeId': pid, 'name': name, 'departmentId': dept, 'courses': courses}
    if review:
        out['needsReview'] = review
    json.dump(out, sys.stdout, ensure_ascii=False, indent=2)
    print(f'{len(courses)} courses, {len(review)} flags', file=sys.stderr)

main()
