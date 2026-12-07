<script setup lang="ts">
type SectionId = 'overview' | 'context' | 'problem' | 'first-map' | 'hotspots' | 'data' | 'rpm' | 'insights' | 'solution' | 'learning' | 'next-steps' | 'extra'
const sections: Array<{ id: SectionId, label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'context', label: 'Context' },
  { id: 'problem', label: 'Problem' },
  { id: 'first-map', label: 'First map' },
  { id: 'hotspots', label: 'Hotspots' },
  { id: 'data', label: 'Contextual data' },
  { id: 'rpm', label: 'RPM diagnosis' },
  { id: 'insights', label: 'Network insights' },
  { id: 'solution', label: 'End-to-end' },
  { id: 'learning', label: 'Learnings' },
  { id: 'next-steps', label: 'Next steps' },
  { id: 'extra', label: 'Extra' },
]

const route = useRoute()
const activeSection = ref<SectionId>('overview')
const pageRef = ref<HTMLElement | null>(null)
const projectScrollRef = ref<HTMLElement | null>(null)
const hasMoreProjects = ref(false)
const isProjectScrolling = ref(false)
let projectScrollTimer: ReturnType<typeof setTimeout> | undefined
let projectResizeObserver: ResizeObserver | undefined
let scrollFrame: number | undefined
let sectionObserver: IntersectionObserver | undefined

function updateProjectScroll() {
  const el = projectScrollRef.value
  hasMoreProjects.value = !!el && el.scrollLeft + el.clientWidth < el.scrollWidth - 1
}

function onProjectScroll() {
  updateProjectScroll()
  isProjectScrolling.value = true
  clearTimeout(projectScrollTimer)
  projectScrollTimer = setTimeout(() => { isProjectScrolling.value = false }, 800)
}
// The short closing sections can both clear the activation line after a jump,
// so a nav selection stays active until the reader scrolls on their own.
let pinnedSection: SectionId | undefined

function selectSection(id: SectionId) {
  pinnedSection = id
  activeSection.value = id
}

function releasePinnedSection() {
  pinnedSection = undefined
}

watch(() => route.hash, (hash) => {
  const hashSection = hash.slice(1) as SectionId
  if (sections.some(section => section.id === hashSection)) {
    activeSection.value = hashSection
  }
}, { immediate: true })

useHead({ title: 'Fleetline Network Map — Aaron Lee' })

function updateActiveSection() {
  scrollFrame = undefined
  if (pinnedSection) return
  const sectionElements = pageRef.value?.querySelectorAll<HTMLElement>('[data-case-section]')
  if (!sectionElements?.length) return

  const activationLine = window.innerHeight * 0.6
  let current = sectionElements[0]?.dataset.caseSection as SectionId

  sectionElements.forEach((section) => {
    if (section.getBoundingClientRect().top <= activationLine) {
      current = section.dataset.caseSection as SectionId
    }
  })

  const scrollTop = Math.max(
    window.scrollY,
    document.documentElement.scrollTop,
    document.body.scrollTop,
  )
  const viewportBottom = scrollTop + document.documentElement.clientHeight
  const pageHeight = Math.max(
    document.documentElement.scrollHeight,
    document.body.scrollHeight,
  )

  if (Math.ceil(viewportBottom) >= pageHeight) {
    current = sectionElements[sectionElements.length - 1]?.dataset.caseSection as SectionId
  }

  if (current) activeSection.value = current
}

function scheduleSectionUpdate() {
  if (scrollFrame !== undefined) return
  scrollFrame = window.requestAnimationFrame(updateActiveSection)
}

onMounted(() => {
  if (projectScrollRef.value) {
    projectResizeObserver = new ResizeObserver(updateProjectScroll)
    projectResizeObserver.observe(projectScrollRef.value)
    updateProjectScroll()
  }
  const initialHash = window.location.hash.slice(1) as SectionId
  if (sections.some(section => section.id === initialHash)) {
    activeSection.value = initialHash
  } else {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    })
  }

  nextTick(() => {
    const sectionElements = pageRef.value?.querySelectorAll<HTMLElement>('[data-case-section]')

    if (sectionElements?.length) {
      sectionObserver = new IntersectionObserver(scheduleSectionUpdate)
      sectionElements.forEach(section => sectionObserver?.observe(section))
    }

    updateActiveSection()
  })

  window.addEventListener('scroll', scheduleSectionUpdate, { passive: true })
  document.addEventListener('scroll', scheduleSectionUpdate, { passive: true, capture: true })
  window.addEventListener('resize', scheduleSectionUpdate)
  for (const type of ['wheel', 'touchstart', 'keydown'] as const) {
    window.addEventListener(type, releasePinnedSection, { passive: true })
  }
})

onBeforeUnmount(() => {
  projectResizeObserver?.disconnect()
  clearTimeout(projectScrollTimer)
  window.removeEventListener('scroll', scheduleSectionUpdate)
  document.removeEventListener('scroll', scheduleSectionUpdate, true)
  window.removeEventListener('resize', scheduleSectionUpdate)
  for (const type of ['wheel', 'touchstart', 'keydown'] as const) {
    window.removeEventListener(type, releasePinnedSection)
  }
  sectionObserver?.disconnect()
  if (scrollFrame !== undefined) window.cancelAnimationFrame(scrollFrame)
})
</script>

