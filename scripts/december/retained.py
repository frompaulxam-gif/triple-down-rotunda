"""Apply the December audience brief to the existing retained-page bodies."""
import re


def apply(route, soup, L, log):
    main = soup.main
    if main is None or not (route in {'places', 'about', 'how-we-work', 'work', 'services', 'notes', 'projects/moonshine-website'} or route.startswith(('work/', 'services/'))):
        return
    def record(old, new):
        if old != new:
            log.append((route, old, new))

    def put(tag, new):
        if tag:
            before = tag.get_text(' ', strip=True)
            if before != new:
                record(before, new)
                tag.string = new

    def words(old, new):
        for node in list(main.find_all(string=True)):
            if node.find_parent(['script', 'style', 'svg', 'blockquote']) or old not in node:
                continue
            changed = str(node).replace(old, new)
            record(str(node).strip(), changed.strip())
            node.replace_with(changed)

    calendar = re.search(r'https://\S+', L(27)).group(0)
    for link in main.find_all('a', href=True):
        if re.match(r'(Work with me|Talk to Nico)\b', link.get_text(' ', strip=True)):
            link['href'] = calendar
    for old, new in [
        ("Brands I've built", 'Brands Nico has built'), ('Brand I built', 'Built by Nico'),
        ('bar I co-founded', 'bar Nico co-founded'), ('Bar I co-founded', 'Bar Nico co-founded'),
        ("Now I'm building Daal & Bass", "Now he's building Daal & Bass"),
        ('Tell me about your venue or project.', 'Tell us about your venue, brand or space.'),
        ('Talk to Nico', 'Book a call'), ('Work with me', 'Book a call'), ('How I work', 'How we work'),
    ]:
        words(old, new)

    if route == 'places':
        put(main.h1, 'Events and place activation for developers')
        p = main.select_one('.page-intro')
        put(p, p.get_text(strip=True).replace('I work', 'We work') + ' Based in Leicester, working with places across the UK.')
        words('What I do for places', L(649))
        words('Tell me about your site or scheme.', L(652))
        h = main.find('h2', string='Who this is for')
        if h:
            section = soup.new_tag('section', attrs={'class':'folio-section'})
            heading = soup.new_tag('h2'); heading.string = L(223); section.append(heading)
            steps = soup.new_tag('dl'); section.append(steps)
            for i in range(224, 230):
                title, body = re.sub(r'^\d+\.\s*','', L(i)).split('. ', 1)
                for tag, value in [('dt',title),('dd',body)]:
                    element = soup.new_tag(tag); element.string = value; steps.append(element)
            h.parent.insert_before(section); record('', section.get_text(' ', strip=True))

    elif route == 'about':
        put(main.h1, 'Nico Singh, founder of Triple Down Group')
        put(main.select_one('.page-intro'), L(18))
        second = main.find('p',string=lambda s:s and s.startswith('We work with venues, bars'))
        put(second, L(265).split('becomes "')[1].removesuffix('"'))
        founder = main.find('h2', string='Nico Singh, Founder').parent
        for p, i in zip(founder.find_all('p', recursive=False), (106,107,108,109,111,112)):
            put(p, L(i))
        for p in main.find_all('p'):
            old = p.get_text(' ',strip=True)
            for start, line in [('Venues also ask me',661),('At 14 I helped',664),('Doppler gives local DJs',688), ("I've programmed a 5,000",111), ("Triple Down applies that experience",112)]:
                if old.startswith(start):
                    put(p, L(line))


    elif route == 'how-we-work':
        put(main.h1, 'How we work: first call to retainer or project')
        section = main.find('h2', string='Ways to start').parent
        for term, definition, n in zip(section.find_all('dt'), section.find_all('dd'), [258,259,260]):
            title, body = re.sub(r'^\d+\.\s*','',L(n)).split('. ',1)
            put(term, title); put(definition, body)
        h = main.find('h2', string='You work with me and my team')
        if h:
            heading, body = L(658).split('. ',1)
            put(h, heading); put(h.find_next_sibling('p'), body)
        question = main.find('summary', string='How is the work priced?')
        if question:
            put(question.parent.find('p'), L(262).split('? ',1)[1])

    elif route == 'work':
        put(main.h1, 'Hospitality and nightlife case studies')
        put(main.select_one('.page-intro'), L(628))
        words('A home for underground music, radio and creative community.', "The best clubs are 100 people above a chip shop.")

    elif route == 'work/audrey':
        # The signed-off copy names the feature. Its article URL is still needed.
        outlets = main.select_one('#press .case-outlets')
        credit = soup.new_tag('span', attrs={'class': 'case-review'})
        outlet = soup.new_tag('strong')
        outlet.string = 'Niche Magazine'
        feature = soup.new_tag('span')
        feature.string = 'Audrey opening feature'
        credit.extend([outlet, feature])
        outlets.append(credit)
        record('', credit.get_text(' ', strip=True))

    elif route in ('work/daal-and-bass', 'work/daal-bass'):
        # The lead needs an explicit antecedent on a stand-alone case study.
        put(main.select_one('.a-lede'), L(109).replace("Now he's building", 'Nico is building'))

    elif route == 'work/merchants-yard':
        words(L(693), L(694)); words(L(696), L(697))

    elif route == 'notes':
        words('Quarterly writing from Nico Singh on the people, programmes and decisions behind Leicester venues.', L(700))

    elif route.startswith('services/'):
        words(' for bars & venues, Leicester', ' for venues')
        words("I run Doppler, a venue and radio station on Leicester's High Street.", "Nico runs Doppler, a venue and radio station on Leicester's High Street.")

    if route in ('work', 'work/forbidden-forest'):
        words('Nico programmed a 5,000-capacity festival stage that sold out all four editions.', 'Nico programmed a 5,000-capacity festival stage that sold out all four editions (2017–2019).')

    if route in ('places','about'):
        for li in main.select('li.stat-row'):
            if li.get_text(' ',strip=True).endswith('four editions'):
                li.append(' (2017–2019)')
                record('sold out all four editions','sold out all four editions (2017–2019)')

    for tag in main.select('figcaption'):
        if tag.get_text(strip=True).startswith(('—','–')):
            first = next(tag.stripped_strings, '')
            if first:
                words(first, first.lstrip('—– '))
