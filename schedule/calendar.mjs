const root = new URL('../', import.meta.url);
const feed = new URL('./team.ics', import.meta.url);
const teamPlan = new URL('./project.json', import.meta.url);

function stamp(time) {
  return new Date(time).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
}

export function passageLink(c) {
  const url = new URL(root);
  url.hash = new URLSearchParams({read:c.id, rev:c.source.revision, anchor:c.source.anchor}).toString();
  return url;
}

export function reviewDraft(c, dueAt, now) {
  const start = dueAt < now ? Math.ceil(now / 300000) * 300000 : dueAt;
  const url = new URL('https://calendar.google.com/calendar/render');
  url.search = new URLSearchParams({action:'TEMPLATE', text:'Nabu review · '+c.title,
    dates:stamp(start)+'/'+stamp(start+600000), details:'Open the passage: '+passageLink(c).href}).toString();
  return url;
}

export function localInput(date) {
  const two = n => String(n).padStart(2,'0');
  return date.getFullYear()+'-'+two(date.getMonth()+1)+'-'+two(date.getDate())+'T'+two(date.getHours())+':'+two(date.getMinutes());
}

function dateLabel(day) {
  return new Date(day+'T12:00:00Z').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'});
}

function make(tag,text) {
  const e=document.createElement(tag); e.textContent=text; return e;
}

let requested = false;
export async function showTeamPlan() {
  if (requested) return;
  requested = true;
  const section=document.querySelector('#team-weeks');
  const subscribe = new URL('https://calendar.google.com/calendar/render');
  subscribe.searchParams.set('cid','webcal://'+feed.host+feed.pathname);
  document.querySelector('#team-google').href = subscribe.href;
  document.querySelector('#feed-url').value = feed.href;
  try {
    const response = await fetch(teamPlan);
    if (!response.ok) throw Error('Calendar unavailable');
    const plan=await response.json();
    const today=new Intl.DateTimeFormat('en-CA',{timeZone:plan.timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
    const parts=Object.fromEntries(today.map(x=>[x.type,x.value]));
    const localDay=parts.year+'-'+parts.month+'-'+parts.day;
    const blocks=plan.weeks.map(week=>{
      const details=document.createElement('details');
      details.open=week.start<=localDay && localDay<=week.end;
      const summary=make('summary',week.title);
      summary.append(make('small',dateLabel(week.start)+' – '+dateLabel(week.end)));
      const days=document.createElement('ul');
      for (const day of week.days) {
        const item=document.createElement('li'), time=make('time',dateLabel(day.date));
        time.dateTime=day.date;
        if (day.date===localDay) item.setAttribute('aria-current','date');
        item.append(time,make('span',day.title+(day.kind==='work'?'':' · optional')));
        days.append(item);
      }
      details.append(summary,days); return details;
    });
    section.replaceChildren(...blocks);
  } catch {
    requested=false;
    section.textContent='The team plan could not load. Open Schedule again to retry, or use the calendar feed.';
  }
}