<template>
  <article ref="pageRef" class="fleetline-case">
    <CaseStudySectionNav :sections="sections" :active-section="activeSection" label="Fleetline case study sections" @select="selectSection" />
    <div class="case-content">
      <section id="overview" class="story overview" data-case-section="overview">
        <div class="copy overview__intro">
          <h1>Fleetline</h1>
          <div class="text-group">
            <h2>Helping fleet managers see their fleet, drivers, and customers</h2>
            <p>Fleetline is an AI planning and dispatch platform for trucking fleets. Fleet managers needed to understand their business at a glance: where to grow, where money is lost, and how drivers and customers perform. I worked alongside engineering to turn raw load data into analytics managers could act on, and owned the design system behind them.</p>
          </div>
          <ul class="case-meta" aria-label="Project details">
            <li>Rolled out to 15 fleets</li><li>Product designer</li><li>Engineering partner: Jeffrey Lin</li><li>June 2026</li>
          </ul>
        </div>
      </section>

      <section class="story outcomes" aria-labelledby="outcomes-title">
        <h2 id="outcomes-title" class="copy">Key outcomes from network mapping analytics</h2>
        <div class="outcomes__panel">
          <div class="outcomes__numbers">
            <div class="outcomes__metric"><strong>100% dropoff → weekly usage</strong><p class="outcomes__detail">reported across 3 customers</p></div>
            <div class="outcomes__metric"><strong>15 fleets</strong><p>rolled out</p></div>
          </div>
        </div>
      </section>

      <section class="project-scope" aria-labelledby="scope-title">
        <h2 id="scope-title" class="copy">Projects Overview</h2>
        <div class="project-scope__viewport" :class="{ 'project-scope__viewport--more': hasMoreProjects }">
          <div ref="projectScrollRef" class="project-scope__scroll" :class="{ 'project-scope__scroll--active': isProjectScrolling }" role="region" aria-labelledby="scope-title" tabindex="0" @scroll.passive="onProjectScroll">
            <div class="project-scope__track">
              <table class="project-scope__table">
                <thead><tr><th scope="col">Name</th><th scope="col">Goal</th><th scope="col">Outcome</th></tr></thead>
                <tbody>
                  <tr>
                    <th scope="row">1. Network mapping analytics<br /><a class="project-tag" href="#first-map">this case study<span class="project-tag__arrow" aria-hidden="true" /></a></th>
                    <td>Help managers understand the fleet’s network from a high level, including where to grow, where money is lost, and how to take advantage of it.</td>
                    <td>Shipped</td>
                  </tr>
                  <tr>
                    <th scope="row">2. Driver analytics<br /><a class="project-tag project-tag--subdued" href="#driver-performance">extra<span class="project-tag__arrow" aria-hidden="true" /></a></th>
                    <td>Help managers see driver analytics.</td>
                    <td>Shipped</td>
                  </tr>
                  <tr>
                    <th scope="row">3. Customer analytics<br /><a class="project-tag project-tag--subdued" href="#customer-performance">extra<span class="project-tag__arrow" aria-hidden="true" /></a></th>
                    <td>Help managers see customer analytics.</td>
                    <td>Shipped</td>
                  </tr>
                  <tr>
                    <th scope="row">4. Design system<br /><a class="project-tag project-tag--subdued" href="#design-system">extra<span class="project-tag__arrow" aria-hidden="true" /></a></th>
                    <td>Panels, dropdowns, map markers, list rows, dashboard cards, and more.</td>
                    <td>Shipped</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      <section class="story" aria-labelledby="preview-title">
        <h2 id="preview-title" class="copy">The redesigned network map</h2>
        <figure>
          <div class="media-frame">
            <VideoPlayer case-study src="/videos/fleetline/network-map-after.mp4" style="--image-ratio: 3436 / 2026" aria-label="Redesigned Fleetline network map with load-volume markers across the United States and a market detail panel" />
          </div>
          <figcaption>Fig. 1. The redesigned network map.</figcaption>
        </figure>
      </section>

      <section id="context" class="story" data-case-section="context">
        <div class="copy text-group">
          <h2>Fleet planning</h2>
          <p>Trucking companies (“fleets”) haul freight for businesses. Planners decide which driver takes which job. Their job is to keep trucks loaded and plan loads that pay well for the miles they take.</p>
        </div>
        <figure class="copy">
          <div class="stage">
            <img src="/images/case-studies/fleetline/load-diagram.png" width="1189" height="544" alt="A load from St. Louis, MO at 08:00 to Chicago, IL at 16:00 paying $2,500 at $2.11 per mile, followed by 485 deadhead miles to the next pickup in Kansas, IL paying $1,000 at $2.20 per mile">
          </div>
          <figcaption>Fig. 2. Loaded travel, revenue per mile (RPM), and empty miles to the next pickup.</figcaption>
        </figure>
        <div class="copy text-group">
          <h2>Planning is extremely complex and high-stress</h2>
          <ol class="factor-list">
            <li>Network shifts</li><li>Dynamic prices</li><li>Driver availability</li><li>Equipment breaks</li>
          </ol>
          <div class="stat-callout"><strong>100,000,000+</strong><span>different ways to plan a single week</span></div>
          <p>Nobody can compare them all, so planners lean on habit, spreadsheets and phone calls. Fleets run on archaic software from 2000–2010, and regular software algorithms aren’t flexible to tribal knowledge. The cost is lost revenue, wasted time, and a higher driver churn rate.</p>
        </div>
        <figure class="copy">
          <div class="stage stage--flush">
            <CaseStudyImage src="/images/case-studies/fleetline/legacy-software.png" alt="Legacy planning software with dense menus, tables, and a small map" loading="lazy" />
          </div>
          <figcaption>Fig. 3. Legacy planning software.</figcaption>
        </figure>
        <div class="copy text-group">
          <h2>What is Fleetline</h2>
          <p>Fleetline is an AI planning and dispatch platform. It uses software fleets already use for truck data, then recommends driver assignments with algorithms and natural-language rules.</p>
          <ul class="case-meta fact-list" aria-label="Company details">
            <li>5M contracted ARR</li><li>15 fleets</li><li>Acquired by Optym in Aug 2026</li>
          </ul>
        </div>
        <figure>
          <div class="paired paired--match">
            <div class="media-frame"><CaseStudyImage src="/images/case-studies/fleetline/product-planning.png" alt="Fleetline planning table of drivers, loads, and recommended assignments" loading="lazy" /></div>
            <div class="media-frame"><CaseStudyImage src="/images/case-studies/fleetline/product-gantt.png" alt="Fleetline dispatch timeline of driver assignments" loading="lazy" /></div>
          </div>
          <figcaption>Fig. 4. Fleetline’s planning and dispatch views.</figcaption>
        </figure>
      </section>

      <section id="problem" class="story" data-case-section="problem">
        <div class="copy text-group">
          <h2>Managers need a way to understand where the market lies to best take advantage of it.</h2>
          <p>Planners ask “Which driver for which load?” Managers ask a bigger question: “Is our network performing well?”</p>
          <ol class="case-numbered-list">
            <li><div><h3>Where do we grow?</h3><p>See busy markets to add drivers, protect customers, and add more contract work.</p></div></li>
            <li><div><h3>Where are we losing money?</h3><p>See underpaid routes and empty miles.</p></div></li>
            <li><div><h3>What should change?</h3><p>Act on a rule, a price, or a customer.</p></div></li>
          </ol>
        </div>
      </section>

      <section id="first-map" class="story" data-case-section="first-map" aria-labelledby="first-map-title">
        <div class="copy text-group">
          <h2 id="first-map-title">Before: The first network map</h2>
          <p>A forward deployed engineer built this first version. It wasn’t easy to use, and it wasn’t accessible.</p>
        </div>
        <figure>
          <div class="media-frame">
            <VideoPlayer case-study src="/videos/fleetline/old-map.mp4" style="--image-ratio: 3428 / 2006" aria-label="Original network map with hundreds of overlapping lane lines across the United States" />
          </div>
          <figcaption>Fig. 5. The original network map with overlapping lane lines.</figcaption>
        </figure>
      </section>

      <section id="hotspots" class="story" data-case-section="hotspots">
        <div class="copy text-group">
          <h2 class="numbered-heading"><span class="numbered-heading__number">1</span><span>Defining a “hotspot”</span></h2>
          <p>Customers valued “hotspots”, the busiest places in a fleet’s network, for comparing their activity between key markets. Yet each spot was ambiguous: what did it count?</p>
        </div>
        <div class="copy evidence-group">
          <figure class="evidence-card"><blockquote>“Customers visit the page and then leave immediately.”</blockquote><figcaption>CTO</figcaption></figure>
          <figure class="evidence-card"><blockquote>“[Customer name] said they really needed this heatmap to see where their markets are...”</blockquote><figcaption>Forward Deployed Engineer</figcaption></figure>
        </div>
        <div class="copy text-group">
          <h2>How do we best depict hotspots so managers can quickly make comparisons?</h2>
          <p>Each blob counted every pickup and delivery stop, but nothing said so. Comparison between markets was impossible, neighboring markets overlapped, and 800 lanes on top crushed readability.</p>
        </div>
        <figure class="copy">
          <CaseStudyImage src="/images/case-studies/fleetline/old-map-issues.png" alt="Original map with overlapping stop blobs and dense lane lines" sizes="(min-width: 632px) 600px, calc(100vw - 32px)" loading="lazy" />
          <figcaption>Fig. 6. Unlabeled stop counts and overlapping lanes on the original map.</figcaption>
        </figure>
        <div class="copy text-group">
          <h2>Load volume on the map, context in the panel</h2>
          <ol class="case-numbered-list">
            <li><div><h3>Comparison data on the map</h3><p>Surface load volume for at-a-glance diagnosis. Omit the location name, as it’s not cause for digging.</p></div></li>
            <li><div><h3>Contextual data in the detail panel</h3><p>Load volume becomes the primary metric. Open details for contextual data.</p></div></li>
          </ol>
        </div>
        <div class="paired">
          <figure>
            <div class="media-frame">
              <VideoPlayer case-study selectable playback-group="fleetline-load-volume" src="/videos/fleetline/load-volume-map.mp4" style="--image-ratio: 2434 / 1546" aria-label="Map markers sized by load volume with a market detail panel" />
            </div>
            <figcaption>Fig. 7. Market markers sized by load count.</figcaption>
          </figure>
          <figure>
            <div class="media-frame">
              <VideoPlayer case-study selectable playback-group="fleetline-load-volume" src="/videos/fleetline/load-volume-detail.mp4" style="--image-ratio: 1854 / 1286" aria-label="Close-up of a selected market with load volume in the detail panel" />
            </div>
            <figcaption>Fig. 8. Selecting a market to inspect its loads.</figcaption>
          </figure>
        </div>
      </section>

      <section id="data" class="story" data-case-section="data">
        <div class="copy text-group">
          <h2 class="numbered-heading"><span class="numbered-heading__number">2</span><span>Surfacing contextual data for decision making</span></h2>
          <p>What data is unclear and stopping an informed decision?</p>
          <ol class="case-numbered-list">
            <li><div><h3>Markets</h3><p>Which markets does this one connect to?</p></div></li>
            <li><div><h3>Deadhead</h3><p>Deadhead metrics, which are crucial, were missing.</p></div></li>
            <li><div><h3>RPM</h3><p>RPM, a key metric in planning, was missing.</p></div></li>
            <li><div><h3>Load direction</h3><p>Load volume had no assigned direction (A → B, B → A).</p></div></li>
          </ol>
        </div>
        <figure>
          <div class="paired">
            <div class="media-frame"><CaseStudyImage src="/images/case-studies/fleetline/market-selected.png" alt="Selected market with connected lanes and a list of loads" loading="lazy" /></div>
            <div class="media-frame"><CaseStudyImage src="/images/case-studies/fleetline/lane-selected.png" alt="Selected lane between two markets with a list of loads" loading="lazy" /></div>
          </div>
          <figcaption>Fig. 9. Market and lane views before inbound and outbound metrics were separated.</figcaption>
        </figure>
        <div class="copy text-group">
          <h2>Why all these metrics?</h2>
          <p>Each metric points to a different decision.</p>
        </div>
        <figure class="copy">
          <ul class="stage stage--accent metric-actions">
            <li><p class="metric-actions__data"><span>Lane</span>400 loads out<br />150 loads back</p><span class="metric-actions__arrow" aria-hidden="true">→</span><p>Find return freight, or price the repositioning in.</p></li>
            <li><p class="metric-actions__data"><span>Market</span>Outbound RPM $1.80<br />Inbound RPM $2.40</p><span class="metric-actions__arrow" aria-hidden="true">→</span><p>Renegotiate rate or freight mix with the customer.</p></li>
          </ul>
          <figcaption>Fig. 10. Load imbalances and RPM differences point to different decisions.</figcaption>
        </figure>
        <div class="copy text-group"><h2>One panel for a market, another for a lane</h2></div>
        <figure>
          <div class="stage panel-compare">
            <div class="panel-compare__item">
              <h3>Market (1 selected)</h3>
              <CaseStudyImage src="/images/case-studies/fleetline/market-panel.png" alt="Market detail panel with outbound and inbound RPM, deadhead miles, and loads" loading="lazy" />
            </div>
            <div class="panel-compare__item">
              <h3>Lane (2 selected)</h3>
              <CaseStudyImage src="/images/case-studies/fleetline/lane-panel.png" alt="Lane detail panel for Chicago, IL and Milwaukee, WI with directional load counts and loads named by direction" loading="lazy" />
            </div>
          </div>
          <figcaption>Fig. 11. Market and lane detail panels.</figcaption>
        </figure>
        <figure>
          <div class="media-frame">
            <VideoPlayer case-study src="/videos/fleetline/detail-panel-final.mp4" style="--image-ratio: 3456 / 1988" aria-label="Final network map with a market selected and its detail panel open" />
          </div>
          <figcaption>Fig. 12. Exploring market and lane details from the map.</figcaption>
        </figure>
      </section>

      <section id="rpm" class="story" data-case-section="rpm">
        <div class="copy text-group">
          <h2 class="numbered-heading"><span class="numbered-heading__number">3</span><span>Diagnosing revenue per mile at a glance</span></h2>
          <p>How do we allow users to quickly diagnose where RPM could be maximized?</p>
          <ol class="case-numbered-list case-numbered-list--plain">
            <li><p>Line thickness is not readable.</p></li>
            <li><p>Inbound and outbound RPM were difficult to compare between locations.</p></li>
            <li><p>There was no way to holistically understand RPM spread across a market.</p></li>
          </ol>
        </div>
        <figure>
          <div class="media-frame">
            <VideoPlayer case-study src="/videos/fleetline/rpm-before.mp4" style="--image-ratio: 3002 / 1608" aria-label="Map with lanes drawn at varying thickness from a selected market" />
          </div>
          <figcaption>Fig. 13. An earlier RPM view using line thickness to compare lanes.</figcaption>
        </figure>
        <div class="copy text-group">
          <h2>Color by view, scale by load count</h2>
          <p>Color is controlled by the view and scale by load count, giving a baseline of comparison between views. Markets under 12 loads are gray.</p>
        </div>
        <figure>
          <div class="stage stage--cover view-trio">
            <div><CaseStudyImage src="/images/case-studies/fleetline/rpm-view-deadhead.png" alt="Deadhead view with markers colored by empty miles" loading="lazy" /><p>Deadhead</p></div>
            <div><CaseStudyImage src="/images/case-studies/fleetline/rpm-view-unique-loads.png" alt="Unique loads view with markers sized by load count" loading="lazy" /><p>Unique loads</p></div>
            <div><CaseStudyImage src="/images/case-studies/fleetline/rpm-view-rpm.png" alt="RPM view with markers labeled by rate per mile" loading="lazy" /><p>RPM</p></div>
          </div>
          <figcaption>Fig. 14. Load count controls marker size; color changes with the selected metric.</figcaption>
        </figure>
        <div class="copy text-group">
          <h2>After: RPM at a glance</h2>
        </div>
        <figure>
          <div class="media-frame">
            <VideoPlayer case-study src="/videos/fleetline/rpm-final.mp4" style="--image-ratio: 3436 / 2026" aria-label="Final RPM view of the network map with colored markers and a market detail panel" />
          </div>
          <figcaption>Fig. 15. Markets colored by revenue per mile.</figcaption>
        </figure>
      </section>

      <section id="insights" class="story" data-case-section="insights">
        <div class="copy text-group">
          <h2 class="numbered-heading"><span class="numbered-heading__number">4</span><span>Network insights</span></h2>
          <p>Beyond individual markets and lanes, managers needed a view of the whole network. Where was work concentrated, how much depended on spot freight, and where were trucks running empty?</p>
        </div>
        <figure>
          <div class="media-frame">
            <VideoPlayer case-study src="/videos/fleetline/old-map.mp4" style="--image-ratio: 3428 / 2006" aria-label="Original network insights with spot freight, deadhead, and state activity tables below the map" />
          </div>
          <figcaption>Fig. 16. Before: network insights in tables below the map.</figcaption>
        </figure>
        <div class="copy text-group">
          <h2>A network overview with a starting point for action</h2>
          <p>I brought the mix of spot and contract loads, the busiest states, and lanes with the most empty miles into a summary panel alongside the map. Managers could scan the network, then use the ranked lists to decide where to investigate.</p>
        </div>
        <figure>
          <div class="media-frame">
            <VideoPlayer case-study src="/videos/fleetline/network-insights-new.mp4" style="--image-ratio: 3436 / 2026" aria-label="Redesigned network insights page with load-volume markers and a summary panel" />
          </div>
          <figcaption>Fig. 17. After: freight mix, state activity, and empty miles alongside the map.</figcaption>
        </figure>
      </section>

      <section id="solution" class="story" data-case-section="solution">
        <div class="copy text-group">
          <h2 class="numbered-heading"><span class="numbered-heading__number">5</span><span>End-to-end network mapping</span></h2>
        </div>
        <figure>
          <div class="media-frame">
            <VideoPlayer case-study src="/videos/fleetline/network-map-after.mp4" style="--image-ratio: 3436 / 2026" aria-label="Redesigned network map with load-volume markers and a market detail panel" />
          </div>
          <figcaption>Fig. 18. Walkthrough of the redesigned network map.</figcaption>
        </figure>
      </section>

      <section id="learning" class="copy story closing-section" data-case-section="learning">
        <h2>Learnings</h2>
        <ol class="case-numbered-list">
          <li><div><h3>Datapoints are the driver for decisions</h3><p>Each metric does something, so I pinpoint the exact uses for that information and surrounding data.</p></div></li>
          <li><div><h3>Agent memory is the infrastructure for faster iterative cycles</h3><p>Claude can retrace all decisions with a decision log and long-running memory docs, so I never lose my own thoughts while prototyping many iterations.</p></div></li>
        </ol>
      </section>

      <section id="next-steps" class="copy story closing-section" data-case-section="next-steps">
        <h2>Next steps</h2>
        <ol class="case-numbered-list">
          <li><div><h3>Time period network comparison</h3><p>May need to expand the period-vs-period comparison feature depending on customer feedback.</p></div></li>
          <li><div><h3>Test what managers learn</h3><p>Test whether customers can name their top three weakest markets and why.</p></div></li>
          <li><div><h3>Close the loop with AI</h3><p>Build in direct rules integration and insight pulling with AI.</p></div></li>
        </ol>
      </section>

      <section id="extra" class="story" data-case-section="extra">
        <div class="copy text-group">
          <h2 class="extra-heading">Extra</h2>
        </div>
        <div class="copy text-group">
          <h2>How I work: design in the product</h2>
          <p>I use agents for prototyping with real fleet data and for creating PRs. Decision-log.md, FAQs.md, and other docs are there for context management.</p>
        </div>
        <figure>
          <div class="media-frame">
            <CaseStudyImage src="/images/case-studies/fleetline/design-in-product.png" alt="Code editor with an agent conversation beside a running prototype of the network map" loading="lazy" />
          </div>
          <figcaption>Fig. 19. Prototyping in the product with real fleet data.</figcaption>
        </figure>
        <div class="copy text-group">
          <h2 id="design-system" class="project-anchor">Design system contributions</h2>
          <p>Panels, dropdowns, map markers, list rows, dashboard cards, and more.</p>
        </div>
        <figure>
          <div class="stage ds-bento">
            <div class="ds-bento__tile ds-bento__tile--dashboard">
              <VideoPlayer case-study selectable playback-group="fleetline-design-system" src="/videos/fleetline/design-system-dashboard-card.mp4" style="--image-ratio: 846 / 1842" aria-label="Network map dashboard card with load-type distribution, top states, and a spot-areas list" />
              <span class="ds-bento__label">Dashboard cards</span>
            </div>
            <div class="ds-bento__tile ds-bento__tile--panel">
              <VideoPlayer case-study selectable playback-group="fleetline-design-system" src="/videos/fleetline/design-system-panel.mp4" style="--image-ratio: 866 / 966" aria-label="Spot areas panel with state search, filters, and rows for RPM, revenue, loads, and miles" />
              <span class="ds-bento__label">Panels</span>
            </div>
            <div class="ds-bento__tile ds-bento__tile--dropdown">
              <VideoPlayer case-study selectable playback-group="fleetline-design-system" src="/videos/fleetline/design-system-dropdown.mp4" style="--image-ratio: 548 / 708" aria-label="Controls dropdown for days, default location, name display, visible information, filter, sort, and group" />
              <span class="ds-bento__label">Dropdowns</span>
            </div>
            <div class="ds-bento__tile ds-bento__tile--markers">
              <VideoPlayer case-study selectable playback-group="fleetline-design-system" src="/videos/fleetline/design-system-map-markers.mp4" style="--image-ratio: 866 / 966" aria-label="Map markers sized and colored by load volume across the central United States" />
              <span class="ds-bento__label">Map markers</span>
            </div>
            <div class="ds-bento__tile ds-bento__tile--rows">
              <CaseStudyImage src="/images/case-studies/fleetline/design-system-list-rows.png" alt="Lane list row components for Chicago to Milwaukee and Milwaukee to Arizona" sizes="(min-width: 640px) 66vw, 100vw" loading="lazy" />
              <span class="ds-bento__label">List rows</span>
            </div>
          </div>
          <figcaption>Fig. 20. Reusable dashboard cards, panels, dropdowns, map markers, and list rows.</figcaption>
        </figure>
        <div class="copy text-group"><h2 id="customer-performance" class="project-anchor">Customer performance</h2></div>
        <figure>
          <div class="media-frame">
            <VideoPlayer case-study src="/videos/fleetline/customer-performance.mp4" style="--image-ratio: 3430 / 2020" aria-label="Customer performance page with revenue metrics, a late-load chart, and a table of loads" />
          </div>
          <figcaption>Fig. 21. Customer revenue, load volume, and late deliveries.</figcaption>
        </figure>
        <div class="copy text-group"><h2 id="driver-performance" class="project-anchor">Driver performance</h2></div>
        <figure>
          <div class="media-frame">
            <CaseStudyImage src="/images/case-studies/fleetline/driver-performance.png" alt="Driver performance table with utilization and revenue per driver" loading="lazy" />
          </div>
          <figcaption>Fig. 22. Driver revenue, mileage, and churn risk.</figcaption>
        </figure>
      </section>
    </div>
  </article>
