# Marathi calligraphic fonts — approved collection

23 selected font families, each with the **exact WOFF2 face and weight tested in Marathi Font Studio**, and its original SIL Open Font License 1.1. Seven are independently renamed repaired versions (Inknut Antiqua, Kripa, Madhuban, Matangi, Gotu, Baloo 2, Halant). The 8 flagged families and the unrepaired versions of those seven derivatives are not included.

## Use in a template

From a sibling directory, load the shared CSS:

```html
<link rel="stylesheet" href="../marathi_calligraphic_fonts/fonts.css">
<h1 lang="mr" data-marathi-font="darpan">॥ श्री गणेशाय नमः ॥</h1>
```

The entire folder is portable. Move it into the main engine's static assets and update the path to `fonts.css`; internal font and license paths are relative. The engine can read `manifest.json` to show the 23 font choices, use the exact CSS family/weight, and obtain a font URL and checksum. Only files requested by the chosen stylesheet faces download; do not preload all 23.

Before starting an entrance animation, preload the **chosen** face and wait for it to actually load:

```js
const chosen = { cssFamily: 'MR-darpan', weight: 400 };
await document.fonts.load(chosen.weight + ' 40px "' + chosen.cssFamily + '"', 'श्री क्ष ळ');
```

Always keep Unicode text in complete shaped runs, with `lang="mr"`. Never split Devanagari text into codepoint spans. Use a mask/clip/reveal over an already-shaped word or line. Keep line height generous and check the final layout on narrow phones. Do not force synthetic bold or italic or add letter spacing. The selected weight is the verified default for that family; other weights require fresh QA.

## Verification
Each WOFF2 binary was copied unchanged from the approved Studio version and rechecked with HarfBuzz Marathi shaping. Original approved faces: 142 sample strings. Repaired faces: 170 checks, including श्री, श्र, ळ, क्ष, क्षि, त्र, ज्ञ, vowel marks, commonly broken conjuncts and wedding phrases. All selected files passed the sampled checks. Browser loading and before/after display were checked in Chrome. This is not an exhaustive guarantee for every string, browser version, or physical device. Use modern browsers supporting WOFF2 and Indic OpenType shaping, and test the actual final wedding text and animation when integrating.

## License
Each family has its own OFL.txt and preserved font copyright records. The seven derivatives have independent internal family names; original font credits and licensing remain with them. Retain these files when moving or redistributing the collection. The source URLs and byte hashes appear in the manifest.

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

Visual reference: [01–06](references/Fonts-01-06.png) · [07–12](references/Fonts-07-12.png) · [13–18](references/Fonts-13-18.png) · [19–23](references/Fonts-19-23.png)
