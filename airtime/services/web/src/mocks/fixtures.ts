/**
 * Mock data for VITE_MOCK=1 and the tests: one channel with productions in every state and every
 * needs_attention reason, adapted from the examples in airtime/contracts/examples. Times are
 * relative to when the module loads, so "2 hours ago" always reads right.
 */
import type {
  AutopilotSettings,
  Calibration,
  ClaudeAccounts,
  Diagnosis,
  FinalKit,
  GrowthBrief,
  Handoff,
  JobEvent,
  Learning,
  Opportunity,
  Overview,
  ProductionDetail,
  ProductionState,
  ReviewNotes,
  Revision,
  Scorecard,
  ScriptLine,
  SignalPack,
  SystemStatus,
  UploadAttempt,
  VideoDetail,
  VideoMetrics,
} from '../api/types'

const NOW = Date.now()
const H = 3_600_000
const iso = (ms: number) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z')
export const ago = (hours: number) => iso(NOW - hours * H)
export const ahead = (hours: number) => iso(NOW + hours * H)
export const DATA = '/home/owner/.local/share/airtime'

let counter = 0
/** A ULID-shaped id (Crockford base32, 26 characters). */
export function ulid(prefix: string) {
  const s = (++counter * 7919).toString(32).toUpperCase().replace(/I/g, 'X').replace(/L/g, 'Y').replace(/O/g, 'Z').replace(/U/g, 'W')
  return `${prefix}_01JF${s.padStart(22, '0')}`
}

// --- Rubric (airtime/config/rubric.yaml) -------------------------------------------------------

export const RUBRIC = [
  { id: 'hook', weight: 15, what: 'The first 1–2 seconds stop the scroll: a clear question, surprise or stake, said and shown at once' },
  { id: 'retention', weight: 15, what: 'Every beat earns the next; no slack; a payoff that lands; loops cleanly into a rewatch' },
  { id: 'visuals', weight: 15, what: 'Every shot shows what the line says; motion never stops; real footage is used as evidence and given time' },
  { id: 'demand', weight: 15, what: 'Real, current search and browse demand in the target markets for this topic and angle' },
  { id: 'packaging', weight: 10, what: 'Title, thumbnail frame and first frame promise the same thing, honestly, and make people want it' },
  { id: 'seo', weight: 10, what: 'Title, description, tags, hashtags and captions use the words viewers actually search, per market and language' },
  { id: 'accuracy', weight: 10, what: 'Every claim is true and sourced; numbers, names and dates are right' },
  { id: 'technical', weight: 5, what: 'Engine QA: loudness, sync, transcription errors, frozen or black frames, decode errors, lint', deterministic: true },
  { id: 'policy', weight: 5, what: 'Safe for advertisers and YouTube policy: licences credited, no misleading claims, not made for kids, honest altered-content flag' },
]
const GATES: Record<string, number> = { technical: 60, accuracy: 70, policy: 70 }
const DIMS = RUBRIC.map((d) => d.id)

// --- Topics ------------------------------------------------------------------------------------

interface Topic {
  slug: string
  topic: string
  angle: string
  markets: [string, number][]
  lines: [string, string][]
  title: string
  tags: string[]
  media: [string, string, string, string][] // file, title, licence, author
  sources: [string, string][]
}