</template>

<style scoped>
.fleetline-case {
  --fleetline-media-width: 1800px;
  --case-copy-media-gap: var(--space-24);
  /* Same viewport cap as Nova’s large product frames (Guardian). */
  --fleetline-media-max-height: 90svh;
  /* Dominant full-width screenshot ratio (1440×849). Padding sits inside this box. */
  --fleetline-media-ratio: 1440 / 849;
  --fleetline-media-padding: var(--space-10);
  /* Stone canvas and cards from the Fleetline deck. */
  --fleetline-stage-background: #fafaf9;
  --fleetline-stage-text: #1c1917;
  --fleetline-stage-subdued: #57534e;
  --fleetline-card-background: #fff;
  --fleetline-card-border: #e7e5e4;
  --fleetline-card-shadow: 0 var(--space-1) var(--space-3) rgb(0 0 0 / 5%);
  /* Outcomes panel uses the Fleetline accent blue. */
  --fleetline-panel-background: var(--fleetline-accent);
  --fleetline-accent: #2563eb;
  --fleetline-accent-text: #fff;
  --fleetline-number-size: var(--space-10);
  --fleetline-stat-secondary-size: var(--font-size-xxl);
  /* Term tag from the deck, reused on metric samples. */
  --fleetline-tag-load-background: #e7e5e4;
  /* Same reading measure as the DoorDash outcomes quote cards. */
  --fleetline-outcome-detail-width: 480px;
  /* Detail panels are narrow portrait crops; keep them near their UI scale. */
  --fleetline-panel-width: 400px;
  /* Diagram cards stay at a comfortable reading measure inside the stage. */
  --fleetline-diagram-width: 720px;
  /* Projects table measure shared with the DoorDash overview table. */
  --fleetline-project-table-width: 1152px;
  /* Below this the three columns get too cramped, so the table scrolls instead. */
  --project-table-min-width: 800px;
  /* Shade over the homepage cover so product screenshots sit on a dark field. */
  --fleetline-media-shade: rgb(0 0 0 / 50%);
  padding: calc(var(--layout-header-clearance) + var(--space-m)) var(--layout-content-edge) var(--space-30);
  color: var(--color-text);
  font-size: var(--font-size-s);
  font-weight: var(--font-weight-regular);
  line-height: var(--line-height-body);
}
.case-content { display: flex; flex-direction: column; align-items: center; gap: var(--case-copy-media-gap); max-width: var(--fleetline-media-width); margin-inline: auto; }
.copy { width: min(var(--content-copy-width), 100%); margin-inline: auto; }
.overview__intro { display: flex; flex-direction: column; gap: var(--space-7); }
h1 { font-size: var(--font-size-xxl); font-weight: var(--font-weight-heading); }
h2 { font-size: var(--font-size-l); font-weight: var(--font-weight-heading); }
.extra-heading { font-size: var(--font-size-xxl); }
h3 { font-size: var(--font-size-m); font-weight: var(--font-weight-heading); }
p { margin: 0; }
.text-group { display: flex; flex-direction: column; gap: var(--space-m); }
.case-meta { color: var(--color-subdued); display: flex; flex-direction: column; gap: var(--space-xxs); }
.case-meta li:first-child { color: var(--color-text); }
.fact-list li:first-child { color: var(--color-subdued); }
.story { width: 100%; display: flex; flex-direction: column; gap: var(--case-study-content-gap); scroll-margin-top: calc(var(--layout-header-clearance) + var(--space-m)); }
.story.copy { width: min(var(--content-copy-width), 100%); gap: var(--space-m); }
.story > :is(figure, .paired) + .copy { margin-top: calc(var(--case-copy-media-gap) - var(--case-study-content-gap)); }
/* Nova’s standard: every new heading block gets the full copy gap, even after text or quotes.
   The “Extra” label stays tight to the heading it introduces. */
