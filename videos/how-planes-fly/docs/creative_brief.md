# Creative brief — “The textbook answer for how planes fly is wrong”

## Audience and promise

People scrolling Shorts who were taught at school, on TV or in a pilot manual that the air over a
wing "has farther to go, so it speeds up to meet the air below". Most of them have heard it (about
95% of Babinsky's school audiences had). In a minute they watch that idea fail in a wind tunnel and
see what really holds a wing up: the wing turns the air down, which needs low pressure on top, and
the air pushes back. They leave able to say it in one sentence and with one number to repeat.

## Angle

Candidates, from Rahul's script and beat sheet: (1) myth → truth, the textbook answer filmed failing
(a famous belief, a visual proof, a mechanism); (2) "you" on a plane wondering what holds 575 tonnes
up; (3) the Cessna that would need 700 km/h to fly by the textbook rule; (4) the Cambridge engineer
as a character; (5) Newton versus Bernoulli as an argument. The script already chose (1), and it is
the strongest: the subject (how planes fly) is famous, the proof is a picture, and the mechanism can
be shown in 3D. (3) lives inside it as the second blow; (4) is dropped because nobody on screen is
needed and the brief says no characters; (5) is a debate, not a story.

## Story

The hero is the air, made visible as smoke: two pulses released together in front of a wing section
in a dark wind tunnel. Line one states the dated event (2012, Cambridge, smoke over a wing) and the
stake (it broke what we learned). The myth is drawn as a classroom chalk diagram so the viewer sees
the belief before it fails. Then the race: the top pulse reaches the trailing edge while the bottom
one is clearly behind; the picture freezes and the gap is bracketed (held 1.1 s). Escalation: the
numbers fail too, a Cessna's top surface is barely longer, and the rule would need 700 km/h. The
payoff is held until the mechanism plays out: the tilted, curved wing turns the streamlines down;
following that curve needs lower pressure on top; the pressure field appears and its arrows add up
to one arrow pointing up; the same smoke replayed shows the low pressure pulling the top air faster
("that's why it wins the race", the hook answered). Scale: push air down, the air pushes up, and on
an A380 at takeoff that is 680 kg on every square metre. Loop pair: last line "So when someone says
the air has to catch up, remember that" runs into the first, "In twenty twelve, a Cambridge engineer
showed smoke flowing over a wing…", and the last shot pulls back to the first frame's framing with
the pulses reset. Beats: hook, myth, race, numbers, turning, pressure, faster, push, loop.

## Hook

1. The smoke tunnel already moving: two smoke pulses leave the release rake together and sweep
   over a wing section, the top one pulling ahead; a small "Cambridge, 2012" tag; line one. 2. The
   chalk diagram of the textbook answer with a red cross slammed over it. 3. An airliner lifting off
   with "nobody taught you this". The first wins: it is the proof itself, moving from frame one, it
   needs no person, and it sets up the question the race beat answers (what does the smoke do?) while
   holding the outcome back until "It reaches the back first."

## World and hero

One world built in code with three.js: a dark wind tunnel test section on a studio-dark stage, a
wing section (cambered aerofoil, 12% thick, at a small angle) spanning between two glass walls,
lit with a warm key and a cool rim. The hero is the smoke: rows of glowing particles released in
pulses and carried by a real potential-flow solution round the aerofoil (Joukowski section, Kutta
condition), so the top pulse genuinely arrives first and the speeds and pressures are the solver's,
not hand-drawn. Abstract ideas become physical: the streamlines are thin smoke threads; the pressure
is a coloured field glowing on the tunnel's back wall (cool blue low pressure above, warm higher
pressure below); the force is a stack of small arrows that merge into one. Two side worlds: a
classroom chalkboard for the myth (our own redrawing, never a copied diagram), and an aircraft stage
(a stylised Cessna 172 from its measured length, span and height; an airspeed dial in km/h with the
Cessna's 302 km/h red line; an A380 seen from above, built from its 79.75 m span and 72.7 m length,
on an apron, with a 1 m tile and a stack of weights). No people: the engineer is never shown.

## Shot plan