const T: Record<string, Topic> = {
  voyager: {
    slug: 'voyager-light-day',
    topic: 'Voyager 1 is now one light-day from Earth',
    angle: 'A message you send today arrives tomorrow',
    markets: [['US', 0.4], ['IN', 0.25], ['GB', 0.15], ['DE', 0.1], ['JP', 0.1]],
    title: 'Voyager 1 Is Now One Light-Day Away',
    tags: ['voyager 1', 'light day', 'nasa', 'interstellar space'],
    lines: [
      ['hook', 'If you said hello to Voyager 1 right now, it would hear you tomorrow.'],
      ['setup', 'In 1977 NASA launched it toward Jupiter and Saturn.'],
      ['setup', 'It never stopped. Forty-nine years later it is still talking to us.'],
      ['scale', 'Its radio signal crosses 25.9 billion kilometres at the speed of light.'],
      ['scale', 'That trip now takes a full day. Twenty-four hours each way.'],
      ['evidence', 'This is Earth from Voyager in 1990. That dot is us.'],
      ['payoff', 'Say hello today. Voyager hears it tomorrow.'],
    ],
    media: [['media/pale_blue_dot.jpg', 'Pale Blue Dot', 'Public domain (NASA)', 'NASA/JPL-Caltech']],
    sources: [['Voyager 1 is 25.9 billion km away', 'https://science.nasa.gov/mission/voyager/']],
  },
  windows: {
    slug: 'round-windows',
    topic: 'Why airplane windows are round',
    angle: 'Two jetliners broke apart before anyone rounded the corners',
    markets: [['US', 0.45], ['GB', 0.25], ['IN', 0.3]],
    title: 'Why Airplane Windows Are Never Square',
    tags: ['airplane windows', 'de havilland comet', 'metal fatigue', 'aviation'],
    lines: [
      ['hook', 'Every airplane window has rounded corners. That is not a style choice.'],
      ['setup', 'In 1954 two Comet jetliners broke apart in the sky within four months.'],
      ['mechanism', 'A square corner concentrates stress, and every flight pressurises the cabin again.'],
      ['evidence', 'Investigators rebuilt the Comet in a water tank and flexed it until it cracked.'],
      ['mechanism', 'A curve spreads the load around the opening instead of into one point.'],
      ['payoff', 'So the round window is a lesson written in metal fatigue.'],
    ],
    media: [['media/comet_tank.jpg', 'Comet fuselage in the Farnborough water tank', 'Public domain (UK Crown copyright expired)', 'Royal Aircraft Establishment']],
    sources: [['Two Comet 1 losses in 1954 were traced to fatigue cracks', 'https://en.wikipedia.org/wiki/De_Havilland_Comet']],
  },
  headphones: {
    slug: 'noise-cancelling',
    topic: 'How noise-cancelling headphones erase sound',
    angle: 'They make silence by adding more sound',
    markets: [['US', 0.4], ['IN', 0.3], ['GB', 0.15], ['DE', 0.15]],
    title: 'Your Headphones Erase Sound With More Sound',
    tags: ['noise cancelling', 'anc', 'headphones', 'sound waves'],
    lines: [
      ['hook', 'Your headphones erase sound by making more of it.'],
      ['setup', 'Sound is a wave of pressure, high and low, hundreds of times a second.'],
      ['mechanism', 'A microphone hears the noise a moment before it reaches your ear.'],
      ['mechanism', 'The chip plays the same wave, flipped upside down.'],
      ['evidence', 'Peak meets trough, and the two cancel out.'],
      ['payoff', 'Silence, built from two sounds.'],
    ],
    media: [],
    sources: [['Active noise control works by destructive interference', 'https://en.wikipedia.org/wiki/Active_noise_control']],
  },
  bridge: {
    slug: 'millennium-bridge',
    topic: 'Why the Millennium Bridge wobbled on opening day',
    angle: 'A crowd that walked in step without meaning to',
    markets: [['GB', 0.35], ['US', 0.35], ['IN', 0.2], ['CA', 0.1]],
    title: 'The Bridge That Closed Two Days After It Opened',
    tags: ['millennium bridge', 'wobbly bridge', 'london', 'engineering', 'resonance'],
    lines: [
      ['hook', 'In June 2000 London opened a bridge, and two days later it closed.'],
      ['setup', 'Ninety thousand people crossed the Millennium Bridge on opening day.'],
      ['mechanism', 'Each step pushes a little sideways. Normally those pushes cancel out.'],
      ['mechanism', 'But the bridge swayed a centimetre, and people widened their stance to stay upright.'],
      ['mechanism', 'Now everyone was stepping in time with the bridge, pushing it further.'],
      ['evidence', 'This is the footage engineers studied: a crowd walking in step without meaning to.'],
      ['payoff', 'The fix was ninety-one dampers, like shock absorbers, hidden under the deck.'],
      ['loop', "Still there. Still quiet. Walk across and you won't feel a thing."],
    ],
    media: [
      ['media/opening_day.mp4', 'Millennium Bridge opening day crowd', 'CC BY 4.0', 'Arup / Wikimedia Commons'],
      ['media/bridge_dusk.jpg', 'Millennium Bridge at dusk', 'CC BY-SA 4.0', 'Colin / Wikimedia Commons'],
    ],
    sources: [
      ['About 90,000 people crossed on opening day', 'https://www.ice.org.uk/what-is-civil-engineering/infrastructure-projects/london-millennium-bridge'],
      ['The fix added 37 viscous and 54 tuned mass dampers', 'https://www.arup.com/projects/millennium-bridge/'],
    ],
  },
  titanic: {
    slug: 'titanic-rivets',
    topic: "Why the Titanic's rivets failed",
    angle: 'The smallest parts of the ship may have sunk it',
    markets: [['US', 0.4], ['GB', 0.25], ['IN', 0.2], ['DE', 0.15]],
    title: 'The Titanic Sank Because of Its Smallest Parts',
    tags: ['titanic', 'rivets', 'titanic sinking', 'shipbuilding', 'history'],
    lines: [
      ['hook', 'The Titanic may have sunk because of its smallest parts.'],
      ['setup', 'Three million rivets held its hull plates together.'],
      ['mechanism', 'Near the bow, builders used iron rivets instead of steel ones.'],
      ['evidence', 'Rivets recovered from the wreck are full of slag, glassy impurities that make iron brittle.'],
      ['mechanism', 'In freezing water, brittle heads snapped and the plates opened like seams.'],
      ['payoff', 'Six small openings, and the unsinkable ship flooded in under three hours.'],
    ],
    media: [['media/titanic_bow.jpg', 'Bow of the Titanic wreck', 'Public domain (NOAA)', 'NOAA / Institute for Exploration']],
    sources: [['Wreck rivets contain high slag content', 'https://www.nist.gov/news-events/news/2008/04/titanic-rivets']],
  },
  pisa: {
    slug: 'pisa-tower',
    topic: "Why the Leaning Tower of Pisa hasn't fallen",
    angle: 'A century-long pause saved it',
    markets: [['US', 0.4], ['IN', 0.3], ['GB', 0.3]],
    title: 'The Leaning Tower of Pisa Should Have Fallen',
    tags: ['leaning tower of pisa', 'pisa', 'engineering', 'italy'],
    lines: [
      ['hook', 'The Leaning Tower of Pisa should have fallen down centuries ago.'],
      ['setup', 'It began to tilt in 1178, before the third floor was built.'],
      ['mechanism', 'Soft clay under the south side let it sink.'],
      ['mechanism', 'Builders paused for almost a century, and the clay had time to harden.'],
      ['evidence', 'In 2001 engineers pulled soil from under the north side, and the tower straightened by 45 centimetres.'],
      ['payoff', 'It leans. And it will lean for another two hundred years.'],
    ],
    media: [['media/pisa.jpg', 'Leaning Tower of Pisa', 'CC BY 4.0', 'Saffron Blaze / Wikimedia Commons']],
    sources: [['The 1990–2001 stabilisation reduced the lean by about 45 cm', 'https://en.wikipedia.org/wiki/Leaning_Tower_of_Pisa']],
  },
  gps: {
    slug: 'gps-relativity',
    topic: "How GPS needs Einstein's relativity",
    angle: 'Your map would drift ten kilometres a day without it',
    markets: [['US', 0.35], ['IN', 0.35], ['GB', 0.15], ['DE', 0.15]],
    title: 'Without Einstein, GPS Would Be Wrong by 10 km a Day',
    tags: ['gps', 'relativity', 'einstein', 'atomic clocks'],
    lines: [
      ['hook', "Without Einstein, your phone's map would be wrong by ten kilometres a day."],
      ['setup', 'GPS satellites carry atomic clocks and broadcast the time.'],
      ['mechanism', 'Moving fast slows their clocks by seven microseconds a day.'],
      ['mechanism', 'Weaker gravity up there speeds them up by forty-five.'],
      ['payoff', 'So engineers set them to tick slower before launch, by thirty-eight microseconds a day.'],
    ],
    media: [],
    sources: [['Net relativistic offset of about 38 µs per day', 'https://www.gps.gov/']],
  },
  ships: {
    slug: 'ship-stability',
    topic: "Why ships don't tip over",
    angle: 'The further a ship leans, the harder the water pushes it back',
    markets: [['US', 0.35], ['IN', 0.3], ['GB', 0.2], ['PH', 0.15]],
    title: "Why a Ship Can't Be Tipped Over by a Wave",
    tags: ['ship stability', 'metacentre', 'buoyancy', 'engineering'],
    lines: [
      ['hook', "A ship weighing a hundred thousand tonnes can't be tipped over by a wave. Here's why."],
      ['setup', 'Everything that floats is pushed up by the water from one point: the centre of buoyancy.'],
      ['mechanism', 'Tilt the hull and that point slides toward the low side.'],
      ['mechanism', "The ship's weight and the water's push now twist it back upright."],
      ['payoff', 'Wide hull, low weight: the further it leans, the harder it rights itself.'],
    ],
    media: [['media/container_ship.jpg', 'Container ship at sea', 'Pexels licence', 'Pexels']],
    sources: [['Metacentric height determines initial stability', 'https://en.wikipedia.org/wiki/Metacentric_height']],
  },
  molasses: {
    slug: 'molasses-flood',
    topic: 'The Great Molasses Flood of 1919',
    angle: 'A sweet wave that moved at 56 km/h',
    markets: [['US', 0.6], ['GB', 0.2], ['CA', 0.2]],
    title: 'The Day a Wave of Molasses Hit Boston',
    tags: ['great molasses flood', 'boston', 'history', '1919'],
    lines: [
      ['hook', 'In 1919 a wave of molasses killed 21 people in Boston.'],
      ['setup', 'A tank holding 8.7 million litres burst on a warm January day.'],
      ['mechanism', 'A wave two storeys high moved at 56 kilometres an hour.'],
      ['mechanism', 'As the evening cooled, the syrup thickened and trapped rescuers.'],
      ['payoff', 'People said the harbour smelled sweet for decades.'],
    ],
    media: [['media/molasses_1919.jpg', 'Aftermath of the Great Molasses Flood', 'Public domain', 'Boston Post, 1919']],
    sources: [['21 people died; the tank held about 8.7 million litres', 'https://en.wikipedia.org/wiki/Great_Molasses_Flood']],
  },
  apollo: {
    slug: 'apollo-13-filter',
    topic: "Apollo 13's square-peg CO₂ fix",
    angle: 'Duct tape, a manual cover and a voice on the radio',
    markets: [['US', 0.5], ['IN', 0.25], ['GB', 0.25]],
    title: "Apollo 13 Was Saved by a Square Peg",
    tags: ['apollo 13', 'nasa', 'co2 scrubber', 'space history'],
    lines: [
      ['hook', "Apollo 13's crew was saved by a square peg in a round hole."],
      ['setup', "The command module's air filters were square. The lunar module's were round."],
      ['mechanism', 'Carbon dioxide was rising toward a lethal level.'],
      ['evidence', 'Engineers on the ground built an adapter from what the crew had on board: tape, plastic bags and a manual cover.'],
      ['payoff', 'The crew built it from instructions read over the radio. It worked.'],
    ],
    media: [['media/as13_mailbox.jpg', 'The "mailbox" CO₂ adapter aboard Apollo 13', 'Public domain (NASA)', 'NASA']],
    sources: [['The crew built the LiOH adapter from flight materials', 'https://www.nasa.gov/history/apollo-13/']],
  },
  concorde: {
    slug: 'concorde',
    topic: 'Why Concorde stopped flying',
    angle: 'The right answer to a question nobody kept asking',
    markets: [['US', 0.35], ['GB', 0.35], ['IN', 0.15], ['CA', 0.15]],
    title: 'Why We Stopped Flying at Twice the Speed of Sound',
    tags: ['concorde', 'supersonic', 'aviation history', 'sonic boom'],
    lines: [
      ['hook', 'You could once fly from London to New York in three and a half hours.'],
      ['setup', 'Concorde cruised at twice the speed of sound, eighteen kilometres up.'],
      ['mechanism', 'Its sonic boom meant it could only fly fast over the ocean.'],
      ['mechanism', 'A full flight burned twenty-five thousand litres of fuel an hour for a hundred passengers.'],
      ['evidence', 'After the 2000 crash and September 2001, the seats stopped filling.'],
      ['payoff', 'It was the right answer to a question nobody kept asking: how fast?'],
    ],
    media: [['media/concorde_takeoff.mp4', 'Concorde take-off', 'CC BY 4.0', 'Wikimedia Commons']],
    sources: [['Concorde retired in 2003', 'https://en.wikipedia.org/wiki/Concorde']],
  },
  hoover: {
    slug: 'hoover-dam-blocks',
    topic: 'How the Hoover Dam was poured in blocks',
    angle: 'Poured in one piece, it would still be cooling today',
    markets: [['US', 0.45], ['IN', 0.25], ['GB', 0.15], ['AU', 0.15]],
    title: 'The Hoover Dam Would Still Be Cooling Today',
    tags: ['hoover dam', 'concrete', 'engineering', 'megaprojects'],
    lines: [
      ['hook', 'If the Hoover Dam had been poured in one piece, it would still be cooling today.'],
      ['setup', 'Concrete heats up as it sets.'],
      ['mechanism', 'A block that big would have taken 125 years to cool, and cracked as it shrank.'],
      ['mechanism', 'So they poured it in 215 separate blocks, columns side by side.'],
      ['evidence', 'Pipes ran through every block, carrying ice-cold river water.'],
      ['payoff', 'Then they filled the gaps with grout, and the dam became one.'],
    ],
    media: [['media/hoover_1934.jpg', 'Hoover Dam under construction, 1934', 'Public domain (USBR)', 'US Bureau of Reclamation']],
    sources: [['Cooling would have taken about 125 years', 'https://www.usbr.gov/lc/hooverdam/history/essays/concrete.html']],
  },
  panama: {
    slug: 'panama-locks',
    topic: 'How the Panama Canal lifts ships over a mountain',
    angle: 'Water does all the lifting, and gravity pays for it',
    markets: [['US', 0.4], ['IN', 0.2], ['MX', 0.2], ['GB', 0.2]],
    title: 'How Ships Climb 26 Metres Across Panama',
    tags: ['panama canal', 'locks', 'engineering', 'shipping'],
    lines: [
      ['hook', 'Ships cross Panama by climbing a mountain of water.'],
      ['setup', 'The canal rises 26 metres to an artificial lake in the middle.'],
      ['mechanism', 'Each lock is a box of water with gates at both ends.'],
      ['mechanism', 'Fill it from the lake above and the ship floats up. No pumps.'],
      ['payoff', 'Gravity lifts the ship, and rain refills the lake.'],
    ],
    media: [['media/miraflores.jpg', 'Miraflores Locks', 'CC BY 2.0', 'Wikimedia Commons']],
    sources: [['Gatun Lake is 26 m above sea level', 'https://pancanal.com/']],
  },
  venice: {
    slug: 'venice-floods',
    topic: 'Why Venice floods every November',
    angle: 'Wind, tide and a sinking city line up',
    markets: [['US', 0.35], ['GB', 0.3], ['DE', 0.2], ['IN', 0.15]],
    title: 'Why Venice Floods Every November',
    tags: ['venice', 'acqua alta', 'mose', 'flooding'],
    lines: [
      ['hook', 'Every November the sea walks into Venice.'],
      ['setup', 'Acqua alta comes when a high tide meets the scirocco wind.'],
      ['mechanism', 'The wind piles water into the narrow Adriatic like a bathtub sloshing.'],
      ['payoff', 'Now 78 gates rise from the seabed to hold it back.'],
    ],
    media: [],
    sources: [['MOSE has 78 mobile gates', 'https://www.mosevenezia.eu/']],
  },
  zipper: {
    slug: 'zipper',
    topic: 'How a zipper works',
    angle: 'The slider is a wedge that does all the thinking',
    markets: [['US', 0.5], ['IN', 0.5]],
    title: 'How a Zipper Actually Works',
    tags: ['zipper', 'how it works'],
    lines: [],
    media: [],
    sources: [],
  },
}

// --- Builders ----------------------------------------------------------------------------------

function makeLines(pairs: [string, string][]): ScriptLine[] {
  let t = 0
  return pairs.map(([beat, text], i) => {
    const words = text.split(/\s+/).length
    const start = Math.round(t * 10) / 10
    const end = Math.round((t + Math.max(1.8, words / 2.6)) * 10) / 10
    t = end + 0.3
    return { id: `l${i + 1}`, beat, text, start_s: start, end_s: end }
  })
}