.story > :is(.evidence-group, .text-group:not(:has(.extra-heading))) + .text-group { margin-top: calc(var(--case-copy-media-gap) - var(--case-study-content-gap)); }
.story > :is(figure, .paired) + :is(figure, .paired) { margin-top: calc(var(--case-study-media-stack-gap) - var(--case-study-content-gap)); }
.overview { gap: var(--case-copy-media-gap); scroll-margin-top: var(--layout-header-clearance); }

figure { margin: 0; min-width: 0; width: 100%; }
figure.copy { width: min(var(--content-copy-width), 100%); }
figure img { display: block; width: 100%; height: auto; border-radius: var(--case-study-surface-radius); }
/* Large screenshots sit inside the homepage Fleetline cover, the way Nova insets product media.
   Like Nova’s product-demo frames: full width, aspect-ratio, and a 90svh max-height, so a
   short viewport makes the block shorter rather than narrower. */
.media-frame {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  aspect-ratio: var(--fleetline-media-ratio);
  max-height: var(--fleetline-media-max-height);
  margin-inline: auto;
  padding: var(--fleetline-media-padding);
  overflow: hidden;
  /* Size container so the image can fit itself to the padded area (cqw/cqh below). */
  container-type: size;
  border-radius: var(--case-study-surface-radius);
  background-color: var(--color-media-background);
  background-image:
    linear-gradient(var(--fleetline-media-shade), var(--fleetline-media-shade)),
    url('/images/home/media-backgrounds/fleetline.jpg');
  background-position: center;
  background-size: cover;
}
/* The media box is the largest box of the media's own ratio (--image-ratio, set by
   CaseStudyImage or on the VideoPlayer) that fits the padded area, centered with auto margins.
   Sizing from the frame rather than the srcset's intrinsic size keeps it full-size in every
   browser, and the corner radius lands on the visible pixels instead of letterbox edges.
   The doubled class outranks VideoPlayer's own position: relative. */
