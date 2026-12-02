from html import escape
from bs4 import BeautifulSoup
import re

CAL = 'https://calendar.app.google/VRyBJY5JzBiygf1QA'
SERVICES = [('Brand & Positioning','brand-positioning'),('Programming & Experience','programming-experience'),('Growth & Revenue Strategy','growth-revenue-strategy'),('Venue & Space Development','venue-space-development'),('Community & Expansion','community-expansion')]
VEN = '/venues/'
NIGHT = 'nightlife-events-marketing-leicester'
BAR = 'hospitality-marketing-leicester'
def E(x): return escape(x,quote=True)
def frag(x): return BeautifulSoup(x,'html.parser')
def link(label,url,cl=''): return f'<a href="{E(url)}" class="{cl}">{E(label)}</a>'
def quizurl(route):
    door = 'venues' if route in [NIGHT,BAR,'venues'] else route if route in ['brands','places'] else ''
    return '/90-second-check/'+('?type='+door if door else '')
def actions(route, home=False):
    return '<div class="pack-actions">'+link('Book a call',CAL,'primary-button')+ (link('See the work','/work/','text-link') if home else link('Take the 90-second check',quizurl(route),'text-link'))+'</div>'
def section(title,body,cl=''):
    return f'<section class="pack-section {cl}"><h2>{E(title)}</h2><div class="pack-section-content">{body}</div></section>'
def close(route,title): return section(title,actions(route),'pack-close')
def clean(val): return re.sub(r'^(?:• |\d+\.\s+|H1: )','',val)
def lst(L,a,b,ordered=False):
    tag='ol' if ordered else 'ul'
    items=''
    for i in range(a,b+1):
        label,_,rest=clean(L(i)).partition('. ')
        items+='<li><strong>'+E(label)+'.</strong> '+E(rest)+'</li>'
    return f'<{tag} class="pack-list">{items}</{tag}>'
def paras(*texts): return ''.join('<p>'+E(t)+'</p>' for t in texts)
def faq(L,a,b):
    rows=''
    for i in range(a,b+1):
        q,ans=L(i).split('? ',1)
        ans=E(ans).replace('See Brands (link /brands).','See '+link('Brands','/brands/')+'.')
        rows+='<details><summary>'+E(q+'?')+'</summary><p>'+ans+'</p></details>'
    return section('Frequently asked questions',rows,'pack-faq')
def row(links): return '<div class="pack-links">'+''.join(link(t,u,'text-link') for t,u in links)+'</div>'
def quote(text,attribution):
    return '<figure class="pack-quote"><blockquote>“'+E(text)+'”</blockquote><figcaption>'+E(attribution)+'</figcaption></figure>'
def proofcards(cards):
    blocks=''
    for title,desc,url,image,*labels in cards:
        label = f'<small>{E(labels[0])}</small>' if labels else ''
        blocks+=f'<a href="{url}" class="pack-proof-card"><img loading="lazy" src="/media/{image}" alt=""><div>{label}<h3>{E(title)}</h3><p>{E(desc)}</p></div></a>'
    return '<div class="pack-proof-cards">'+blocks+'</div>'
CLIENTS=[('Merchants Yard','Courtyard launch, event programming and live operations.','/work/merchants-yard/','merchants-summer-card.webp'),('Moonshine','Bookings, content and guest experience at a Leicester speakeasy.','/work/moonshine/','moonshine-room.webp'),('Audrey','Booked out three months before opening. A bar Nico co-founded.','/work/audrey/','audrey-pink-doors.jpg')]
def hero(route,L,title,intro,image,alt):
    return '<header class="pack-page-head"><div><p class="pack-breadcrumb">'+link('Triple Down','/')+' / '+E({'venues':'Venues & hospitality','brands':'Brands',BAR:'Leicester',NIGHT:'Leicester'}[route])+'</p><h1>'+E(clean(L(title)))+'</h1>'+paras(L(intro))+actions(route)+'</div><img src="/media/'+image+'" alt="'+E(alt)+'"></header>'