function makeBeats(lines: ScriptLine[]) {
  const beats: Handoff['beats'] = []
  for (const l of lines) {
    const last = beats[beats.length - 1]
    if (last && last.id === l.beat) last.end_s = l.end_s
    else beats.push({ id: l.beat ?? 'beat', start_s: l.start_s, end_s: l.end_s, summary: null })
  }
  const summaries: Record<string, string> = {
    hook: 'The stake, said and shown at once',
    setup: 'The world and the people in it',
    scale: 'The distance made visible',
    mechanism: 'How it works, built in 3D',
    evidence: 'Real footage, held',
    payoff: 'The answer lands',
    loop: 'Back to the first shot',
  }
  return beats.map((b) => ({ ...b, summary: summaries[b.id] ?? null }))
}

function art(job: string, rev: number, file: string) {
  return `${DATA}/artifacts/${job}/rev-${rev}/${file}`
}

function makeHandoff(t: Topic, job: string, rev: number, opts: { qaPassed?: boolean; lint?: number } = {}): Handoff {
  const lines = makeLines(t.lines)
  const duration = Math.round(((lines[lines.length - 1]?.end_s ?? 40) + 1.2) * 10) / 10
  const keyframes = lines.map((l) => ({ t: Math.round((l.start_s + 0.5) * 10) / 10, path: art(job, rev, `keyframes/${String(l.start_s.toFixed(1)).padStart(6, '0')}.jpg`) }))
  const lint = opts.lint ?? (rev === 0 ? 2 : 0)
  return {
    schema_version: '1',
    job_id: job,
    revision: rev,
    slug: t.slug,
    status: 'completed',
    video: { path: art(job, rev, 'video.mp4'), phone_path: art(job, rev, 'video_phone.mp4'), duration_s: duration, width: 1080, height: 1920, fps: 30, size_mb: Math.round(duration * 8.1) / 10 },
    script: { title: t.title, text: t.lines.map((l) => l[1]).join(' '), lines, words_path: art(job, rev, 'words.json') },
    beats: makeBeats(lines),
    components: [
      { name: 'WorldStage', kind: 'engine', source: 'engine/anim/js/world3d.js', used_in: ['hook', 'mechanism'] },
      { name: 'Captions', kind: 'overlay', source: 'engine/anim/js/text.js', used_in: ['all'] },
      { name: 'DataCallout', kind: 'overlay', source: 'engine/anim/js/overlays.js', used_in: ['mechanism'] },
      { name: `${t.slug.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join('')}Model`, kind: 'three', source: `videos/${t.slug}/components.js`, used_in: ['hook', 'mechanism', 'payoff'] },
      { name: 'ForceArrows', kind: 'custom', source: `videos/${t.slug}/components.js`, used_in: ['mechanism'] },
      { name: 'WhipPan', kind: 'transition', source: 'engine/anim/js/gl.js', used_in: ['setup', 'evidence'] },
      ...t.media.map((m) => ({ name: m[1], kind: 'media' as const, source: m[0], used_in: ['evidence'] })),
    ],
    style: { name: `${t.slug}-dusk`, palette: { subject: '#E8EEF7', accent: '#FFB547', data: '#5CC8FF', alert: '#FF5A4F', good: '#58D68D', ink: '#0B1020' }, fonts: ['Inter', 'JetBrains Mono'], path: `videos/${t.slug}/style.json` },
    media: t.media.map(([file, title, licence, author]) => ({ file, title, licence, author, source_url: 'https://commons.wikimedia.org/' })),
    music: { track: 'Lightless Dawn', credit: '"Lightless Dawn" Kevin MacLeod (incompetech.com), CC BY 4.0' },
    sources: t.sources.map(([claim, url]) => ({ claim, url })),
    qa: {
      passed: opts.qaPassed ?? true,
      validation_path: art(job, rev, 'validation.json'),
      summary: { loudness_lufs: -14.1, true_peak_dbtp: -1.6, sync_ms: rev === 0 ? 38 : 18, wer_percent: 1.2, freeze_segments: 0, black_segments: 0, decode_errors: 0, lint_warnings: lint },
      issues: lint ? ['lint: scene 4 camera pause of 0.4 s', 'lint: evidence shot held 1.2 s with voice over it'].slice(0, lint) : [],
    },
    frames: { contact_sheet: art(job, rev, 'contact_sheet.jpg'), keyframes },
    captions: { srt: art(job, rev, 'subtitles.srt'), language: 'en' },
    publish_kit: {
      title_options: [t.title, t.topic],
      description: `${t.topic}. ${t.angle}.`,
      tags: t.tags,
      hashtags: ['#shorts', '#engineering', '#science'],
      category: 'Science & Technology',
      language: 'en',
      made_for_kids: false,
      altered_content: false,
      thumbnail_candidates: keyframes.slice(0, 3).map((k, i) => ({ path: art(job, rev, `thumbs/t0${i + 1}.jpg`), t: k.t, why: ['The stake in one frame', 'The mechanism mid-motion', 'The real footage'][i] })),
      chapters: [],
      credits_text: `Music: "Lightless Dawn" Kevin MacLeod (incompetech.com), CC BY 4.0.${t.media.length ? ` Media: ${t.media.map((m) => `${m[1]} (${m[3]}, ${m[2]})`).join('; ')}.` : ''}`,
      pinned_comment: 'What should we explain next?',
    },
    decisions: [
      { question: 'Which evidence shot?', choice: t.media[0]?.[1] ?? 'A 3D reconstruction (no licensed footage found)', alternatives: ['a diagram only'] },
      { question: 'Music?', choice: 'Lightless Dawn (Incompetech, CC BY 4.0)', alternatives: ["the engine's own score"] },
    ],
    engine: { ref: 'engine', commit: 'b095026b5c8533755243edcff1d98729085c7666', source: 'working_tree', overlay_files: 12, build_seconds: 1080 + rev * 140 },
    notes: null,
  }
}

const EVIDENCE: Record<string, string> = {
  hook: 'The stake is said in the first line and shown in the first frame',
  retention: 'Beats escalate; the payoff lands on a held shot',
  visuals: 'Every line has a matching shot; the camera never stops',
  demand: 'Search interest rising in the main markets this week',
  packaging: 'Title, thumbnail and first frame promise the same thing',
  seo: 'Primary keywords in the title and first line',
  accuracy: 'Every number matches its source',
  technical: 'Engine QA: loudness, sync and transcription within limits',
  policy: 'Credits present; not made for kids; honest altered-content flag',
}

/** A scorecard from per-dimension scores; a failed hard gate caps the total at 89. */
function makeScorecard(scores: Record<string, number>, predicted: [number, number], issues: Record<string, string[]> = {}): Scorecard {
  const raw = Math.round((RUBRIC.reduce((s, d) => s + d.weight * (scores[d.id] ?? 0), 0) / 100) * 10) / 10
  const failed = Object.entries(GATES)
    .filter(([id, min]) => (scores[id] ?? 100) < min)
    .map(([id]) => id)
  return {
    total: failed.length ? Math.min(raw, 89) : raw,
    raw_total: raw,
    gates_passed: failed.length === 0,
    failed_gates: failed,
    dimensions: RUBRIC.map((d) => ({ id: d.id, weight: d.weight, score: scores[d.id], evidence: EVIDENCE[d.id], issues: issues[d.id] ?? [] })),
    predicted: { avg_view_pct: predicted[0], viewed_vs_swiped_pct: predicted[1] },
    threshold: 90,
  }
}

/** Scores that land near a total: each dimension jittered around it. */
function scoresNear(total: number, overrides: Record<string, number> = {}): Record<string, number> {
  const jitter = [-6, 3, 4, 1, -2, -4, 5, 6, 7]
  return Object.fromEntries(DIMS.map((id, i) => [id, overrides[id] ?? Math.max(40, Math.min(100, Math.round(total + jitter[i])))]))
}

function makeNotes(round: number, score: number, lines: ScriptLine[]): ReviewNotes {
  const hookLine = lines[0]
  const evidence = lines.find((l) => l.beat === 'evidence') ?? lines[lines.length - 2] ?? hookLine
  return {
    round,
    score,
    threshold: 90,
    summary:
      round === 1
        ? 'Strong world and evidence; the hook spends two seconds on a title card before the stake, and the evidence shot is rushed.'
        : 'Much better opening. The payoff still arrives under the voice; give the real footage a silent beat.',
    notes: [
      round === 1
        ? { priority: 1, dimension: 'hook', at_s: 0, beat: hookLine?.beat ?? 'hook', issue: 'A title card holds for 2 s before anything moves', change: 'Open on motion while the first line plays', expected_gain: 4 }
        : { priority: 1, dimension: 'retention', at_s: evidence?.start_s ?? 20, beat: evidence?.beat ?? 'evidence', issue: 'The real footage is on screen for 1.2 s under the voice', change: 'Hold it for 3 s with the voice silent', expected_gain: 2 },
      { priority: 2, dimension: 'seo', at_s: null, beat: null, issue: 'The main search phrase is missing from the first spoken line', change: 'Say the topic name in the first five words', expected_gain: 1 },
      { priority: 3, dimension: 'technical', at_s: 31.5, beat: 'mechanism', issue: 'The camera pauses for 0.4 s in scene 4', change: 'Keep the dolly moving through the cut', expected_gain: 1 },
    ],
    keep: ['the 3D world', 'the music'],
    engine_feedback_md:
      round === 1
        ? '- 0:00, the opening: drop the title card; open on motion as the first line plays.\n- Say the topic name in the first five words.\n- 0:31, scene 4: keep the camera moving through the cut.'
        : `- ${Math.floor((evidence?.start_s ?? 20) / 60)}:${String(Math.round(evidence?.start_s ?? 20) % 60).padStart(2, '0')}, the real footage: hold it for 3 seconds with the voice silent.\n- Say the topic name in the first five words.`,
  }
}

