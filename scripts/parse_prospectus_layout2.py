#!/usr/bin/env python3
"""Parse one programme from the UDSM prospectus text (pdftotext -layout) for tables laid out as
   CODE  Title  Credits  Semester  Status   (COET, CoAF, CoICT style).
usage: parse_prospectus_layout2.py TEXT START END ID "NAME" DEPT  -> JSON programme on stdout.
Rows that cannot be read cleanly are never guessed: they go to needsReview as 'Left out'."""
import json, re, sys
ORD = {'first': 1, 'second': 2, 'third': 3, 'fourth': 4, 'fifth': 5}
ROW = re.compile(r'^\s*([A-Z]{2,3})\s?(\d{3})\*{0,3}\s+(.*?)\s+(\d{1,2})(?:\.0)?E?\s+([12])\s+(Core|Elective|Optional|Compulsory)\s*$')
CODE = re.compile(r'^\s*([A-Z]{2,3})\s?(\d{3})\*{0,3}(\s|$)')
YEAR = re.compile(r'^\s*(first|second|third|fourth|fifth)\s+year\b', re.I)
SKIP = re.compile(r'^\s*(NOTE|A student|Total|Code|Course|Undergraduate Prospectus|Minimum|One |Two |Choose)', re.I)

def main():
    path, a, b, pid, name, dept = sys.argv[1:7]
    lines = open(path).read().split('\n')[int(a) - 1:int(b)]
    year, maxy = None, 0
    courses, review, seen = [], [], {}
    last, gap = None, 99
    for raw in lines:
        if re.search(r'minimum number of credits', raw, re.I):
            break
        my = YEAR.match(raw)
        if my:
            ny = ORD[my.group(1).lower()]
            if year and ny == 1 and maxy >= 2:
                break
            year = ny
            maxy = max(maxy, year)
            last = None
            continue
        if year is None:
            continue
        r = ROW.match(raw)
        if r:
            code = f'{r.group(1)} {r.group(2)}'
            title = re.sub(r'\s+', ' ', r.group(3)).strip().rstrip('*').strip()
            sem = int(r.group(5))
            st = 'Elective' if r.group(6) in ('Elective', 'Optional') else 'Core'
            c = {'code': code, 'title': title, 'credits': int(r.group(4)), 'yearOfStudy': year, 'semester': sem, 'status': st}
            if code in seen:
                o = seen[code]
                review.append(f'{code} {title} is printed again (Year {year} Semester {sem}); kept the first (Year {o["yearOfStudy"]} Semester {o["semester"]})')
                last = None
                continue
            seen[code] = c
            courses.append(c)
            last, gap = c, 0
            continue
        if CODE.match(raw) and not SKIP.match(raw):
            review.append('Left out: ' + re.sub(r'\s+', ' ', raw).strip() + ' (row could not be read cleanly)')
            last = None
            continue
        s = raw.strip()
        gap += 1
        if last and gap <= 1 and s and raw.startswith(' ' * 8) and re.match(r'^[A-Za-z][A-Za-z ,&/\-\(\)\']+$', s) and not SKIP.match(raw) and len(s) < 60:
            last['title'] = (last['title'] + ' ' + s).strip()
            continue
    out = {'programmeId': pid, 'name': name, 'departmentId': dept, 'courses': courses}
    if review:
        out['needsReview'] = review
    json.dump(out, sys.stdout, ensure_ascii=False, indent=2)
    print(f'{len(courses)} courses, {len(review)} flags', file=sys.stderr)

main()