def audience(route,L,source):
    if route=='venues':
        h=hero(route,L,171,173,'merchants-summer-wide.jpg','Guests at Merchants Yard in Leicester')
        h+=section(L(175),lst(L,176,180)+paras(L(181)))+section(L(182),lst(L,183,185,True)+paras(L(186)))
        h+=section('Selected work',proofcards(CLIENTS)+paras(clean(L(189)))+row([('Read the Beastwang case study','/work/beastwang/')])+named_quote(L(446)))
        h+=section(L(191),row([('Bar & restaurant marketing in Leicester','/'+BAR+'/'),('Nightlife & events marketing in Leicester','/'+NIGHT+'/')]))
        h+=section('Services',row([(t,'/services/'+s+'/') for t,s in SERVICES]+[('All services','/services/'),('How we work','/how-we-work/')]))
        return h+faq(L,196,199)+close(route,'Tell us about your venue.')
    if route=='brands':
        h=hero(route,L,205,207,'aisle-performance.jpg','Daal & Bass performing in a South Asian supermarket')
        h+=section(L(209),paras(L(210))+lst(L,211,214)+paras(L(215)))+section(L(216),lst(L,217,222))+section(L(223),lst(L,224,229,True))
        cards=[]
        for n,title,url,img in [(231,'Daal & Bass','daal-and-bass','aisle-performance.jpg'),(232,'Beastwang','beastwang','beastwang-crowd-wide.jpg'),(233,'Forbidden Forest','forbidden-forest','beastwang-archive.webp')]:
            desc=L(n).split(') ',1)[1].split(' Link:')[0]
            if n==233:
                # The archive artwork belongs to Beastwang; use the actual festival case image.
                ff=source('work/forbidden-forest').select_one('.work-case img')
                if ff:
                    from urllib.parse import urljoin
                    urlimg=urljoin('/work/forbidden-forest/',ff['src'])
                    img='../'+urlimg.lstrip('/')
            label=L(n).split('(',1)[1].split(')',1)[0]
            label=label[0].upper()+label[1:]
            cards.append((title,desc,'/work/'+url+'/',img,label))
        h+=section('Selected work',proofcards(cards)+nik(L))
        press=source('').select('.home-logo-strip .logo-cycle')[0]
        h+=section('As featured in','<div class="pack-press">'+''.join(str(a).replace('src="media/','src="/media/') for a in press.select('a') if a.img['alt'] in ['Homegrown','Mixmag'])+'</div>')
        h+=section(L(237),paras('Want Daal & Bass itself on your project? Daal & Bass handles its own brand partnerships.','Any Daal & Bass work booked this way is contracted through Daal & Bass Ltd.')+link('Enquire with Daal & Bass',CAL,'text-link'))
        return h+faq(L,240,244)+close(route,'Tell us about your brand and who you want to reach.')
    night=route==NIGHT
    h=hero(route,L,432 if night else 460,434 if night else 462,'beastwang-crowd-wide.jpg' if night else 'moonshine-room-wide.jpg','The crowd at Beastwang' if night else 'Inside Moonshine in Leicester')
    h+=section('What we do',lst(L,437,440) if night else lst(L,465,468))
    cards=([('Beastwang',clean(L(442)).split(': ',1)[1].split(' Link:')[0],'/work/beastwang/','beastwang-crowd-wide.jpg'),('Forbidden Forest',clean(L(443)).split(': ',1)[1].replace('a 5,000','A 5,000',1),'/work/forbidden-forest/','../brand-assets/forbidden-forest.png'),CLIENTS[0]] if night else [CLIENTS[1],CLIENTS[0],CLIENTS[2]])
    if not night:
        audrey=clean(L(472)).split(': ',1)[1].split(' Link:')[0]
        cards[-1]=(CLIENTS[2][0], audrey[0].upper()+audrey[1:], *CLIENTS[2][2:])
    h+=section('Selected work',proofcards(cards))
    if night:
        quotes=''
        for n in [446,447]:
            quotes+=named_quote(L(n))
        h+=section('From the venues',quotes)
    other=BAR if night else NIGHT
    return h+section('How it starts',lst(L,449,451,True))+faq(L,453 if night else 478,456 if night else 481)+section('More for venues',row([('Venues & hospitality',VEN),('Programming & Experience','/services/programming-experience/') if night else ('Growth & Revenue Strategy','/services/growth-revenue-strategy/'),('Bar & restaurant marketing in Leicester' if night else 'Nightlife & events marketing in Leicester','/'+other+'/')]))+close(route,L(458 if night else 483).split(' Button:')[0])