function makeBrief(t: Topic, created: string, opportunityId: string | null): GrowthBrief {
  return {
    schema_version: '1',
    brief_id: ulid('brf'),
    opportunity_id: opportunityId,
    created_at: created,
    format: 'short',
    duration_s: { target: 45, max: 58 },
    topic: t.topic,
    angle: t.angle,
    why_now: 'Search interest is rising in the main markets this week, and the top competing Shorts are over a month old.',
    audience: 'Curious 16–35 year olds who know the name but not the mechanism',
    markets: t.markets.map(([code, weight]) => ({ code, weight })),
    language: 'en',
    tone: ['curious', 'awe'],
    hook_options: [t.lines[0]?.[1] ?? t.topic, `${t.title}.`],
    title_options: [t.title, t.topic],
    keywords: { primary: t.tags.slice(0, 2), secondary: t.tags.slice(2) },
    must_include: t.sources.map((s) => s[0]),
    avoid: ['unsourced numbers', 'human figures built from shapes'],
    visual_direction: 'A 3D world built in code with three.js, the camera always moving; real photographs and film only as evidence, each given a held moment.',
    give_time_to: ['the mechanism, built step by step', 'the real footage, with the voice silent'],
    music_mood: 'curious, building, resolving',
    competitors: [
      { title: `${t.topic} (explained)`, url: 'https://www.youtube.com/shorts/AAAAAAAAAAA', views: 1_200_000, age_days: 40, duration_s: 52, takeaway: 'Strong hook, but no sense of the mechanism' },
      { title: `${t.title}?`, url: 'https://www.youtube.com/shorts/BBBBBBBBBBB', views: 310_000, age_days: 95, duration_s: 38, takeaway: 'Talking head; no footage' },
    ],
    learnings: LEARNINGS.filter((l) => l.status === 'active')
      .slice(0, 3)
      .map((l) => ({ id: l.learning_id, statement: l.statement, weight: l.current_weight })),
    rubric: { threshold: 90, dimensions: RUBRIC },
    engine_request_md: [
      `Make a 45-second short about ${t.topic.charAt(0).toLowerCase()}${t.topic.slice(1)}.`,
      '',
      `Angle: ${t.angle}.`,
      'Audience: curious 16–35 year olds.',
      'Platform: YouTube Shorts',
      'Tone: curious, awe',
      '',
      'Visuals: animation built in code with three.js; real footage only as evidence.',
      'Give time to: the mechanism; the real footage, held with the voice silent.',
      'Music: curious, building, resolving',
      '',
      `Must include: ${t.sources.map((s) => s[0]).join('; ') || '—'}`,
      'Avoid: unsourced numbers',
    ].join('\n'),
  }
}

function makeKit(t: Topic, h: Handoff, opts: { scheduleAt?: string | null; localized?: boolean } = {}): FinalKit {
  const langs: [string, string, string][] = [
    ['hi', `${t.title} (हिंदी)`, `${t.topic} — हिंदी में समझिए।`],
    ['es', `${t.title} (español)`, `${t.topic}, explicado en 45 segundos.`],
    ['de', `${t.title} (Deutsch)`, `${t.topic}, in 45 Sekunden erklärt.`],
    ['pt', `${t.title} (português)`, `${t.topic}, explicado em 45 segundos.`],
  ]
  const localized = opts.localized ?? true
  return {
    video_path: h.video.path,
    title: t.title,
    title_alternates: [t.topic, `${t.title} #shorts`],
    description: `${t.topic}. ${t.angle}.\n\n${t.lines.map((l) => l[1]).slice(1, 3).join(' ')}\n\nSources:\n${t.sources.map(([c, u]) => `- ${c}: ${u}`).join('\n')}\n\n${h.publish_kit.credits_text}\n\n#shorts #science #engineering`,
    tags: [...t.tags, 'explained', 'shorts'],
    hashtags: ['#shorts', '#science', '#engineering'],
    category: 'Science & Technology',
    language: 'en',
    made_for_kids: false,
    altered_content: false,
    visibility: 'public',
    schedule_at: opts.scheduleAt ?? null,
    schedule: { market: t.markets[0][0], why: `${t.markets[0][0]} is the main market (${Math.round(t.markets[0][1] * 100)} %); 19:00 local is its prime time`, at: opts.scheduleAt ?? null },
    thumbnail_path: h.publish_kit.thumbnail_candidates?.[0]?.path ?? null,
    thumbnail: h.publish_kit.thumbnail_candidates?.[0] ? { path: h.publish_kit.thumbnail_candidates[0].path, why: h.publish_kit.thumbnail_candidates[0].why ?? null } : null,
    captions: [
      { language: 'en', path: h.captions?.srt ?? art(h.job_id, h.revision, 'subtitles.srt') },
      ...(localized ? langs.map(([l]) => ({ language: l, path: `${DATA}/publish/${h.slug}/captions.${l}.srt` })) : []),
    ],
    localizations: localized ? langs.map(([language, title, description]) => ({ language, title, description })) : [],
    pinned_comment: 'What should we explain next?',
    credits_text: h.publish_kit.credits_text,
    warnings: localized ? [] : ['Translations in progress: 0 of 4 languages done'],
    updated_at: ago(1),
  }
}

function steps(task: string, names: [string, boolean, string | null][], startH: number): UploadAttempt['steps'] {
  return names.map(([name, ok, detail], i) => ({
    name,
    ok,
    detail,
    at: ago(startH - i * 0.01),
    screenshot: `${DATA}/youtube/screens/${task}/${String(i + 1).padStart(2, '0')}.png`,
  }))
}

const OK_STEPS: [string, boolean, string | null][] = [
  ['open_upload_dialog', true, null],
  ['upload_file', true, 'video.mp4 · 38.4 MB'],
  ['details', true, null],
  ['tags_category_language', true, null],
  ['altered_content', true, 'No'],
  ['visibility', true, null],
  ['localizations', true, '4 languages'],
  ['captions', true, '5 tracks'],
]

// --- Learnings, opportunities, signals ---------------------------------------------------------

function learning(
  statement: string,
  scope: string,
  applies: string[],
  confidence: number,
  ageDays: number,
  lastConfirmedDays: number,
  confirmations: number,
  effect: string,
  retired?: string,
): Learning {
  const weight = Math.round(confidence * 0.5 ** (lastConfirmedDays / 21) * 100) / 100
  return {
    learning_id: ulid('lrn'),
    scope,
    statement,
    evidence: [`Diagnosis of ${confirmations + 1} videos`, 'prd_01JF0000000000000000000E8V'],
    effect,
    confidence,
    applies_to: applies,
    status: retired ? 'retired' : 'active',
    current_weight: retired ? 0 : weight,
    expires_in_days: retired ? null : Math.max(0, 60 - lastConfirmedDays),
    confirmations,
    created_at: ago(ageDays * 24),
    last_confirmed_at: confirmations ? ago(lastConfirmedDays * 24) : null,
    retired_at: retired ? ago(2 * 24) : null,
    retire_reason: retired ?? null,
  }
}

export const LEARNINGS: Learning[] = [
  learning('A static title card in the first second loses about 12 % of viewers; open on motion', 'hook', ['short'], 0.9, 40, 2, 4, '+9 pts viewed vs swiped'),
  learning('Space and scale videos hold viewers when the first 2 s show motion toward the viewer', 'hook', ['short', 'space'], 0.8, 30, 3, 3, '+6 pts average viewed'),
  learning('A held moment of real footage (3 s, voice silent) at the evidence beat lifts retention through the payoff', 'retention', ['short'], 0.75, 26, 6, 2, '+4 pts retention after 0:30'),
  learning('Titles that state the surprising fact beat question titles in the Shorts feed', 'packaging', ['short'], 0.7, 35, 9, 2, '+11 % views in the first 72 h'),
  learning('India views peak when a video publishes at 20:00 IST rather than US prime time', 'timing', ['IN'], 0.6, 50, 14, 1, '+18 % IN views in 24 h'),
  learning('Engineering failure stories outperform pure science explainers by 1.6× in GB and US', 'topic', ['GB', 'US'], 0.65, 58, 55, 1, '1.6× views'),
  learning('Hindi titles and descriptions double IN search traffic for science topics', 'seo', ['IN', 'hi'], 0.55, 60, 57, 1, '2× IN search views'),
  learning('A sound-design hit on every cut keeps viewed vs swiped above 70 %', 'retention', ['short'], 0.5, 44, 30, 1, '+3 pts viewed vs swiped'),
  learning('Videos over 50 s lose the loop rewatch', 'retention', ['short'], 0.5, 90, 70, 1, '−8 pts average viewed', 'Contradicted by the Hoover Dam video (58 s, 81 % viewed)'),
  learning('German localization adds meaningful views in DE', 'seo', ['DE'], 0.4, 80, 62, 0, '+5 % DE views', 'Not confirmed in 60 days'),
]

