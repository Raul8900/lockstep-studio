# Find the shot that makes the story yours

## Start from the viewer's mistaken picture

Finish these sentences privately. “At first it looks like … If you watch this one part … Now the same image means …” If the subject is a true story, try “They needed … They tried … That made one thing worse … Here is what finally changed.” For instructions, show a frustrating failure and the difference a person can reproduce. Use the shape that fits.

Generate alternatives that change the **experience**. For a piece on a clever lock, one opening may be a cutaway of the tumblers, another a tiny scrape on the wrong key, another an audio puzzle with a missing click. Changing the adjectives on the same wide shot is one idea. Pick by asking which version is truthful, feasible with available assets, and gives people something to do with their eyes. Reject a familiar angle if it hides the interesting bit.

Check the nearest in-repo film before committing. If replacing the nouns would turn one into the other, rethink the shot. A viewer might follow one loose thread through the whole journey, hear a disagreement between two sounds, or discover an unmarked detail in a record. Use the physical behaviour of the subject to decide the composition and rhythm. Examples in `videos/` demonstrate techniques. Their colour schemes, props, opening lines and structures belong to those stories.

The first frame should already contain the subject and an unfinished action, discrepancy or specific stake. Try removing the introductory sentence. If the opening gets clearer, cut it. A question works when viewers can meaningfully guess. A date earns its space when a change in time matters. Avoid empty promises of a surprise.

## Write the sentence the image needs

Start with the proof. Work back to the minimum setup that makes it interpretable. A mechanism can be its own protagonist. If there are people, give them a decision and a consequence. Cut catalogues of names, setup trivia, generic superlatives, redundant labels and moral summaries.

| Habit to catch | More useful direction |
|---|---|
| “Here's how this amazing device works.” | Start with two identical motions. Only one makes a sound. “Which one touched the floor?” |
| “The energy increases.” | Leave a fine mark at the old peak. On the next swing, cross it. “This time it goes higher.” |
| “Then everything changed.” | Let the music break off a beat early. Let the viewer find the missing piece before naming it. |
| A surprise with no explanation | Replay the initial event with a single new cue that lets the viewer verify the cause. |

Write the line and the visible change together in the brief. Keep the most informative noun and verb. If a fact arrives only in a postscript, move it to the frame it qualifies. Give numbers context. Check each displayed figure as a still, including during animation.

## Record and measure

Use `script.py` in the project. These are examples, not a fixed beat count.

```python
VOICE = "af_heart"     # af_bella is a brighter alternative
SPEED = 1.04
LEAD_IN = 0.08
TAIL = 0.35
BEATS = [
    {"id": "listen", "title": "The missing click", "takes": [
        ("Count the clicks.", 1.15),
        ("Did the last one sound different?", 0.3),
    ]},
    {"id": "answer", "title": "Contact", "speed": 0.98, "takes": [
        ("Watch the gap. {p:0.45} The last key stops just short.", 0.4),
    ]},
]
HIGHLIGHT = {"gap": "k"}
```

- Use seconds of silence after a take to give an action room. Inside one take `{p:0.45}` sets a minimum gap between words. Pronunciation override syntax is `[display](/IPA/)`. Spell unfamiliar numbers as spoken. Test multiword names. Keep takes within 510 phoneme tokens.
- Start with conversational delivery. Choose speeds in 0.9–1.3 and use a beat override for a change of intention. Repetition of very short takes can create unnatural resets. Try joining two if the voice loses the thought. Audition lines with different punctuation or an alternate voice before choosing one. Check what is actually heard.
- Budget duration from the action first. Estimate using the first recorded take's measured pace, then use `voice` and `pacing`. For a hard limit set `max_seconds` in video.json. Pay for a longer demonstration by removing a weaker fact. Do not compress every pause just to fit.
- The next scene starts before the next beat's first word by the configured lead. A long gap at the end of a take is a chance to hold an image, hear ambience or show cause and effect. Do not cut past an identifying word unless the overlap is deliberate.
- Captions can spoil a reveal before the speaker gets to it. Break the phrase at the discovery when timing matters. Keep articles with their nouns and numbers with units. Re-open the resulting frames after editing.

### A legible date or measurement

Keep `caption_phrases.json` faithful to the spoken words. To show compact digits on screen and in subtitles, add a table to `video.json`. For instance, `"numerals": {"nineteen ninety-nine": "1999", "twenty-nine hundred": "2,900"}`. The key uses lowercase English and the same hyphens as the script. Keep the whole number in one phrase. A key applies to every matching occurrence. The checker compares the digit string with the spoken form and rejects mismatches. Check the actual exported cues, especially when the same words can mean a year or an amount.

## Ending

Try stopping exactly when the viewer can explain the opening. Preserve enough time to absorb the evidence. A return to the first composition can make replay satisfying even with a complete last sentence. For a continuous loop check the last and first frames, position, velocity, caption, music decay and lead-in together. For a hard ending let the last sound resolve. A silent hold needs a reason.