def named_quote(line):
    text, attribution = line[1:].split('" ',1)
    return quote(text,attribution)
def nik(L):
    txt,attr=L(235)[1:].split('" (Attribution',1)
    return quote(txt,attr.split('no dash: ')[1].rstrip(')'))
def audience_doors(L):
    cards = []
    for line, slug in [(130, 'venues'), (134, 'brands'), (138, 'places')]:
        title = E(L(line))
        cards.append(
            f'<a class="pack-door" href="/{slug}/" aria-labelledby="door-{slug}">'
            f'<h2 id="door-{slug}">{title}</h2>'
            f'<p>{E(L(line + 1))}</p><small>{E(L(line + 2))}</small>'
            f'<span class="audience-cta">For {slug}</span></a>'
        )
    return '<section class="pack-doors" id="audiences" aria-label="Who we work with">' + ''.join(cards) + '</section>'

def homepage(s,L):
    main=s.main
    stage=main.select_one('.orbit-opening')
    intro=main.select_one('#intro-lockup')
    prop=stage.select_one('.orbit-proposition')
    prop.clear();prop.append(frag(f'<h1 id="orbit-title">{E(L(117))}</h1><p class="pack-display">{E(L(119))}</p><p class="pack-intro">{E(L(121))}</p>'+actions('',True)))
    proof=main.select_one('.home-track-record')
    for item,url,amount,label in zip(proof.select('li'),['/work/','/work/beastwang/','/work/beastwang/','/work/daal-and-bass/'],['500+','100+','3,000-','250k–1M'],['events','headline artists',"capacity sell-out · Leicester’s largest indoor show",'monthly Instagram views on Daal & Bass']):
        metric=item.select_one('.home-figure-metric')
        spoken=amount+('' if amount.endswith('-') else ' ')+label
        metric.clear();metric.append(frag(f'<a href="{url}" aria-label="{E(spoken)}"><strong><span class="home-figure-amount">{amount}</span></strong><span class="home-figure-label">{E(label)}</span></a>'))
    selected=main.select_one('#selected-work')
    selected.select('small')[-1].string='Built by Nico';selected.select('p')[-1].string=CLIENTS[-1][1]
    bg=main.select_one('.page-wrap section');bg.p.string=L(52)
    for a in bg.select('a'):
        if 'about' in a.get('href',''):a.string='About Nico'
    testimonial=main.select_one('.home-quote')
    press=main.select_one('#press')
    clients=main.select_one('#clients')
    for cycle in press.select('.logo-cycle'):
        mercury=cycle.select_one('img[alt="Leicester Mercury"]')
        cycle.append(mercury.parent.extract())
    clients.h2.string='Clients'
    for tag in clients.select('a'):
        if tag.img['alt'] not in ['Moonshine','Merchants Yard']:tag.decompose()
    brands=main.select_one('#brands-nico-has-built')
    doors=audience_doors(L)
    ways=section('Ways to start','<div class="pack-ways"><div><h3>Book a call</h3>'+paras(L(157).split('Book a call. ',1)[1].split(' Button:')[0])+link('Book a call',CAL,'text-link')+'</div><div><h3>Or take the 90-second check</h3>'+paras(L(158).split('check. ',1)[1].split(' Button:')[0])+link('Take the 90-second check',quizurl(''),'text-link')+'</div></div>')
    html=''.join(map(str,[intro,stage]))+doors+str(proof)+'<div class="page-wrap">'+str(selected)+'</div>'+str(clients)+str(testimonial)+str(press)+'<div class="page-wrap">'+str(bg)+'</div>'+str(brands)+ways+faq(L,161,165)+close('',L(167))
    main.clear();main.append(frag(html))