function opportunity(t: Topic, priority: number, status: string, scores: number[], why: string, risks: string[], expires: number | null, production_id: string | null = null): Opportunity {
  const [demand, timeliness, competition_gap, channel_fit, revenue_potential, explainability] = scores
  return {
    opportunity_id: ulid('opp'),
    topic: t.topic,
    angle: t.angle,
    format: 'short',
    markets: t.markets.map(([code, weight]) => ({ code, weight, evidence: [`autocomplete: "${t.tags[0]}" rising in ${code}`] })),
    scores: { demand, timeliness, competition_gap, channel_fit, revenue_potential, explainability },
    priority,
    evidence: [
      { source: 'google_trends', title: `${t.tags[0]} — trending`, url: 'https://trends.google.com/trending?geo=US', metric: { name: 'approx_traffic', value: 200_000 } },
      { source: 'youtube_search', title: `Top Shorts for "${t.tags[0]}"`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(t.tags[0])}`, metric: { name: 'median_views', value: 84_000 } },
      { source: 'wikimedia', title: `${t.topic} — page views`, url: 'https://en.wikipedia.org/', metric: { name: 'views_7d', value: 41_000 } },
    ],
    why,
    risks,
    expires_in_days: expires,
    status,
    production_id,
    created_at: ago(20),
    expires_at: expires != null ? ahead(expires * 24) : null,
  }
}

const EXTRA: Record<string, Topic> = {
  leonids: { ...T.voyager, slug: 'leonids', topic: 'Why the Leonids come back every November', angle: 'Earth drives through the same comet dust each year', markets: [['US', 0.35], ['IN', 0.25], ['GB', 0.2], ['JP', 0.2]], tags: ['leonids', 'meteor shower', 'leonids 2026'] },
  webb: { ...T.voyager, slug: 'webb-cold', topic: 'How the James Webb telescope stays at −233 °C', angle: 'A sunshield the size of a tennis court', markets: [['US', 0.5], ['IN', 0.3], ['GB', 0.2]], tags: ['james webb', 'jwst', 'sunshield'] },
  chandrayaan: { ...T.voyager, slug: 'lunar-south-pole', topic: "Why India's Moon landers aim for the south pole", angle: 'Ice in craters that have not seen sunlight for billions of years', markets: [['IN', 0.6], ['US', 0.2], ['GB', 0.2]], tags: ['chandrayaan', 'lunar south pole', 'isro'] },
  dishwasher: { ...T.voyager, slug: 'dishwasher', topic: 'How a dishwasher cleans without scrubbing', angle: 'Chemistry does what your hands used to', markets: [['US', 0.5], ['DE', 0.25], ['GB', 0.25]], tags: ['dishwasher', 'how it works'] },
  baltimore: { ...T.voyager, slug: 'baltimore', topic: 'Why the Key Bridge collapsed', angle: 'One pier, no protection', markets: [['US', 1]], tags: ['key bridge', 'baltimore'] },
  starship: { ...T.voyager, slug: 'starship', topic: 'Starship flight 12, explained', angle: 'What the catch tower actually does', markets: [['US', 0.6], ['IN', 0.4]], tags: ['starship', 'spacex'] },
}

// --- Productions -------------------------------------------------------------------------------

interface Spec {
  key: keyof typeof T
  state: ProductionState
  reason?: string | null
  hoursAgo: number
  totals?: number[]
  scored?: number
  overrides?: Record<number, Record<string, number>>
  chosen?: number | null
  inProgress?: boolean
  stage?: string | null
  kit?: 'full' | 'partial' | null
  scheduleIn?: number | null
  upload?: 'running' | 'scheduled' | 'published' | 'failed3' | null
  videoId?: string | null
  error?: { code: string; message: string; details?: Record<string, unknown> } | null
  retryIn?: number
}

const SPECS: Spec[] = [
  { key: 'voyager', state: 'producing', hoursAgo: 0.6, totals: [], inProgress: true, stage: 'scenes' },
  { key: 'windows', state: 'revising', hoursAgo: 2.2, totals: [83], inProgress: true, stage: 'rendering' },
  { key: 'headphones', state: 'scoring', hoursAgo: 4.5, totals: [82, 87, 0], scored: 2 },
  { key: 'bridge', state: 'awaiting_approval', hoursAgo: 7, totals: [84, 88, 91.4], chosen: 2, kit: 'full', scheduleIn: 15 },
  { key: 'titanic', state: 'needs_attention', reason: 'upload_failed', hoursAgo: 16, totals: [86, 89, 92], chosen: 2, kit: 'full', upload: 'failed3', videoId: 'Tq3xK9mP2wE' },
  {
    key: 'pisa',
    state: 'needs_attention',
    reason: 'hard_gate',
    hoursAgo: 11,
    totals: [87, 91, 92],
    overrides: { 0: { accuracy: 64 }, 1: { accuracy: 66 }, 2: { accuracy: 68 } },
    chosen: 2,
    kit: 'full',
  },
  {
    key: 'gps',
    state: 'needs_attention',
    reason: 'claude_unavailable',
    hoursAgo: 5,
    totals: [85],
    error: { code: 'claude_unavailable', message: 'Every Claude account is signed out or cooling down', details: { retry_at: ahead(1.3) } },
    retryIn: 1.3,
  },
  { key: 'ships', state: 'uploading', hoursAgo: 9, totals: [88, 93], chosen: 1, kit: 'full', upload: 'running' },
  { key: 'molasses', state: 'scheduled', hoursAgo: 20, totals: [92], chosen: 0, kit: 'full', upload: 'scheduled', videoId: 'Mo1919Bstn4', scheduleIn: 14 },
  { key: 'apollo', state: 'published', hoursAgo: 30, totals: [87, 91], chosen: 1, kit: 'full', upload: 'published', videoId: 'Ap13SqPeg01' },
  { key: 'concorde', state: 'monitoring', hoursAgo: 6 * 24, totals: [85, 89, 90.3], chosen: 2, kit: 'full', upload: 'published', videoId: 'CncrdSnc005' },
  { key: 'hoover', state: 'done', hoursAgo: 31 * 24, totals: [89, 94], chosen: 1, kit: 'full', upload: 'published', videoId: 'HvrDamBlk30' },
  {
    key: 'zipper',
    state: 'failed',
    hoursAgo: 28,
    totals: [],
    error: { code: 'engine_failed', message: 'bin/lockstep build exited 1: scene 3: WebGL context lost while rendering frame 412' },
  },
  { key: 'panama', state: 'finalizing', hoursAgo: 3, totals: [83, 88, 90.2], chosen: 2, kit: 'partial' },
  {
    key: 'venice',
    state: 'needs_attention',
    reason: 'engine_failed',
    hoursAgo: 13,
    totals: [81],
    error: { code: 'engine_failed', message: 'Revision 1: the engine session ended without a handoff (turn limit reached at 200 turns)' },
  },
]

export interface MockProduction {
  detail: ProductionDetail
  events: JobEvent[]
  live: boolean
}

export const PRODUCTIONS: MockProduction[] = []
export const OPPORTUNITIES: Opportunity[] = []

const TIMELINE_ORDER: ProductionState[] = ['queued', 'briefing', 'producing', 'scoring', 'revising', 'finalizing', 'awaiting_approval', 'uploading', 'scheduled', 'published', 'monitoring', 'done']

function makeEvents(job: string, t: Topic, revs: number, startH: number, stopStage: string | null): JobEvent[] {
  const out: JobEvent[] = []
  let seq = 0
  let h = startH
  const push = (revision: number, type: string, stage: string | null, data: Record<string, unknown>) => {
    h -= 0.004
    out.push({ seq: ++seq, ts: ago(Math.max(0.001, h)), job_id: job, revision, type, stage, data })
  }
  const slug = t.slug
  for (let r = 0; r < revs; r++) {
    const last = r === revs - 1
    push(r, 'job.state_changed', null, { from: r === 0 ? 'queued' : 'completed', to: r === 0 ? 'running' : 'revising' })
    const plan: [string, () => void][] = [
      ['briefing', () => {
        push(r, 'agent.message', 'briefing', { text: r === 0 ? 'Reading the brief, PROMPTING.md and the explainer-video skill.' : 'Reading the review notes; the video folder carries the earlier cut.' })
        push(r, 'agent.tool', 'briefing', { tool: 'Bash', command: 'bin/lockstep doctor' })
      }],
      ['media', () => {
        push(r, 'agent.tool', 'media', { tool: 'Bash', command: `bin/lockstep media ${slug} search "${t.tags[0]}"` })
        push(r, 'agent.message', 'media', { text: t.media.length ? `Found ${t.media[0][1]} (${t.media[0][2]}).` : 'No licensed footage fits; the evidence beat will be a 3D reconstruction.' })
        push(r, 'file.changed', 'media', { path: `videos/${slug}/media/credits.json` })
      }],
      ['scripting', () => {
        push(r, 'agent.tool', 'scripting', { tool: 'Write', path: `videos/${slug}/docs/creative_brief.md` })
        push(r, 'agent.tool', 'scripting', { tool: 'Bash', command: `bin/lockstep brief ${slug}` })
        push(r, 'script.updated', 'scripting', { lines: t.lines.length, title: t.title })
      }],
      ['voicing', () => {
        push(r, 'agent.tool', 'voicing', { tool: 'Bash', command: `bin/lockstep voice ${slug}` })
        push(r, 'log', 'voicing', { message: `voice: ${t.lines.length} lines recorded, words.json written` })
      }],
      ['scenes', () => {
        push(r, 'agent.tool', 'scenes', { tool: 'Edit', path: `videos/${slug}/components.js` })
        push(r, 'agent.tool', 'scenes', { tool: 'Edit', path: `videos/${slug}/scenes/02_mechanism.js` })
        push(r, 'components.updated', 'scenes', { count: 7 })
        push(r, 'agent.message', 'scenes', { text: 'Built the mechanism as a custom three.js component; the camera dollies through every cut.' })
      }],
      ['rendering', () => {
        push(r, 'agent.tool', 'rendering', { tool: 'Bash', command: `bin/lockstep build ${slug}` })
        push(r, 'log', 'rendering', { message: 'render: frame 600/1386 (43 %)' })
        push(r, 'log', 'rendering', { message: 'render: frame 1386/1386, encoding' })
      }],
      ['qa', () => {
        push(r, 'agent.tool', 'qa', { tool: 'Bash', command: `bin/lockstep lint ${slug}` })
        push(r, 'qa.result', 'qa', { passed: true, issues: r === 0 ? ['scene 4 camera pause of 0.4 s'] : [] })
      }],
      ['packaging', () => {
        push(r, 'agent.tool', 'packaging', { tool: 'Bash', command: `bin/lockstep share ${slug}` })
        push(r, 'artifact.created', 'packaging', { kind: 'video', path: art(job, r, 'video.mp4') })
        push(r, 'artifact.created', 'packaging', { kind: 'handoff', path: art(job, r, 'handoff.json') })
        push(r, 'revision.completed', 'packaging', { revision: r })
      }],
    ]
    let prev: string | null = null
    for (const [stage, run] of plan) {
      push(r, 'stage.changed', stage, { from: prev })
      run()
      prev = stage
      if (last && stopStage === stage) return out
    }
  }
  push(revs - 1, 'job.completed', null, {})
  return out
}

function build() {
  const accountsCooling = ahead(1.3)
  for (const s of SPECS) {
    const t = T[s.key]
    const created = ago(s.hoursAgo)
    const id = ulid('prd')
    const job = ulid('job')
    const totals = s.totals ?? []
    const lines = makeLines(t.lines)
    const revisions: Revision[] = totals.map((total, rev) => {
      const handoff = makeHandoff(t, job, rev)
      const scored = s.scored === undefined || rev < s.scored
      const scorecard = scored && total > 0 ? makeScorecard(scoresNear(total, s.overrides?.[rev]), [62 + rev * 6, 60 + rev * 5], rev === 0 ? { hook: ['no motion in the first 2 s'] } : {}) : null
      const next = rev < totals.length - 1 || (s.inProgress && rev === totals.length - 1)
      return {
        revision: rev,
        state: scorecard ? 'scored' : 'completed',
        handoff,
        scorecard,
        review_notes: next && scorecard ? makeNotes(rev + 1, scorecard.total, lines) : null,
        started_at: ago(s.hoursAgo - rev * 1.4),
        finished_at: ago(s.hoursAgo - rev * 1.4 - 1.1),
      }
    })
    if (s.inProgress) revisions.push({ revision: totals.length, state: 'running', handoff: null, scorecard: null, review_notes: null, started_at: ago(0.5), finished_at: null })
    if (s.key === 'zipper') revisions.push({ revision: 0, state: 'failed', handoff: null, scorecard: null, review_notes: null, started_at: ago(28), finished_at: ago(27.2) })
    if (s.key === 'venice') revisions.push({ revision: 1, state: 'failed', handoff: null, scorecard: null, review_notes: null, started_at: ago(12), finished_at: ago(10.5) })

    const chosenRev = s.chosen != null ? revisions[s.chosen] : null
    const kit = s.kit && chosenRev?.handoff ? makeKit(t, chosenRev.handoff, { scheduleAt: s.scheduleIn != null ? ahead(s.scheduleIn) : null, localized: s.kit === 'full' }) : null

    let upload: ProductionDetail['upload'] = null
    if (s.upload) {
      const attempts: UploadAttempt[] = []
      if (s.upload === 'failed3') {
        const a = [ulid('upl'), ulid('upl'), ulid('upl')]
        attempts.push(
          { n: 1, upload_id: a[0], state: 'failed', video_id: s.videoId, steps: steps(a[0], [...OK_STEPS.slice(0, 7), ['captions', false, 'Timed out after 120 s waiting for the captions dialog']], 3.2), error: { code: 'step_failed', message: 'captions: timed out waiting for the captions dialog' }, started_at: ago(3.3), finished_at: ago(3.1) },
          { n: 2, upload_id: a[1], state: 'failed', video_id: s.videoId, resume_video_id: s.videoId, steps: steps(a[1], [['open_edit_page', true, `Continued on ${s.videoId}`], ['captions', false, 'Element not found: ytcp-captions-upload-button']], 2.4), error: { code: 'selector_missing', message: 'captions: ytcp-captions-upload-button not found (Studio layout changed?)' }, started_at: ago(2.5), finished_at: ago(2.4) },
          { n: 3, upload_id: a[2], state: 'failed', video_id: s.videoId, resume_video_id: s.videoId, steps: steps(a[2], [['open_edit_page', true, `Continued on ${s.videoId}`], ['captions', false, 'Element not found: ytcp-captions-upload-button']], 1.4), error: { code: 'selector_missing', message: 'captions: ytcp-captions-upload-button not found (Studio layout changed?)' }, started_at: ago(1.5), finished_at: ago(1.4) },
        )
      } else if (s.upload === 'running') {
        const u = ulid('upl')
        attempts.push({ n: 1, upload_id: u, state: 'running', video_id: null, steps: steps(u, OK_STEPS.slice(0, 4), 0.2), started_at: ago(0.25), finished_at: null })
      } else {
        const u = ulid('upl')
        attempts.push({ n: 1, upload_id: u, state: s.upload, video_id: s.videoId, url: `https://youtube.com/shorts/${s.videoId}`, steps: steps(u, OK_STEPS, s.hoursAgo - 4), started_at: ago(s.hoursAgo - 3.9), finished_at: ago(s.hoursAgo - 4.1) })
      }
      const done = s.upload === 'scheduled' || s.upload === 'published'
      upload = {
        state: s.upload === 'failed3' ? 'needs_attention' : s.upload,
        max_attempts: 3,
        attempts,
        video_id: s.videoId ?? null,
        url: done ? `https://youtube.com/shorts/${s.videoId}` : null,
        manual: false,
        visibility: 'public',
        schedule_at: s.upload === 'scheduled' && s.scheduleIn != null ? ahead(s.scheduleIn) : null,
        published_at: s.upload === 'published' ? ago(s.hoursAgo - 4.2) : null,
      }
    }

    const states = TIMELINE_ORDER.slice(0, Math.max(1, TIMELINE_ORDER.indexOf(s.state) + 1))
    const timeline = states.map((state, i) => ({ at: ago(s.hoursAgo - (i * s.hoursAgo) / (states.length + 1)), state, note: null as string | null }))
    if (!TIMELINE_ORDER.includes(s.state)) {
      const at = s.key === 'zipper' ? 'producing' : s.reason === 'upload_failed' ? 'uploading' : s.reason === 'hard_gate' ? 'scoring' : 'revising'
      const upTo = TIMELINE_ORDER.slice(0, TIMELINE_ORDER.indexOf(at) + 1)
      timeline.splice(0, timeline.length, ...upTo.map((state, i) => ({ at: ago(s.hoursAgo - i * 0.8), state, note: null })))
      timeline.push({ at: ago(0.9), state: s.state, note: s.reason ?? s.error?.message ?? null })
    }

    const opp = s.key === 'voyager' || s.key === 'bridge' ? opportunity(t, s.key === 'voyager' ? 91 : 88, s.key === 'voyager' ? 'producing' : 'produced', [92, 95, 78, 84, 70, 90], 'Fresh news with search spikes in three markets; the top Shorts are a month old and miss the scale.', [], s.key === 'voyager' ? 4 : null, id) : null
    if (opp) OPPORTUNITIES.push(opp)
    const best = revisions.reduce<number | null>((b, r) => (r.scorecard && (b == null || r.scorecard.total > b) ? r.scorecard.total : b), null)
    const engineState = s.state === 'producing' || s.state === 'revising' ? (s.state === 'revising' ? 'revising' : 'running') : s.state === 'failed' || s.reason === 'engine_failed' ? 'failed' : totals.length ? 'completed' : null
    const detail: ProductionDetail = {
      production_id: id,
      topic: t.topic,
      angle: t.angle,
      state: s.state,
      attention_reason: s.reason ?? null,
      revision: revisions.length ? revisions[revisions.length - 1].revision : null,
      best_score: best,
      stage: (s.stage as ProductionDetail['stage']) ?? null,
      format: 'short',
      markets: t.markets.map(([code, weight]) => ({ code, weight })),
      origin: opp ? 'opportunity' : 'manual',
      opportunity_id: opp?.opportunity_id ?? null,
      video_id: upload?.video_id ?? null,
      video_url: upload?.url ?? null,
      scheduled_at: upload?.schedule_at ?? null,
      published_at: upload?.published_at ?? null,
      created_at: created,
      updated_at: ago(Math.min(s.hoursAgo, s.inProgress ? 0.02 : 0.9)),
      opportunity: opp,
      brief: s.state === 'queued' || s.state === 'briefing' ? null : makeBrief(t, ago(s.hoursAgo - 0.1), opp?.opportunity_id ?? null),
      engine: totals.length || s.inProgress || s.key === 'zipper'
        ? {
            job_id: job,
            state: engineState as NonNullable<ProductionDetail['engine']>['state'],
            stage: (s.stage as NonNullable<ProductionDetail['engine']>['stage']) ?? (engineState === 'completed' ? 'packaging' : null),
            revision: revisions.length ? revisions[revisions.length - 1].revision : 0,
            claude: { account_id: 'third', session_id: '3f1c2a8e-0000-4000-8000-000000000000', model: 'claude-opus-5-5', effort: 'max', turns: 41 + totals.length * 30, usage: { input_tokens: 120_000 * (totals.length + 1), output_tokens: 34_000 * (totals.length + 1) }, duration_ms: 1_830_000 * (totals.length || 1) },
            retry_at: s.retryIn != null ? accountsCooling : null,
            slug: t.slug,
            error: s.reason === 'engine_failed' || s.state === 'failed' ? (s.error ?? null) : null,
          }
        : null,
      revisions,
      chosen_revision: s.chosen ?? null,
      final_kit: kit,
      upload,
      error: s.error ?? null,
      timeline,
    }
    const stop = s.inProgress ? (s.stage ?? 'scenes') : s.key === 'zipper' ? 'rendering' : s.key === 'venice' ? 'scenes' : null
    const revCount = s.inProgress ? totals.length + 1 : s.key === 'venice' ? 2 : Math.max(totals.length, s.key === 'zipper' ? 1 : 0)
    const events = revCount ? makeEvents(job, t, revCount, s.hoursAgo, stop) : []
    if (s.key === 'zipper') events.push({ seq: events.length + 1, ts: ago(27.2), job_id: job, revision: 0, type: 'job.failed', stage: 'rendering', data: { error: s.error } })
    PRODUCTIONS.push({ detail, events, live: !!s.inProgress })
  }

  // Queued, briefing and cancelled ones have no engine work yet.
  const bare = (topic: string, angle: string, state: ProductionState, hoursAgo: number) => {
    const detail: ProductionDetail = {
      production_id: ulid('prd'),
      topic,
      angle,
      state,
      attention_reason: null,
      revision: null,
      best_score: null,
      markets: [{ code: 'US', weight: 0.5 }, { code: 'IN', weight: 0.3 }, { code: 'GB', weight: 0.2 }],
      created_at: ago(hoursAgo),
      updated_at: ago(hoursAgo - 0.1),
      opportunity: null,
      brief: null,
      engine: null,
      revisions: [],
      chosen_revision: null,
      final_kit: null,
      upload: null,
      error: null,
      timeline: [{ at: ago(hoursAgo), state: 'queued', note: state === 'queued' ? 'Waiting for a free engine slot (1 at a time)' : null }, ...(state === 'queued' ? [] : [{ at: ago(hoursAgo - 0.1), state, note: state === 'cancelled' ? 'Cancelled by you' : null }])],
    }
    PRODUCTIONS.push({ detail, events: [], live: false })
  }
  bare('How a microwave oven heats food', 'It only shakes the water', 'queued', 0.3)
  bare('Why the sky is red at sunset', 'The same sunlight, through more air', 'briefing', 0.15)
  bare('Why a spinning top stays up', 'Falling sideways, forever', 'cancelled', 50)

  OPPORTUNITIES.push(
    opportunity(EXTRA.leonids, 86, 'new', [88, 97, 72, 80, 64, 85], 'The Leonids peak on 17–18 November; "leonids 2026" searches are up 4× in US and JP.', ['Short window: interest falls after the peak'], 2),
    opportunity(EXTRA.webb, 82, 'new', [81, 70, 85, 88, 72, 90], 'New Webb images this week; Shorts about its cooling are scarce and old.', [], 6),
    opportunity(EXTRA.chandrayaan, 79, 'new', [84, 75, 80, 76, 48, 82], 'Strong Hindi and English demand in IN after the mission update.', ['Low RPM market; needs a Hindi title'], 5),
    opportunity(EXTRA.dishwasher, 71, 'new', [70, 40, 66, 82, 74, 92], 'Evergreen how-it-works demand in US and DE with weak competition.', ['Evergreen: low timeliness'], 14),
    opportunity(EXTRA.baltimore, 64, 'dismissed', [90, 60, 40, 70, 60, 75], 'Steady search demand.', ['Sensitive: recent deaths', 'Heavy competition from news channels'], null),
    opportunity(EXTRA.starship, 58, 'expired', [85, 30, 35, 60, 55, 70], 'Launch-week spike.', ['Covered by large channels within hours'], 0),
  )
}

