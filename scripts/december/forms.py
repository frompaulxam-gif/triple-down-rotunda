"""Build the contact, quiz and legal routes of the loopback-only review."""
from pathlib import Path
from html import escape
import re
import shutil

HERE = Path(__file__).resolve().parent
CONTENT = HERE.parents[1]/'src'/'december'
EMAIL = '<a href="mailto:nico@tripledown.group">nico@tripledown.group</a>'
LEGAL = '<a href="/privacy/">Privacy</a> · <a href="/cookies/">Cookies</a>'
SETTINGS = '<a href="/cookies/#cookie-settings" data-cookie-settings>Cookie settings</a>'


def options(labels):
    return '<option value="">Select an option</option>' + ''.join('<option>'+escape(t)+'</option>' for t in labels)


def field(name, title, kind='text', required=False, auto=None):
    attrs = (' required' if required else '') + (f' autocomplete="{auto}"' if auto else '')
    if kind == 'textarea':
        control = f'<textarea name="{name}" rows="5"{attrs}></textarea>'
    else:
        control = f'<input name="{name}" type="{kind}"{attrs}>'
    return f'<label>{escape(title)}{control}</label>'


def select(name, label, content, required=False):
    return f'<label>{escape(label)}<select name="{name}"{" required" if required else ""}>{content}</select></label>'


def contact(lines):
    door_options = '<option value="">Select an option</option>'
    for group, start, end in [('Venues & hospitality',279,291),('Brands',291,297),('Places',297,306),('',306,309)]:
        if group:
            door_options += '<optgroup label="'+escape(group)+'">'
        for i in range(start,end,3):
            door_options += '<option data-door="{}" data-deck="{}">{}</option>'.format(*map(escape,(lines[i+1],lines[i+2],lines[i])))
        if group:
            door_options += '</optgroup>'
    service_names = [('Brand & Positioning','brand-positioning'),('Programming & Experience','programming-experience'),('Growth & Revenue Strategy','growth-revenue-strategy'),('Venue & Space Development','venue-space-development'),('Community & Expansion','community-expansion'),("Not sure yet (that's what the audit is for)",None)]
    service_rows = ''
    for name,slug in service_names:
        link = f'<a href="/services/{slug}/" aria-label="Read about {escape(name)}">Service details</a>' if slug else ''
        service_rows += f'<div class="service-row"><label class="pack-check"><input type="checkbox" name="help_needed" value="{escape(name)}">{escape(name)}</label>{link}</div>'
    stage = lines[331].split(': ',1)[1].split(' · ')
    planning = lines[332].split('planning? ',1)[1].split(' · ')
    return f"""<div class="pack-body"><h1>Tell us what you're working on.</h1><p>{escape(lines[669])}</p>
<p>Prefer email? {EMAIL} · 84 High Street, 3rd Floor, Leicester, LE1 5YP. Working across the UK.</p>
<p><a href="tel:+447875283468">07875 283468</a> · <a href="https://www.instagram.com/tripledown.group/">Instagram @tripledown.group</a></p>
<form id="pack-enquiry" class="pack-enquiry" method="post" action="/__review/contact">
<fieldset><legend>About you</legend>{field('name','Your name',required=True,auto='name')}{field('email','Email','email',True,'email')}{field('phone','Phone (optional)','tel',auto='tel')}</fieldset>
<fieldset><legend>About the business</legend>{field('business_name','Business or venue name',required=True,auto='organization')}{field('website','Website or Instagram (optional)')}
{select('business_type','What kind of business is it?',door_options,True)}<input type="hidden" name="door"><input type="hidden" name="deck">
<div data-doors="Venues" hidden>{select('where_at','Where are you at?',options(stage),True)}</div>
<div data-doors="Brands Places" hidden>{select('planning','What are you planning?',options(planning),True)}</div></fieldset>
<fieldset data-doors="Venues" hidden><legend>Where do you need help?</legend>{service_rows}</fieldset>
<fieldset data-doors="Brands Places" hidden><legend>Who do you want to reach?</legend>{field('who_reach','Tell us about your audience (optional)','textarea')}</fieldset>
<fieldset><legend>The detail</legend>{field('message',"Tell us what's going on",'textarea',True)}
{select('start','When do you want to start?',options(['ASAP','Next 1–3 months','3–6 months','Just exploring']))}
{select('budget','Budget',options(lines[343].split(' (as')[0].split(' · ')))}
{select('heard','How did you hear about us? (optional)',options(['Google search','ChatGPT, Claude or another AI','Instagram or TikTok','Recommended by someone','Saw our work at a venue','Other']))}</fieldset>
<label class="pack-hp" aria-hidden="true">Leave empty<input name="hp" tabindex="-1" autocomplete="off"></label>
<p>We only use your details to reply to this. {LEGAL}</p><button type="submit" class="primary-button" disabled>Send to Nico</button><noscript><p>To enquire without JavaScript, email {EMAIL}.</p></noscript><p role="status" aria-live="polite"></p></form></div>"""


