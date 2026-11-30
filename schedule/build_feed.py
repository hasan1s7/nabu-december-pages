"""Generate the public all-day calendar from the same project plan the reader displays."""
from datetime import date, timedelta
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def escaped(value):
    return value.replace('\\', '\\\\').replace('\n', '\\n').replace(',', '\\,').replace(';', '\\;')


def fold(line):
    buffer = ''
    for char in line:
        if len((buffer + char).encode('utf8')) > 75:
            yield buffer
            buffer = ' '
        buffer += char
    yield buffer


def build():
    plan = json.loads((ROOT/'project.json').read_text(encoding='utf8'))
    lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Nabu//Team plan//EN','CALSCALE:GREGORIAN',
             'X-WR-CALNAME:Nabu team plan','X-WR-TIMEZONE:'+plan['timezone']]
    for week in plan['weeks']:
        for day in week['days']:
            start = date.fromisoformat(day['date'])
            title = day['title'] + (' (optional)' if day['kind'] != 'work' else '')
            lines.extend(['BEGIN:VEVENT',f'UID:nabu-plan-{start.isoformat()}@hasan1s7.github.io',
                          'DTSTAMP:20261130T120000Z','DTSTART;VALUE=DATE:'+start.strftime('%Y%m%d'),
                          'DTEND;VALUE=DATE:'+(start+timedelta(days=1)).strftime('%Y%m%d'),
                          'SUMMARY:'+escaped(title),'DESCRIPTION:'+escaped('Suggested Nabu team plan. '+week['title']+'.'),
                          'STATUS:TENTATIVE','TRANSP:TRANSPARENT','END:VEVENT'])
    lines.append('END:VCALENDAR')
    return ('\r\n'.join(part for line in lines for part in fold(line))+'\r\n').encode('utf8')


if __name__=='__main__':
    (ROOT/'team.ics').write_bytes(build())