build()

export function findProduction(id: string) {
  return PRODUCTIONS.find((p) => p.detail.production_id === id) ?? null
}

// --- Channel and videos ------------------------------------------------------------------------

function metrics(views: number, avgPct: number, vvs: number, duration: number, rpm: number, extra: Partial<VideoMetrics> = {}): VideoMetrics {
  return {
    views,
    engaged_views: Math.round(views * 0.82),
    watch_hours: Math.round(((views * duration * avgPct) / 100 / 3600) * 10) / 10,
    avg_view_duration_s: Math.round(((duration * avgPct) / 100) * 10) / 10,
    avg_view_pct: avgPct,
    impressions: null,
    ctr_pct: null,
    viewed_vs_swiped_pct: vvs,
    likes: Math.round(views * 0.05),
    comments: Math.round(views * 0.002),
    shares: Math.round(views * 0.004),
    subscribers_gained: Math.round(views * 0.0035),
    estimated_revenue_usd: Math.round(((views * rpm) / 1000) * 100) / 100,
    rpm_usd: rpm,
    ...extra,
  }
}

/** A Shorts-shaped retention curve: the swipe in the first second, a slope, and the given drops. */
function curve(endRatio: number, drops: { t_s: number; drop_pct: number }[], duration: number) {
  const pts = []
  for (let i = 0; i <= 50; i++) {
    const x = i / 50
    let r = 1 - 0.16 * Math.min(1, x / 0.05) - (0.84 - endRatio) * x
    for (const d of drops) {
      const t = x * duration
      if (t >= d.t_s) r -= (d.drop_pct / 100) * Math.min(1, (t - d.t_s) / 1.5)
    }
    pts.push({ t_ratio: Math.round(x * 100) / 100, audience_watch_ratio: Math.round(Math.max(0.05, r) * 1000) / 1000 })
  }
  return pts
}