The free media sources are not reachable from this cloud machine (their hosts are blocked), so every
shot is built in code; nothing is a gap that a real picture had to fill, because the script needs no
photograph as evidence.
- hook (3D tunnel): side-on, slight three-quarter, slow push-in; two pulses sweep over the wing; name
  tag "Cambridge, 2012" on "Cambridge". No media.
- myth (3D chalkboard): push in on a chalkboard; the aerofoil drawn in chalk; two dots split at the
  nose, the top path drawn longer, both meet at the tail with a tick; chalk labels "longer path",
  "faster", "lower pressure". Cut back with a whip on "But".
- race (3D tunnel): the textbook dots as ghosts; the real pulses run; the top reaches the trailing
  edge first; freeze (time slows to zero), a bracket in the alert colour over the gap; held 1.1 s.
- numbers (3D aircraft stage): the Cessna side-on, camera pushes to the wing; the section's top and
  bottom surfaces unroll into two bars, almost equal; cut to the airspeed dial, needle sweeps past the
  red line and lands on 700 (bigNumber "700 km/h").
- turning (3D tunnel, streamlines): many smoke threads round the tilted wing, bending down behind it;
  downwash arrows.
- pressure (3D tunnel): the pressure field fades in on the back wall; surface arrows (pull above,
  push below) grow, then merge into one arrow up; held 0.9 s.
- faster (3D tunnel): the beat 3 pulses replayed inside the blue field; the top pulse visibly
  accelerates through it; the freeze frame from beat 3 returns.
- push (3D tunnel → apron): a broad arrow of air thrown down and an equal arrow up on the wing; cut
  to the A380 from above, push in to one lit square metre, weights stack, bigNumber to 680 kg.
- loop (3D tunnel): pull back to the hook's framing; pulses reset at the rake as the line ends.

## Pacing

About 60 s. hook 7.5 s brisk; myth 6.5 s brisk; race 5.5 s with 1.1 s held on the freeze;
numbers 7.5 s brisk; the mechanism (turning, pressure, faster) about 19 s at speed 1.04, one step
per sentence, each step seen before the next is said, with 0.9 s held when the arrows merge into
one; push 8.5 s with 0.6 s held on 680 kg; loop 3 s, no hold (TAIL 0.15). The two holds are paid
for by the brisk setup (hook and myth at 1.12), not by a longer video. Steps of the mechanism:
the flow turns down; the curve needs low pressure on top; the pressures add up to lift; the low
pressure speeds the top air; the push down is the push up.

## Look

`wind-tunnel-dark`: a dark graphite-blue stage so smoke and colour fields glow; the smoke a warm
white, the top pulse amber (accent) and the bottom pulse cyan (data) so the race reads at a glance;
low pressure blue (subject), high pressure warm (alert); the wing matt light grey, satin at most.
Clean and stylised, nothing glossy: Rahul asked for a clean look, not hyper-realistic or shiny. The
chalkboard and the aircraft stage keep the same grade. White captions, key words in amber, Inter
Display. Default cut; a whip-pan between worlds.

## Sound and voice

af_heart at 1.12, the mechanism at 1.04. Composed score, palette `wonder`: a quiet drone under the
hook, a lighter pulse for the myth, tense for the numbers failing, mechanical then wonder through the
mechanism, bright for the A380, settling on the loop. Effects: a soft hiss of air in the tunnel,
whooshes on camera moves, a tick when the myth dots meet, a hit and freeze on "first", a count under
the dial and the kilograms, thumps as the weights land.

## What would make this fail

1. The race is unreadable on a phone: two thin lines of dots on a dark screen. Prevented by
   colouring the two pulses, making them thick and glowing, filling the frame with the wing, and
   freezing with a bracket. 2. The mechanism feels like a lecture: each step gets its own picture
   change (threads, colour field, arrows, replay), and nothing is said before it is seen. 3. Wrong
   physics: the flow comes from a solved potential flow, the 700 km/h claim is tied to its
   assumptions in sources.md, and the "pulls faster" line keeps to the standard wording. A toy-like
   plane model is avoided by keeping the aircraft as clean stylised silhouettes at measured
   proportions and on screen only briefly.
