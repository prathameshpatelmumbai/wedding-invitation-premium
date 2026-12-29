# Marathi calligraphic fonts — approved collection

36 selected font faces, each with the **exact WOFF2 face and weight tested in Marathi Font Studio** and its individual license. Version 3 preserves the original 23 files and permanent numbers, and appends 13 user-approved choices as 24–36. C10 Vivaha Signbrush was excluded as a same-design Yatra One derivative of #12 Darpan; no other later candidates are included.

## Use in a template

From a sibling directory, load the shared CSS:

```html
<link rel="stylesheet" href="../marathi_calligraphic_fonts/fonts.css">
<h1 lang="mr" data-marathi-font="darpan">॥ श्री गणेशाय नमः ॥</h1>
```

The entire folder is portable. Move it into the main engine's static assets and update the path to `fonts.css`; internal font and license paths are relative. The engine can read `manifest.json` to show the 36 font choices, use the exact CSS family/weight, and obtain a font URL and checksum. Only files requested by the chosen stylesheet faces download; do not preload all 36.

Before starting an entrance animation, preload the **chosen** face and wait for it to actually load:

```js
const chosen = { cssFamily: 'MR-darpan', weight: 400 };
await document.fonts.load(chosen.weight + ' 40px "' + chosen.cssFamily + '"', 'श्री क्ष ळ');
```

Always keep Unicode text in complete shaped runs, with `lang="mr"`. Never split Devanagari text into codepoint spans. Use a mask/clip/reveal over an already-shaped word or line. Keep line height generous and check the final layout on narrow phones. Do not force synthetic bold or italic or add letter spacing. The selected weight is the verified default for that family; other weights require fresh QA.

## Verification
Each WOFF2 binary was copied unchanged from the approved Studio version and rechecked with HarfBuzz Marathi shaping. Original approved faces: 142 sample strings. Repaired faces: 170 checks, including श्री, श्र, ळ, क्ष, क्षि, त्र, ज्ञ, vowel marks, commonly broken conjuncts and wedding phrases. All selected files passed the sampled checks. The 13 new exact WOFF2 faces were rechecked on 1,126 unique Marathi strings each, including common wedding text, all Marathi consonants and vowel signs, and complex conjuncts. See [validation-v3.json](validation-v3.json) and [test-strings-v3.json](test-strings-v3.json). Browser loading and before/after display were checked in Chrome. This is not an exhaustive guarantee for every string, browser version, or physical device. Use modern browsers supporting WOFF2 and Indic OpenType shaping, and test the actual final wedding text and animation when integrating.

## License
Each font has its individual license and preserved copyright records. Most use SIL OFL 1.1; #28 Adishila Dev, #29 Adishila Dev Guru and #31 Adishila Letterpress use the [Adishila Font License](https://adishila.com/font-license/), which allows commercial embedding and format conversion, but prohibits alteration, renaming, or separate sale of font files. Keep their licenses alongside the unaltered web faces. Repaired OFL derivatives retain original credits, modification notes and additional donor licenses where relevant. Retain these files when moving or redistributing the collection. Source URLs and byte hashes appear in the manifest.

No invitation template was altered by adding this shared font collection.

## Permanent font numbers

Use these numbers or the family name when choosing fonts. Numbers are stable identifiers; do not renumber existing faces.

| No. | Font | CSS identifier | Weight |
| --- | --- | --- | --- |
| 01 | Tiro Devanagari Marathi | `tirodevanagarimarathi` | 400 |
| 02 | Rozha One | `rozhaone` | 400 |
| 03 | Tillana | `tillana` | 400 |
| 04 | Jaini | `jaini` | 400 |
| 05 | Kalam | `kalam` | 400 |
| 06 | Halant (corrected) | `halant` | 400 |
| 07 | Gotu (corrected) | `gotu` | 400 |
| 08 | Anek Devanagari | `anekdevanagari` | 400 |
| 09 | Mukta | `mukta` | 400 |
| 10 | Baloo 2 (corrected) | `baloo2` | 400 |
| 11 | Noto Serif Devanagari | `notoserifdevanagari` | 400 |
| 12 | Darpan | `darpan` | 400 |
| 13 | Ranga | `ranga` | 400 |
| 14 | Laila | `laila` | 600 |
| 15 | Inknut Antiqua (corrected) | `inknutantiqua` | 600 |
| 16 | Glegoo | `glegoo` | 700 |
| 17 | Playpen Sans Deva | `playpensansdeva` | 500 |
| 18 | Annapurna SIL 3.100 | `annapurna-latest` | 500 |
| 19 | Kripa (corrected) | `kripa` | 500 |
| 20 | Madhuban (corrected) | `madhuban` | 500 |
| 21 | Matangi (corrected) | `matangi` | 600 |
| 22 | Akshar | `akshar` | 500 |
| 23 | Sarpanch | `sarpanch` | 600 |
| 24 | Khand | `khand` | 400 |
| 25 | Rajdhani | `rajdhani` | 400 |
| 26 | Vivaha Ink Marathi | `vivaha-ink-marathi` | 400 |
| 27 | Poppins | `poppins` | 400 |
| 28 | Adishila Dev | `adishila-dev` | 400 |
| 29 | Adishila Dev Guru | `adishila-dev-guru` | 400 |
| 30 | Vivaha Refined Marathi | `vivaha-refined-marathi` | 400 |
| 31 | Adishila Letterpress | `adishila-letterpress` | 400 |
| 32 | Vivaha Dramatic Marathi | `vivaha-dramatic-marathi` | 600 |
| 33 | Vivaha Festive Marathi | `vivaha-festive-marathi` | 400 |
| 34 | Vivaha Heritage Serif | `vivaha-heritage-serif` | 400 |
| 35 | Vivaha Antique Marathi | `vivaha-antique-marathi` | 400 |
| 36 | Vivaha Classic Serif | `vivaha-classic-serif` | 400 |

Visual reference: [01–06](references/Fonts-01-06.png) · [07–12](references/Fonts-07-12.png) · [13–18](references/Fonts-13-18.png) · [19–23](references/Fonts-19-23.png) · [24–29](references/Fonts-24-29.png) · [30–36](references/Fonts-30-36.png)
