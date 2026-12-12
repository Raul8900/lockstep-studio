"""Optional digit spellings tied to the original, timed words.

Keep caption_phrases.json spoken. Match whole words inside a single phrase,
longest key first. The renderer follows the same rule in captionWords().
"""
import re


def number_map(cfg):
    table = cfg.get("numerals", {})
    if not isinstance(table, dict):
        raise ValueError('video.json numerals must map spoken forms to digit strings')
    if not table:
        return []
    from tts.speech_text import compare_words
    keys = []
    for spoken, label in table.items():
        valid = isinstance(label, str) and re.fullmatch(r"(?:0|[1-9]\d*|[1-9]\d{0,2}(?:,\d{3})+)(?:\.\d+)?", label, re.ASCII)
        if not valid or not re.fullmatch(r"[a-z]+(?:[ -][a-z]+)*", spoken):
            raise ValueError(f"Use lowercase spoken words and a digit string in numerals ({spoken!r}, {label!r})")
        source, target = compare_words(spoken, label)
        if not source or source != target:
            raise ValueError(f"Number mismatch in video.json: {spoken!r} does not say {label!r}")
        keys.append((spoken.split(" "), label))
    return sorted(keys, key=lambda pair: -len(pair[0]))


def format_words(words, keys):
    """Return a punctuated list for subtitles, retaining a final question mark."""
    if not keys:
        return words
    clean = [re.sub(r"^[^a-z0-9]+|[^a-z0-9]+$", "", w.lower()) for w in words]
    result, i = [], 0
    while i < len(words):
        for key, label in keys:
            if clean[i:i + len(key)] == key:
                last = words[i + len(key) - 1]
                result.append(re.match(r"^[^a-z0-9]*", words[i], re.I)[0] + label +
                              re.search(r"[^a-z0-9]*$", last, re.I)[0])
                i += len(key)
                break
        else:
            result.append(words[i])
            i += 1
    return result