.media-frame :deep(:is(img, .video-player.video-player--case-study)) {
  position: absolute;
  inset: var(--fleetline-media-padding);
  width: min(100cqw, 100cqh * var(--image-ratio, 1440 / 849));
  height: auto;
  aspect-ratio: var(--image-ratio, 1440 / 849);
  margin: auto;
  overflow: hidden;
  border-radius: var(--case-study-surface-radius);
}
figcaption { width: min(var(--content-copy-width), 100%); margin: var(--space-xs) auto 0; color: var(--color-subdued); font-family: var(--font-mono-ui); font-size: var(--font-size-s); line-height: var(--line-height-body); text-align: left; }
.paired { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--case-study-media-stack-gap) var(--space-xl); align-items: start; }
.paired--match { align-items: stretch; }
.stage { padding: var(--space-xl); background: var(--fleetline-stage-background); color: var(--fleetline-stage-text); border-radius: var(--case-study-surface-radius); }
.stage.stage--flush { padding: 0; }
.stage--accent { background: var(--fleetline-accent); }
.stage--cover {
  background-color: var(--color-media-background);
  background-image:
    linear-gradient(var(--fleetline-media-shade), var(--fleetline-media-shade)),
    url('/images/home/media-backgrounds/fleetline.jpg');
  background-position: center;
  background-size: cover;
}
.stage img { box-shadow: var(--fleetline-card-shadow); }