const COUNTRY_SHARE: [string, number, number][] = [
  ['US', 0.34, 4.1],
  ['IN', 0.24, 0.35],
  ['GB', 0.09, 3.0],
  ['CA', 0.06, 3.2],
  ['PH', 0.05, 0.2],
  ['AU', 0.05, 3.4],
  ['DE', 0.04, 2.8],
  ['BR', 0.04, 0.6],
  ['MX', 0.03, 0.5],
  ['JP', 0.02, 1.9],
]

interface VideoSpec {
  id: string
  key?: keyof typeof T
  title?: string
  hoursAgo: number
  views: number
  avgPct: number
  vvs: number
  rpm: number
  verdict: Diagnosis['verdict']
  cause: Diagnosis['primary_cause']
  percentile: number
  drops: { t_s: number; drop_pct: number; on_screen: string }[]
  findings: Diagnosis['findings']
  actions: string[]
  hypotheses?: Diagnosis['hypotheses']
}

const VIDEO_SPECS: VideoSpec[] = [
  {
    id: 'Ap13SqPeg01', key: 'apollo', hoursAgo: 26, views: 2100, avgPct: 72, vvs: 70, rpm: 0.12, verdict: 'too_early', cause: 'unknown', percentile: 61, drops: [],
    findings: [{ metric: 'viewed_vs_swiped_pct', value: 70, baseline: 66, interpretation: 'The opening holds slightly better than the channel; too early to judge reach.' }],
    actions: ['Check again at the 72 h checkpoint'],
  },
  {
    id: 'CncrdSnc005', key: 'concorde', hoursAgo: 5 * 24, views: 9800, avgPct: 54, vvs: 58, rpm: 0.13, verdict: 'underperforming', cause: 'hook', percentile: 22,
    drops: [{ t_s: 1.2, drop_pct: 9, on_screen: 'A slow push-in on the departures board' }, { t_s: 14.5, drop_pct: 7, on_screen: 'Fuel-burn numbers over a static wing' }],
    findings: [
      { metric: 'viewed_vs_swiped_pct', value: 58, baseline: 69, interpretation: 'Far more swipes than usual: the first second does not show the stake.' },
      { metric: 'avg_view_pct', value: 54, baseline: 71, interpretation: 'A second drop at the fuel numbers; the shot stops moving there.' },
    ],
    actions: ['Open on the aircraft at speed, with the London–New York time on screen', 'Keep the camera moving through number-heavy lines'],
    hypotheses: [{ statement: 'Departure-board openings lose the scroll for aviation topics', confidence: 0.55 }],
  },
  {
    id: 'HvrDamBlk30', key: 'hoover', hoursAgo: 30 * 24, views: 182_000, avgPct: 81, vvs: 79, rpm: 0.14, verdict: 'outperforming', cause: 'topic_demand', percentile: 94,
    drops: [{ t_s: 19, drop_pct: 4, on_screen: 'Cooling-pipe diagram' }],
    findings: [
      { metric: 'views', value: 182_000, baseline: 24_000, interpretation: 'About 7.5× the channel median, mostly from the Shorts feed in US and IN.' },
      { metric: 'avg_view_pct', value: 81, baseline: 71, interpretation: 'Retention stays high through the payoff; the loop drives rewatches.' },
    ],
    actions: ['Make more "would still be X today" megaproject stories', 'Reuse the held real-photo moment at the evidence beat'],
    hypotheses: [{ statement: 'Counterfactual hooks ("would still be cooling today") outperform question hooks', confidence: 0.7 }],
  },
  {
    id: 'TcmaNrw0001', title: 'Tacoma Narrows: the bridge that twisted itself apart', hoursAgo: 40 * 24, views: 41_200, avgPct: 76, vvs: 74, rpm: 0.15, verdict: 'outperforming', cause: 'topic_demand', percentile: 81,
    drops: [], findings: [{ metric: 'views', value: 41_200, baseline: 24_000, interpretation: 'The real 1940 film held viewers; engineering failures do well.' }], actions: ['More engineering-failure stories with real film'],
  },
  {
    id: 'PncllnMld55', title: 'Penicillin: the mould that changed medicine', hoursAgo: 55 * 24, views: 12_400, avgPct: 66, vvs: 64, rpm: 0.12, verdict: 'on_track', cause: 'packaging', percentile: 48,
    drops: [], findings: [{ metric: 'avg_view_pct', value: 66, baseline: 67, interpretation: 'In line with the channel; the photo-led style holds less than the 3D videos.' }], actions: ['Prefer 3D worlds with photos only as evidence'],
  },
]

const CHECKPOINTS: [string, number][] = [
  ['24 h', 24],
  ['72 h', 72],
  ['7 d', 168],
  ['14 d', 336],
  ['28 d', 672],
]

export const VIDEOS: VideoDetail[] = VIDEO_SPECS.map((v) => {
  const t = v.key ? T[v.key] : null
  const lines = t ? makeLines(t.lines) : []
  const duration = lines.length ? Math.round((lines[lines.length - 1].end_s + 1.2) * 10) / 10 : 48
  const m = metrics(v.views, v.avgPct, v.vvs, duration, v.rpm)
  const production = t ? PRODUCTIONS.find((p) => p.detail.topic === t.topic) : null
  const lineAtT = (ts: number) => [...lines].reverse().find((l) => l.start_s <= ts) ?? null
  const passed = CHECKPOINTS.filter(([, h]) => h <= v.hoursAgo)
  return {
    video_id: v.id,
    title: t?.title ?? v.title ?? v.id,
    published_at: ago(v.hoursAgo),
    is_short: true,
    url: `https://youtube.com/shorts/${v.id}`,
    production_id: production?.detail.production_id ?? null,
    thumbnail_path: null,
    duration_s: duration,
    metrics: m,
    verdict: v.verdict,
    as_of: ago(1),
    snapshots: (passed.length ? passed : [['6 h', 6] as [string, number]]).map(([label, h], i, all) => ({
      taken_at: ago(v.hoursAgo - h),
      checkpoint: label,
      metrics: { ...m, views: Math.round(v.views * ((i + 1) / all.length) ** 1.4) },
    })),
    by_country: COUNTRY_SHARE.map(([country, share, rpm]) => ({
      country,
      views: Math.round(v.views * share),
      watch_hours: Math.round(((v.views * share * duration * v.avgPct) / 100 / 3600) * 10) / 10,
      estimated_revenue_usd: Math.round(((v.views * share * rpm) / 1000) * 100) / 100,
    })),
    traffic: [
      { source: 'Shorts feed', views: Math.round(v.views * 0.86) },
      { source: 'YouTube search', views: Math.round(v.views * 0.06) },
      { source: 'Channel pages', views: Math.round(v.views * 0.04) },
      { source: 'External', views: Math.round(v.views * 0.03) },
      { source: 'Other', views: Math.round(v.views * 0.01) },
    ],
    retention: v.verdict === 'too_early' && v.hoursAgo < 24 ? [] : curve(v.avgPct / 100 - 0.12, v.drops, duration),
    script_lines: lines,
    beats: makeBeats(lines),
    diagnosis: {
      video_id: v.id,
      as_of: ago(1),
      verdict: v.verdict,
      percentile_vs_channel: v.percentile,
      primary_cause: v.cause,
      findings: v.findings,
      retention_drops: v.drops.map((d) => ({ ...d, line_id: lineAtT(d.t_s)?.id ?? null, beat: lineAtT(d.t_s)?.beat ?? null })),
      actions: v.actions,
      hypotheses: v.hypotheses ?? [],
    },
  }
})

// --- Overview, research, settings, status ------------------------------------------------------

export const MARKETS: [string, string, number][] = [
  ['US', 'United States', 0.34],
  ['IN', 'India', 0.24],
  ['GB', 'United Kingdom', 0.09],
  ['CA', 'Canada', 0.06],
  ['DE', 'Germany', 0.05],
  ['AU', 'Australia', 0.06],
  ['BR', 'Brazil', 0.05],
  ['MX', 'Mexico', 0.04],
  ['JP', 'Japan', 0.04],
  ['PH', 'Philippines', 0.03],
]

const totalViews = VIDEOS.reduce((s, v) => s + (v.metrics?.views ?? 0), 0)

export const state = { lastResearchAt: ago(3.6) }