def legal(lines, slug):
    i,j = (765,791) if slug=='privacy' else (795,803)
    parts = ['<div class="pack-body"><h1>'+('Privacy notice' if slug=='privacy' else 'Cookies')+'</h1>']
    listing = False
    for line in lines[i:j]:
        bullet = line.startswith('• ')
        if bullet and not listing: parts.append('<ul>')
        if listing and not bullet: parts.append('</ul>')
        listing = bullet
        text = escape(line.removeprefix('• ')).replace('nico@tripledown.group',EMAIL).replace('ico.org.uk','<a href="https://ico.org.uk/">ico.org.uk</a>').replace('See our cookie notice.', 'See our <a href="/cookies/">cookie notice</a>.').replace('Cookie settings link',SETTINGS+' link')
        tag = 'li' if bullet else ('h2' if len(line)<35 and ':' not in line and not line.endswith('.') else 'p')
        parts.append(f'<{tag}>{text}</{tag}>')
    if listing: parts.append('</ul>')
    return ''.join(parts)+'</div>'


def replace_main(path, content):
    text,count = re.subn(r'(<main\b[^>]*>).*?(</main>)',lambda m:m[1]+content+m[2],path.read_text(),count=1,flags=re.S|re.I)
    if count!=1: raise ValueError('Missing main in '+str(path))
    path.write_text(text)


def install(root, lines):
    root = Path(root).resolve()
    lines = [line.strip() for line in lines]
    for name in ('pack-consent.js','pack-contact.js','pack-forms.css'):
        shutil.copyfile(CONTENT/name,root/name)
    replace_main(root/'contact/index.html',contact(lines))
    for slug in ['privacy','cookies']:
        page = root/slug/'index.html'
        replace_main(page,legal(lines,slug))
        index = 762 if slug=='privacy' else 792
        title = escape(lines[index].split(': ',1)[1]); desc = escape(lines[index+1].split(': ',1)[1],quote=True)
        s=re.sub(r'<title>.*?</title>','<title>'+title+'</title>',page.read_text(),count=1,flags=re.S)
        s=re.sub(r'<meta\s+name="description"[^>]*>','<meta name="description" content="'+desc+'">',s,count=1)
        page.write_text(s)
    for i,(slug,prefix) in enumerate([('venues','Venues & hospitality '),('brands-places','Brands and Places '),('other','Other ')]):
        msg=lines[348+i].removeprefix(prefix)
        title,body=msg.split('. ',1)
        note='<p>Get <a href="/notes/">Notes from the room</a>, our quarterly newsletter.</p><p><a href="#notes">Sign up below</a></p>'
        page=root/'thanks'/slug/'index.html'
        chrome=re.sub(r'<main\b.*?</main>','',page.read_text(),flags=re.S|re.I)
        if not (re.search(r'id=["\']notes["\']',chrome) and re.search(r'<form\b',chrome)):
            note = ('<section><h2>Notes from the room</h2><p>A short quarterly email on what’s working in hospitality, nightlife and the night-time economy.</p>'
                    '<p>For people running venues, brands and places. Four emails a year, nothing else.</p><form data-review-newsletter>'
                    +field('name','Your name',required=True,auto='name')+field('email','Email','email',True,'email')
                    +'<button type="submit" class="primary-button">Sign up</button><p role="status"></p></form></section>')
        replace_main(page,f'<div class="pack-body" data-thanks-door="{slug}"><div data-confirmed hidden><h1>{escape(title)}.</h1><p>{escape(body)}</p>{note}</div><div data-direct><h1>Your enquiry</h1><p><a href="/contact/">Open the enquiry form</a></p></div></div>')
    (root/'90-second-check/index.html').write_text((CONTENT/'90-second-check.html').read_text())
    for page in root.rglob('*.html'):
        if page.parent.name == 'review':continue
        s=page.read_text()
        if re.search(r'http-equiv=["\']refresh',s,re.I):continue
        if 'data-pack-consent' not in s:
            scripts='<script src="/launch-config.js"></script><script src="/site-runtime.js"></script><link rel="stylesheet" href="/pack-forms.css"><script defer data-pack-consent src="/pack-consent.js"></script>'
            if page.parent.name=='contact' or page.parent.parent.name=='thanks':
                scripts+='<script defer src="/pack-contact.js"></script>'
            s=s.replace('</head>',scripts+'</head>')
        def footer_settings(match):
            footer = match[0]
            if 'data-cookie-settings' in footer or '#cookie-settings' in footer:
                return footer
            footer,count = re.subn(r'(<a\b[^>]*href=["\'][^"\']*cookies/?["\'][^>]*>Cookies</a>)',lambda m:m[0]+' '+SETTINGS,footer,count=1,flags=re.I)
            return footer if count else footer.replace('</footer>',SETTINGS+'</footer>')
        s=re.sub(r'<footer\b.*?</footer>',footer_settings,s,flags=re.S|re.I)
        page.write_text(s)