.outcomes__panel { width: min(var(--content-copy-width), 100%); margin-inline: auto; display: grid; grid-template-columns: minmax(0, 1fr); justify-content: center; align-content: center; align-items: center; gap: var(--space-10); padding: var(--space-12) var(--space-xl); background: var(--fleetline-panel-background); color: var(--fleetline-accent-text); border-radius: var(--case-study-surface-radius); text-align: center; line-height: var(--line-height-heading); }
.outcomes__numbers { display: flex; flex-direction: column; align-items: center; gap: var(--space-8); font-weight: var(--font-weight-regular); line-height: var(--line-height-heading); }
.outcomes__metric { display: flex; flex-direction: column; align-items: center; gap: var(--space-xs); max-width: var(--fleetline-diagram-width); }
.outcomes__metric strong { font-size: var(--fleetline-stat-secondary-size); font-weight: inherit; line-height: inherit; text-wrap: balance; }
.outcomes__metric p { margin: 0; font-weight: inherit; line-height: inherit; }
.outcomes__detail { max-width: var(--fleetline-outcome-detail-width); }

.factor-list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-s) var(--space-xl); counter-reset: factor; }
.factor-list li { display: flex; gap: var(--space-s); counter-increment: factor; font-size: var(--font-size-m); font-weight: var(--font-weight-medium); }
.factor-list li::before { content: counter(factor); color: var(--color-subdued); font-family: var(--font-mono-ui); }
.stat-callout { display: flex; flex-direction: column; gap: var(--space-xxs); padding: var(--space-m); background: var(--color-surface); border-radius: var(--case-study-surface-radius); line-height: var(--line-height-heading); }
.stat-callout strong { font-size: var(--fleetline-stat-secondary-size); font-weight: var(--font-weight-regular); }
.stat-callout span { color: var(--color-subdued); }