export function overview(): Overview {
  const attention = PRODUCTIONS.filter((p) => p.detail.state === 'needs_attention')
  const active = PRODUCTIONS.filter((p) => ['queued', 'briefing', 'producing', 'scoring', 'revising', 'finalizing', 'uploading'].includes(p.detail.state))
  return {
    pipeline: {
      active: active.map((p) => summary(p.detail)),
      queued: active.filter((p) => p.detail.state === 'queued').length,
      next_runs: [
        { job: 'analytics_sync', at: ahead(0.7) },
        { job: 'research', at: ahead(2.4) },
        { job: 'autopilot_production', at: ahead(5.1) },
        { job: 'learning', at: ahead(6.6) },
      ],
      last_research_at: state.lastResearchAt,
    },
    channel: { connected: true, channel_name: 'Lockstep Studio', subscribers: 1520, views_28d: 241_000, watch_hours_28d: 1310.5, revenue_28d_usd: 41.2, rpm_28d_usd: 0.17 },
    markets: MARKETS.map(([code, name, weight]) => {
      const share = COUNTRY_SHARE.find((c) => c[0] === code)
      return { code, name, weight, views_28d: share ? Math.round(totalViews * share[1]) : null, revenue_28d_usd: share ? Math.round(((totalViews * share[1] * share[2]) / 1000) * 100) / 100 : null }
    }),
    alerts: [
      ...attention.map((p) => ({
        level: p.detail.attention_reason === 'engine_failed' ? 'error' : 'warning',
        message:
          p.detail.attention_reason === 'upload_failed'
            ? `${p.detail.topic}: the upload failed 3 times. Upload it by hand, then mark it as uploaded.`
            : p.detail.attention_reason === 'hard_gate'
              ? `${p.detail.topic}: every cut failed the accuracy gate. Choose a cut and upload anyway, or revise.`
              : p.detail.attention_reason === 'claude_unavailable'
                ? `${p.detail.topic}: waiting for a Claude account; retries when "third" comes out of cooldown.`
                : `${p.detail.topic}: the engine stopped without a cut.`,
        link: `/productions/${p.detail.production_id}`,
      })),
      { level: 'info', message: 'Calibration re-fitted the rubric weights from 9 videos (hook +23 %, policy −50 %).', link: '/playbook' },
    ],
  }
}

export function summary(d: ProductionDetail) {
  const { opportunity: _o, brief: _b, engine: _e, revisions: _r, final_kit: _k, upload: _u, timeline: _t, ...rest } = d
  return rest
}

export const SIGNALS: SignalPack[] = (['US', 'IN', 'GB', 'DE', 'JP'] as const).map((market, mi) => ({
  market,
  collected_at: ago(3.6),
  items: [
    { source: 'google_trends', title: ['leonids 2026', 'chandrayaan 4', 'millennium bridge', 'mond rakete', 'しし座流星群'][mi], url: `https://trends.google.com/trending?geo=${market}`, language: ['en', 'hi', 'en', 'de', 'ja'][mi], rank: 3, metric: { name: 'approx_traffic', value: [200_000, 500_000, 50_000, 20_000, 100_000][mi] }, first_seen: ago(9), category: 'Science' },
    { source: 'google_trends', title: 'james webb telescope', url: `https://trends.google.com/trending?geo=${market}`, language: 'en', rank: 7, metric: { name: 'approx_traffic', value: 50_000 }, first_seen: ago(20), category: 'Science' },
    { source: 'wikimedia', title: 'Leonids', url: 'https://en.wikipedia.org/wiki/Leonids', language: 'en', rank: 12, metric: { name: 'views_24h', value: 88_000 }, first_seen: ago(14), category: null },
    { source: 'wikimedia', title: 'Titanic', url: 'https://en.wikipedia.org/wiki/Titanic', language: 'en', rank: 31, metric: { name: 'views_24h', value: 41_000 }, first_seen: ago(60), category: null },
    { source: 'youtube_autocomplete', title: 'how does noise cancelling work', url: null, language: 'en', rank: 2, metric: null, first_seen: ago(30), category: null },
    { source: 'youtube_autocomplete', title: 'why are plane windows round', url: null, language: 'en', rank: 4, metric: null, first_seen: ago(50), category: null },
    { source: 'hacker_news', title: 'The engineering of the Hoover Dam cooling pipes (1936)', url: 'https://news.ycombinator.com/', language: 'en', rank: 9, metric: { name: 'points', value: 412 }, first_seen: ago(11), category: null },
  ],
  errors: market === 'JP' ? [{ source: 'google_trends', message: 'HTTP 429 from trends.google.com; using the cached pack from 9 hours ago' }] : [],
}))

export const SETTINGS: AutopilotSettings = {
  mode: 'assist',
  auto_upload: false,
  upload_visibility: 'public',
  upload_max_attempts: 3,
  timezone: 'Asia/Kolkata',
  schedules: { research_cron: '0 */6 * * *', production_cron: '30 1 * * *', analytics_cron: '15 */6 * * *', learning_cron: '0 3 * * *' },
  limits: { max_productions_per_day: 2, max_concurrent: 1 },
  timing: { schedule_strategy: 'market_prime_time', half_life_days: 21, max_age_days: 60, signal_max_age_days: 14, topic_cooldown_days: 45 },
  analytics_checkpoints_h: [24, 72, 168, 336, 672],
  markets_refit: { min_videos: 8, max_weight_change: 0.5, window_days: 60 },
}

export const ACCOUNTS: ClaudeAccounts = {
  strategy: 'least_used',
  accounts: [
    { id: 'main', config_dir: '~/.claude', enabled: true, logged_in: true, subscription_type: 'team', org_name: 'Team', cooling_down_until: null, last_error: null, last_used_at: ago(0.05), usage_5h: { input_tokens: 2_140_000, output_tokens: 412_000, runs: 23 }, usage_7d: { input_tokens: 9_800_000, output_tokens: 1_900_000, runs: 131 }, discovered: true },
    { id: 'second', config_dir: '~/.claude-second', enabled: true, logged_in: false, subscription_type: null, org_name: null, cooling_down_until: null, last_error: 'not signed in', last_used_at: ago(26), usage_5h: { input_tokens: 0, output_tokens: 0, runs: 0 }, usage_7d: { input_tokens: 3_100_000, output_tokens: 640_000, runs: 44 }, discovered: true },
    { id: 'third', config_dir: '~/.claude-third', enabled: true, logged_in: true, subscription_type: 'max', org_name: null, cooling_down_until: ahead(1.3), last_error: "You've hit your 5-hour limit · resets 2:10am (Asia/Kolkata)", last_used_at: ago(0.4), usage_5h: { input_tokens: 860_000, output_tokens: 190_000, runs: 9 }, usage_7d: { input_tokens: 4_200_000, output_tokens: 810_000, runs: 61 }, discovered: true },
  ],
}

export function status(): SystemStatus {
  return {
    services: {
      control: { ok: true, url: 'http://127.0.0.1:8000', detail: { status: 'ok', version: '0.1.0' } },
      postgres: { ok: true, url: 'postgresql://127.0.0.1:5433/airtime', detail: 'migrations at head' },
      brain: { ok: true, url: 'http://127.0.0.1:8001', detail: '1 of 3 Claude accounts available' },
      scout: { ok: true, url: 'http://127.0.0.1:8002', detail: '6 of 7 sources healthy; google_trends JP: HTTP 429' },
      youtube: { ok: true, url: 'http://127.0.0.1:8003', detail: 'CDP reachable at 127.0.0.1:9222' },
      'engine-bridge': { ok: true, url: 'http://127.0.0.1:8004', detail: '1 job running, 1 queued' },
    },
    claude: ACCOUNTS,
    youtube: { chrome: { reachable: true, version: 'Chrome/158.0.7311.42' }, youtube: { logged_in: true, channel_id: 'UCx7Lk3S9tud1oStudio0Q2A', channel_name: 'Lockstep Studio' } },
    engine: { ref: 'engine', commit: 'b095026b5c8533755243edcff1d98729085c7666', source: 'working_tree', overlay_files: 12, doctor: 'ok', queue: { running: 1, queued: 1 } },
    version: '0.1.0',
    fake: false,
    checked_at: ago(0.01),
  }
}

export const CALIBRATION: Calibration = {
  as_of: ago(20),
  active: true,
  videos_with_data: 9,
  min_videos: 8,
  window_days: 60,
  max_weight_change: 0.5,
  dimensions: [
    { id: 'hook', default_weight: 15, weight: 18.4, correlation: 0.62 },
    { id: 'retention', default_weight: 15, weight: 17.1, correlation: 0.55 },
    { id: 'visuals', default_weight: 15, weight: 13.8, correlation: 0.21 },
    { id: 'demand', default_weight: 15, weight: 16.2, correlation: 0.48 },
    { id: 'packaging', default_weight: 10, weight: 11.5, correlation: 0.4 },
    { id: 'seo', default_weight: 10, weight: 7.9, correlation: 0.08 },
    { id: 'accuracy', default_weight: 10, weight: 9.2, correlation: 0.12 },
    { id: 'technical', default_weight: 5, weight: 3.4, correlation: -0.05 },
    { id: 'policy', default_weight: 5, weight: 2.5, correlation: 0 },
  ],
  markets: MARKETS.map(([code, name, weight]) => ({ code, name, default_weight: { US: 0.3, IN: 0.2, GB: 0.1, CA: 0.07, DE: 0.07, AU: 0.06, BR: 0.06, MX: 0.05, JP: 0.05, PH: 0.04 }[code] ?? weight, weight })),
  predictions: VIDEOS.filter((v) => v.production_id).map((v) => {
    const p = PRODUCTIONS.find((x) => x.detail.production_id === v.production_id)!.detail
    const chosen = p.revisions.find((r) => r.revision === p.chosen_revision)?.scorecard
    return { production_id: p.production_id, video_id: v.video_id, title: v.title, score: chosen?.total ?? null, predicted_avg_view_pct: chosen?.predicted?.avg_view_pct ?? null, actual_avg_view_pct: v.metrics?.avg_view_pct ?? null }
  }),
}

/** Placeholder art for /api/files images: a 9:16 card with the file name. */
export function placeholderSvg(path: string): string {
  const name = path.split('/').slice(-2).join('/')
  const hue = [...path].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7)
  const wide = /screens|calib/.test(path)
  const [w, h] = wide ? [640, 360] : [360, 640]
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${hue} 45% 22%)"/><stop offset="1" stop-color="hsl(${(hue + 40) % 360} 55% 12%)"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><circle cx="${w / 2}" cy="${h * 0.42}" r="${Math.min(w, h) * 0.18}" fill="hsl(${hue} 70% 62% / 0.85)"/><text x="50%" y="${h * 0.8}" fill="#fff" fill-opacity="0.8" font-family="sans-serif" font-size="${wide ? 20 : 18}" text-anchor="middle">${name.replace(/[<&>]/g, '')}</text></svg>`
}