.case-numbered-list { display: flex; flex-direction: column; gap: var(--space-m); counter-reset: finding; }
.case-numbered-list li { display: grid; grid-template-columns: var(--space-m) 1fr; align-items: baseline; gap: var(--space-s); counter-increment: finding; }
.case-numbered-list li::before { content: counter(finding); font-weight: var(--font-weight-medium); }
.case-numbered-list li > div { display: grid; grid-template-columns: var(--case-list-columns); align-items: baseline; gap: var(--space-10); }
.case-numbered-list--plain { gap: var(--space-s); }

.bullet-list, .metric-card ul { display: flex; flex-direction: column; gap: var(--space-xxs); padding-left: var(--space-m); list-style: disc; }

.evidence-group { display: flex; flex-direction: column; gap: var(--space-m); }
.evidence-card { display: flex; flex-direction: column; gap: var(--space-xs); margin: 0; padding: var(--space-s) var(--space-m); border-radius: var(--case-study-surface-radius); background: var(--color-surface); }
.evidence-card blockquote { margin: 0; }
/* Match Nuance’s quote attribution: body sans at the small size, not the mono figure caption. */
.evidence-card figcaption { width: 100%; margin: 0; text-align: right; font-family: inherit; font-size: var(--font-size-s); }

.tradeoffs { display: flex; flex-direction: column; gap: var(--space-xxs); }
.tradeoffs li { display: grid; grid-template-columns: var(--space-m) 1fr; gap: var(--space-s); }
.tradeoffs li::before { font-family: var(--font-mono-ui); color: var(--color-subdued); }
.tradeoffs li[data-kind="pro"]::before { content: "+" / "Pro:"; }
.tradeoffs li[data-kind="con"]::before { content: "−" / "Con:"; }

.metric-compare { display: flex; flex-direction: column; gap: var(--space-m); width: 100%; }
.metric-card { display: flex; flex-direction: column; gap: var(--space-s); height: 100%; padding: var(--space-m); background: var(--fleetline-card-background); border: 1px solid var(--fleetline-card-border); border-radius: var(--case-study-surface-radius); }
.metric-card ul { color: var(--fleetline-stage-subdued); }
.metric-card__sample { display: flex; flex-direction: column; gap: var(--space-xs); margin-top: auto; padding-top: var(--space-s); border-top: 1px solid var(--fleetline-card-border); font-size: var(--font-size-xs); }
.metric-card__sample p { display: flex; flex-wrap: wrap; gap: var(--space-s); }
.metric-card__sample strong { font-weight: var(--font-weight-medium); }
.metric-card__split span { padding: 0 var(--space-xs); border-radius: var(--radius-xs); background: var(--fleetline-tag-load-background); }

.metric-actions { display: flex; flex-direction: column; align-items: center; gap: var(--space-m); }
.metric-actions li { width: min(var(--fleetline-diagram-width), 100%); display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: var(--space-m); padding: var(--space-m); background: var(--fleetline-card-background); border: 1px solid var(--fleetline-card-border); border-radius: var(--case-study-surface-radius); }
.metric-actions__data span { display: block; color: var(--fleetline-stage-subdued); font-size: var(--font-size-xs); }
.metric-actions__arrow { color: var(--fleetline-accent); font-size: var(--font-size-l); }

/* Two labeled panels side by side (wrapping when they do not fit), with roomier edge padding than other stages. */
.panel-compare { padding: var(--space-16); display: flex; flex-wrap: wrap; justify-content: center; align-items: flex-start; gap: var(--space-12) var(--space-16); }
.panel-compare__item { display: flex; flex-direction: column; gap: var(--space-s); width: min(var(--fleetline-panel-width), 100%); }

/* Design system bento: one stage, components cropped into tiles. The dashboard card runs the full
   height on the left; the wide map markers and list rows span the two right columns. The wider
   left column keeps the tall card close to its natural shape, so cover barely crops it. */
.ds-bento { padding: var(--space-16); display: grid; grid-template-columns: minmax(0, 1.2fr) repeat(2, minmax(0, 1fr)); grid-template-areas: "dashboard panel dropdown" "dashboard markers markers" "dashboard rows rows"; gap: var(--space-m); }
.ds-bento__tile { position: relative; overflow: hidden; border-radius: var(--case-study-surface-radius); background: var(--fleetline-card-background); box-shadow: var(--fleetline-card-shadow); }
/* Videos crop like the images: the player passes object-fit/position through to its <video>. */
.ds-bento__tile :deep(:is(img, .video-player.video-player--case-study)) { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: top; box-shadow: none; }
.ds-bento__tile--dashboard { grid-area: dashboard; }
.ds-bento__tile--panel { grid-area: panel; aspect-ratio: 5 / 6; }
.ds-bento__tile--dropdown { grid-area: dropdown; aspect-ratio: 5 / 6; }
.ds-bento__tile--markers { grid-area: markers; aspect-ratio: 2 / 1; }
.ds-bento__tile--markers :deep(:is(img, .video-player)) { object-position: center; }
/* List rows keep their natural strip shape, so nothing is cropped. */
.ds-bento__tile--rows { grid-area: rows; aspect-ratio: 800 / 152; }
.ds-bento__tile--rows :deep(img) { object-position: center; }
.ds-bento__label { pointer-events: none; position: absolute; left: var(--space-s); bottom: var(--space-s); padding: var(--space-xxs) var(--space-s); border-radius: var(--radius-pill); background: var(--fleetline-card-background); font-size: var(--font-size-xs); box-shadow: var(--fleetline-card-shadow); }

.view-trio { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); align-items: start; gap: var(--space-xl); }
.view-trio > div { display: flex; flex-direction: column; gap: var(--space-xs); }
/* The three exports differ slightly in height (300–334px at 480 wide); crop to the shortest so the row lines up. */
.view-trio :deep(img) { width: 100%; aspect-ratio: 480 / 300; object-fit: cover; }
.view-trio p { font-size: var(--font-size-xs); color: var(--fleetline-stage-subdued); }
.stage--cover.view-trio p { color: var(--color-subdued); }

.numbered-heading { position: relative; }
.numbered-heading__number { position: absolute; right: calc(100% + var(--space-m)); top: 0; margin-top: calc(-1 * var(--space-xs)); display: flex; align-items: center; justify-content: center; width: var(--fleetline-number-size); height: var(--fleetline-number-size); border-radius: var(--radius-m); background: var(--fleetline-accent); color: var(--fleetline-accent-text); font-family: var(--font-mono-ui); font-size: inherit; font-weight: var(--font-weight-regular); line-height: 1.2; transform: rotate(-6deg); }
#data .numbered-heading__number, #insights .numbered-heading__number { transform: rotate(5deg); }

.project-scope { width: 100%; min-width: 0; display: flex; flex-direction: column; gap: var(--case-study-content-gap); }
.project-scope__viewport { position: relative; width: 100vw; margin-inline: calc((100% - 100vw) / 2); }
.project-scope__viewport::after { content: ''; position: absolute; inset-block: 0; right: 0; width: min(var(--space-40), 25vw); background: linear-gradient(to right, transparent, var(--color-bg) 80%); pointer-events: none; opacity: 0; }
.project-scope__viewport--more::after { opacity: 1; }
.project-scope__scroll { width: 100%; overflow-x: auto; overscroll-behavior-x: contain; padding-bottom: var(--space-m); }
.project-scope__scroll::-webkit-scrollbar-thumb { background: transparent; transition: background var(--transition-fast); }
.project-scope__scroll--active::-webkit-scrollbar-thumb { background: var(--color-border); }
@supports not selector(::-webkit-scrollbar) {
  .project-scope__scroll { scrollbar-width: thin; scrollbar-color: transparent transparent; }
  .project-scope__scroll--active { scrollbar-color: var(--color-border) transparent; }
}
/* The table starts on the copy column and shrinks to fit the viewport (keeping the page edge on the
   right), down to a readable minimum; only below that does the row scroll sideways. */
.project-scope__track { --project-scope-inset: max(var(--layout-content-edge), calc((100vw - var(--content-copy-width)) / 2)); width: max-content; padding-left: var(--project-scope-inset); padding-right: var(--layout-content-edge); }
.project-scope__scroll:focus-visible { outline: 1px solid var(--color-subdued); }
.project-scope__table { width: clamp(var(--project-table-min-width), 100vw - var(--project-scope-inset) - var(--layout-content-edge), var(--fleetline-project-table-width)); table-layout: fixed; border-collapse: collapse; text-align: left; }
.project-scope__table th, .project-scope__table td { vertical-align: top; padding: 0 var(--space-10) var(--space-l) 0; }
.project-scope__table th:last-child, .project-scope__table td:last-child { padding-right: 0; }
.project-scope__table th { font-weight: var(--font-weight-medium); }
.project-scope__table tbody th { font-size: var(--font-size-m); }
.project-tag { display: inline-flex; align-items: center; gap: var(--space-xs); margin-top: var(--space-s); margin-bottom: var(--space-xs); height: var(--space-8); padding: var(--space-xxs) var(--space-s); border-radius: var(--radius-pill); background: var(--fleetline-accent); color: var(--fleetline-accent-text); font-family: var(--font-mono-ui); font-size: var(--font-size-xs); font-weight: var(--font-weight-regular); text-decoration: none; transform: rotate(-3deg); }
.project-tag--subdued { background: var(--color-border); color: var(--color-subdued); transform: rotate(2deg); }
.project-tag__arrow { width: var(--icon-size-xs); height: var(--icon-size-xs); background: currentColor; mask: url("/images/case-studies/doordash/arrow-thin.svg") center / contain no-repeat; }
.project-tag:focus-visible { outline: 1px solid var(--color-text); outline-offset: var(--space-1); }
.project-anchor { scroll-margin-top: calc(var(--layout-header-clearance) + var(--space-m)); }

@media (max-width: 1023px) {
  .fleetline-case { padding-top: var(--layout-header-clearance); }
  .numbered-heading { display: flex; align-items: flex-start; gap: var(--space-m); }
  .numbered-heading__number { position: static; flex-shrink: 0; }
  .outcomes__panel { padding: var(--space-10) var(--space-m); }
  .paired { grid-template-columns: 1fr; }
  .ds-bento { padding: var(--space-xl); grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); grid-template-areas: "dashboard panel" "dashboard dropdown" "markers markers" "rows rows"; }
}
@media (max-width: 639px) {
  .fleetline-case { --fleetline-media-padding: var(--space-m); }
  .stage { padding: var(--space-m); }
  .case-numbered-list { gap: var(--space-xl); }
  .case-numbered-list--plain { gap: var(--space-s); }
  .case-numbered-list li > div { grid-template-columns: 1fr; gap: var(--space-xs); }
  .view-trio { grid-template-columns: 1fr; }
  .panel-compare { padding: var(--space-xl); }
  .ds-bento { padding: var(--space-m); grid-template-columns: 1fr; grid-template-areas: "dashboard" "panel" "dropdown" "markers" "rows"; }
  .ds-bento__tile--dashboard { aspect-ratio: 3 / 4; }
  .ds-bento__tile--markers { aspect-ratio: 4 / 3; }
  /* The strip is too thin at phone width for its label; crop the sides instead. */
  .ds-bento__tile--rows { aspect-ratio: 3 / 1; }
  .metric-actions li { grid-template-columns: 1fr; gap: var(--space-xs); }
  .metric-actions__arrow { transform: rotate(90deg); justify-self: start; }
}
</style>
