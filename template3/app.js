(() => {
  'use strict';
  performance.mark?.('t3-app-start');

  const STORAGE_KEY = 'prathu_template3_marathi_v3';
  // Touch devices have much smaller compositor memory budgets. Keep the
  // same artwork and reveal timelines, but avoid large off-screen GPU layers.
  const mobileQuery = matchMedia('(max-width: 820px), (pointer: coarse)');
  const mobileSafe = mobileQuery.matches;
  // The crisp-flower art direction belongs to phone-sized viewports only.
  // Do not replace desktop's deliberately defocused foreground flowers.
  const phoneFloral=matchMedia('(max-width: 820px), (pointer: coarse) and (max-height: 600px)').matches;
  if(phoneFloral)document.documentElement.classList.add('t3-phone-floral');
  if (mobileSafe) document.documentElement.classList.add('t3-mobile-safe');
  const openingSharpNames={'bloom_a_1.webp':'bloom_a_6.webp','bloom_a_2.webp':'bloom_b_2.webp','bloom_a_3.webp':'bloom_b_4.webp','bloom_a_4.webp':'bloom_b_3.webp','bloom_a_5.webp':'bloom_b_6.webp'};
  function openingOriginal(path){
    const name=path.split('?')[0].split('/').pop();
    if(phoneFloral&&openingSharpNames[name])return 'assets/sprites/'+openingSharpNames[name]+'?v=edge51';
    return path;
  }
  function openingAsset(path){
    const original=openingOriginal(path);
    return window.T3_OPENING_PACK?.[original.split('?')[0]]||original;
  }
  function assignOpeningImage(im,path){
    const original=openingOriginal(path);
    im.dataset.openingOriginal=original;im.src=openingAsset(original);
  }
  const translateMotion = (x,y) => mobileSafe ? `translate(${x}, ${y})` : `translate3d(${x}, ${y}, 0)`;
  function setPaintVisible(el, alpha) {
    if (!el) return;
    const v=alpha>.001?'1':'0';
    if(el.dataset.renderVisible!==v) el.dataset.renderVisible=v;
  }

  // =========================================================================
  // 1. MARATHI DATE & DAY (वार) AUTO-FORMATTER + PRESET LIBRARY
  // =========================================================================
  const MARATHI_DAYS = [
    'रविवार',
    'सोमवार',
    'मंगळवार',
    'बुधवार',
    'गुरुवार',
    'शुक्रवार',
    'शनिवार',
  ];

  const MARATHI_MONTHS = [
    'जानेवारी',
    'फेब्रुवारी',
    'मार्च',
    'एप्रिल',
    'मे',
    'जून',
    'जुलै',
    'ऑगस्ट',
    'सप्टेंबर',
    'ऑक्टोबर',
    'नोव्हेंबर',
    'डिसेंबर',
  ];

  const DEVANAGARI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];

  function toMarathiDigits(str) {
    return String(str).replace(/\d/g, (d) => DEVANAGARI_DIGITS[Number(d)]);
  }

  function getMarathiDay(isoDate) {
    if (!isoDate) return '';
    const parts = isoDate.split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return '';
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    return MARATHI_DAYS[dt.getDay()] || '';
  }

  function formatMarathiDate(isoDate) {
    if (!isoDate) return '';
    const parts = isoDate.split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
    const [y, m, d] = parts;
    return `${toMarathiDigits(d)} ${MARATHI_MONTHS[m - 1] || ''} ${toMarathiDigits(y)}`;
  }

  // Wording presets directly from the Marathi Wedding Invitation Specification
  const PRESETS = {
    ganeshCaptions: [
      '॥ श्री गणेशाय नमः ॥',
      'श्री गणेशाच्या कृपेने मंगलारंभ',
      'गणपती बाप्पा मोरया!',
    ],
    ganeshMantras: [
      'वक्रतुंड महाकाय सूर्यकोटि समप्रभ।\nनिर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा॥',
      'श्री गणेशाय नमः।\nमंगलमूर्ती मोरया, मंगलकार्यास शुभारंभ॥',
    ],
    familyTexts: [
      '[परिवाराचे नाव] परिवार\nआपणांस सस्नेह आमंत्रित करीत आहे.',
      '[परिवाराचे नाव] परिवाराचे आपणांस सहर्ष निमंत्रण!',
      'आनंदाच्या या मंगलप्रसंगी आपणांस सस्नेह निमंत्रण!',
      '[परिवाराचे नाव] परिवार आपल्या स्वागतास उत्सुक आहे.',
    ],
    coupleTexts: [
      'आमची लाडकी कन्या\n[वधूचे नाव]\nआणि\nआमचे लाडके सुपुत्र\n[वराचे नाव]\nयांचा शुभविवाह सोहळा आयोजित केला आहे.',
      'दोन मनांचा, दोन कुटुंबांचा सुंदर मिलाफ…',
      '[वधूचे नाव] आणि [वराचे नाव] यांच्या शुभविवाहाचे सस्नेह निमंत्रण!',
      'एका नव्या आयुष्याची मंगल सुरुवात…',
    ],
    sakharpudaTexts: [
      'साखरेच्या गोडव्याने\nनात्याची गोड सुरुवात…\n\nसाखरपुडा समारंभास\nआपणांस सस्नेह निमंत्रण!',
      'दोन कुटुंबांच्या नात्याची गोड सुरुवात!',
    ],
    haladTexts: [
      'हळदीचा रंग, आनंदाचा संग…\nया मंगल सोहळ्यास आपली उपस्थिती प्रार्थनीय आहे.',
      'हळदीच्या शुभ रंगात रंगूया!',
      'हळद लागली, आनंदाची चाहूल झाली!',
      'आनंदाचे क्षण एकत्र साजरे करूया!',
    ],
    weddingTexts: [
      '॥ शुभमंगल सावधान ॥\n\n[वधूचे नाव] आणि [वराचे नाव]\nयांच्या शुभविवाह सोहळ्यास\nआपणांस सस्नेह निमंत्रण!',
      'मंगलाष्टकांच्या मंगल स्वरात, नव्या आयुष्याची सुरुवात…',
      'दोन जीवांचा सुंदर मिलाफ, एका नव्या प्रवासाची सुरुवात…',
      'या मंगल क्षणी आपली उपस्थिती आणि शुभाशीर्वाद अपेक्षित आहेत.',
    ],
    receptionTexts: [
      'नव्या नात्याचा आनंद,\nनव्या प्रवासाचा उत्सव…\n\nस्वागत समारंभास आपले सहर्ष स्वागत!',
      'आपल्या उपस्थितीने आमचा आनंद द्विगुणित करावा.',
      'नवदांपत्याच्या स्वागत समारंभास सस्नेह निमंत्रण!',
      'आपली उपस्थिती, आमच्या आनंदाची खरी शोभा!',
    ],
    closingTexts: [
      'आपली उपस्थिती आणि शुभाशीर्वाद\nआमच्यासाठी अनमोल आहेत.\n\nमनःपूर्वक धन्यवाद!',
      'आपल्या सदिच्छा आणि आशीर्वादांनी आमचा आनंद द्विगुणित करावा.\nमनःपूर्वक आभार!',
    ],
    rsvpButtons: ['उपस्थिती कळवा', 'RSVP करा', 'आयोजकांशी संपर्क साधा'],
  };

  function getDefaultData() {
    return {
      ganesh: {
        caption: '॥ श्री गणेशाय नमः ॥',
        captionFont: 'devanagari',
        mantra:
          'वक्रतुंड महाकाय सूर्यकोटि समप्रभ।\nनिर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा॥',
        customImage: '',
      },
      family: {
        heading: 'सस्नेह निमंत्रण',
        senderLine: 'समस्त पटेल परिवाराकडून',
        headingFont: 'devanagari',
        familyName: 'कुलकर्णी व देशमुख',
        text: '[परिवाराचे नाव] परिवार\nआपणांस सस्नेह आमंत्रित करीत आहे.',
      },
      couple: {
        brideName: 'अदिती',
        brideScript: 'Aditi',
        bridePrefix: 'चि. सौ. कां.',
        brideNameFont: 'devanagari',
        brideParents: 'सौ. सुनिता व श्री. प्रदीप देशमुख यांची लाडकी कन्या',
        bridePhoto: '',
        groomName: 'आदित्य',
        groomScript: 'Aditya',
        groomPrefix: 'चि.',
        groomNameFont: 'devanagari',
        groomParents: 'सौ. मंगल व श्री. सुभाष कुलकर्णी यांचे लाडके सुपुत्र',
        groomPhoto: '',
        announcementText:
          'आमची लाडकी कन्या\n[वधूचे नाव]\nआणि\nआमचे लाडके सुपुत्र\n[वराचे नाव]\nयांचा शुभविवाह सोहळा आयोजित केला आहे.',
      },
      events: [
        {
          id: 'sakharpuda',
          kind: 'sakharpuda',
          optional: true,
          enabled: true,
          heading: 'साखरपुडा समारंभ',
          date: '2027-02-12',
          time: 'संध्याकाळी ५:३० वाजता',
          venueName: 'मंगलमूर्ती लॉन्स व सभागृह',
          venueAddress: 'प्रभात रोड, डेक्कन जिमखाना, पुणे – ४११००४',
          dressCode: '',
          mangalashtak: '',
          mapsLink: 'https://maps.google.com/?q=Prabhat+Road+Pune',
          text: 'साखरेच्या गोडव्याने नात्याची गोड सुरुवात…\nसाखरपुडा समारंभास आपणास सस्नेह निमंत्रण!',
        },
        {
          id: 'halad',
          kind: 'halad',
          optional: true,
          enabled: true,
          heading: 'हळदी समारंभ',
          date: '2027-02-13',
          time: 'सकाळी १०:३० वाजता',
          venueName: 'सूर्यवंशी हेरिटेज वाडा अंगण',
          venueAddress: 'कोथरूड, पौड रोड, पुणे – ४११०३८',
          dressCode: 'पिवळा / पारंपरिक पोशाख',
          mangalashtak: '',
          mapsLink: 'https://maps.google.com/?q=Kothrud+Pune',
          text: 'हळदीचा रंग, आनंदाचा संग…\nया मंगल सोहळ्यास आपली उपस्थिती प्रार्थनीय आहे.',
        },
        {
          id: 'wedding',
          kind: 'wedding',
          optional: false,
          enabled: true,
          heading: 'शुभविवाह',
          date: '2027-02-14',
          time: 'दुपारी १२:२८ वाजता',
          venueName: 'श्री सिद्धिविनायक मंगल कार्यालय',
          venueAddress: 'लक्ष्मी रोड, सदाशिव पेठ, पुणे – ४११०३०',
          dressCode: '',
          mangalashtak: '॥ शुभमंगल सावधान ॥',
          mapsLink: 'https://maps.google.com/?q=Sadashiv+Peth+Pune',
          text: '[वधूचे नाव] आणि [वराचे नाव] यांच्या शुभविवाह सोहळ्यास आपणांस सस्नेह निमंत्रण!',
        },
        {
          id: 'reception',
          kind: 'reception',
          optional: true,
          enabled: true,
          heading: 'स्वागत समारंभ',
          date: '2027-02-14',
          time: 'संध्याकाळी ७:०० वाजता',
          venueName: 'रॉयल पॅलेस बॅन्क्वेट्स',
          venueAddress: 'कोरेगाव पार्क, पुणे – ४११००१',
          dressCode: '',
          mangalashtak: '',
          mapsLink: 'https://maps.google.com/?q=Koregaon+Park+Pune',
          text: 'नव्या नात्याचा आनंद, नव्या प्रवासाचा उत्सव…\nस्वागत समारंभास आपले सहर्ष स्वागत!',
        },
      ],
      closing: {
        heading: 'शुभाशीर्वाद व मनःपूर्वक धन्यवाद',
        message:
          'आपली उपस्थिती आणि शुभाशीर्वाद आमच्यासाठी अनमोल आहेत.\nमनःपूर्वक धन्यवाद!',
        brideFamily: 'देशमुख परिवार',
        groomFamily: 'कुलकर्णी परिवार',
      },
      rsvp: {
        enabled: true,
        heading: 'उपस्थिती कळवा',
        message: 'आपल्या आगमनाची आम्ही आतुरतेने वाट पाहत आहोत!',
        contactName: 'श्री. प्रदीप देशमुख / श्री. सुभाष कुलकर्णी',
        mobile: '+91 98220 12345',
        whatsapp: '919822012345',
        buttonText: 'उपस्थिती कळवा',
      },
    };
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return getDefaultData();
      const parsed = JSON.parse(raw);
      const merged = Object.assign(getDefaultData(), parsed);
      // Preserve stored invitation details. Older drafts may not have
      // included the independently editable reception event.
      if(Array.isArray(merged.events)&&!merged.events.some(e=>e.kind==='reception')){
        merged.events.push(getDefaultData().events.find(e=>e.kind==='reception'));
      }
      // The previous demo used Vivek; migrate only the matching legacy pair.
      if (merged.couple?.groomName === 'विवेक' && merged.couple?.groomScript === 'Vivek') {
        merged.couple = {...merged.couple, groomName: 'आदित्य', groomScript: 'Aditya'};
      }
      return merged;
    } catch (_) {
      return getDefaultData();
    }
  }

  function saveData(d) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
    } catch (_) {
      // Ignore quota errors on large custom image uploads
    }
  }

  let data = loadData();

  function interpolateText(template) {
    return String(template || '')
      .replace(/\[परिवाराचे नाव\]/g, data.family.familyName || '')
      .replace(/\[वधूचे नाव\]/g, data.couple.brideName || 'अदिती')
      .replace(/\[वराचे नाव\]/g, data.couple.groomName || 'आदित्य');
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // =========================================================================
  // 2. GOOGLE CALENDAR "SAVE THE DATE" BUILDER
  // =========================================================================
  function buildGoogleCalendarUrl() {
    const wed =
      data.events.find((e) => e.kind === 'wedding') ||
      data.events.find((e) => e.enabled) ||
      data.events[0];

    const rawDate = (wed && wed.date) || '2027-02-14';
    const compact = rawDate.replace(/-/g, '');
    // Default 12:00 PM to 4:00 PM IST (0630Z to 1030Z)
    const dates = `${compact}T063000Z/${compact}T103000Z`;
    const title = `${data.couple.brideName} आणि ${data.couple.groomName} — शुभविवाह सोहळा`;
    const location = wed
      ? [wed.venueName, wed.venueAddress].filter(Boolean).join(', ')
      : 'पुणे';
    const details = wed
      ? `${interpolateText(wed.text)}\n\nमुहूर्त / वेळ: ${wed.time || ''}\nस्थळ: ${location}`
      : 'शुभविवाह सोहळ्यास सस्नेह निमंत्रण!';

    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: title,
      dates,
      details,
      location,
    });
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  }

  // =========================================================================
  // 3. ORNATE BUILT-IN GOLDEN SHREE GANESH SVG
  // =========================================================================
  const DEFAULT_GANESH_SVG = `
    <svg class="t3-ganesh-svg" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="श्री गणेश">
      <defs>
        <linearGradient id="gGold" x1="20" y1="10" x2="100" y2="110" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#e3b85b"/>
          <stop offset="50%" stop-color="#b87e28"/>
          <stop offset="100%" stop-color="#7c4796"/>
        </linearGradient>
      </defs>
      <!-- Crown (Mukut) -->
      <path d="M60 12 L71 26 H49 Z" fill="url(#gGold)"/>
      <path d="M44 30 C49 23 71 23 76 30" stroke="url(#gGold)" stroke-width="3.4" stroke-linecap="round"/>
      <!-- Tilak -->
      <path d="M55 37 Q60 40 65 37" stroke="#c75978" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="60" cy="41.5" r="2.1" fill="#c75978"/>
      <!-- Ears -->
      <path d="M41 40 C26 39 20 53 26 65 C30 72 38 69 41 62" stroke="url(#gGold)" stroke-width="3.5" stroke-linecap="round" fill="rgba(227,184,91,0.16)"/>
      <path d="M79 40 C94 39 100 53 94 65 C90 72 82 69 79 62" stroke="url(#gGold)" stroke-width="3.5" stroke-linecap="round" fill="rgba(227,184,91,0.16)"/>
      <!-- Head & Trunk -->
      <path d="M44 43 C44 33 76 33 76 43 C76 54 67 59 64 68 C62 75 68 81 74 78 C78 76 78 71 74 70" stroke="url(#gGold)" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
      <!-- Eyes -->
      <path d="M49 48 Q52 46 55 48" stroke="#4a236b" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M65 48 Q68 46 71 48" stroke="#4a236b" stroke-width="2.2" stroke-linecap="round"/>
      <!-- Lotus Seat & Body -->
      <path d="M44 69 C35 76 35 93 48 99 C55 102 65 102 72 99 C85 93 85 76 76 69" stroke="url(#gGold)" stroke-width="3.8" stroke-linecap="round" fill="rgba(227,184,91,0.12)"/>
      <path d="M32 104 Q60 112 88 104" stroke="#b87e28" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="60" cy="84" r="3" fill="#c75978" opacity="0.8"/>
    </svg>
  `;

  // =========================================================================
  // 4. DYNAMIC SCENES LIST & CURATED PER-SCENE ASSET CHOREOGRAPHY
  // =========================================================================
  const AMBIENT_TINTS = {
    ganesh:
      'radial-gradient(ellipse at 48% 48%, #fff9fa 0%, #faf5ff 35%, #f2e7fb 67%, #e9d6f5 100%)',
    family:
      'radial-gradient(circle at 50% 46%, rgba(255,248,254,0.6) 0%, rgba(238,214,248,0.42) 65%, rgba(210,175,235,0.46) 100%)',
    bride:
      'radial-gradient(circle at 65% 48%, rgba(255,246,253,0.68) 0%, rgba(234,209,250,0.44) 62%, rgba(206,170,236,0.5) 100%)',
    groom:
      'radial-gradient(circle at 35% 48%, rgba(255,248,255,0.68) 0%, rgba(228,210,252,0.44) 62%, rgba(196,172,240,0.5) 100%)',
    couple:
      'radial-gradient(circle at 50% 50%, rgba(255,246,252,0.66) 0%, rgba(239,210,247,0.45) 62%, rgba(208,168,234,0.5) 100%)',
    sakharpuda:
      'radial-gradient(circle at 50% 48%, rgba(255,245,250,0.68) 0%, rgba(246,210,234,0.46) 64%, rgba(219,174,218,0.5) 100%)',
    halad:
      'radial-gradient(circle at 50% 46%, rgba(255,251,234,0.72) 0%, rgba(249,228,196,0.42) 55%, rgba(222,194,242,0.48) 100%)',
    wedding:
      'radial-gradient(circle at 50% 48%, rgba(255,249,240,0.68) 0%, rgba(239,213,248,0.48) 60%, rgba(200,162,232,0.54) 100%)',
    finale:
      'radial-gradient(ellipse at 50% 48%, #fff8f7 0%, #fcf2fb 39%, #f1e0f7 74%, #e8d2f2 100%)',
    reception:
      'radial-gradient(circle at 50% 48%, rgba(251,244,255,0.6) 0%, rgba(222,198,248,0.48) 62%, rgba(186,154,230,0.54) 100%)',
    closing:
      'radial-gradient(circle at 50% 48%, rgba(255,250,255,0.66) 0%, rgba(236,214,250,0.45) 64%, rgba(206,174,238,0.5) 100%)',
    custom:
      'radial-gradient(circle at 50% 48%, rgba(255,249,255,0.64) 0%, rgba(236,212,248,0.44) 64%, rgba(206,174,236,0.48) 100%)',
  };

  // Curated visual choreography presets for each scene archetype
  // Section 1 (Ganesh): ONLY Image 3 (mandala_lineart, clockwise)
  // Section 2 (Family / Cordial Invitation): ONLY Image 4 (mandala_outer + mandala_inner, anticlockwise)
  // Section 3 (Bride & Groom Introduction): Image 3 (clockwise) + Image 2 (lotus_frame)
  // Rest of sections (Sakharpuda, Halad, Wedding, Reception, Closing, Custom): unchanged!
  const CHOREO = {
    ganesh: {
      chakraX: 0, chakraY: 0, chakraScale: 1.3, chakraSpin: 0,
      lineartOp: 1.0, outerOp: 0.0, innerOp: 0.0, porcelainOp: 0.26,
      frameScale: 0.86, frameOp: 0.0, frameX: 0, frameY: 3,
      cornerOp: 0.0, cornerScale: 1.03,
      portrait: 'none', flowerSpread: 0.0, flowerRot: 0,
    },
    family: {
      // Same position, size and continuously clockwise orientation as Frame 1.
      // The registered paint group handles the color reveal; no separate spinning rings here.
      chakraX: 0, chakraY: 0, chakraScale: 1.30, chakraSpin: 0,
      lineartOp: 1.0, outerOp: 0.0, innerOp: 0.0, porcelainOp: 0.26,
      frameScale: 0.86, frameOp: 0.0, frameX: 0, frameY: -3,
      cornerOp: 0.0, cornerScale: 1.03,
      portrait: 'none', flowerSpread: 0.28, flowerRot: 8,
    },
    bride: {
      // Carry the SAME painted mandala from Frame 2 to the right, without changing spin.
      chakraX: 15.5, chakraY: 0, chakraScale: 1.30, chakraSpin: 0,
      lineartOp: 1.0, outerOp: 0.0, innerOp: 0.0, porcelainOp: 0.0,
      frameScale: 0.82, frameOp: 0.0, frameX: 0, frameY: 3,
      cornerOp: 0.0, cornerScale: 1.04,
      portrait: 'bride', flowerSpread: -0.22, flowerRot: -10,
    },
    groom: {
      // Mirror the same uninterrupted clockwise watercolor mandala.
      chakraX: -15.5, chakraY: 0, chakraScale: 1.30, chakraSpin: 0,
      lineartOp: 1.0, outerOp: 0.0, innerOp: 0.0, porcelainOp: 0.0,
      frameScale: 0.82, frameOp: 0.0, frameX: 0, frameY: -3,
      cornerOp: 0.0, cornerScale: 1.04,
      portrait: 'groom', flowerSpread: 0.22, flowerRot: 12,
    },
    couple: {
      // Frame 5 intentionally shows only the fixed asymmetric border.
      chakraX: -15.5, chakraY: 0, chakraScale: 1.30, chakraSpin: 0,
      lineartOp: 0.0, outerOp: 0.0, innerOp: 0.0, porcelainOp: 0.0,
      frameScale: 1.0, frameOp: 0.0, frameX: 0, frameY: 0,
      cornerOp: 0.0, cornerScale: 1.0,
      portrait: 'none', flowerSpread: 0.1, flowerRot: -5,
    },
    sakharpuda: {
      // Frame 6: one stationary ornate frame, revealed clockwise from 12 o'clock.
      // Hide the original stacked rotating rings and old unmasked frame.
      chakraX: 0, chakraY: 0, chakraScale: 1.28, chakraSpin: 0,
      lineartOp: 0.0, outerOp: 0.0, innerOp: 0.0, porcelainOp: 0.0,
      frameScale: 1.0, frameOp: 0.0, frameX: 0, frameY: 0,
      cornerOp: 0.0, cornerScale: 0.99,
      portrait: 'none', flowerSpread: 0.45, flowerRot: 14,
    },
    halad: {
      // Asymmetric Lavender & Gold 4-Corner Design Box ONLY (replaces mandala lineart & lotus box!)
      chakraX: 0, chakraY: 0, chakraScale: 1.24, chakraSpin: 430,
      lineartOp: 0.0, outerOp: 0.0, innerOp: 0.0, porcelainOp: 0.0,
      frameScale: 0.9, frameOp: 0.0, frameX: 0, frameY: 2,
      cornerOp: 1.0, cornerScale: 1.0,
      portrait: 'none', flowerSpread: -0.15, flowerRot: -12,
    },
    wedding: {
      // Frame 8: separate floral Rococo border; no underlying stacked mandala.
      chakraX: 0, chakraY: 0, chakraScale: 1.32, chakraSpin: 515,
      lineartOp: 0.0, outerOp: 0.0, innerOp: 0.0, porcelainOp: 0.0,
      frameScale: 1.0, frameOp: 0.0, frameX: 0, frameY: 0,
      cornerOp: 0.0, cornerScale: 0.98,
      portrait: 'none', flowerSpread: 0.3, flowerRot: 8,
    },
    finale: {
      chakraX: 0, chakraY: 0, chakraScale: 1.32, chakraSpin: 515,
      lineartOp: 0, outerOp: 0, innerOp: 0, porcelainOp: 0,
      frameScale: 1, frameOp: 0, frameX: 0, frameY: 0,
      cornerOp: 0, cornerScale: .98,
      portrait: 'none', flowerSpread: .05, flowerRot: 0,
    },
    reception: {
      chakraX: 0, chakraY: 0, chakraScale: 1.22, chakraSpin: 590,
      lineartOp: 0.68, outerOp: 0.82, innerOp: 0.4, porcelainOp: 0.0,
      frameScale: 1.0, frameOp: 1.0, frameX: 0, frameY: 0,
      cornerOp: 0.0, cornerScale: 1.01,
      portrait: 'none', flowerSpread: -0.2, flowerRot: -8,
    },
    closing: {
      chakraX: 0, chakraY: 0, chakraScale: 1.28, chakraSpin: 675,
      lineartOp: 0.92, outerOp: 0.58, innerOp: 0.38, porcelainOp: 0.0,
      frameScale: 1.0, frameOp: 1.0, frameX: 0, frameY: 0,
      cornerOp: 0.0, cornerScale: 0.99,
      portrait: 'none', flowerSpread: 0.2, flowerRot: 5,
    },
    custom: {
      chakraX: 0, chakraY: 0, chakraScale: 1.24, chakraSpin: 470,
      lineartOp: 0.72, outerOp: 0.76, innerOp: 0.42, porcelainOp: 0.0,
      frameScale: 1.0, frameOp: 1.0, frameX: 0, frameY: 0,
      cornerOp: 0.0, cornerScale: 1.0,
      portrait: 'none', flowerSpread: 0.15, flowerRot: 6,
    },
  };

  const TEMPLATE3_EVENT_KINDS = new Set(['sakharpuda','halad','wedding','reception']);

  function buildSceneList() {
    const list = [
      { id: 'ganesh', title: 'श्री गणेश वंदना', choreoKey: 'ganesh' },
      { id: 'family', title: data.family.heading || 'सप्रेम निमंत्रण', choreoKey: 'family' },
      { id: 'bride', title: `वधू — ${data.couple.brideName}`, choreoKey: 'bride' },
      { id: 'groom', title: `वर — ${data.couple.groomName}`, choreoKey: 'groom' },
      { id: 'couple', title: data.events.find(e=>e.kind==='sakharpuda' && e.enabled)?.heading || 'वधू-वर परिचय', choreoKey: 'couple' },
    ];

    // Frame five already hosts engagement data. The next frame is Haldi;
    // preserve the approved frame-seven artwork for later copy, without
    // creating a duplicate Haldi event or depending on engagement's toggle.
    const haldi = data.events.find(ev => ev.kind === 'halad' && ev.enabled);
    if (haldi) list.push({id:`ev-${haldi.id}`,title:haldi.heading || 'हळदी समारंभ',choreoKey:'sakharpuda',event:haldi});
    const wedding = data.events.find(ev => ev.kind === 'wedding' && ev.enabled);
    list.push({id:'frame7-design',title:wedding?.mangalHeading || 'मंगलाष्टक',choreoKey:'halad',event:wedding});
    const reception=data.events.find(ev=>ev.kind==='reception'&&ev.enabled);
    if(reception)list.push({id:`ev-${reception.id}`,title:reception.heading||'स्वागत समारंभ',choreoKey:'wedding',event:reception});

    list.push({
      id: 'finale',
      title: 'शुभमंगल',
      choreoKey: 'finale',
    });

    return list;
  }

  let scenes = buildSceneList();

  // =========================================================================
  // 5. DOM REFERENCES & SCENE CONTENT RENDERER
  // =========================================================================
  const preloader = document.getElementById('t3-preloader');
  const loaderBar=document.getElementById('t3-preloader-bar');
  let loaderPercent=9;
  function updateLoader(percent){
    loaderPercent=Math.max(loaderPercent,Math.min(100,percent));
    if(loaderBar)loaderBar.style.width=loaderPercent+'%';
  }

  const progressRibbon = document.getElementById('t3-progress-ribbon');
  const chapterRail = document.getElementById('t3-chapter-rail');
  const ambientTint = document.getElementById('t3-ambient-tint');
  const scenesHost = document.getElementById('t3-scenes-host');
  const finaleDrift = document.getElementById('t3-finale-drift');

  const assetCorner = document.getElementById('asset-corner-frame');
  const frame5Border = document.getElementById('t3-frame5-border');
  const frame6Sweep = document.getElementById('t3-frame6-sweep');
  const frame6Art = document.getElementById('t3-frame6-art');
  const frame6PhoneArt=document.getElementById('t3-frame6-phone-art');
  const frame6PhoneCanvas=document.getElementById('t3-frame6-phone-reveal');
  const frame8Border = document.getElementById('t3-frame8-border');
  const cfTl = document.getElementById('cf-tl');
  const cfTr = document.getElementById('cf-tr');
  const cfBl = document.getElementById('cf-bl');
  const cfBr = document.getElementById('cf-br');
  const chakraHub = document.getElementById('chakra-hub');
  const chakraPorcelain = document.getElementById('chakra-porcelain');
  const revealHalo = document.getElementById('t3-reveal-halo');
  const ringLineart = document.getElementById('asset-mandala-lineart');
  const mandalaPaint = document.getElementById('asset-mandala-paint');
  const ringOuter = document.getElementById('asset-mandala-outer');
  const ringInner = document.getElementById('asset-mandala-inner');
  const portraitWrap = document.getElementById('chakra-portrait-wrap');
  const portraitBride = document.getElementById('portrait-bride');
  const portraitGroom = document.getElementById('portrait-groom');
  const frameHub = document.getElementById('frame-hub');
  const depthBackHost = document.getElementById('t3-depth-back');
  const depthFrontHost = document.getElementById('t3-depth-front');

  let sceneEls = [];
  let railDots = [];
  let openingContentMetrics=[], openingContentObserver;
  // Fit the independent upright content to the measured inner circular
  // aperture, rather than sizing it independently from the mandala.
  function measureOpeningContent(m){
    const w=m.el.offsetWidth,h=m.el.offsetHeight;
    if(!w||!h)return;
    let radius=0;
    const ink=m.el.classList.contains('t3-ganesh-intro')?ganeshInkState:familyInkState;
    for(const c of m.el.children){
      const x=c.offsetLeft-w/2,y=c.offsetTop-h/2;
      const original=ink?.original;
      if(c===ink?.el && original?.data && ink.canvas.offsetWidth && ink.canvas.offsetHeight){
        // The canvas has transparent margins and irregular letter flourishes.
        // Measure the furthest actual ink pixel, not all four empty corners.
        const ox=x+ink.canvas.offsetLeft,oy=y+ink.canvas.offsetTop;
        const sx=ink.canvas.offsetWidth/original.width,sy=ink.canvas.offsetHeight/original.height;
        const rgba=original.data;
        for(let row=0;row<original.height;row++){
          for(let col=0;col<original.width;col++){
            if(rgba[(row*original.width+col)*4+3]<16)continue;
            radius=Math.max(radius,Math.hypot(ox+col*sx,oy+row*sy));
          }
        }
        radius+=1; // antialiasing cushion
      }else{
        // Ordinary text, icon and divider boxes are conservatively bounded.
        for(const xx of [x,x+c.offsetWidth])
          for(const yy of [y,y+c.offsetHeight])
            radius=Math.max(radius,Math.hypot(xx,yy));
      }
    }
    m.radius=radius||Math.hypot(w,h)/2;
    m.inkSource=ink?.original;
  }
  function setupOpeningContentFit(){
    openingContentObserver?.disconnect();
    openingContentMetrics=[...scenesHost.querySelectorAll('.t3-ganesh-intro,.t3-family-intro')].map(el=>({el,radius:0,inkSource:null}));
    if(!phoneFloral)return;
    const measure=()=>openingContentMetrics.forEach(measureOpeningContent);
    measure();
    if(typeof ResizeObserver!=='undefined'){
      openingContentObserver=new ResizeObserver(measure);
      for(const m of openingContentMetrics){
        openingContentObserver.observe(m.el);
        for(const c of m.el.children)openingContentObserver.observe(c);
      }
    }
    document.fonts?.ready.then(measure);
  }

  function renderEngagementHtml(ev) {
    if (!ev || !ev.enabled) return '<div class="t3-frame5-open-center" aria-hidden="true"></div>';
    const heading = ev.heading || 'साखरपुडा समारंभ';
    const sections = [
      ['वार',getMarathiDay(ev.date),'day'],
      ['दिनांक',formatMarathiDate(ev.date),'date'],
      ['वेळ',toMarathiDigits(ev.time || ''),'time']
    ].filter(([,value])=>value);
    const icons={
      day:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/>',
      date:'<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v5m8-5v5M4 10h16m-11 5h2m3 0h2m-7 3h2"/>',
      time:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
    };
    const divider=`<svg class="t3-engagement-divider" viewBox="0 0 200 25" fill="none" aria-hidden="true"><path d="M2 12.5H77m46 0h75" stroke="currentColor" stroke-width=".8"/><path d="M100 2C106 9 106 17 100 23C94 17 94 9 100 2ZM100 23C88 18 84 11 84 7C92 7 97 14 100 23ZM100 23C112 18 116 11 116 7C108 7 103 14 100 23Z" stroke="currentColor" stroke-width="1.2"/><circle cx="81" cy="12.5" r="1.8" fill="currentColor"/><circle cx="119" cy="12.5" r="1.8" fill="currentColor"/></svg>`;
    // Small, independent floral ornaments use the original template blooms;
    // their proportions stay intact on both compact and wide detail plaques.
    const detailBouquet=(side)=>`<span class="t3-detail-bouquet t3-detail-bouquet-${side}" aria-hidden="true">
      <svg class="t3-detail-leaves" viewBox="0 0 100 65" fill="none">
        <path d="M8 56Q31 18 86 9M38 40Q63 44 93 33" stroke="#b88a4e" stroke-width="1.9" stroke-linecap="round"/>
        <path d="M23 37Q15 21 24 13Q33 24 23 37ZM42 24Q38 10 50 4Q57 15 42 24ZM59 16Q71 1 83 3Q78 16 59 16Z" fill="#ece2f6" stroke="#b98e51" stroke-width="1.3"/>
        <path d="M31 34Q47 30 53 38Q43 44 31 34ZM63 41Q70 27 80 29Q78 40 63 41ZM77 38Q88 42 96 35Q87 30 77 38Z" fill="#f3ddc0" stroke="#b98e51" stroke-width="1.2"/>
        <circle cx="88" cy="9" r="2.4" fill="#d3a968"/><circle cx="94" cy="33" r="2" fill="#d3a968"/>
      </svg>
      <img class="t3-detail-flower t3-detail-flower-pink" src="assets/sprites/bloom_b_4.webp?v=edge51" alt="">
      <img class="t3-detail-flower t3-detail-flower-lavender" src="assets/sprites/bloom_b_1.webp?v=edge51" alt="">
    </span>`;
    const inkLine=(text,cls)=>text?`<p class="t3-engagement-ink ${cls}" data-letter-reveal="true" dir="auto" aria-label="${escapeHtml(text)}"><span class="t3-ink-source">${escapeHtml(text)}</span><canvas aria-hidden="true"></canvas></p>`:'';
    return `<article class="t3-engagement-content" aria-label="साखरपुडा समारंभ">
      <h2 class="t3-engagement-title t3-engagement-ink" dir="auto" aria-label="${escapeHtml(heading)}">
        <span class="t3-ink-source">${escapeHtml(heading)}</span><canvas aria-hidden="true"></canvas>
        <span class="t3-family-plating" aria-hidden="true"><span class="t3-family-glint"></span></span>
      </h2>
      <div class="t3-engagement-rule" data-engagement-enter="0">${divider}</div>
      <div class="t3-engagement-cards">
        ${sections.map(([label,value,kind],i)=>`<div class="t3-engagement-card t3-engagement-card-${kind}" data-engagement-enter="${i+1}">${detailBouquet("start")}${detailBouquet("end")}<svg class="t3-engagement-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[kind]}</svg><span class="t3-engagement-label">${label}</span><strong dir="auto">${escapeHtml(value)}</strong></div>`).join('')}
      </div>
      <div class="t3-engagement-rule" data-engagement-enter="4">${divider}</div>
      <div class="t3-engagement-venue" data-engagement-enter="5">
        ${detailBouquet("start")}${detailBouquet("end")}
        <h3><span aria-hidden="true">❈</span> कार्यस्थळ <span aria-hidden="true">❈</span></h3>
        ${inkLine(ev.venueName,'t3-engagement-venue-name')}
        ${inkLine(ev.venueAddress,'t3-engagement-address')}
      </div>
    </article>`;
  }

  // Register the whole engagement composition to the visible SVG's
  // actual dimensions. This remains correct across orientation changes,
  // shallow laptop windows, browser zoom, and editable text length.
  let engagementFitObserver=null;
  let engagementFitCleanup=null;
  function setupEngagementFit(){
    engagementFitObserver?.disconnect();
    engagementFitCleanup?.();
    const content=scenesHost.querySelector('.t3-engagement-content');
    const artwork=[...frame5Border.querySelectorAll(':scope > .f5-art')];
    if(!content||!artwork.length)return;
    let scheduled=0;
    const fit=()=>{
      scheduled=0;
      if(!content.isConnected)return;
      const art=artwork.find(el=>el.clientWidth>0&&el.clientHeight>0);
      if(!art)return;
      const portrait=art.classList.contains('f5-portrait');
      // SVG inner paths: landscape (170..950,140..620); portrait
      // (117..623,115..1125). Leave room for ornaments, bouquet tips
      // and the rounded corners, rather than just fitting the outer box.
      const safeWidth=art.clientWidth*(portrait?.64:.61);
      const safeHeight=art.clientHeight*(portrait?.72:.54);
      const naturalW=Math.max(content.offsetWidth,content.scrollWidth);
      const naturalH=Math.max(content.offsetHeight,content.scrollHeight);
      if(!naturalW||!naturalH)return;
      const scale=Math.min(1,safeWidth/naturalW,safeHeight/naturalH);
      content.style.setProperty('--engagement-fit',scale.toFixed(5));
      content.dataset.fitScale=scale.toFixed(5);
      content.dataset.fitOrientation=portrait?'portrait':'landscape';
    };
    const queue=()=>{if(!scheduled)scheduled=requestAnimationFrame(fit);};
    fit();
    if(typeof ResizeObserver!=='undefined'){
      engagementFitObserver=new ResizeObserver(queue);
      [content,...artwork].forEach(el=>engagementFitObserver.observe(el));
    }
    window.addEventListener('resize',queue,{passive:true});
    engagementFitCleanup=()=>{window.removeEventListener('resize',queue);if(scheduled)cancelAnimationFrame(scheduled);};
    document.fonts?.ready.then(queue).catch(()=>{});
  }

  // Each decorative panel has a fixed, clear text aperture. Size its live
  // text to that aperture instead of guessing from the viewport.
  let haldiFitObserver=null;
  function setupHaldiFit(){
    haldiFitObserver?.disconnect();
    const plaque=scenesHost.querySelector('.t3-haldi-plaque');
    if(!plaque)return;
    const fit=()=>{
      if(!plaque.isConnected||!plaque.clientWidth)return;
      plaque.querySelectorAll('.t3-haldi-field').forEach(field=>{
        const css=getComputedStyle(field);
        const availW=field.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight)-2;
        const availH=field.clientHeight-4;
        if(availW<=0||availH<=0)return;
        const children=[...field.children].filter(el=>getComputedStyle(el).display!=='none');
        const gap=parseFloat(css.rowGap)||0;
        let size=Math.min(23, plaque.clientWidth*.047);
        if(field.classList.contains('t3-haldi-time'))size*=.94;
        // Keep the true glyph bounds within both the horizontal cell and
        // the interior height. Run again after font load and every resize.
        for(let i=0;i<28;i++){
          field.style.setProperty('--haldi-fitted-font',size.toFixed(2)+'px');
          const measured=(el,axis)=>{
            const c=getComputedStyle(el), isWidth=axis==='width';
            return Math.max(0,parseFloat(c[axis])||0,
              (isWidth?el.offsetWidth:el.offsetHeight)||0,
              (isWidth?el.scrollWidth:el.scrollHeight)||0);
          };
          const w=Math.max(0,...children.flatMap(el=>[measured(el,'width'),...Array.from(el.querySelectorAll('span')).map(x=>measured(x,'width'))]));
          const h=children.reduce((sum,el)=>sum+measured(el,'height'),0)+gap*Math.max(0,children.length-1);
          if(w<=availW&&h<=availH)break;
          size*=Math.min(.94,availW/Math.max(1,w),availH/Math.max(1,h));
          size=Math.max(5,size);
        }
      });
      plaque.dataset.fitReady='true';
    };
    // Layout dimensions are stable even while the opacity and transforms animate.
    fit();
    if(typeof ResizeObserver!=='undefined'){
      haldiFitObserver=new ResizeObserver(fit);haldiFitObserver.observe(plaque);
    }
    document.fonts?.ready.then(fit).catch(()=>{});
  }

  function renderHaldiHtml(ev) {
    if(!ev || !ev.enabled)return '<div class="t3-frame6-open-center" aria-hidden="true"></div>';
    const heading=ev.heading || 'हळदी समारंभ';
    const exact=heading.trim()==='हळदी समारंभ';
    const bits=formatMarathiDate(ev.date).split(' ');
    const dateNum=bits.shift() || '';
    const dateRest=bits.join(' ');
    const time=toMarathiDigits(ev.time || '');
    const timeMatch=time.match(/^(.+?)\s+([०-९]+[:.][०-९]+.*)$/u);
    const timeHtml=timeMatch
      ? `<span>${escapeHtml(timeMatch[1])}</span><span>${escapeHtml(timeMatch[2])}</span>`
      : escapeHtml(time);
    return `<article class="t3-haldi-details" aria-label="${escapeHtml(heading)}">
      <div class="t3-haldi-heading-block">
        <h2 class="t3-haldi-heading t3-engagement-ink" dir="auto" ${exact?'data-artwork="assets/frame6/haldi-title.webp?v=edge51"':''} aria-label="${escapeHtml(heading)}"><span class="t3-ink-source">${escapeHtml(heading)}</span><canvas aria-hidden="true"></canvas><span class="t3-family-plating" aria-hidden="true"><span class="t3-family-glint"></span></span></h2>
        <img class="t3-haldi-flourish" src="assets/frame6/haldi-flourish.webp?v=edge51" alt="">
      </div>
      <div class="t3-haldi-plaque" data-haldi-enter="0">
        <img class="t3-haldi-plaque-art" src="assets/frame6/haldi-details.webp?v=edge51" alt="">
        <div class="t3-haldi-plaque-fields">
          <div class="t3-haldi-field" data-haldi-enter="1"><strong>${escapeHtml(getMarathiDay(ev.date))}</strong></div>
          <div class="t3-haldi-field t3-haldi-date" data-haldi-enter="2"><strong>${escapeHtml(dateNum)}</strong><span>${escapeHtml(dateRest)}</span></div>
          <div class="t3-haldi-field t3-haldi-time" data-haldi-enter="3"><strong>${timeHtml}</strong></div>
        </div>
      </div>
      <div class="t3-haldi-venue-band" data-haldi-enter="4"><img src="assets/frame6/haldi-venue.webp?v=edge51" alt=""><h3>कार्यस्थल</h3></div>
      <div class="t3-haldi-venue-copy" data-haldi-enter="5">
        <p class="t3-haldi-venue-name" dir="auto">${escapeHtml(ev.venueName || '')}</p>
        <p class="t3-haldi-address" dir="auto">${escapeHtml(ev.venueAddress || '')}</p>
      </div>
    </article>`;
  }

  function mangalSaveDateUrl(ev){
    const raw=ev.date||'';
    if(!/^\d{4}-\d{2}-\d{2}$/.test(raw))return '';
    const date=new Date(raw+'T00:00:00Z');
    if(Number.isNaN(date.getTime()))return '';
    const compact=raw.replace(/-/g,'');
    const next=new Date(date);next.setUTCDate(next.getUTCDate()+1);
    let dates=compact+'/'+next.toISOString().slice(0,10).replace(/-/g,'');
    const time=String(ev.time||'').replace(/[०-९]/g,c=>String('०१२३४५६७८९'.indexOf(c)));
    const match=time.match(/(\d{1,2})[:.](\d{2})/);
    if(match){
      let h=Number(match[1]),m=Number(match[2]);
      if(/दुपारी|संध्याकाळी|रात्री|\bpm\b/i.test(time)&&h<12)h+=12;
      if(/सकाळी|पहाटे|\bam\b/i.test(time)&&h===12)h=0;
      if(h<24&&m<60){
        const start=new Date(date);start.setUTCHours(h,m,0,0);
        const end=new Date(start.getTime()+60*60000);
        const stamp=d=>d.toISOString().slice(0,19).replace(/[-:]/g,'');
        dates=stamp(start)+'/'+stamp(end);
      }
    }
    const venue=[ev.venueName,ev.venueAddress].filter(Boolean).join(', ');
    return 'https://calendar.google.com/calendar/render?'+new URLSearchParams({
      action:'TEMPLATE',text:`${data.couple.brideName} आणि ${data.couple.groomName} — ${ev.mangalHeading || 'मंगलाष्टक'}`,
      dates,ctz:'Asia/Kolkata',location:venue,details:`${ev.mangalashtak || ''}\nमुहूर्त: ${ev.time||''}\n${venue}`
    }).toString();
  }

  let mangalFitObserver=null;
  function setupMangalFit(){
    mangalFitObserver?.disconnect();
    const plaque=scenesHost.querySelector('.t3-mangal-dates');
    if(!plaque)return;
    const fit=()=>{
      if(!plaque.isConnected||!plaque.clientWidth)return;
      plaque.querySelectorAll(':scope > div').forEach(cell=>{
        const children=[...cell.children];
        children.forEach(el=>el.style.removeProperty('font-size'));
        const sizes=children.map(el=>parseFloat(getComputedStyle(el).fontSize));
        const gap=parseFloat(getComputedStyle(cell).rowGap)||0;
        for(let scale=1,attempt=0;attempt<18;attempt++){
          children.forEach((el,i)=>el.style.fontSize=Math.max(6,sizes[i]*scale).toFixed(2)+'px');
          const height=children.reduce((a,el)=>a+Math.max(el.offsetHeight,el.scrollHeight),0)+gap*(children.length-1);
          const width=Math.max(...children.map(el=>Math.max(el.offsetWidth,el.scrollWidth)));
          if(height<=cell.clientHeight-2&&width<=cell.clientWidth-2)break;
          scale*=Math.min(.96,(cell.clientHeight-2)/Math.max(1,height),(cell.clientWidth-2)/Math.max(1,width));
        }
      });
    };
    fit();
    if(typeof ResizeObserver!=='undefined'){mangalFitObserver=new ResizeObserver(fit);mangalFitObserver.observe(plaque);}
    document.fonts?.ready.then(fit).catch(()=>{});
  }

  // Frame 9: the actual live lettering is layered into a softly bevelled
  // metallic wordmark. Overlapping local seeds reveal neighbouring areas
  // in an organic wave while the entire lettering recedes in perspective.
  let thankStart=null,thankDone=false,thankWasActive=false;
  function renderThankYou(){
    const seeds=[];
    for(let col=0;col<10;col++){
      for(let row=0;row<3;row++){
        const x=92+col*75+Math.sin(col*2.3+row*1.4)*13;
        const y=70+row*70+Math.cos(col*1.7+row)*14;
        const delay=.22+Math.abs(x-255)/470*.95+Math.abs(y-125)/240*.39+((col*7+row*11)%11)*.025;
        seeds.push('<circle class="t3-thank-seed" cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="0" fill="url(#t3-thank-seed-soft)" data-delay="'+delay.toFixed(3)+'"/>');
      }
    }
    const depth=Array.from({length:8},(_,n)=>'<use href="#t3-thank-glyphs" x="'+((8-n)*.54).toFixed(2)+'" y="'+((8-n)*.83).toFixed(2)+'" fill="url(#t3-thank-depth)" stroke="#6b3456" stroke-width=".7"/>').join('');
    return `<article class="t3-thank-content" aria-label="Thank You">
      <h2 class="t3-thank-heading">
        <span class="t3-thank-a11y">Thank You</span>
        <svg class="t3-thank-art" viewBox="0 0 860 300" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <text id="t3-thank-glyphs" x="430" y="179" text-anchor="middle" font-family="Great Vibes, Cormorant Garamond, cursive" font-size="181" font-weight="400" textLength="690" lengthAdjust="spacingAndGlyphs">Thank You</text>
            <linearGradient id="t3-thank-face" x1="0" y1="0" x2="0.13" y2="1">
              <stop offset="0" stop-color="#fbe2ad"/><stop offset=".21" stop-color="#c69260"/><stop offset=".36" stop-color="#ffefd1"/><stop offset=".48" stop-color="#dfa0a5"/><stop offset=".66" stop-color="#b05b80"/><stop offset=".84" stop-color="#7a305f"/><stop offset="1" stop-color="#9f5a76"/>
            </linearGradient>
            <linearGradient id="t3-thank-depth" x1="0" y1="0" x2=".7" y2="1">
              <stop stop-color="#a46f54"/><stop offset=".5" stop-color="#ac6a83"/><stop offset="1" stop-color="#502542"/>
            </linearGradient>
            <linearGradient id="t3-thank-rim" x1="0" y1="0" x2="1" y2="1">
              <stop stop-color="#9c633b"/><stop offset=".35" stop-color="#ffedbe"/><stop offset=".6" stop-color="#bd8552"/><stop offset="1" stop-color="#7f493c"/>
            </linearGradient>
            <!-- A single narrow cool-silver comet, clipped to the real
                 calligraphy. Transparent tips let its loop cross the
                 lettering continuously without a flash at the reset. -->
            <linearGradient id="t3-thank-reflection" gradientUnits="userSpaceOnUse" x1="0" y1="120" x2="122" y2="101">
              <stop offset="0" stop-color="#e1e9f4" stop-opacity="0"/>
              <stop offset=".23" stop-color="#b8cce5" stop-opacity=".10"/>
              <stop offset=".55" stop-color="#d0ddeb" stop-opacity=".34"/>
              <stop offset=".76" stop-color="#f0f5ff" stop-opacity=".83"/>
              <stop offset=".83" stop-color="#ffffff" stop-opacity="1"/>
              <stop offset=".91" stop-color="#e6f1ff" stop-opacity=".46"/>
              <stop offset="1" stop-color="#e1e9f4" stop-opacity="0"/>
              <animateTransform attributeName="gradientTransform" type="translate" from="-145 0" to="865 0" dur="5.2s" calcMode="linear" repeatCount="indefinite"/>
            </linearGradient>
            <filter id="t3-thank-silver-glow" x="-8%" y="-20%" width="116%" height="140%" color-interpolation-filters="sRGB">
              <feGaussianBlur in="SourceGraphic" stdDeviation="2" result="halo"/>
              <feMerge><feMergeNode in="halo"/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
            <radialGradient id="t3-thank-seed-soft"><stop offset="0" stop-color="white"/><stop offset=".79" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient>
            <mask id="t3-thank-organic-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="860" height="300" style="mask-type:alpha">${seeds.join('')}</mask>
          </defs>
          <g class="t3-thank-lettering" mask="url(#t3-thank-organic-mask)">
            <g class="t3-thank-extrusion">${depth}</g>
            <use href="#t3-thank-glyphs" fill="url(#t3-thank-face)" stroke="url(#t3-thank-rim)" stroke-width="1.45" paint-order="stroke fill" stroke-linejoin="round"/>
            <g class="t3-thank-reflection">
              <use href="#t3-thank-glyphs" fill="url(#t3-thank-reflection)" opacity=".64"/>
              <use href="#t3-thank-glyphs" fill="none" stroke="url(#t3-thank-reflection)" stroke-width="1.6" stroke-linejoin="round" filter="url(#t3-thank-silver-glow)"/>
            </g>
          </g>
        </svg>
      </h2>
      <svg class="t3-thank-ornament" viewBox="0 0 300 40" fill="none" aria-hidden="true">
        <path d="M8 22C44 4 85 38 133 21M292 22C256 4 215 38 167 21" stroke="#bd965c" stroke-width="1.4" stroke-linecap="round"/>
        <path d="M150 5Q166 17 150 34Q134 17 150 5ZM150 34Q129 31 125 15Q140 15 150 34ZM150 34Q171 31 175 15Q160 15 150 34Z" stroke="#b78e57" stroke-width="1.5" fill="#fbe8e5"/>
        <path d="M3 22l4-4 4 4-4 4zM289 22l4-4 4 4-4 4z" fill="#c4a16c"/>
      </svg>
    </article>`;
  }

  function updateThankYou(now,progress){
    const index=scenes.findIndex(sc=>sc.id==='finale');
    const root=sceneEls[index]?.querySelector('.t3-thank-content');
    if(!root)return;
    const local=progress-index;
    if(local<-.96){
      if(thankWasActive||thankDone){
        thankStart=null;thankDone=false;thankWasActive=false;root.dataset.thankProgress='0';
        root.classList.remove('thank-settled');
        ['--thank-z','--thank-phone-scale','--thank-tilt','--thank-blur','--thank-opacity','--thank-ornament'].forEach(k=>root.style.removeProperty(k));
        root.querySelectorAll('.t3-thank-seed').forEach(circle=>circle.setAttribute('r','0'));
      }
      return;
    }
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(local>-.36&&thankStart===null){thankStart=now;thankWasActive=true;}
    if(thankStart===null||thankDone)return;
    const age=reduced?10:Math.max(0,(now-thankStart)/1000);
    const approach=clamp01(age/3.55);
    // Ease the enormous near-camera letters into their final medium scale.
    const retreat=1-Math.pow(1-approach,3);
    const z=420*(1-retreat);
    root.style.setProperty('--thank-z',z.toFixed(2)+'px');
    root.style.setProperty('--thank-phone-scale',(1+1.45*(1-retreat)).toFixed(4));
    root.style.setProperty('--thank-tilt',(13*(1-retreat)).toFixed(2)+'deg');
    root.style.setProperty('--thank-blur',(3.5*Math.pow(1-approach,3)).toFixed(2)+'px');
    root.style.setProperty('--thank-opacity',smoothstep(clamp01(age/.45)).toFixed(3));
    root.style.setProperty('--thank-ornament',smoothstep(clamp01((age-2.65)/1.1)).toFixed(3));
    root.querySelectorAll('.t3-thank-seed').forEach(circle=>{
      const phase=smoothstep(clamp01((age-Number(circle.dataset.delay))/.95));
      circle.setAttribute('r',(phase*112).toFixed(2));
    });
    root.dataset.thankProgress=clamp01(age/3.75).toFixed(3);
    if(age>=3.75){thankDone=true;root.classList.add('thank-settled');}
    else root.classList.remove('thank-settled');
  }

  // Frame 8: reception is a separate editable event, with a calm royal
  // violet palette, champagne gold numerals and a single fine-lined band.
  let receptionInk=null,receptionStart=null,receptionDone=false;
  let receptionFitObserver=null,receptionFitCleanup=null;
  function renderReceptionHtml(ev){
    const title=ev.heading||'स्वागत समारंभ';
    const date=formatMarathiDate(ev.date).split(' '),dayNum=date.shift()||'',dateRest=date.join(' ');
    const copy=interpolateText(ev.text||'');
    const venue=[ev.venueName,ev.venueAddress].filter(Boolean).join(', ');
    let maps='';
    try{const u=new URL(ev.mapsLink||'');if(u.protocol==='https:'&&['maps.google.com','maps.app.goo.gl','www.google.com','google.com'].includes(u.hostname))maps=u.href;}catch{}
    if(!maps&&venue)maps='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(venue);
    const rule=`<svg viewBox="0 0 320 36" fill="none" aria-hidden="true">
      <path d="M4 20H88Q112 20 135 14M316 20H232Q208 20 185 14M36 20Q56 9 77 20M284 20Q264 9 243 20" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
      <path d="M160 3L169 18L160 33L151 18Z" fill="#f1d6aa" stroke="currentColor" stroke-width="1.1"/>
      <path d="M160 18Q144 1 139 10Q137 20 160 18ZM160 18Q176 1 181 10Q183 20 160 18Z" fill="none" stroke="currentColor" stroke-width="1.3"/>
      <circle cx="128" cy="20" r="1.8" fill="currentColor"/><circle cx="192" cy="20" r="1.8" fill="currentColor"/>
      </svg>`;
    const pin='<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 2a8 8 0 0 0-8 8c0 6 8 12 8 12s8-6 8-12a8 8 0 0 0-8-8Zm0 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6Z"/></svg>';
    return `<article class="t3-reception-content" aria-label="${escapeHtml(title)}">
      <h2 class="t3-reception-heading t3-engagement-ink" dir="auto" aria-label="${escapeHtml(title)}"><span class="t3-ink-source">${escapeHtml(title)}</span><canvas aria-hidden="true"></canvas><span class="t3-family-plating" aria-hidden="true"><span class="t3-family-glint"></span></span></h2>
      <div class="t3-reception-rule" data-reception-enter="0">${rule}</div>
      ${copy?`<p class="t3-reception-message" data-reception-enter="1" dir="auto">${escapeHtml(copy)}</p>`:''}
      <div class="t3-reception-schedule" data-reception-enter="2" aria-label="वार दिनांक वेळ">
        <div class="t3-reception-field t3-reception-day" data-reception-enter="3"><span>वार</span><strong>${escapeHtml(getMarathiDay(ev.date))}</strong></div>
        <div class="t3-reception-field t3-reception-date" data-reception-enter="4"><span>दिनांक</span><strong>${escapeHtml(dayNum)}</strong><b>${escapeHtml(dateRest)}</b></div>
        <div class="t3-reception-field t3-reception-time" data-reception-enter="5"><span>वेळ</span><strong>${escapeHtml(toMarathiDigits(ev.time||'')).replace(/^(दुपारी|सकाळी|संध्याकाळी|पहाटे|रात्री)\s+/, '$1<br>')}</strong></div>
      </div>
      <section class="t3-reception-venue" data-reception-enter="6">
        <div class="t3-reception-venue-title"><i></i><h3>कार्यस्थल</h3><i></i></div>
        <p class="t3-reception-venue-name" data-reception-enter="7" dir="auto">${escapeHtml(ev.venueName||'')}</p>
        <p class="t3-reception-address" data-reception-enter="8" dir="auto">${escapeHtml(ev.venueAddress||'')}</p>
        ${maps?`<a class="t3-reception-map" data-reception-enter="9" href="${escapeHtml(maps)}" target="_blank" rel="noopener noreferrer">${pin}<span>Google Maps</span></a>`:''}
      </section>
    </article>`;
  }

  function setupReceptionFit(){
    receptionFitObserver?.disconnect();receptionFitCleanup?.();
    const content=scenesHost.querySelector('.t3-reception-content');
    if(!content)return;
    const arts=[...frame8Border.querySelectorAll(':scope > .f5-art')];
    let task=0;
    const fit=()=>{
      task=0;if(!content.isConnected)return;
      const art=arts.find(a=>a.clientWidth&&a.clientHeight);if(!art)return;
      const portrait=art.classList.contains('f5-portrait');
      const w=Math.max(content.offsetWidth,content.scrollWidth),h=Math.max(content.offsetHeight,content.scrollHeight);
      if(!w||!h)return;
      const scale=Math.min(1,art.clientWidth*(portrait?.64:.61)/w,art.clientHeight*(portrait?.69:.58)/h);
      content.style.setProperty('--reception-fit',scale.toFixed(5));content.dataset.fitScale=scale.toFixed(5);content.dataset.fitOrientation=portrait?'portrait':'landscape';
    };
    const queue=()=>{if(!task)task=requestAnimationFrame(fit);};
    fit();
    if(typeof ResizeObserver!=='undefined'){receptionFitObserver=new ResizeObserver(queue);[content,...arts].forEach(x=>receptionFitObserver.observe(x));}
    window.addEventListener('resize',queue,{passive:true});receptionFitCleanup=()=>{window.removeEventListener('resize',queue);if(task)cancelAnimationFrame(task);};
    document.fonts?.ready.then(queue).catch(()=>{});
  }

  function updateReception(now,progress){
    const index=scenes.findIndex(sc=>sc.event?.kind==='reception');
    const r=sceneEls[index]?.querySelector('.t3-reception-content');
    if(!r||!receptionInk)return;
    const local=progress-index,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(local<=-.96){
      if(receptionStart!==null||receptionDone){
        receptionStart=null;receptionDone=false;window.Template3Ink?.setProgress(receptionInk,0);
        r.querySelectorAll('[data-reception-enter]').forEach(el=>el.style.opacity='0');
      }
      return;
    }
    if(local>=.75||reduced)receptionDone=true;
    if(local>-.45&&local<.75&&receptionStart===null&&!receptionDone)receptionStart=now;
    const age=receptionDone?12:receptionStart===null?0:(now-receptionStart)/1000;
    window.Template3Ink?.setProgress(receptionInk,clamp01((age-.35)/3.0));
    const starts=[2.8,3.05,3.35,3.62,3.92,4.22,4.85,5.30,5.65,6.05];
    r.querySelectorAll('[data-reception-enter]').forEach(el=>{
      const step=Number(el.dataset.receptionEnter),phase=smoothstep(clamp01((age-starts[step])/.65));
      el.style.opacity=phase.toFixed(3);
      if(step===0)el.style.clipPath=`inset(0 ${(1-phase)*50}% 0 ${(1-phase)*50}%)`;
      else el.style.transform=`translateY(${(1-phase)*6}px) scale(${.94+.06*phase})`;
      if(step===7||step===8)el.style.filter=`blur(${(1-phase)*2.5}px)`;
      if(el.tagName==='A')el.style.pointerEvents=phase>.95?'auto':'none';
    });
    if(age>=6.75)receptionDone=true;
  }

  function renderMangalHtml(ev){
    if(!ev)return '<div class="t3-frame7-open-center" aria-hidden="true"></div>';
    const heading=ev.mangalHeading||'मंगलाष्टक';
    const parts=formatMarathiDate(ev.date).split(' '),dateNum=parts.shift()||'',dateRest=parts.join(' ');
    const calendar=mangalSaveDateUrl(ev);
    const venue=[ev.venueName,ev.venueAddress].filter(Boolean).join(', ');
    let maps='';
    try{const u=new URL(ev.mapsLink||'');if(u.protocol==='https:'&&(u.hostname==='maps.google.com'||u.hostname==='maps.app.goo.gl'||u.hostname==='www.google.com'||u.hostname==='google.com'))maps=u.href;}catch{}
    if(!maps&&venue)maps='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(venue);
    const lineart=`<svg class="t3-mangal-flourish" viewBox="0 0 360 42" fill="none" aria-hidden="true"><path d="M3 32C24-2 75 5 105 19S148 29 165 26M357 32C336-2 285 5 255 19S212 29 195 26" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M10 31C34 12 54 15 91 22S140 33 165 26M350 31C326 12 306 15 269 22S220 33 195 26" stroke="currentColor" stroke-width=".9" stroke-linecap="round"/><path d="M180 3Q195 19 180 34Q165 19 180 3ZM180 34Q154 32 151 13Q168 14 180 34ZM180 34Q206 32 209 13Q192 14 180 34Z" fill="#fce8ee" stroke="currentColor" stroke-width="1.65"/></svg>`;
    const save=calendar?`<a class="t3-mangal-button t3-mangal-save" data-mangal-enter="5" href="${escapeHtml(calendar)}" target="_blank" rel="noopener noreferrer">Save the Date</a>`:'';
    const pin='<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 2a8 8 0 0 0-8 8c0 6 8 12 8 12s8-6 8-12a8 8 0 0 0-8-8Zm0 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6Z"/></svg>';
    return `<article class="t3-mangal-content" aria-label="${escapeHtml(heading)}">
      <header class="t3-mangal-header">
        <h2 class="t3-mangal-heading t3-engagement-ink" dir="auto" aria-label="${escapeHtml(heading)}"><span class="t3-ink-source">${escapeHtml(heading)}</span><canvas aria-hidden="true"></canvas><span class="t3-family-plating" aria-hidden="true"><span class="t3-family-glint"></span></span></h2>
        <div class="t3-mangal-rule" data-mangal-enter="0">${lineart}</div>
        ${ev.mangalashtak?`<p class="t3-mangal-blessing" data-mangal-enter="1">${escapeHtml(ev.mangalashtak)}</p>`:''}
      </header>
      <div class="t3-mangal-body">
        <section class="t3-mangal-schedule" aria-label="दिनांक व मुहूर्त">
          <div class="t3-mangal-dates">
            <img class="t3-mangal-three-plaque" data-mangal-enter="8" src="assets/frame7/mangal-three-plaque.webp?v=edge51" alt="">
            <div class="t3-mangal-side t3-mangal-day" data-mangal-enter="2"><span>वार</span><strong>${escapeHtml(getMarathiDay(ev.date))}</strong></div>
            <div class="t3-mangal-date" data-mangal-enter="3"><span class="t3-mangal-date-label">दिनांक</span><strong>${escapeHtml(dateNum)}</strong><span>${escapeHtml(dateRest)}</span></div>
            <div class="t3-mangal-side t3-mangal-time" data-mangal-enter="4"><span>मुहूर्त</span><strong>${escapeHtml(toMarathiDigits(ev.time||'')).replace(/^(दुपारी|सकाळी|संध्याकाळी|पहाटे|रात्री)\s+/, '$1<br>')}</strong></div>
          </div>
          <div class="t3-mangal-save-wrap"><i></i><span class="t3-mangal-save-slot">${save}</span><i></i></div>
        </section>
        <section class="t3-mangal-location" data-mangal-enter="6">
          <div class="t3-mangal-venue-title"><i></i><h3>कार्यस्थल</h3><i></i></div>
          <p class="t3-mangal-venue-name">${escapeHtml(ev.venueName||'')}</p>
          <p class="t3-mangal-address">${escapeHtml(ev.venueAddress||'')}</p>
          ${maps?`<a class="t3-mangal-button t3-mangal-map" data-mangal-enter="7" href="${escapeHtml(maps)}" target="_blank" rel="noopener noreferrer">${pin}<span>Google Maps</span></a>`:''}
        </section>
      </div>
    </article>`;
  }

  function renderEventHtml(ev) {
    const day = getMarathiDay(ev.date);
    const formattedDate = formatMarathiDate(ev.date);
    const isWedding = ev.kind === 'wedding';
    const isHaldi = ev.kind === 'halad';
    const timeLabel = isWedding ? 'मुहूर्त' : 'वेळ';

    return `
      <div class="t3-framed-content${isHaldi ? ' t3-haldi-content' : ''}">
        <h2 class="t3-heading-main">${escapeHtml(ev.heading)}</h2>
        ${
          isWedding
            ? `<p class="t3-parents-text" style="font-weight:700;color:var(--plum-mid);margin-top:0">${escapeHtml(data.couple.brideName)} <span style="color:var(--blush)">♥</span> ${escapeHtml(data.couple.groomName)}</p>`
            : ''
        }
        ${
          isWedding && ev.mangalashtak
            ? `<p class="t3-mangalashtak">${escapeHtml(ev.mangalashtak)}</p>`
            : ''
        }
        ${ev.text ? `<p class="t3-body-text">${escapeHtml(interpolateText(ev.text))}</p>` : ''}
        <div class="t3-meta-box">
          ${
            formattedDate
              ? `<div class="t3-meta-row"><span class="t3-meta-label">दिनांक:</span><span>${escapeHtml(formattedDate)}${day ? ` (${escapeHtml(day)})` : ''}</span></div>`
              : ''
          }
          ${
            ev.time
              ? `<div class="t3-meta-row"><span class="t3-meta-label">${timeLabel}:</span><span>${escapeHtml(ev.time)}</span></div>`
              : ''
          }
          ${
            ev.venueName
              ? `<div class="t3-meta-row"><span class="t3-meta-label">स्थळ:</span><span>${escapeHtml(ev.venueName)}</span></div>`
              : ''
          }
          ${
            ev.venueAddress
              ? `<div class="t3-meta-row" style="font-size:0.72rem;color:var(--plum-soft)"><span>${escapeHtml(ev.venueAddress)}</span></div>`
              : ''
          }
          ${
            ev.dressCode
              ? `<div><span class="t3-dress-badge">पोशाख: ${escapeHtml(ev.dressCode)}</span></div>`
              : ''
          }
        </div>
        <div class="t3-action-row">
          ${
            ev.mapsLink
              ? `<a class="t3-btn-outline" href="${escapeHtml(ev.mapsLink)}" target="_blank" rel="noopener">📍 Google Maps</a>`
              : ''
          }
          ${
            isWedding
              ? `<a class="t3-btn-cta" href="${escapeHtml(buildGoogleCalendarUrl())}" target="_blank" rel="noopener">📅 Save the Date</a>`
              : ''
          }
        </div>
      </div>
    `;
  }

  let mangalInkState=null,mangalStart=null,mangalDone=false;
  let ganeshInkState = null, familyInkState = null, brideInkState = null, groomInkState = null, engagementInkStates = [], engagementStart = null, engagementDone = false, haldiInkState = null, haldiStart = null, haldiDone = false;
  function renderAllScenes() {
    scenes = buildSceneList();

    // Update portrait images if user uploaded custom photos
    for(const [im,src] of [[portraitBride,data.couple.bridePhoto || 'assets/sprites/bride_portrait.webp'],[portraitGroom,data.couple.groomPhoto || 'assets/sprites/groom_portrait.webp']]){
      if(laterAssetsReady)im.src=src;else im.dataset.src=src;
    }

    scenesHost.innerHTML = scenes
      .map((sc, idx) => {
        let inner = '';
        if (sc.id === 'ganesh') {
          const ganeshAsset = 'assets/frame1/ganesh-fast.png?v=start55';
          const ganeshMedia = data.ganesh.customImage
            ? `<div class="t3-ganesh-symbol custom"><img src="${escapeHtml(data.ganesh.customImage)}" alt="श्री गणेश" /></div>`
            : `<div class="t3-ganesh-symbol"><img data-opening-original="${ganeshAsset}" src="${openingAsset(ganeshAsset)}" alt="श्री गणेश"/><span class="t3-ganesh-plating" aria-hidden="true"><span class="t3-ganesh-glint"></span></span></div>`;
          const font = ['devanagari','script','serif','sans'].includes(data.ganesh.captionFont) ? data.ganesh.captionFont : 'devanagari';
          inner = `
            <div class="t3-ganesh-intro">
              ${ganeshMedia}
              <h1 class="t3-ganesh-caption" data-font="${font}" dir="auto" aria-label="${escapeHtml(data.ganesh.caption)}">
                <span class="t3-ink-source">${escapeHtml(data.ganesh.caption)}</span><canvas aria-hidden="true"></canvas>
              </h1>
            </div>
          `;
        } else if (sc.id === 'family') {
          const heading=data.family.heading || 'सस्नेह निमंत्रण';
          const font=['devanagari','script','serif','sans'].includes(data.family.headingFont) ? data.family.headingFont : 'devanagari';
          const artwork=heading.trim().replace(/\s+/g,' ')==='सस्नेह निमंत्रण' && font==='devanagari'
            ? 'assets/frame2/sasneha-nimantran.webp?v=edge51' : '';
          const fromLine=data.family.senderLine ?? 'समस्त पटेल परिवाराकडून';
          inner = `
            <div class="t3-family-intro">
              <p class="t3-family-sender" dir="auto">${escapeHtml(fromLine)}</p>
              <h2 class="t3-family-title" dir="auto" data-font="${font}" ${artwork ? `data-artwork="${artwork}"` : ''} aria-label="${escapeHtml(heading)}">
                <span class="t3-ink-source">${escapeHtml(heading)}</span>
                <canvas aria-hidden="true"></canvas>
                <span class="t3-family-plating" aria-hidden="true"><span class="t3-family-glint"></span></span>
              </h2>
              <svg class="t3-family-divider" viewBox="0 0 120 12" aria-hidden="true"><path d="M8 6H47M73 6H112" fill="none" stroke="#ba945d" stroke-width="1.4" stroke-linecap="round"/><circle cx="3" cy="6" r="1.9" fill="#ba945d"/><circle cx="117" cy="6" r="1.9" fill="#ba945d"/><path d="M60 1l5 5-5 5-5-5z" fill="#b89154"/></svg>
            </div>
          `;
        } else if (sc.id === 'bride') {
          const brideDisplay = data.couple.brideName || 'अदिती';
          const bridePrefix = data.couple.bridePrefix ?? 'चि. सौ. कां.';
          const brideFont = ['devanagari','serif','script','sans'].includes(data.couple.brideNameFont) ? data.couple.brideNameFont : 'devanagari';

          inner = `
            <div class="t3-split-content align-left t3-bride-spotlight">
              <div class="t3-spotlight-box">
                <span class="t3-bride-prefix t3-marathi-prefix" dir="auto" aria-label="${escapeHtml(bridePrefix)}">${bridePrefix.trim().split(/\s+/).filter(Boolean).map(word=>`<span class="t3-prefix-unit" aria-hidden="true">${escapeHtml(word)}</span>`).join(' ')}</span>
                <h2 class="t3-luxury-name t3-bride-name t3-marathi-bride-title" dir="auto" data-font="${brideFont}" aria-label="${escapeHtml(brideDisplay)}">
                  <span class="t3-ink-source">${escapeHtml(brideDisplay)}</span>
                  <canvas aria-hidden="true"></canvas>
                  <span class="t3-family-plating" aria-hidden="true"><span class="t3-family-glint"></span></span>
                </h2>
                <div class="t3-gold-lotus-divider" aria-hidden="true">
                  <span class="t3-gold-dot"></span>
                  <svg class="t3-gold-lotus-svg" viewBox="0 0 64 36" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M32 4 C37 13 38 23 32 32 C26 23 27 13 32 4 Z" stroke="#b88735" stroke-width="1.9" fill="rgba(255,248,236,0.8)"/>
                    <path d="M32 31 C22 25 18 17 20 9 C26 12 30 20 32 31 Z" stroke="#b88735" stroke-width="1.7" fill="rgba(255,248,236,0.7)"/>
                    <path d="M32 31 C42 25 46 17 44 9 C38 12 34 20 32 31 Z" stroke="#b88735" stroke-width="1.7" fill="rgba(255,248,236,0.7)"/>
                    <path d="M32 32 C19 31 11 25 8 18 C16 18 24 23 32 32 Z" stroke="#b88735" stroke-width="1.5" fill="rgba(255,248,236,0.55)"/>
                    <path d="M32 32 C45 31 53 25 56 18 C48 18 40 23 32 32 Z" stroke="#b88735" stroke-width="1.5" fill="rgba(255,248,236,0.55)"/>
                  </svg>
                  <span class="t3-gold-dot"></span>
                </div>
              </div>
            </div>
          `;
        } else if (sc.id === 'groom') {
          const groomDisplay = data.couple.groomName || 'आदित्य';
          const groomPrefix = data.couple.groomPrefix ?? 'चि.';
          const groomFont = ['devanagari','serif','script','sans'].includes(data.couple.groomNameFont) ? data.couple.groomNameFont : 'devanagari';

          inner = `
            <div class="t3-split-content align-right t3-bride-spotlight t3-groom-spotlight">
              <div class="t3-spotlight-box">
                <span class="t3-bride-prefix t3-marathi-prefix" dir="auto" aria-label="${escapeHtml(groomPrefix)}">${groomPrefix.trim().split(/\s+/).filter(Boolean).map(word=>`<span class="t3-prefix-unit" aria-hidden="true">${escapeHtml(word)}</span>`).join(' ')}</span>
                <h2 class="t3-luxury-name t3-bride-name t3-groom-name t3-marathi-bride-title t3-marathi-groom-title" dir="auto" data-font="${groomFont}" aria-label="${escapeHtml(groomDisplay)}">
                  <span class="t3-ink-source">${escapeHtml(groomDisplay)}</span>
                  <canvas aria-hidden="true"></canvas>
                  <span class="t3-family-plating" aria-hidden="true"><span class="t3-family-glint"></span></span>
                </h2>
                <div class="t3-gold-lotus-divider" aria-hidden="true">
                  <span class="t3-gold-dot"></span>
                  <svg class="t3-gold-lotus-svg" viewBox="0 0 64 36" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M32 4 C37 13 38 23 32 32 C26 23 27 13 32 4 Z" stroke="#b88735" stroke-width="1.9" fill="rgba(255,248,236,0.8)"/>
                    <path d="M32 31 C22 25 18 17 20 9 C26 12 30 20 32 31 Z" stroke="#b88735" stroke-width="1.7" fill="rgba(255,248,236,0.7)"/>
                    <path d="M32 31 C42 25 46 17 44 9 C38 12 34 20 32 31 Z" stroke="#b88735" stroke-width="1.7" fill="rgba(255,248,236,0.7)"/>
                    <path d="M32 32 C19 31 11 25 8 18 C16 18 24 23 32 32 Z" stroke="#b88735" stroke-width="1.5" fill="rgba(255,248,236,0.55)"/>
                    <path d="M32 32 C45 31 53 25 56 18 C48 18 40 23 32 32 Z" stroke="#b88735" stroke-width="1.5" fill="rgba(255,248,236,0.55)"/>
                  </svg>
                  <span class="t3-gold-dot"></span>
                </div>
              </div>
            </div>
          `;
        } else if (sc.id === 'couple') {
          inner = renderEngagementHtml(data.events.find(e=>e.kind==='sakharpuda'));
        } else if (sc.event && sc.choreoKey === 'sakharpuda') {
          inner = renderHaldiHtml(sc.event);
        } else if (sc.choreoKey === 'halad') {
          inner = renderMangalHtml(sc.event);
        } else if (sc.event && sc.choreoKey === 'wedding') {
          inner = renderReceptionHtml(sc.event);
        } else if (sc.event) {
          inner = renderEventHtml(sc.event);
        } else if (sc.id === 'finale') {
          inner = renderThankYou();
        }

        if(idx>0&&!laterAssetsReady)inner=inner.replace(/(<img\b[^>]*?\s)src=/g,'$1data-src=');
        return `<section class="t3-scene" data-scene-idx="${idx}">${inner}</section>`;
      })
      .join('');

    sceneEls = Array.from(scenesHost.querySelectorAll('.t3-scene'));
    petalBoundsKey='';
    window.Template3Ink?.dispose(ganeshInkState);
    ganeshInkState = window.Template3Ink?.mount(scenesHost.querySelector('.t3-ganesh-caption')) || null;
    window.Template3Ink?.dispose(familyInkState);
    familyInkState = window.Template3Ink?.mount(scenesHost.querySelector('.t3-family-title')) || null;
    window.Template3Ink?.dispose(brideInkState);
    brideInkState = window.Template3Ink?.mount(scenesHost.querySelector('.t3-bride-spotlight.align-left .t3-marathi-bride-title')) || null;
    window.Template3Ink?.dispose(groomInkState);
    groomInkState = window.Template3Ink?.mount(scenesHost.querySelector('.t3-marathi-groom-title')) || null;
    engagementInkStates.forEach(state=>window.Template3Ink?.dispose(state));
    engagementInkStates = [...scenesHost.querySelectorAll('.t3-engagement-content .t3-engagement-ink')].map(el=>window.Template3Ink?.mount(el));
    engagementStart=null; engagementDone=false;
    setupOpeningContentFit();
    setupEngagementFit();
    window.Template3Ink?.dispose(haldiInkState);
    haldiInkState=window.Template3Ink?.mount(scenesHost.querySelector('.t3-haldi-heading')) || null;
    haldiStart=null; haldiDone=false;
    setupHaldiFit();
    setupMangalFit();
    window.Template3Ink?.dispose(mangalInkState);
    mangalInkState=window.Template3Ink?.mount(scenesHost.querySelector('.t3-mangal-heading'))||null;
    mangalStart=null;mangalDone=false;
    window.Template3Ink?.dispose(receptionInk);
    receptionInk=window.Template3Ink?.mount(scenesHost.querySelector('.t3-reception-heading'))||null;
    receptionStart=null;receptionDone=false;setupReceptionFit();
    thankStart=null;thankDone=false;thankWasActive=false;




    // Render Bottom Chapter Dots
    chapterRail.innerHTML = scenes
      .map(
        (sc, idx) =>
          `<button class="t3-rail-dot" data-jump="${idx}" type="button" aria-label="${escapeHtml(sc.title)}"></button>`
      )
      .join('');
    railDots = Array.from(chapterRail.querySelectorAll('.t3-rail-dot'));
    lastNearestScene = -1;
    railDots.forEach((dot) => {
      dot.addEventListener('click', () => {
        goToScene(Number(dot.dataset.jump));
      });
    });

    // Wire RSVP open button inside closing scene
    scenesHost.querySelectorAll('[data-open-rsvp]').forEach((btn) => {
      btn.addEventListener('click', openRsvpModal);
    });

    // Clamp progress if scene count shrunk after toggling sections off
    const maxIdx = Math.max(0, scenes.length - 1);
    targetProgress = Math.min(targetProgress, maxIdx);
    smoothProgress = Math.min(smoothProgress, maxIdx);
  }

  // =========================================================================
  // 6. INDEPENDENT FLORAL SPRITE & BOTANICAL LEAF MOTION CONFIGURATIONS
  //    Each sprite has its own base corner anchor, parallax vector during scroll,
  //    and distinct slow cinematic idle motion (circular, pendulum, L-R, breeze)!
  // =========================================================================
  const SPRITE_SPECS = [
    // Botanical Stems & Leaves (gentle natural breeze sway)
    { id: 'stem-tl-1', x: 7, y: 12, w: 12, rot: -22, px: -5, py: -4, idle: 'breeze', amp: 5.5, speed: 0.72, phase: 0.2 },
    { id: 'stem-tl-2', x: 20, y: 5, w: 11, rot: 14, px: -3, py: -6, idle: 'breeze', amp: 4.5, speed: 0.85, phase: 1.4 },
    { id: 'stem-tr-1', x: 80, y: 8, w: 11, rot: -18, px: 4, py: -5, idle: 'breeze', amp: 5.0, speed: 0.78, phase: 2.1 },
    { id: 'stem-tr-2', x: 94, y: 20, w: 12, rot: 25, px: 6, py: -3, idle: 'breeze', amp: 6.0, speed: 0.68, phase: 0.9 },
    { id: 'stem-bl-1', x: 5, y: 74, w: 11, rot: -12, px: -6, py: 4, idle: 'breeze', amp: 5.2, speed: 0.74, phase: 3.1 },
    { id: 'stem-bl-2', x: 22, y: 92, w: 12, rot: 16, px: -4, py: 5, idle: 'breeze', amp: 4.8, speed: 0.82, phase: 4.0 },
    { id: 'stem-br-1', x: 78, y: 90, w: 12, rot: -24, px: 4, py: 5, idle: 'breeze', amp: 5.4, speed: 0.7, phase: 2.6 },
    { id: 'stem-br-2', x: 95, y: 66, w: 11, rot: 18, px: 6, py: 3, idle: 'breeze', amp: 5.0, speed: 0.76, phase: 1.8 },

    // Top-Left Flowers (Pendulum + Circular + Left-Right)
    { id: 'bloom-tl-pink', x: 9, y: 11, w: 18, rot: -8, px: -6, py: -5, idle: 'pendulum', amp: 5.5, speed: 0.58, phase: 0.0 },
    { id: 'bloom-tl-deep', x: 23, y: 5, w: 11.5, rot: 12, px: -4, py: -6, idle: 'circular', amp: 9.0, speed: 0.45, phase: 1.1 },
    { id: 'bloom-tl-pea', x: 3, y: 31, w: 10.5, rot: -14, px: -7, py: -2, idle: 'horizontal', amp: 10.0, speed: 0.52, phase: 2.2 },

    // Top-Right Flowers (Circular + Pendulum)
    { id: 'bloom-tr-cosmos', x: 82, y: 11, w: 18, rot: 14, px: 6, py: -5, idle: 'circular', amp: 11.0, speed: 0.42, phase: 0.7 },
    { id: 'bloom-tr-pea', x: 95, y: 16, w: 15, rot: -10, px: 7, py: -4, idle: 'pendulum', amp: 6.2, speed: 0.54, phase: 2.8 },

    // Bottom-Left Hero Cluster (Circular Orbit + Back-and-Forth + L-R)
    { id: 'bloom-bl-hero', x: 11, y: 82, w: 21, rot: -6, px: -6, py: 5, idle: 'circular', amp: 10.5, speed: 0.38, phase: 1.9 },
    { id: 'bloom-bl-pink', x: 26, y: 94, w: 13.5, rot: 12, px: -4, py: 6, idle: 'pendulum', amp: 5.8, speed: 0.62, phase: 3.4 },
    { id: 'bloom-bl-sweet', x: 2, y: 92, w: 11, rot: -18, px: -7, py: 4, idle: 'vertical', amp: 8.5, speed: 0.55, phase: 0.5 },

    // Bottom-Right Cluster + Foreground Bokeh Purple Cosmos (Horizontal + Vertical + Circular!)
    { id: 'bloom-br-pink', x: 75, y: 92, w: 13, rot: -10, px: 4, py: 6, idle: 'pendulum', amp: 5.6, speed: 0.6, phase: 1.3 },
    { id: 'bloom-br-lilac', x: 88, y: 63, w: 10.5, rot: 16, px: 7, py: 2, idle: 'horizontal', amp: 11.5, speed: 0.48, phase: 3.9 },
    { id: 'bloom-br-bokeh', x: 93, y: 88, w: 24, rot: 8, px: 8, py: 6, idle: 'horizontal', amp: 13.0, speed: 0.36, phase: 2.4 },
  ];

  const spriteNodes = SPRITE_SPECS.map((spec) => ({
    spec,
    el: document.querySelector(`[data-sprite="${spec.id}"]`),
  })).filter((item) => item.el);

  // Floating Petals (10 independent drifting petals)
  const PETAL_SPECS = [
    { x: 18, y: 24, w: 4.2, vx: 6, vy: 5, speed: 0.42, phase: 0.2, spin: 9 },
    { x: 64, y: 12, w: 3.8, vx: -5, vy: 6, speed: 0.36, phase: 1.4, spin: -11 },
    { x: 86, y: 46, w: 3.6, vx: -7, vy: -4, speed: 0.48, phase: 2.6, spin: 8 },
    { x: 12, y: 52, w: 4.4, vx: 8, vy: -3, speed: 0.4, phase: 3.5, spin: -9 },
    { x: 34, y: 88, w: 3.5, vx: 5, vy: -6, speed: 0.44, phase: 4.1, spin: 12 },
    { x: 74, y: 74, w: 4.0, vx: -6, vy: -5, speed: 0.38, phase: 5.0, spin: -10 },
    { x: 42, y: 8, w: 3.4, vx: 7, vy: 4, speed: 0.5, phase: 0.9, spin: 10 },
    { x: 91, y: 33, w: 3.5, vx: -6, vy: 5, speed: 0.45, phase: 2.1, spin: -8 },
    { x: 24, y: 67, w: 3.8, vx: 5, vy: 5, speed: 0.39, phase: 3.1, spin: 11 },
    { x: 68, y: 86, w: 3.6, vx: -5, vy: -4, speed: 0.43, phase: 4.7, spin: -12 },
  ];

  const petalNodes = PETAL_SPECS.map((spec, idx) => ({
    spec,
    el: document.querySelector(`[data-petal="${idx}"]`),
  })).filter((item) => item.el);

  // =========================================================================
  // 6B. 3D TELESCOPE / ASTEROID FLY-BY FLORAL DEPTH SYSTEM
  //     Uses BOTH crisp normal flowers & real pre-blurred bokeh flowers:
  //     Small in deep space behind the mandala -> sharp in mid-focus ->
  //     accelerating radially outward, growing huge & increasingly bokeh-blurred
  //     as they streak off the left/right front edge of the screen on scroll!
  // =========================================================================
  const FLYBY_SPECS = [
    // Paired Crisp -> Pre-Blurred Bokeh Hero Cosmos (true optical lens transition!)
    { sharp: 'assets/sprites/bloom_a_6.webp?v=edge51', blur: 'assets/sprites/bloom_a_1.webp?v=edge51', dirX: -0.92, dirY: -0.34, rx: 32, ry: 28, arcY: -6, baseW: 16.5, cycle: 2.8, offset: 0.22, spin: 48, idleSpd: 0.55, phase: 0.4 },
    { sharp: 'assets/sprites/bloom_b_2.webp?v=edge51', blur: 'assets/sprites/bloom_a_2.webp?v=edge51', dirX: 0.94, dirY: -0.42, rx: 33, ry: 29, arcY: 5, baseW: 17.5, cycle: 3.1, offset: 0.78, spin: -44, idleSpd: 0.48, phase: 1.7 },
    { sharp: 'assets/sprites/bloom_b_4.webp?v=edge51', blur: 'assets/sprites/bloom_a_3.webp?v=edge51', dirX: -0.88, dirY: 0.44, rx: 31, ry: 30, arcY: 7, baseW: 16.0, cycle: 2.6, offset: 1.35, spin: 52, idleSpd: 0.52, phase: 2.9 },
    { sharp: 'assets/sprites/bloom_a_6.webp?v=edge51', blur: 'assets/sprites/bloom_a_1.webp?v=edge51', dirX: 0.90, dirY: 0.48, rx: 32, ry: 31, arcY: -7, baseW: 18.5, cycle: 3.3, offset: 2.05, spin: -56, idleSpd: 0.44, phase: 4.1 },

    // Crisp Cosmos, Sweet Peas & Sprigs with dynamic optical Z-depth blur ramp
    { sharp: 'assets/sprites/bloom_b_1.webp?v=edge51', blur: 'assets/sprites/bloom_a_2.webp?v=edge51', dirX: -0.98, dirY: 0.06, rx: 30, ry: 24, arcY: -5, baseW: 15.5, cycle: 2.9, offset: 0.52, spin: -38, idleSpd: 0.58, phase: 0.9 },
    { sharp: 'assets/sprites/bloom_b_5.webp?v=edge51', blur: 'assets/sprites/bloom_a_3.webp?v=edge51', dirX: 0.96, dirY: 0.10, rx: 31, ry: 24, arcY: 6, baseW: 15.0, cycle: 2.7, offset: 1.08, spin: 42, idleSpd: 0.62, phase: 2.2 },
    { sharp: 'assets/sprites/bloom_b_3.webp?v=edge51', blur: null, dirX: -0.78, dirY: -0.68, rx: 28, ry: 29, arcY: -4, baseW: 13.0, cycle: 3.0, offset: 1.68, spin: 64, idleSpd: 0.50, phase: 3.4 },
    { sharp: 'assets/sprites/bloom_b_6.webp?v=edge51', blur: null, dirX: 0.80, dirY: -0.66, rx: 29, ry: 28, arcY: 5, baseW: 13.5, cycle: 2.5, offset: 2.38, spin: -60, idleSpd: 0.54, phase: 4.8 },
    { sharp: 'assets/sprites/sprig_1.webp?v=edge51', blur: 'assets/sprites/bloom_a_2.webp?v=edge51', dirX: -0.82, dirY: 0.66, rx: 29, ry: 30, arcY: 6, baseW: 14.5, cycle: 3.4, offset: 0.92, spin: 34, idleSpd: 0.46, phase: 5.5 },
    { sharp: 'assets/sprites/sprig_4.webp?v=edge51', blur: 'assets/sprites/bloom_a_3.webp?v=edge51', dirX: 0.84, dirY: 0.64, rx: 30, ry: 29, arcY: -5, baseW: 14.0, cycle: 2.8, offset: 1.88, spin: -36, idleSpd: 0.49, phase: 1.1 },

    // High-Parallax 3D Sweeping Petals (fast foreground asteroid streaks along the sides!)
    { sharp: 'assets/sprites/petal_4.webp?v=edge51', blur: null, dirX: -0.95, dirY: -0.18, rx: 27, ry: 24, arcY: -8, baseW: 6.2, cycle: 2.0, offset: 0.15, spin: 120, idleSpd: 0.72, phase: 0.3 },
    { sharp: 'assets/sprites/petal_11.webp?v=edge51', blur: null, dirX: 0.95, dirY: 0.22, rx: 27, ry: 25, arcY: 8, baseW: 6.0, cycle: 2.1, offset: 0.65, spin: -115, idleSpd: 0.68, phase: 1.9 },
    { sharp: 'assets/sprites/petal_1.webp?v=edge51', blur: null, dirX: -0.86, dirY: 0.34, rx: 26, ry: 26, arcY: 5, baseW: 5.6, cycle: 1.9, offset: 1.18, spin: 105, idleSpd: 0.75, phase: 3.2 },
    { sharp: 'assets/sprites/petal_9.webp?v=edge51', blur: null, dirX: 0.88, dirY: -0.28, rx: 26, ry: 25, arcY: -6, baseW: 5.8, cycle: 2.2, offset: 1.62, spin: -110, idleSpd: 0.70, phase: 4.4 },
    { sharp: 'assets/sprites/petal_6.webp?v=edge51', blur: null, dirX: -0.74, dirY: -0.58, rx: 25, ry: 27, arcY: -5, baseW: 5.4, cycle: 2.3, offset: 0.42, spin: 96, idleSpd: 0.66, phase: 2.5 },
    { sharp: 'assets/sprites/petal_12.webp?v=edge51', blur: null, dirX: 0.76, dirY: 0.56, rx: 25, ry: 27, arcY: 6, baseW: 5.5, cycle: 2.0, offset: 1.44, spin: -102, idleSpd: 0.74, phase: 5.1 },
  ];

  const flybyNodes = [];

  // Opening-only phone choreography. The real line-art silhouette was
  // sampled every 2 degrees, so we can use the available screen width without
  // ever cutting off a petal as the design turns.
  const OPENING_RING_EXTENTS = [[0.47704,0.48316],[0.47684,0.48292],[0.47606,0.48209],[0.47469,0.48068],[0.47275,0.47867],[0.47024,0.47609],[0.46715,0.47292],[0.46349,0.46918],[0.45926,0.46487],[0.45448,0.45999],[0.44914,0.45455],[0.44326,0.44855],[0.43684,0.44201],[0.42988,0.43494],[0.4224,0.42738],[0.4144,0.41933],[0.40591,0.41077],[0.39691,0.40171],[0.39339,0.39305],[0.39475,0.3946],[0.39575,0.39605],[0.39642,0.39702],[0.39682,0.39751],[0.3968,0.39753],[0.39634,0.3971],[0.3954,0.39618],[0.39398,0.39493],[0.39245,0.3935],[0.40199,0.39664],[0.4111,0.40558],[0.41971,0.41403],[0.42781,0.42198],[0.43538,0.42943],[0.44243,0.43642],[0.44894,0.44288],[0.4549,0.4488],[0.4603,0.45417],[0.46515,0.45898],[0.46943,0.46324],[0.47314,0.46693],[0.47627,0.47006],[0.47882,0.47261],[0.48078,0.47459],[0.48216,0.47599],[0.48296,0.4768],[0.48316,0.47704],[0.48292,0.47684],[0.48209,0.47606],[0.48068,0.47469],[0.47867,0.47275],[0.47609,0.47024],[0.47292,0.46715],[0.46918,0.46349],[0.46487,0.45926],[0.45999,0.45448],[0.45455,0.44914],[0.44855,0.44326],[0.44201,0.43684],[0.43494,0.42988],[0.42738,0.4224],[0.41933,0.4144],[0.41077,0.40591],[0.40171,0.39691],[0.39305,0.39339],[0.3946,0.39475],[0.39605,0.39575],[0.39702,0.39642],[0.39751,0.39682],[0.39753,0.3968],[0.3971,0.39634],[0.39618,0.3954],[0.39493,0.39398],[0.3935,0.39245],[0.39664,0.40199],[0.40558,0.4111],[0.41403,0.41971],[0.42198,0.42781],[0.42943,0.43538],[0.43642,0.44243],[0.44288,0.44894],[0.4488,0.4549],[0.45417,0.4603],[0.45898,0.46515],[0.46324,0.46943],[0.46693,0.47314],[0.47006,0.47627],[0.47261,0.47882],[0.47459,0.48078],[0.47599,0.48216],[0.4768,0.48296],[0.47704,0.48316],[0.47684,0.48292],[0.47606,0.48209],[0.47469,0.48068],[0.47275,0.47867],[0.47024,0.47609],[0.46715,0.47292],[0.46349,0.46918],[0.45926,0.46487],[0.45448,0.45999],[0.44914,0.45455],[0.44326,0.44855],[0.43684,0.44201],[0.42988,0.43494],[0.4224,0.42738],[0.4144,0.41933],[0.40591,0.41077],[0.39691,0.40171],[0.39339,0.39305],[0.39475,0.3946],[0.39575,0.39605],[0.39642,0.39702],[0.39682,0.39751],[0.3968,0.39753],[0.39634,0.3971],[0.3954,0.39618],[0.39398,0.39493],[0.39245,0.3935],[0.40199,0.39664],[0.4111,0.40558],[0.41971,0.41403],[0.42781,0.42198],[0.43538,0.42943],[0.44243,0.43642],[0.44894,0.44288],[0.4549,0.4488],[0.4603,0.45417],[0.46515,0.45898],[0.46943,0.46324],[0.47314,0.46693],[0.47627,0.47006],[0.47882,0.47261],[0.48078,0.47459],[0.48216,0.47599],[0.48296,0.4768],[0.48316,0.47704],[0.48292,0.47684],[0.48209,0.47606],[0.48068,0.47469],[0.47867,0.47275],[0.47609,0.47024],[0.47292,0.46715],[0.46918,0.46349],[0.46487,0.45926],[0.45999,0.45448],[0.45455,0.44914],[0.44855,0.44326],[0.44201,0.43684],[0.43494,0.42988],[0.42738,0.4224],[0.41933,0.4144],[0.41077,0.40591],[0.40171,0.39691],[0.39305,0.39339],[0.3946,0.39475],[0.39605,0.39575],[0.39702,0.39642],[0.39751,0.39682],[0.39753,0.3968],[0.3971,0.39634],[0.39618,0.3954],[0.39493,0.39398],[0.3935,0.39245],[0.39664,0.40199],[0.40558,0.4111],[0.41403,0.41971],[0.42198,0.42781],[0.42943,0.43538],[0.43642,0.44243],[0.44288,0.44894],[0.4488,0.4549],[0.45417,0.4603],[0.45898,0.46515],[0.46324,0.46943],[0.46693,0.47314],[0.47006,0.47627],[0.47261,0.47882],[0.47459,0.48078],[0.47599,0.48216],[0.4768,0.48296],[0.47704,0.48316]];
  function openingMandalaBox(angle,w,h){
    const at=((angle%360+360)%360)/2,lo=Math.floor(at),hi=Math.min(180,lo+1),f=at-lo;
    const ex=lerp(OPENING_RING_EXTENTS[lo][0],OPENING_RING_EXTENTS[hi][0],f)+.005;
    const ey=lerp(OPENING_RING_EXTENTS[lo][1],OPENING_RING_EXTENTS[hi][1],f)+.005;
    return Math.min((w-8)/(2*ex),(h-76)/(2*ey),Math.min(w,h)*1.25);
  }
  // One shared low-resolution canvas, all nine chapters. No per-petal DOM
  // layout, GPU filter, or texture promotion. Art/text exclusions are
  // conservative and recomputed only when the composition changes.
  const PETAL_ATLAS=[[2,2,88,108],[114,2,82,108],[226,2,86,108],[338,2,94,108],[2,114,85,108],[114,114,106,108],[226,114,96,108],[338,114,108,107],[2,226,83,108],[114,226,96,108],[226,226,100,108],[338,226,108,91],[2,338,100,108],[114,338,100,108]];
  let openingPetalHost=null, petalCtx=null, petalAtlas=null, petalBounds=[],petalBoundsKey='';
  const openingPetalNodes=[];
  function initOpeningPetals(){
    if(openingPetalHost)return petalAtlas;
    openingPetalHost=document.createElement('canvas');
    openingPetalHost.className='t3-opening-petals';
    openingPetalHost.setAttribute('aria-hidden','true');
    document.getElementById('t3-stage').appendChild(openingPetalHost);
    petalCtx=openingPetalHost.getContext('2d');
    petalAtlas=new Image();assignOpeningImage(petalAtlas,'assets/frame1/petals58-atlas.png');
    const count=mobileSafe?40:48;
    for(let i=0;i<count;i++)openingPetalNodes.push({
      angle:(i/count)*Math.PI*2,phase:(i*.381966)%1,
      duration:8.6+(i%5)*.83,size:(i<14?18:12)+(i%4)*4,spin:i%2?1:-1,faint:i>=14
    });
    return petalAtlas;
  }
  function updatePetalBounds(w,h,progress){
    // Read before writing animation transforms; at most once per section
    // change or resize. Padded bounds also cover local sway and text motion.
    const lo=Math.max(0,Math.floor(progress)),hi=Math.min(sceneEls.length-1,Math.ceil(progress));
    const key=[w,h,lo,hi].join(':');
    if(key===petalBoundsKey)return;
    petalBoundsKey=key;petalBounds=[];
    const add=(el,pad=22)=>{
      if(!el)return;
      const r=el.getBoundingClientRect();
      if(r.width>0&&r.height>0)petalBounds.push([r.left-pad,r.top-pad,r.right+pad,r.bottom+pad]);
    };
    for(let i=lo;i<=hi;i++){
      if(i<2)continue;
      if(i===8){add(sceneEls[i]?.querySelector('.t3-thank-content'),20);petalBounds.push([w*.16,h*.35,w*.84,h*.65]);continue;}
      // For portrait pages protect both the name and the portrait disc.
      if(i===2||i===3){add(sceneEls[i]?.querySelector('.t3-spotlight-box'),38);continue;}
      add(sceneEls[i]?.firstElementChild,26);
      if(i===4)frame5Border?.querySelectorAll(':scope > .f5-art').forEach(el=>add(el,15));
      if(i===5)add(mobileSafe?frame6PhoneArt:frame6Art,18);
      if(i===6&&assetCorner){const x=assetCorner.offsetWidth/2+35,y=assetCorner.offsetHeight/2+35;petalBounds.push([w/2-x,h/2-y,w/2+x,h/2+y]);}
      if(i===7)frame8Border?.querySelectorAll(':scope > .f5-art').forEach(el=>add(el,22));
    }
  }
  function petalClear(x,y,b,cx,cy,r,progress){
    if(progress<3.98&&Math.hypot(x-cx,y-cy)<r+b+12)return false;
    return !petalBounds.some(q=>x+b>q[0]&&x-b<q[2]&&y+b>q[1]&&y-b<q[3]);
  }
  function renderOpeningPetals(t,progress,cx,cy,r,w,h){
    if(!petalCtx||!petalAtlas?.naturalWidth)return;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const dpr=Math.min(1.2,window.devicePixelRatio||1);
    const cw=Math.round(w*dpr),ch=Math.round(h*dpr);
    if(openingPetalHost.width!==cw||openingPetalHost.height!==ch){
      openingPetalHost.width=cw;openingPetalHost.height=ch;
      openingPetalHost.style.width=w+'px';openingPetalHost.style.height=h+'px';
    }
    petalCtx.setTransform(dpr,0,0,dpr,0,0);
    petalCtx.clearRect(0,0,w,h);
    const portrait=h>w*1.1,edge=Math.min(w,h);
    let drawn=0;
    for(let i=0;i<openingPetalNodes.length;i++){
      const p=openingPetalNodes[i],u=(t/p.duration+p.phase)%1;
      const [sx,sy,sw,sh]=PETAL_ATLAS[i%14];
      const a=p.angle+.12*Math.sin(2*Math.PI*u+p.phase*5);
      const persp=Math.min(1.85,.72/(1.48-1.23*Math.pow(u,.95)));
      const width=p.size*persp*(phoneFloral?Math.min(1.14,w/390):Math.min(2.15,Math.max(1.2,edge/390)));
      const height=width*sh/sw,b=.5*Math.hypot(width,height);
      // Radially drift from the composition toward the screen edge. For
      // tightly fitting frames, gently use the available top/bottom gutters.
      const dx=Math.cos(a),dy=Math.sin(a);
      const ox=progress<1.98?cx:w*.5,oy=progress<1.98?cy:h*.5;
      const edgeR=Math.min((dx>0?w-ox:ox)/Math.max(.02,Math.abs(dx)),(dy>0?h-oy:oy)/Math.max(.02,Math.abs(dy)));
      let start=(progress<1.98?r:edge*.20)+b+8;
      // Advance to the first safe part of the ray; never cross protected art.
      while(start<edgeR+b&&!petalClear(ox+dx*start,oy+dy*start,b,cx,cy,r,progress))start+=Math.max(8,edge*.025);
      const radial=start+Math.pow(u,1.45)*Math.max(0,edgeR+b-start);
      const x=ox+dx*radial,y=oy+dy*radial;
      if(!petalClear(x,y,b,cx,cy,r,progress)||x+b<0||x-b>w||y+b<0||y-b>h)continue;
      const fade=smoothstep(clamp01(u/.10))*smoothstep(clamp01((1-u)/.16));
      const flutter=.5+.5*Math.abs(Math.cos(u*10+p.phase*7));
      petalCtx.save();petalCtx.globalAlpha=fade*(p.faint?.24+.30*u:.32+.35*u);
      petalCtx.translate(x,y);petalCtx.rotate((p.spin*u*220+i*37)*Math.PI/180);petalCtx.scale(flutter,1);
      petalCtx.drawImage(petalAtlas,sx,sy,sw,sh,-width/2,-height/2,width,height);
      petalCtx.restore();drawn++;
    }
    openingPetalHost.dataset.drawn=drawn;
  }

  function initDepthFlybyField() {
    if (!depthBackHost || !depthFrontHost) return;
    depthBackHost.innerHTML = '';
    depthFrontHost.innerHTML = '';
    flybyNodes.length = 0;

    FLYBY_SPECS.forEach((spec, index) => {
      // Keep the four hero blooms plus two light drifting accents.
      if(mobileSafe && ![0,1,2,3,10,11].includes(index))return;
      const node = document.createElement('div');
      node.className = 't3-flyby-node';

      const imgSharp = document.createElement('img');
      imgSharp.className = 't3-flyby-img t3-flyby-sharp';
      assignOpeningImage(imgSharp,spec.sharp);
      imgSharp.alt = '';
      imgSharp.draggable = false;
      node.appendChild(imgSharp);

      let imgBlur = null;
      if (spec.blur && !phoneFloral) {
        imgBlur = document.createElement('img');
        imgBlur.className = 't3-flyby-img t3-flyby-blur';
        assignOpeningImage(imgBlur,spec.blur);
        imgBlur.alt = '';
        imgBlur.draggable = false;
        node.appendChild(imgBlur);
      }

      depthBackHost.appendChild(node);
      flybyNodes.push({ spec, el: node, imgSharp, imgBlur, inFront: false });
    });
  }

  // =========================================================================
  // 7. SMOOTH VIRTUAL SCROLL ENGINE (NO SCROLLBAR JUMP — SILKY PINNED STAGE!)
  // =========================================================================
  let targetProgress = 0;
  let laterAssetsReady=false, readyThrough=0;
  let smoothProgress = 0;
  let scrollVelocity = 0;
  let lastWheelTime = 0;
  let lastNearestScene = -1;
  let lastFrameTime = performance.now();
  let isDrawerOpen = false;
  let isModalOpen = false;

  // Optional guest playback. The original virtual-scroll engine still
  // controls every transition; no independently animated scroll surface.
  const AUTOPLAY_INTERVAL=8000;
  const autoplayButton=document.getElementById('t3-btn-autoplay');
  const autoplayLabel=autoplayButton.querySelector('.t3-autoplay-label');
  let autoplayEnabled=false,autoplayDeadline=0;
  function refreshAutoplayDeadline(){
    if(autoplayEnabled)autoplayDeadline=performance.now()+AUTOPLAY_INTERVAL;
  }
  function setAutoplay(enabled){
    autoplayEnabled=enabled;
    autoplayButton.setAttribute('aria-pressed',String(enabled));
    autoplayButton.setAttribute('aria-label',enabled?'Pause autoplay':'Start autoplay');
    autoplayLabel.textContent=enabled?'Pause':'Autoplay';
    autoplayDeadline=enabled?performance.now()+AUTOPLAY_INTERVAL:0;
  }
  autoplayButton.addEventListener('click',()=>{
    if(autoplayEnabled){setAutoplay(false);return;}
    if(Math.round(targetProgress)>=scenes.length-1)goToScene(0);
    setAutoplay(true);
  });
  document.addEventListener('visibilitychange',refreshAutoplayDeadline);
  function updateAutoplay(now){
    if(!autoplayEnabled)return;
    if(document.hidden||isDrawerOpen||isModalOpen){autoplayDeadline=now+AUTOPLAY_INTERVAL;return;}
    if(Math.round(smoothProgress)>=scenes.length-1&&targetProgress>=scenes.length-1){setAutoplay(false);return;}
    if(now>=autoplayDeadline){
      goToScene(Math.round(targetProgress)+1);
      autoplayDeadline=now+AUTOPLAY_INTERVAL;
    }
  }

  // LIVE follows the enabled invitation schedule in Indian Standard Time;
  // a scheduled live status is not a video broadcast or real attendance feed.
  const liveButton=document.getElementById('t3-btn-live');
  const countdownDialog=document.getElementById('t3-countdown-dialog');
  const countdownClose=document.getElementById('t3-countdown-close');
  const countdownUnits=document.getElementById('t3-countdown-units');
  const countdownStatus=document.getElementById('t3-countdown-status');
  const countdownDate=document.getElementById('t3-countdown-date');
  const countdownCouple=document.getElementById('t3-countdown-couple');
  const countdownTitle=document.getElementById('t3-countdown-title');
  const countdownBadge=document.getElementById('t3-countdown-badge');
  const countdownSub=document.getElementById('t3-countdown-sub');
  const countdownLivePill=document.getElementById('t3-countdown-live-pill');
  const countdownUpcoming=document.getElementById('t3-countdown-upcoming');
  const countdownNext=document.getElementById('t3-countdown-next');
  const countdownDivider=document.getElementById('t3-countdown-divider');
  const countdownDayTile=document.getElementById('t3-countdown-day-tile');
  const countdownNumbers=['days','hours','minutes','seconds'].map(u=>document.getElementById('t3-countdown-'+u));
  let countdownHandle=null,liveSchedule=[],liveStateKey='';
  // LIVE_SCHEDULE_START (pure functions; tested independently of the dialog)
  const IST_OFFSET_MS=19800000, DAY_MS=86400000;
  const DEFAULT_EVENT_MINUTES={sakharpuda:120,halad:120,wedding:120,reception:180,custom:120};
  function eventDuration(ev){
    const mins=Number(ev.durationMinutes);
    return Number.isFinite(mins)&&mins>=1&&mins<=1440?Math.round(mins):(DEFAULT_EVENT_MINUTES[ev.kind]||120);
  }
  function indiaDate(now){
    return new Date(now+IST_OFFSET_MS).toISOString().slice(0,10);
  }
  function eventStart(ev){
    if(!ev||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(ev.date||''))return null;
    const checked=new Date(ev.date+'T00:00:00Z');
    if(!Number.isFinite(checked.getTime())||checked.toISOString().slice(0,10)!==ev.date)return null;
    const time=String(ev.time||'').replace(/[०-९]/g,c=>String('०१२३४५६७८९'.indexOf(c))).trim();
    const midnight=Date.parse(ev.date+'T00:00:00+05:30');
    if(!time)return {ms:midnight,dateOnly:true};
    const match=time.match(/(?:^|[^\d])(\d{1,2})(?:[:.](\d{1,2}))?(?![\d:.])/);
    if(!match)return null;
    let hour=Number(match[1]),minute=Number(match[2]||0);
    if(hour>=24||minute>=60)return null;
    if(/रात्री/.test(time)&&hour<=12){if(hour===12)hour=0;else if(hour>=5)hour+=12;}
    else if(/दुपारी|संध्याकाळी|सायंकाळी|\bpm\b/i.test(time)&&hour<12)hour+=12;
    else if(/सकाळी|पहाटे|\bam\b/i.test(time)&&hour===12)hour=0;
    return {ms:midnight+(hour*60+minute)*60000,dateOnly:false};
  }
  function makeLiveSchedule(events){
    return (Array.isArray(events)?events:[]).filter(ev=>ev.enabled!==false).map((ev,index)=>{
      const start=eventStart(ev);
      if(!start)return null;
      return {ev,index,start:start.ms,dateOnly:start.dateOnly,end:start.ms+(start.dateOnly?DAY_MS:eventDuration(ev)*60000)};
    }).filter(Boolean).sort((a,b)=>a.start-b.start||a.index-b.index).map((item,_,all)=>{
      const after=all.find(x=>x.start>item.start);
      return {...item,end:after?Math.min(item.end,after.start):item.end};
    });
  }
  function liveScheduleState(schedule,now){
    const active=schedule.filter(x=>!x.dateOnly&&now>=x.start&&now<x.end);
    const happening=active[active.length-1]||null;
    const next=schedule.find(x=>x.start>now)||null;
    const uncertain=schedule.find(x=>x.dateOnly&&now>=x.start&&now<x.end)||null;
    const mode=happening?'active':next?'upcoming':uncertain?'date-only':schedule.length?'complete':'unknown';
    return {mode,happening,next,uncertain};
  }
  // LIVE_SCHEDULE_END
  const eventName=ev=>ev?.heading||(ev?.kind==='wedding'?'शुभविवाह':'मंगल सोहळा');
  function scheduleDate(item,now){
    const ev=item.ev,today=indiaDate(now),tomorrow=indiaDate(now+DAY_MS);
    const date=ev.date===today?'आज':ev.date===tomorrow?'उद्या':[getMarathiDay(ev.date),formatMarathiDate(ev.date)].filter(Boolean).join(' • ');
    return [date,item.dateOnly?'वेळ लवकरच कळवू':toMarathiDigits(ev.time||'')].filter(Boolean).join('  ');
  }
  function showLiveState(state,now){
    const {mode,happening,next,uncertain}=state;
    const key=[mode,happening?.ev.id,happening?.start,next?.ev.id,next?.start,uncertain?.ev.id,indiaDate(now)].join('|');
    if(key!==liveStateKey){
      liveStateKey=key;
      countdownDialog.dataset.mode=mode;
      countdownDialog.dataset.current=happening?.ev.id||'';
      countdownDialog.dataset.hasNext=String(Boolean(next));
      if(next)countdownDialog.dataset.target=new Date(next.start).toISOString();else delete countdownDialog.dataset.target;
      countdownCouple.textContent=[data.couple.brideName,data.couple.groomName].filter(Boolean).join(' आणि ');
      countdownBadge.textContent=mode==='active'?'HAPPENING NOW':mode==='complete'?'CELEBRATION COMPLETE':mode==='date-only'?'TODAY’S CELEBRATION':'LIVE COUNTDOWN';
      countdownSub.textContent=mode==='active'?'सध्या सुरू असलेला सोहळा':mode==='complete'?'मंगल सोहळा संपन्न':mode==='date-only'?'आजचा सोहळा':'मंगल सोहळ्याची प्रतीक्षा';
      countdownTitle.textContent=happening?eventName(happening.ev):mode==='complete'?'मनःपूर्वक धन्यवाद!':mode==='date-only'?eventName(uncertain.ev):'The Wedding Countdown';
      countdownLivePill.hidden=!happening;
      countdownUpcoming.hidden=!next;
      countdownDivider.hidden=!next;
      countdownNext.textContent=next?eventName(next.ev):'';
      countdownDate.textContent=next?scheduleDate(next,now):'';
      countdownStatus.textContent=!liveSchedule.length?'समारंभाची तारीख व वेळ लवकरच कळविण्यात येईल.':mode==='complete'?'आपल्या शुभेच्छा आणि आशीर्वादांसाठी मनःपूर्वक आभार.':mode==='date-only'?'कार्यक्रमाची वेळ लवकरच कळविण्यात येईल.':happening&&!next?'शेवटचा मंगल सोहळा सुरू आहे.':'';
    }
    countdownUnits.hidden=!next;
    if(next){
      const remaining=Math.max(0,Math.ceil((next.start-now)/1000));
      const values=[Math.floor(remaining/86400),Math.floor(remaining%86400/3600),Math.floor(remaining%3600/60),remaining%60];
      const short=values[0]===0;
      countdownDayTile.hidden=short;
      countdownUnits.classList.toggle('three-units',short);
      countdownNumbers.forEach((el,i)=>{
        const value=String(values[i]).padStart(2,'0');
        if(el.textContent!==value){el.textContent=value;el.dataset.digits=String(value.length);}
      });
    }
    liveButton.dataset.status=mode;
  }
  function updateCountdown(){
    const now=Date.now();
    showLiveState(liveScheduleState(liveSchedule,now),now);
  }
  function openCountdown(){
    if(countdownDialog.open||isDrawerOpen||isModalOpen)return;
    liveSchedule=makeLiveSchedule(data.events);liveStateKey='';
    isModalOpen=true;touching=false;
    updateCountdown();countdownDialog.showModal();document.documentElement.classList.add('t3-live-open');
    // Keep checking even with no upcoming event: scheduled states roll
    // over without reopening the dialog, including the end of reception.
    countdownHandle=setInterval(updateCountdown,250);
  }
  function refreshLiveButton(){
    if(countdownDialog.open)return;
    liveButton.dataset.status=liveScheduleState(makeLiveSchedule(data.events),Date.now()).mode;
  }
  refreshLiveButton();
  setInterval(refreshLiveButton,30000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(countdownDialog.open)updateCountdown();else refreshLiveButton();}});
  liveButton.addEventListener('click',openCountdown);
  countdownClose.addEventListener('click',()=>countdownDialog.close());
  countdownDialog.addEventListener('click',ev=>{
    if(ev.target!==countdownDialog)return;
    const r=countdownDialog.getBoundingClientRect();
    if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)countdownDialog.close();
  });
  countdownDialog.addEventListener('close',()=>{
    if(countdownHandle!==null)clearInterval(countdownHandle);countdownHandle=null;
    isModalOpen=false;document.documentElement.classList.remove('t3-live-open');refreshAutoplayDeadline();
    liveButton.focus({preventScroll:true});
  });

  function goToScene(index) {
    const clamped = Math.max(0, Math.min(scenes.length - 1, index));
    targetProgress = clamped;
    lastWheelTime = 0; // immediately settle smoothly without extra wait
    refreshAutoplayDeadline();
  }

  // Smooth Wheel Input
  window.addEventListener(
    'wheel',
    (e) => {
      if (isDrawerOpen || isModalOpen) return;
      e.preventDefault();

      let delta = e.deltaY;
      if (e.deltaMode === 1) delta *= 32;
      else if (e.deltaMode === 2) delta *= window.innerHeight * 0.85;
      delta = Math.max(-220, Math.min(220, delta));

      const maxIdx = Math.max(0, scenes.length - 1);
      // ~520px of cumulative smooth scroll per scene transition
      targetProgress = Math.max(0, Math.min(maxIdx, targetProgress + delta / 520));
      refreshAutoplayDeadline();
      lastWheelTime = performance.now();
    },
    { passive: false }
  );

  // Touch Swipe Input (Mobile / Tablet)
  let touchStartY = 0;
  let touchStartProgress = 0;
  let touching = false;

  window.addEventListener(
    'touchstart',
    (e) => {
      if (isDrawerOpen || isModalOpen || e.touches.length !== 1) return;
      touching = true;
      touchStartY = e.touches[0].clientY;
      touchStartProgress = targetProgress;
    },
    { passive: true }
  );

  window.addEventListener(
    'touchmove',
    (e) => {
      if (!touching || isDrawerOpen || isModalOpen) return;
      const dy = touchStartY - e.touches[0].clientY;
      const maxIdx = Math.max(0, scenes.length - 1);
      targetProgress = Math.max(0, Math.min(maxIdx, touchStartProgress + dy / 340));
      refreshAutoplayDeadline();
      lastWheelTime = performance.now();
    },
    { passive: true }
  );

  window.addEventListener(
    'touchend',
    () => {
      touching = false;
      lastWheelTime = performance.now();
    },
    { passive: true }
  );

  window.addEventListener('touchcancel',()=>{touching=false;lastWheelTime=performance.now();},{passive:true});

  // Keyboard Arrow / PageDown / Space Navigation
  window.addEventListener('keydown', (e) => {
    if (isDrawerOpen || isModalOpen) return;
    if (e.key === ' ' && e.target instanceof Element && e.target.closest('button,a,input,select,textarea')) return;
    if (['ArrowDown', 'ArrowRight', 'PageDown', ' '].includes(e.key)) {
      e.preventDefault();
      goToScene(Math.round(targetProgress) + 1);
    } else if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) {
      e.preventDefault();
      goToScene(Math.round(targetProgress) - 1);
    }
  });


  // =========================================================================
  // 8. MAIN 60/120FPS CHOREOGRAPHY + RADIAL LINE-ART REVEAL + IDLE MOTION LOOP
  //    On load: pure serene frame -> soft outward-expanding radial fade-in mask
  //    reveals the circular floral line art simultaneously in all 360° directions
  //    from the innermost golden ring out to the outer petals & detailing ->
  //    once reveal completes, all motion graphics smoothly wake up!
  // =========================================================================
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (t) => t * t * (3 - 2 * t);
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

  let revealStarted = false;
  let revealStartMs = 0;
  let revealCleared = false;
  let animTime = 0; // One uninterrupted ambient-motion clock, shared by every chapter.
  let paintProgress = 0;
  const FRAME5_DRAW_DURATION_S = 4.3;
  const FRAME6_SWEEP_DURATION_S = 5.2;
  const frame5Visit = {active:false, side:-1, mode:'hidden', progress:0, mix:0};
  const frame6Visit = {active:false, side:-1, mode:'hidden', progress:0, mix:0};
  const frame8Visit = {active:false, side:-1, mode:'hidden', progress:0, mix:0};
  const FRAME8_DRAW_DURATION_S = 5.7;

  // Stable visit state shared by Frames 5 and 6. A single symmetric
  // scroll-linked fade is used in BOTH directions; the reveal clock is
  // never driven backwards. A new forward visit is armed only when the
  // preceding frame has almost completely covered this one.
  function updateBorderVisit(state, index, previous, current, target, seconds, duration, reduced=false) {
    const local = current - index;
    const opacity = index < 0 ? 0 : smoothstep(clamp01(1 - Math.abs(local)));
    const step = Math.min(.20, Math.max(0, seconds));
    const fromAbove = previous - index > 0;
    const backward = current < previous - .00001;
    const forward = current > previous + .00001;
    if (opacity <= .001 || index < 0) {
      state.active = false;
      state.side = local > 0 ? 1 : -1;
      state.mode = 'hidden';
      state.progress = 0;
      state.mix = 0;
      state.retreating = false;
      return 0;
    }
    if (!state.active) {
      state.active = true;
      state.mode = state.side > 0 || (fromAbove && backward) || reduced ? 'fade' : 'reveal';
      state.progress = state.mode === 'fade' ? 1 : 0;
      state.mix = 0;
    }
    if (reduced) {
      state.mode = 'fade';
      state.progress = 1;
      state.mix = 0;
    }
    // If a visitor changes direction while a partly drawn frame is still
    // visible on its upper side, dissolve to the completed artwork instead
    // of suddenly replacing or reversing its mask.
    if (state.mode === 'reveal' && backward && local > .03 && target <= index + .45) {
      if (state.progress >= .999) {
        state.mode = 'fade'; state.progress = 1;
      } else state.mode = 'dissolve';
    }
    if (state.mode === 'dissolve') {
      state.mix = Math.min(1, state.mix + step / .35);
      if (state.mix >= 1) {
        state.mode = 'fade';
        state.progress = 1;
        state.mix = 0;
      }
    } else if (state.mode === 'reveal') {
      // While leaving toward the previous scene, fade the currently visible
      // art in place. Never advance, erase or restart a visible reveal.
      if (backward && target < index - .08 && local < .10) state.retreating = true;
      if (forward || target >= index - .04) state.retreating = false;
      if (!state.retreating) {
        const cap = clamp01((local + .98) / .94);
        state.progress = Math.min(1, state.progress + Math.min(Math.max(0, cap-state.progress), step/duration));
        if (state.progress >= .9999) state.progress = 1;
      }
    }
    return opacity;
  }

  // A completed clone is used only for the rare rapid direction reversal.
  // Its local gradient ids are remapped so the original art remains intact.
  function initCompletedBorderArt(border) {
    if (!border) return;
    const layer = document.createElement('div');
    layer.className = 'f5-completed-layer';
    layer.setAttribute('aria-hidden','true');
    [...border.querySelectorAll(':scope > .f5-art')].forEach(source => {
      const clone = source.cloneNode(true);
      const ids = [...clone.querySelectorAll('[id]')];
      ids.forEach(el => {
        const old = el.id, fresh = old + '-return';
        el.id = fresh;
        clone.querySelectorAll('*').forEach(n => {
          for (const attr of [...n.attributes]) {
            if (attr.value.includes('url(#' + old + ')')) n.setAttribute(attr.name,attr.value.replaceAll('url(#' + old + ')','url(#' + fresh + ')'));
            else if (attr.value === '#' + old) n.setAttribute(attr.name, '#' + fresh);
          }
        });
      });
      layer.appendChild(clone);
    });
    border.appendChild(layer);
  }
  initCompletedBorderArt(frame5Border);
  initCompletedBorderArt(frame8Border);
  // Each bouquet launches two travelling fronts. Two opposite wedges
  // reveal the *entire* original gold image, including outer flourishes,
  // so a flourish can never be left behind by a narrow line mask.
  // The completed clone retains the full, overlapping mask from HTML.
  const frame8SweepSectors = frame8Border
    ? [...frame8Border.querySelectorAll(':scope > .f5-art .f8-sweep-sector')]
    : [];
  let lastFrame8Sweep = -1;
  function renderFrame8Sweep(progress) {
    const phase = clamp01((progress - .24) / .70);
    const eased = smoothstep(phase);
    if (eased === lastFrame8Sweep) return;
    lastFrame8Sweep = eased;
    if (!eased) {
      frame8SweepSectors.forEach(p => p.setAttribute('d', ''));
      return;
    }
    const half = 92 * eased;
    const point = angle => {
      const radians = angle * Math.PI / 180;
      return (485 + Math.cos(radians) * 1200).toFixed(3) + ' ' +
             (512 + Math.sin(radians) * 1200).toFixed(3);
    };
    // A little overlap at the end means the two soft masks join
    // seamlessly, without a later rectangle or extra reveal.
    const d = 'M 485 512 L ' + point(-135 - half) + ' A 1200 1200 0 ' +
      (half > 90 ? '1' : '0') + ' 1 ' + point(-135 + half) + ' Z';
    frame8SweepSectors.forEach(p => p.setAttribute('d', d));
  }

  let lastFrame8Render = '';
  let lastFrame5Render = '';
  let lastFrame6Render = '';

  const PAINT_DURATION_S = 4.0; // controlled independent watercolor spread

  const REVEAL_DELAY_S = 0;
  const REVEAL_DUR_S = 1.85;
  const MOTION_RAMP_S = 0.35;

  // Organic propagation map sampled from the actual border's visible artwork.
  // Each node activates from nearby nodes, with clockwise-first spread and
  // slower secondary branching. The map leaves the transparent centre clean.
  const FRAME6_BRANCH_SEEDS = [[400.9,54.4,42.7,0.0437,0],[442.0,39.9,58.6,0.0,1],[495.7,56.5,34,0.0301,0],[285.3,111.4,34,0.1729,0],[327.9,101.5,56.5,0.1299,0],[394.0,93.0,66.9,0.0717,0],[448.1,90.2,66.1,0.0271,0],[501.1,95.4,68.4,0.0433,0],[570.9,103.4,48.7,0.0768,0],[600.0,111.0,34,0.0929,0],[228.6,172.5,51.5,0.2523,0],[270.9,157.5,72.8,0.21,0],[331.2,150.7,68.4,0.157,1],[388.5,141.6,63.1,0.1061,0],[448.8,141.8,58.7,0.0546,0],[511.5,144.6,68.7,0.0672,0],[565.1,152.9,65.6,0.0893,1],[620.6,160.9,59.2,0.1162,0],[672.0,178.7,34,0.1442,0],[158.3,225.5,63.1,0.3406,0],[210.5,208.6,63.4,0.2893,0],[266.4,194.8,57.6,0.2357,0],[316.0,188.4,42.8,0.1925,0],[413.8,231.6,34,0.1466,0],[444.3,229.5,40.1,0.141,0],[537.9,180.8,34,0.0911,0],[572.9,189.1,54.2,0.1064,0],[632.4,202.8,70.1,0.1342,0],[682.6,207.3,75.0,0.1576,0],[727.9,234.6,34,0.1858,0],[100.8,286.1,39.8,0.424,0],[154.2,273.4,65.9,0.373,0],[196.0,246.9,46.4,0.3234,1],[280.1,249.4,34,0.2592,0],[330.4,249.4,48.8,0.2288,0],[394.3,249.8,54.5,0.1678,0],[446.5,255.1,54.1,0.1152,1],[509.5,249.3,47.7,0.1206,0],[569.6,249.3,47.7,0.1312,0],[624.2,247.2,56.3,0.1479,0],[699.4,264.3,72.1,0.1828,1],[739.1,274.5,68.0,0.2029,0],[788.8,291.2,34,0.23,0],[104.7,329.5,52.2,0.4469,0],[149.6,332.4,65.6,0.4143,0],[709.4,333.3,53.9,0.2127,0],[748.2,331.7,64.6,0.2273,0],[786.0,324.7,55.2,0.2392,0],[54.0,402.3,40.1,0.5331,0],[96.5,391.4,71.3,0.4939,1],[145.3,385.2,66.1,0.4595,0],[185.0,377.2,34,0.4189,0],[705.7,376.9,44.5,0.2298,0],[750.3,388.8,65.4,0.2495,0],[798.0,395.0,73.8,0.2703,1],[39.3,449.3,73.0,0.5755,0],[91.4,448.4,68.4,0.5369,0],[130.5,448.6,51.4,0.509,0],[756.3,448.2,60.2,0.2766,0],[808.2,448.1,68.2,0.2937,0],[850.2,451.8,59.2,0.3115,0],[42.6,510.9,77.8,0.614,1],[89.5,509.5,65.4,0.5826,0],[134.5,513.7,57.9,0.5649,0],[717.6,532.9,34,0.3135,0],[754.1,511.4,66.8,0.3062,0],[808.2,510.8,68.1,0.32,1],[853.5,504.8,58.1,0.3325,0],[42.6,569.0,62.0,0.6586,0],[89.9,568.0,67.4,0.6353,0],[131.5,567.3,57.0,0.6187,0],[756.4,568.1,68.1,0.3366,0],[808.1,566.7,66.8,0.3457,0],[851.9,578.5,63.2,0.3631,0],[39.5,627.3,55.9,0.7109,0],[92.1,629.0,67.6,0.6881,0],[133.0,633.0,60.2,0.6845,0],[718.3,658.3,34,0.3805,0],[755.2,631.4,69.8,0.3698,0],[805.0,628.1,66.2,0.3743,0],[848.2,628.5,46.4,0.3852,0],[53.9,668.0,34,0.7419,0],[98.6,683.3,66.9,0.7396,1],[148.6,689.7,64.6,0.7426,0],[184.8,679.2,36.9,0.7395,0],[706.6,689.2,51.5,0.3973,0],[749.2,688.5,66.0,0.3984,0],[796.3,676.7,59.4,0.3985,1],[102.3,746.8,57.4,0.76,0],[152.4,749.2,68.7,0.7332,0],[413.8,771.0,34,0.5907,0],[444.6,769.6,40.4,0.5744,0],[708.3,749.7,50.4,0.4296,0],[745.2,749.1,62.7,0.4309,0],[788.8,742.3,42.6,0.4318,0],[115.0,781.2,34,0.7523,0],[156.1,800.1,64.8,0.7281,1],[206.2,817.5,68.8,0.7028,0],[280.5,789.6,97.9,0.6614,0],[329.3,789.5,47.8,0.6353,0],[394.7,789.6,55.0,0.6003,0],[446.7,795.3,53.8,0.5726,1],[509.4,788.9,47.7,0.539,0],[569.1,789.5,48.0,0.507,0],[644.4,821.3,85.6,0.4753,0],[692.3,805.1,66.8,0.4597,1],[730.6,802.6,68.2,0.458,0],[177.7,856.4,34,0.7269,0],[211.4,864.5,65.6,0.71,0],[266.7,875.9,69.9,0.6828,0],[322.6,883.8,61.9,0.6541,1],[398.3,894.4,60.7,0.618,0],[442.8,890.1,51.8,0.5942,0],[526.9,893.9,48.7,0.5492,0],[570.5,881.2,56.3,0.5262,1],[627.1,873.0,68.6,0.5045,0],[684.3,860.6,48.8,0.4897,0],[276.9,921.2,62.4,0.6844,0],[332.0,923.0,70.3,0.6558,0],[390.2,928.4,67.3,0.6245,0],[449.5,929.5,65.4,0.5947,0],[508.0,926.5,67.1,0.5675,0],[567.3,924.1,71.5,0.544,0],[613.4,913.8,67.7,0.5275,0],[326.5,964.2,53.1,0.6631,0],[394.7,974.9,59.5,0.6321,0],[445.0,981.8,64.6,0.6123,1],[499.5,974.0,48.1,0.5887,0],[565.5,964.0,47.8,0.5632,0],[439.1,1027.7,34,0.6319,0]];
  const frame6Branches = [];
  let renderedFrame6Spread = -1;
  function initFrame6Branches() {
    const ns = 'http://www.w3.org/2000/svg';
    const defs = document.getElementById('t3-frame6-defs');
    const mask = document.getElementById('t3-frame6-branch-mask');
    const lifts = document.getElementById('t3-frame6-lifts');
    if (!defs || !mask || !lifts) return;
    const element = (tag, attrs) => {
      const el = document.createElementNS(ns, tag);
      Object.entries(attrs).forEach(([k,v]) => el.setAttribute(k,v));
      return el;
    };
    FRAME6_BRANCH_SEEDS.forEach(([x,y,r,arrival,bloom], idx) => {
      const attrs = {cx:x,cy:y,r:0,fill:'url(#t3-frame6-soft-seed)'};
      const circle = element('circle',attrs);
      mask.appendChild(circle);
      let liftGroup = null, liftCircle = null;
      if (bloom && !mobileSafe) {
        const id = 't3-frame6-lift-mask-' + idx;
        const localMask = element('mask',{id,maskUnits:'userSpaceOnUse',x:-10,y:-10,width:900,height:1060,style:'mask-type:alpha'});
        liftCircle = element('circle',attrs);
        localMask.appendChild(liftCircle); defs.appendChild(localMask);
        // A local copy of the exact petal/leaf moves up and settles back to
        // its registered position. A soft alpha mask avoids rectangular seams.
        liftGroup = element('g',{opacity:0,class:'t3-frame6-lift'});
        liftGroup.appendChild(element('use',{href:'#t3-frame6-source',mask:'url(#'+id+')'}));
        lifts.appendChild(liftGroup);
      }
      frame6Branches.push({x,y,r,arrival,circle,liftGroup,liftCircle,lastPhase:-1});
    });
  }
  if(!mobileSafe)initFrame6Branches();

  // Same seed centers, arrival clock, radius curve, alpha and raised petal
  // patches as desktop, composited into a single portable Canvas 2D surface.
  // No WebKit SVG <use> masks, CSS mask-image or blur/filter promotion.
  let frame6PhoneRender=null;
  function paintPhoneHaldi(progress) {
    if(!frame6PhoneArt?.naturalWidth||!frame6PhoneCanvas)return;
    const canvas=frame6PhoneCanvas;
    if(progress>=.999){
      if(canvas.dataset.revealProgress==='1.000')return;
      frame6PhoneArt.style.opacity='1';canvas.style.opacity='0';
      canvas.dataset.revealProgress='1.000';
      frame6PhoneRender=null;return;
    }
    const extent=window.innerWidth+':'+window.innerHeight;
    const width=frame6PhoneRender?.extent===extent?canvas.width:Math.max(1,Math.min(760,Math.round(frame6PhoneArt.offsetWidth*Math.min(devicePixelRatio||1,1.65))));
    const height=Math.max(1,Math.round(width*1040/880));
    if(!frame6PhoneRender||canvas.width!==width||canvas.height!==height){
      canvas.width=width;canvas.height=height;
      const mask=document.createElement('canvas');mask.width=width;mask.height=height;
      const seed=document.createElement('canvas');seed.width=96;seed.height=96;
      const sc=seed.getContext('2d'),grad=sc.createRadialGradient(48,48,0,48,48,48);
      grad.addColorStop(0,'#fff');grad.addColorStop(.69,'#fff');grad.addColorStop(1,'rgba(255,255,255,0)');
      sc.fillStyle=grad;sc.fillRect(0,0,96,96);
      const patch=document.createElement('canvas');patch.width=256;patch.height=256;
      const ctx=canvas.getContext('2d'),mc=mask.getContext('2d'),pc=patch.getContext('2d');
      if(!ctx||!mc||!pc){frame6PhoneArt.style.opacity='1';return;}
      frame6PhoneRender={ctx,mask,mc,seed,patch,pc,last:-1,extent};
    }
    const st=frame6PhoneRender;
    if(Math.abs(progress-st.last)<.0025&&frame6Visit.mode!=='dissolve')return;
    st.last=progress;
    const {ctx,mask,mc,seed,patch,pc}=st, sx=width/880,sy=height/1040;
    mc.setTransform(1,0,0,1,0,0);mc.clearRect(0,0,width,height);
    const lifts=[];
    for(const [x,y,r,arrival,bloom] of FRAME6_BRANCH_SEEDS){
      const phase=clamp01((progress-arrival)/.24);
      if(phase<=0)continue;
      const radius=r*(1-Math.pow(1-phase,2.25));
      mc.globalAlpha=smoothstep(clamp01(phase*4));
      mc.drawImage(seed,(x-radius)*sx,(y-radius)*sy,2*radius*sx,2*radius*sy);
      if(bloom&&phase<1)lifts.push({x,y,radius:radius*.94,z:Math.sin(Math.PI*phase)});
    }
    mc.globalAlpha=1;
    ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    ctx.clearRect(0,0,width,height);
    ctx.drawImage(frame6PhoneArt,0,0,width,height);
    ctx.globalCompositeOperation='destination-in';ctx.drawImage(mask,0,0);
    ctx.globalCompositeOperation='source-over';
    // Lift a soft isolated neighbourhood, using the same desktop z/scale
    // trajectory. A single 256px scratch tile is reused for every flower.
    for(const {x,y,radius,z} of lifts){
      const sourceW=frame6PhoneArt.naturalWidth,sourceH=frame6PhoneArt.naturalHeight;
      const a=(x-radius)*sourceW/880,b=(y-radius)*sourceH/1040;
      const sw=2*radius*sourceW/880,sh=2*radius*sourceH/1040;
      if(sw<1||sh<1)continue;
      pc.clearRect(0,0,256,256);pc.globalCompositeOperation='source-over';
      pc.drawImage(frame6PhoneArt,a,b,sw,sh,0,0,256,256);
      pc.globalCompositeOperation='destination-in';pc.drawImage(seed,0,0,256,256);
      pc.globalCompositeOperation='source-over';
      const scale=1+.115*z, dx=(x-440)/440*4.5*z,dy=-8*z;
      ctx.globalAlpha=.72*z;
      ctx.drawImage(patch,(x+dx-radius*scale)*sx,(y+dy-radius*scale)*sy,radius*2*scale*sx,radius*2*scale*sy);
    }
    ctx.globalAlpha=1;
    // Cross-dissolve to the intact image if the visitor changes direction.
    const mix=frame6Visit.mode==='dissolve'?smoothstep(frame6Visit.mix):0;
    frame6PhoneArt.style.opacity=mix.toFixed(3);canvas.style.opacity=(1-mix).toFixed(3);
    canvas.dataset.revealProgress=progress.toFixed(3);
  }

  function renderFrame6Spread(progress) {
    if(mobileSafe){paintPhoneHaldi(progress);return;}
    if (!frame6Art || Math.abs(progress - renderedFrame6Spread) < .00015) return;
    renderedFrame6Spread = progress;
    frame6Art.setAttribute('data-reveal-progress',progress.toFixed(3));
    const base = document.getElementById('t3-frame6-base');
    if (!base) return;
    // The final pixels are the exact original frame, not a blurred mask.
    if (progress >= .999) {
      base.setAttribute('mask','none');
      frame6Branches.forEach(n => {if(n.liftGroup) n.liftGroup.setAttribute('opacity','0');});
      return;
    }
    base.setAttribute('mask','url(#t3-frame6-branch-mask)');
    frame6Branches.forEach(n => {
      const phase = clamp01((progress - n.arrival) / .24);
      if (Math.abs(phase - n.lastPhase) < .0003) return;
      n.lastPhase = phase;
      const grow = 1 - Math.pow(1-phase,2.25);
      const radius = n.r * grow;
      n.circle.setAttribute('r',radius.toFixed(2));
      n.circle.setAttribute('opacity',smoothstep(clamp01(phase * 4)).toFixed(3));
      if (n.liftGroup) {
        // Local breathing depth: a small forward swell, soft shadow and
        // upward lift only as the neighbouring region blooms; then no motion.
        const z = Math.sin(Math.PI * phase);
        const scale = 1 + .115 * z;
        const dx = ((n.x - 440)/440) * 4.5 * z;
        const dy = -8 * z;
        n.liftCircle.setAttribute('r',(radius*.94).toFixed(2));
        n.liftGroup.setAttribute('opacity',(.72*z).toFixed(3));
        n.liftGroup.setAttribute('transform',`translate(${(n.x+dx).toFixed(2)} ${(n.y+dy).toFixed(2)}) scale(${scale.toFixed(4)}) translate(${-n.x} ${-n.y})`);
      }
    });
  }

  function getChoreoAt(p) {
    const maxIdx = Math.max(0, scenes.length - 1);
    const clamped = Math.max(0, Math.min(maxIdx, p));
    const i0 = Math.floor(clamped);
    const i1 = Math.min(maxIdx, i0 + 1);
    const t = smoothstep(clamped - i0);

    const c0 = CHOREO[scenes[i0].choreoKey] || CHOREO.custom;
    const c1 = CHOREO[scenes[i1].choreoKey] || CHOREO.custom;

    const brideOp =
      (c0.portrait === 'bride' ? 1 - t : 0) + (c1.portrait === 'bride' ? t : 0);
    const groomOp =
      (c0.portrait === 'groom' ? 1 - t : 0) + (c1.portrait === 'groom' ? t : 0);

    return {
      chakraX: lerp(c0.chakraX, c1.chakraX, t),
      chakraY: lerp(c0.chakraY, c1.chakraY, t),
      chakraScale: lerp(c0.chakraScale, c1.chakraScale, t),
      chakraSpin: lerp(c0.chakraSpin, c1.chakraSpin, t),
      lineartOp: lerp(c0.lineartOp, c1.lineartOp, t),
      outerOp: lerp(c0.outerOp, c1.outerOp, t),
      innerOp: lerp(c0.innerOp, c1.innerOp, t),
      porcelainOp: lerp(c0.porcelainOp || 0, c1.porcelainOp || 0, t),
      frameScale: lerp(c0.frameScale, c1.frameScale, t),
      frameOp: lerp(c0.frameOp, c1.frameOp, t),
      frameX: lerp(c0.frameX || 0, c1.frameX || 0, t),
      frameY: lerp(c0.frameY, c1.frameY, t),
      cornerOp: lerp(c0.cornerOp, c1.cornerOp, t),
      cornerScale: lerp(c0.cornerScale, c1.cornerScale, t),
      flowerSpread: lerp(c0.flowerSpread, c1.flowerSpread, t),
      flowerRot: lerp(c0.flowerRot, c1.flowerRot, t),
      brideOp,
      groomOp,
    };
  }

  function renderFrame(now) {
    // At 30fps the phone has enough time to rasterise the masks and
    // shaped Marathi text without dropping the entire drawing surface.
    if (now-lastFrameTime < (mobileSafe?29:15)) {
      requestAnimationFrame(renderFrame);return;
    }
    if(document.hidden){lastFrameTime=now;requestAnimationFrame(renderFrame);return;}
    const elapsedFrameSeconds = Math.max(0.001, Math.min(.10,(now - lastFrameTime) * 0.001));
    const dt = Math.min(0.10, elapsedFrameSeconds);
    lastFrameTime = now;

    // Gentle magnetic settle to nearest scene when user pauses scrolling (~280ms)
    if (!touching && lastWheelTime > 0 && now - lastWheelTime > 140) {
      const snapped = Math.round(targetProgress);
      const diffSnap = snapped - targetProgress;
      if (Math.abs(diffSnap) < 0.002) {
        targetProgress = snapped;
        lastWheelTime = 0;
      } else {
        targetProgress += diffSnap * (1 - Math.exp(-5.5 * dt));
      }
    }

    // Frame-rate-independent cinema damping
    const prevSmooth = smoothProgress;
    updatePetalBounds(window.innerWidth,window.innerHeight,smoothProgress);
    const isFirstPaintTransition = targetProgress <= 1.001 && smoothProgress <= 1.001;
    const isBrideTransition = targetProgress >= 0.95 && targetProgress <= 2.001 && smoothProgress >= 0.95 && smoothProgress <= 2.001;
    const easeFactor = 1 - Math.exp(-(isFirstPaintTransition ? 5.6 : isBrideTransition ? 5.4 : 7.8) * dt);
    const allowedTarget=Math.min(readyThrough,targetProgress);
    smoothProgress += (allowedTarget - smoothProgress) * easeFactor;
    if (Math.abs(allowedTarget - smoothProgress) < 0.0001) {
      smoothProgress = allowedTarget;
    }

    // Opening Outward Radial Mask Reveal Timeline
    // If user scrolls early, gracefully complete the reveal so navigation is never blocked
    if (revealStarted && readyThrough>=1 && targetProgress > 0.03 && !revealCleared) {
      revealStartMs = Math.min(revealStartMs, now - (REVEAL_DELAY_S + REVEAL_DUR_S + MOTION_RAMP_S) * 1000);
    }

    const revealElapsed = revealStarted ? Math.max(0, (now - revealStartMs) * 0.001) : 0;
    const rawReveal = revealStarted ? clamp01((revealElapsed - REVEAL_DELAY_S) / REVEAL_DUR_S) : 0;
    const revealEase = easeInOutSine(rawReveal);

    // Ambient flower movement starts with the first rendered frame. It never restarts between chapters.
    const motionRamp = 1;
    if(revealStarted)animTime += dt;
    const tSec = animTime;

    // Inner Ganesh text & porcelain glow softly fade in as the outward reveal finishes
    const introContentVis = revealStarted
      ? smoothstep(clamp01(revealElapsed / .95))
      : 0;
    if(revealStarted)window.Template3Ink?.advance(ganeshInkState, now, 1, smoothProgress);
    window.Template3Ink?.advanceFamily(familyInkState,now,smoothProgress-1);

    // Apply soft outward-expanding radial fade-in mask to #asset-mandala-lineart
    if (!revealCleared) {
      if (rawReveal >= 1) {
        revealCleared = true;
        ringLineart.style.webkitMaskImage = 'none';
        ringLineart.style.maskImage = 'none';
        if (revealHalo) revealHalo.style.opacity = '0';
      } else {
        // Expands simultaneously in all 360° directions from innermost circular ring (~20%)
        // out across petals, branches, curves, and outer golden detailing (~56%+)
        const innerR = -24 + revealEase * 129;     // moves from center through every outer design detail
        const feather = 22;                        // soft, even radial feather
        const midR = Math.max(0, innerR + feather * 0.48);
        const outerR = Math.max(0.1, innerR + feather);
        const solidR = Math.max(0, innerR);
        const maskStr = `radial-gradient(circle at 50% 50%, rgba(0,0,0,1) ${solidR.toFixed(2)}%, rgba(0,0,0,0.52) ${midR.toFixed(2)}%, rgba(0,0,0,0) ${outerR.toFixed(2)}%)`;
        ringLineart.style.webkitMaskImage = maskStr;
        ringLineart.style.maskImage = maskStr;

        if (revealHalo) {
          const haloScale = 0.32 + revealEase * 0.86;
          const haloOp = 0; // no artificial glow: reveal the artwork itself
          revealHalo.style.opacity = haloOp.toFixed(3);
          revealHalo.style.transform = `translate3d(-50%, -50%, 0) scale(${haloScale.toFixed(4)})`;
        }
      }
    }

    scrollVelocity = (smoothProgress - prevSmooth) / dt;
    const motionEnergy = Math.min(1.8, Math.abs(scrollVelocity));

    const maxIdx = Math.max(1, scenes.length - 1);
    const nearestIdx = Math.round(smoothProgress);

    // Update top pill, ribbon, chapter rail & ambient tint when active scene shifts
    progressRibbon.style.width = `${((smoothProgress / maxIdx) * 100).toFixed(2)}%`;

    if (nearestIdx !== lastNearestScene && scenes[nearestIdx]) {
      lastNearestScene = nearestIdx;
      const sc = scenes[nearestIdx];
      ambientTint.style.background = AMBIENT_TINTS[sc.choreoKey] || AMBIENT_TINTS.custom;
      railDots.forEach((dot, i) => {
        dot.classList.toggle('active', i === nearestIdx);
        if (i === nearestIdx) dot.setAttribute('aria-current', 'step');
        else dot.removeAttribute('aria-current');
      });
    }

    updateAutoplay(now);
    updateThankYou(now,smoothProgress);
    updateReception(now,smoothProgress);

    // Additional faint blossoms and leaves crossfade only into the final
    // scene; the existing corner flowers continue moving across all scenes.
    if (finaleDrift) {
      const finaleIndex = scenes.length - 1;
      const finaleAlpha = smoothstep(clamp01(1 - Math.abs(finaleIndex - smoothProgress)));
      const value = finaleAlpha.toFixed(3);
      if (finaleDrift.style.opacity !== value) finaleDrift.style.opacity = value;
      finaleDrift.classList.toggle('is-floating', finaleAlpha > .001);
    }

    // Interpolate current scene choreography
    const ch = getChoreoAt(smoothProgress);
    setPaintVisible(chakraHub, Math.max(ch.porcelainOp,ch.lineartOp,ch.outerOp,ch.innerOp,ch.brideOp,ch.groomOp, smoothProgress<3.999?1:0));
    setPaintVisible(frameHub,ch.frameOp);
    setPaintVisible(assetCorner,ch.cornerOp);
    setPaintVisible(finaleDrift,1-Math.abs(scenes.length-1-smoothProgress));
    const isNarrow = window.innerWidth <= 820;

    // 1) 3-LAYER CONCENTRIC CHAKRA + PORTRAIT HUB
    //    Image 3 (mandala_lineart) = strictly CLOCKWISE (+)
    //    Image 4 (mandala_outer + mandala_inner) = strictly ANTICLOCKWISE (-)
    const isSplitPortrait = ch.brideOp > 0.05 || ch.groomOp > 0.05;
    const isCircularOnly = ch.porcelainOp > 0.15;
    const isShortLandscape = isNarrow && window.innerWidth > window.innerHeight * 1.1;
    const portraitPresence = clamp01(ch.brideOp + ch.groomOp);
    // Once frame 4 is leaving, hold its composition in place during a pure fade.
    // The fifth frame is entirely blank except for the new stationary corner art.
    const enteringFrame5 = smoothProgress >= 3 && smoothProgress <= 4;
    const posePresence = enteringFrame5 ? 1 : portraitPresence;
    const hubX = isNarrow ? (isShortLandscape ? 20 * (enteringFrame5 ? -1 : ch.brideOp - ch.groomOp) : 0) : ch.chakraX;
    // Phone: the same assembly glides vertically, rather than jumping at a scene threshold.
    const hubY = isNarrow ? ch.chakraY + (isShortLandscape ? 0 : enteringFrame5 ? -12 : 10 * ch.brideOp - 12 * ch.groomOp) : ch.chakraY;
    const idleBreath = smoothProgress<=1 ? 1 : 1 + 0.005 * Math.sin(tSec * 0.7) * (1 - posePresence);
    // Preserve Frames 1/2 dimensions and continuously fit the bride mandala into a portrait screen.
    const fallbackNarrowMult = isSplitPortrait ? 1.05 : isCircularOnly ? 1.04 : 0.92;
    // Fit the complete rotating design, not merely the portrait aperture.
    // Keep a safety gutter in both axes even on short phones, with an identical
    // diameter used by the responsive title layout below.
    const phoneHubBase = Math.min(window.innerWidth * .92, 460);
    const phoneBrideDiameter = isShortLandscape
      ? Math.min(window.innerWidth * .45, window.innerHeight * .76, 440)
      : Math.min(window.innerWidth * .97, window.innerHeight * .56, 440);
    const phoneBrideFit = Math.min(.94, phoneBrideDiameter / (phoneHubBase * 1.30 * 1.12));
    const narrowHubMult = isNarrow ? (smoothProgress <= 2 ? lerp(1.04, phoneBrideFit, posePresence) : lerp(fallbackNarrowMult, phoneBrideFit, posePresence)) : 1;
    // On narrower landscape displays, fit the bride ring to the right-hand writing-safe column.
    const desktopHubBase = Math.min(Math.min(window.innerWidth, window.innerHeight) * 0.74, 600);
    const desktopBrideFit = Math.min(1, window.innerWidth * 0.59 / (desktopHubBase * 1.30 * 1.12 * 0.97));
    const requestedHubScale = ch.chakraScale * narrowHubMult * idleBreath * (isNarrow ? 1 : lerp(1, desktopBrideFit, posePresence));
    // Fit the whole circular artwork to both viewport axes during the first two scenes.
    const openingFit = Math.min(window.innerWidth * .97, (window.innerHeight - 75) * .98) / (phoneHubBase * 1.12);
    const baseHubScale = isNarrow && smoothProgress < 1.99
      ? lerp(Math.min(requestedHubScale,openingFit),requestedHubScale,smoothstep(portraitPresence))
      : requestedHubScale;
    const lineartDeg=tSec*7.2;
    const openingAmount=phoneFloral?1-smoothstep(clamp01((smoothProgress-1)/.85)):0;
    const hubBase=(isNarrow?phoneHubBase:desktopHubBase)*1.12;
    // Use the same angle-aware maximal fit for both circular opening frames.
    // Center and rotation stay registered with no independent depth/zoom bounce.
    const familyBox=Math.min((window.innerWidth-4)/.974,(window.innerHeight-76)/.974);
    const familyLock=smoothstep(clamp01(smoothProgress/.94));
    const openingMaxBox=openingAmount>0?lerp(openingMandalaBox(lineartDeg,window.innerWidth,window.innerHeight),familyBox,familyLock):0;
    const hubScale=openingAmount>0?lerp(baseHubScale,openingMaxBox/hubBase,openingAmount):baseHubScale;
    // Keep all foreground decoration clear of the whole artwork, not merely
    // of the small center circle. Use a bounding disk for a rotation-proof gap.
    if(smoothProgress>.98&&document.documentElement.classList.contains('t3-first-opening')){
      document.documentElement.classList.remove('t3-first-opening');
    }
    const openingGuard=1-smoothstep(clamp01((smoothProgress-1.05)/.75));
    const openingCX=window.innerWidth*(.5+hubX/100);
    const openingCY=window.innerHeight*(.5+hubY/100);
    const openingRadius=hubBase*hubScale*.489;
    const outsideOpening=(x,y,bound)=>{
      if(openingGuard<=0)return [x,y];
      const dx=x-openingCX,dy=y-openingCY,d=Math.hypot(dx,dy);
      const wanted=openingRadius+bound+6;
      if(d>=wanted)return [x,y];
      const a=d>.001?Math.atan2(dy,dx):-Math.PI/2;
      return [lerp(x,openingCX+Math.cos(a)*wanted,openingGuard),lerp(y,openingCY+Math.sin(a)*wanted,openingGuard)];
    };
    renderOpeningPetals(tSec,smoothProgress,openingCX,openingCY,openingRadius,window.innerWidth,window.innerHeight);

    // The reference rings have 980px registration. Their innermost
    // visible detail starts around radius 168px (line-art) / 184px
    // (painted with its 1.11x inner layer). Leave a further safety margin.
    if(phoneFloral && smoothProgress<1.99){
      const ringBox=(isNarrow?phoneHubBase:desktopHubBase)*1.12*hubScale;
      const safeR=ringBox*lerp(.161,.176,smoothstep(paintProgress));
      for(const m of openingContentMetrics){
        const ink=m.el.classList.contains('t3-ganesh-intro')?ganeshInkState:familyInkState;
        if(m.inkSource!==ink?.original)measureOpeningContent(m);
        if(!m.radius)continue;
        const maxFit=m.el.classList.contains('t3-ganesh-intro')?1.3:1.7;
        // Keep the invitation lettering one steady size throughout frame 2.
        // The unpainted aperture determines its safe bound during the watercolor fill.
        const familySafe=(m.el.classList.contains('t3-family-intro')&&smoothProgress>=.94)?familyBox*.161:safeR;
        const fit=Math.max(.1,Math.min(maxFit,familySafe/m.radius));
        const v=fit.toFixed(3);
        if(m.el.style.getPropertyValue('--opening-content-fit')!==v)m.el.style.setProperty('--opening-content-fit',v);
      }
    }

    chakraHub.style.transform = `${translateMotion(`calc(-50% + ${hubX.toFixed(2)}vw)`,`calc(-50% + ${hubY.toFixed(2)}vh)`)} scale(${hubScale.toFixed(4)})`;

    if (chakraPorcelain) {
      const porcVis = smoothProgress < 0.5 ? ch.porcelainOp * introContentVis : ch.porcelainOp;
      chakraPorcelain.style.opacity = porcVis.toFixed(3);
    }

    // Image 3 rotates CLOCKWISE (+); Image 4 rotates ANTICLOCKWISE (-)
    // lineartDeg is calculated above so artwork fit uses the exact same angle.
    const outerDeg = -(tSec * 4.2 + ch.chakraSpin * 0.48);
    const innerDeg = -(tSec * 5.6 + ch.chakraSpin * 0.58);

    ringLineart.style.opacity = ch.lineartOp.toFixed(3);
    ringLineart.style.transform = `${translateMotion("-50%","-50%")} rotate(${lineartDeg.toFixed(2)}deg)`;

    // Frame 1 -> Frame 2: one registered watercolor fill, from the inner ring outward.
    // Scroll progress controls a feathered radial mask, so reverse scrolling unpaints
    // gracefully. The paint and original line-art have the exact same rotation angle.
    if (mandalaPaint) {
      // Limit the actual watercolor speed independently of the scroll-wheel impulse.
      // Time-based progress is eased by the radial mask, so fast scroll or a chapter click
      // never turns the entire line art into color instantaneously.
      const paintTarget = clamp01(smoothProgress);
      const paintStep = Math.min(0.5, elapsedFrameSeconds) / (paintTarget<paintProgress?0.8:PAINT_DURATION_S);
      const paintDelta = paintTarget - paintProgress;
      paintProgress = clamp01(paintProgress + Math.sign(paintDelta) * Math.min(Math.abs(paintDelta), paintStep));
      if (Math.abs(paintTarget - paintProgress) < 0.0001) paintProgress = paintTarget;
      const leaveFamily = 1 - smoothstep(clamp01(smoothProgress - 3)); // keep the identical clockwise paint through both portraits
      const paintVisible = paintProgress > 0.0001 ? leaveFamily : 0;
      mandalaPaint.style.opacity = paintVisible.toFixed(3);
      mandalaPaint.style.transform = ringLineart.style.transform;
      // Clear any old inverse mask after the opening reveal, including after reverse scroll.
      if (revealCleared) {
        ringLineart.style.maskImage = 'none';
        ringLineart.style.webkitMaskImage = 'none';
      }
      // Both source sprites are the same 980px registration as the line-art.
      // Mask radius is measured against the same square, not each petal layer.
      if (paintProgress >= 0.999) {
        mandalaPaint.style.webkitMaskImage = 'none';
        mandalaPaint.style.maskImage = 'none';
        // The colored artwork includes its own complete rim and contours. Do not leave
        // a second, smaller unpainted circular rim underneath the enlarged inner petals.
        if (revealCleared) ringLineart.style.opacity = (enteringFrame5 ? 0 : ch.lineartOp * (1 - paintVisible)).toFixed(3);
      } else {
        const p = easeInOutSine(paintProgress);
        const inner = -24 + p * 129;
        const feather = 24;
        const solid = Math.max(0, inner);
        const mid = Math.max(0, inner + feather * 0.48);
        const outer = Math.max(0.1, inner + feather);
        const mask = `radial-gradient(circle at 50% 50%, rgba(0,0,0,1) ${solid.toFixed(2)}%, rgba(0,0,0,0.52) ${mid.toFixed(2)}%, rgba(0,0,0,0) ${outer.toFixed(2)}%)`;
        mandalaPaint.style.webkitMaskImage = mask;
        mandalaPaint.style.maskImage = mask;
        if (revealCleared && paintVisible > 0.0001) {
          // The complementary mask replaces the original strokes only where color has
          // already spread, retaining clean unpainted outer contours ahead of the fill.
          const inverse = `radial-gradient(circle at 50% 50%, rgba(0,0,0,${(1 - paintVisible).toFixed(3)}) ${solid.toFixed(2)}%, rgba(0,0,0,${(1 - 0.52 * paintVisible).toFixed(3)}) ${mid.toFixed(2)}%, rgba(0,0,0,1) ${outer.toFixed(2)}%)`;
          ringLineart.style.webkitMaskImage = inverse;
          ringLineart.style.maskImage = inverse;
        }
      }
    }

    ringOuter.style.opacity = ch.outerOp.toFixed(3);
    ringOuter.style.transform = `${translateMotion("-50%","-50%")} rotate(${outerDeg.toFixed(2)}deg)`;

    ringInner.style.opacity = ch.innerOp.toFixed(3);
    ringInner.style.transform = `${translateMotion("-50%","-50%")} rotate(${innerDeg.toFixed(2)}deg)`;

    // The bride portrait is a sibling of the rotating artwork, never a child of it.
    // Fade it into the aperture without rotating or pulsing; position follows only the scene glide.
    const bridePhotoVis = ch.brideOp * smoothstep(clamp01((paintProgress - 0.65) / 0.35));
    const groomPhotoVis = ch.groomOp * smoothstep(clamp01((paintProgress - 0.65) / 0.35));
    const portraitOp = clamp01(bridePhotoVis + groomPhotoVis);
    portraitWrap.style.opacity = portraitOp.toFixed(3);
    const portraitSize = lerp(46, 47.0, posePresence);
    portraitWrap.style.width = `${portraitSize.toFixed(3)}%`;
    portraitWrap.style.height = `${portraitSize.toFixed(3)}%`;
    const photoScale = posePresence > 0.001 ? 1 : (0.88 + 0.12 * portraitOp);
    portraitWrap.style.transform = `translate3d(-50%, -50%, 0) scale(${photoScale.toFixed(4)})`;
    portraitBride.style.opacity = bridePhotoVis.toFixed(3);
    // During the handoff keep the bride image underneath the fading-in groom
    // so neither photo turns with the mandala or exposes a blank aperture.
    if (bridePhotoVis > 0.001 && groomPhotoVis > 0.001) portraitBride.style.opacity = '1';
    portraitGroom.style.opacity = groomPhotoVis.toFixed(3);

    // Progressive handwriting-style ink reveal. Keep the full cursive word intact (no broken
    // kerning/ligatures), but advance the soft reveal in ordered letter-sized segments.
    // The honorifics enter left-to-right before the name is written.
    // Re-entering from the previous scene restarts the stagger; returning
    // from a later scene keeps the complete lettering and uses scene fade.
    [[2,brideInkState],[3,groomInkState]].forEach(([index,ink])=>{
      const local=smoothProgress-index;
      window.Template3Ink?.advanceFamily(ink,now,local);
      const title=sceneEls[index]?.querySelector('.t3-marathi-bride-title');
      if(!title || !ink)return;
      const prefix=title.parentElement.querySelector('.t3-marathi-prefix');
      const units=prefix?.querySelectorAll('.t3-prefix-unit')||[];
      if(local<=-.96){ink.prefixStart=null;ink.prefixDone=false;}
      if(local>=.75 || matchMedia('(prefers-reduced-motion: reduce)').matches)ink.prefixDone=true;
      if(local>-.57 && local<.75 && ink.prefixStart==null && !ink.prefixDone)ink.prefixStart=now;
      const elapsed=ink.prefixDone?Infinity:ink.prefixStart==null?0:now-ink.prefixStart;
      if(prefix)prefix.style.opacity='1';
      units.forEach((unit,i)=>{
        const phase=smoothstep(clamp01((elapsed-i*320)/520));
        unit.style.opacity=phase.toFixed(3);
        // A one-word prefix (चि.) still has a soft directional fade.
        unit.style.setProperty('--prefix-edge',`${(phase*124-12).toFixed(2)}%`);
      });
      if(elapsed>(units.length-1)*320+520)ink.prefixDone=true;
      const divider=title.parentElement.querySelector('.t3-gold-lotus-divider');
      if(divider)divider.style.opacity=smoothstep(clamp01(((ink.progress||0)-.72)/.28)).toFixed(3);
    });

    // Frame 5: time-based reveal independent of scroll speed; reverse entry
    // uses completed content with the existing scene crossfade.
    const engagement = sceneEls[4]?.querySelector('.t3-engagement-content');
    if (engagement && engagementInkStates.length) {
      const local=smoothProgress-4;
      const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
      if(local<=-.96){engagementStart=null;engagementDone=false;}
      if(local>=.75 || reduced)engagementDone=true;
      if(local>-.50 && local<.75 && engagementStart===null && !engagementDone)engagementStart=now;
      const age=engagementDone?10:engagementStart===null?0:(now-engagementStart)/1000;
      const headingPhase=clamp01((age-.40)/3.0);
      window.Template3Ink?.setProgress(engagementInkStates[0],headingPhase);
      engagement.querySelectorAll('[data-engagement-enter]').forEach(el=>{
        const step=Number(el.dataset.engagementEnter);
        const starts=[3.25,3.52,3.96,4.40,4.87,5.10];
        const phase=smoothstep(clamp01((age-starts[step])/.65));
        el.style.opacity=phase.toFixed(3);
        if(el.classList.contains('t3-engagement-card'))el.style.transform=`scale(${(.90+.10*phase).toFixed(3)})`;
      });
      window.Template3Ink?.setProgress(engagementInkStates[1],clamp01((age-5.54)/1.15));
      window.Template3Ink?.setProgress(engagementInkStates[2],clamp01((age-6.52)/1.65));
      if(age>=8.2)engagementDone=true;
    }

    // Frame 6: use the supplied exact artwork and preserve the approved
    // organic ornament propagation. Backward entry is completed crossfade.
    const haldiIndex=scenes.findIndex(sc=>sc.choreoKey==='sakharpuda');
    const haldi=sceneEls[haldiIndex]?.querySelector('.t3-haldi-details');
    if(haldi && haldiInkState){
      const local=smoothProgress-haldiIndex;
      const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
      if(local<=-.96){haldiStart=null;haldiDone=false;}
      if(local>=.75||reduced)haldiDone=true;
      if(local>-.50&&local<.75&&haldiStart===null&&!haldiDone)haldiStart=now;
      const age=haldiDone?12:haldiStart===null?0:(now-haldiStart)/1000;
      window.Template3Ink?.setProgress(haldiInkState,clamp01((age-.55)/3.2));
      const flourish=smoothstep(clamp01((age-3.55)/1.15));
      haldi.style.setProperty('--haldi-trace',`${(50*flourish).toFixed(2)}%`);
      haldi.style.setProperty('--haldi-flourish-opacity',flourish.toFixed(3));
      const timings=[4.35,4.8,5.28,5.76,6.30,6.85];
      haldi.querySelectorAll('[data-haldi-enter]').forEach(el=>{
        const step=Number(el.dataset.haldiEnter);
        const phase=smoothstep(clamp01((age-timings[step])/(step===5?1.25:.75)));
        el.style.opacity=phase.toFixed(3);
        if(step>=1&&step<=3)el.style.transform=`translateY(${(1-phase)*5}px) scale(${.94+.06*phase})`;
        if(step===5){
          el.style.filter=phase>=.999?'none':`blur(${(1-phase)*5}px)`;
          el.style.transform=`scale(${1.035-.035*phase})`;
        }
      });
      if(age>=8.15)haldiDone=true;
    }

    // Frame 7: the calligraphic heading writes in, the small botanical
    // divider opens outward, then the date and venue arrive in sequence.
    const mangalIndex=scenes.findIndex(sc=>sc.id==='frame7-design');
    const mangal=sceneEls[mangalIndex]?.querySelector('.t3-mangal-content');
    if(mangal&&mangalInkState){
      const local=smoothProgress-mangalIndex;
      const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
      if(local<=-.96){mangalStart=null;mangalDone=false;}
      if(local>=.75||reduced)mangalDone=true;
      if(local>-.5&&local<.75&&mangalStart===null&&!mangalDone)mangalStart=now;
      const age=mangalDone?12:mangalStart===null?0:(now-mangalStart)/1000;
      window.Template3Ink?.setProgress(mangalInkState,clamp01((age-.35)/3.0));
      const starts=[2.9,3.40,3.86,4.18,4.52,4.95,5.65,6.20,3.45];
      mangal.querySelectorAll('[data-mangal-enter]').forEach(el=>{
        const step=Number(el.dataset.mangalEnter);
        const phase=smoothstep(clamp01((age-starts[step])/.7));
        el.style.opacity=phase.toFixed(3);
        if(step===0)el.style.clipPath=`inset(0 ${(1-phase)*50}% 0 ${(1-phase)*50}%)`;
        else el.style.transform=`translateY(${(1-phase)*7}px) scale(${.97+.03*phase})`;
        if(el.tagName==='A')el.style.pointerEvents=phase>.95?'auto':'none';
      });
      if(age>=6.95)mangalDone=true;
    }

    // 2) ORNATE VERTICAL LOTUS FRAME (Image 2 — glides smoothly to side for Bride/Groom & center for Couple/Events)
    const frameBreath = 1 + 0.008 * Math.sin(tSec * 0.65 + 1.0);
    const fX = isNarrow ? 0 : ch.frameX;
    const fY = isNarrow && isSplitPortrait ? 21 : ch.frameY;
    const fScale = (isNarrow && isSplitPortrait ? 0.64 : ch.frameScale) * frameBreath;
    frameHub.style.opacity = ch.frameOp.toFixed(3);
    frameHub.style.transform = `translate3d(calc(-50% + ${fX.toFixed(2)}vw), calc(-50% + ${fY.toFixed(2)}vh), 0) scale(${fScale.toFixed(4)})`;

    // Frame 5 / 6: scroll opacity is independent from artwork progress.
    // Both directions fade continuously; a complete forward re-entry from
    // the preceding frame gets a fresh, time-based reveal.
    const reducedBorderMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (frame5Border) {
      const opacity = updateBorderVisit(frame5Visit, 4, prevSmooth, smoothProgress, targetProgress, elapsedFrameSeconds, FRAME5_DRAW_DURATION_S, reducedBorderMotion);
      const opacityValue = opacity.toFixed(3);
      const progressValue = frame5Visit.progress.toFixed(4);
      const mixValue = smoothstep(frame5Visit.mix).toFixed(4);
      const key = [opacityValue,progressValue,mixValue,frame5Visit.mode].join('|');
      if (key !== lastFrame5Render) {
        lastFrame5Render = key;
        frame5Border.classList.toggle('f5-visible',opacity > .001);
        frame5Border.classList.toggle('f5-returning',frame5Visit.mode !== 'reveal');
        frame5Border.style.opacity = opacityValue;
        setPaintVisible(frame5Border,opacity);
        frame5Border.style.setProperty('--f5-progress',progressValue);
        frame5Border.style.setProperty('--f5-full-alpha',mixValue);
        frame5Border.dataset.revealProgress = frame5Visit.progress.toFixed(3);
        frame5Border.dataset.transitionMode = frame5Visit.mode;
      }
    }
    if (frame6Sweep && frame6Art) {
      const frame6Index = scenes.findIndex(sc => sc.choreoKey === 'sakharpuda');
      const opacity = updateBorderVisit(frame6Visit, frame6Index, prevSmooth, smoothProgress, targetProgress, elapsedFrameSeconds, FRAME6_SWEEP_DURATION_S, reducedBorderMotion);
      const opacityValue = opacity.toFixed(3);
      const mixValue = smoothstep(frame6Visit.mix).toFixed(4);
      const key = [opacityValue,mixValue,frame6Visit.mode].join('|');
      if (key !== lastFrame6Render) {
        lastFrame6Render = key;
        frame6Sweep.style.opacity = opacityValue;
        setPaintVisible(frame6Sweep,opacity);
        frame6Art.style.setProperty('--f6-full-alpha',mixValue);
        frame6Art.dataset.transitionMode = frame6Visit.mode;
      }
      if(opacity>.001)renderFrame6Spread(frame6Visit.progress);
    }

    // Frame 8 uses the same tested fade/replay state, with the new
    // four-ended hand-drawn frame; decoration starts at both flower clusters.
    if (frame8Border) {
      const frame8Index = scenes.findIndex(sc => sc.choreoKey === 'wedding');
      const opacity = updateBorderVisit(frame8Visit, frame8Index, prevSmooth, smoothProgress, targetProgress, elapsedFrameSeconds, FRAME8_DRAW_DURATION_S, reducedBorderMotion);
      const opacityValue = opacity.toFixed(3);
      renderFrame8Sweep(frame8Visit.progress);
      const progressValue = frame8Visit.progress.toFixed(4);
      const mixValue = smoothstep(frame8Visit.mix).toFixed(4);
      const key = [opacityValue,progressValue,mixValue,frame8Visit.mode].join('|');
      if (key !== lastFrame8Render) {
        lastFrame8Render = key;
        frame8Border.classList.toggle('f5-visible',opacity > .001);
        frame8Border.classList.toggle('f5-returning',frame8Visit.mode !== 'reveal');
        frame8Border.style.opacity = opacityValue;
        setPaintVisible(frame8Border,opacity);
        frame8Border.style.setProperty('--f5-progress',progressValue);
        frame8Border.style.setProperty('--f5-full-alpha',mixValue);
        frame8Border.dataset.revealProgress = frame8Visit.progress.toFixed(3);
        frame8Border.dataset.transitionMode = frame8Visit.mode;
      }
    }

    // 3) ASYMMETRIC 4-CORNER FILIGREE DESIGN BOX (Haldi Ceremony — smooth diagonal unfurl + gentle idle sway!)
    assetCorner.style.opacity = ch.cornerOp.toFixed(3);
    const cornerBreath = ch.cornerScale + 0.008 * Math.sin(tSec * 0.55) * motionRamp;
    assetCorner.style.transform = `translate3d(-50%, -50%, 0) scale(${cornerBreath.toFixed(4)})`;
    if (ch.cornerOp > 0.005) {
      const unfurl = (1 - ch.cornerOp) * 28;
      const sway1 = Math.sin(tSec * 0.94) * 1.15 * motionRamp;
      const sway2 = Math.cos(tSec * 0.85 + 1.2) * 1.35 * motionRamp;
      const float1 = Math.sin(tSec * 0.77 + 0.5) * 3.0 * motionRamp;
      const float2 = Math.cos(tSec * 0.69 + 1.8) * 3.2 * motionRamp;
      if (cfTl) cfTl.style.transform = `translate3d(${(-unfurl - float1).toFixed(2)}px, ${(-unfurl - float1 * 0.7).toFixed(2)}px, 0) rotate(${sway1.toFixed(2)}deg)`;
      if (cfTr) cfTr.style.transform = `translate3d(${(unfurl + float2).toFixed(2)}px, ${(-unfurl - float2 * 0.7).toFixed(2)}px, 0) rotate(${(-sway2).toFixed(2)}deg)`;
      if (cfBl) cfBl.style.transform = `translate3d(${(-unfurl - float2).toFixed(2)}px, ${(unfurl + float2 * 0.7).toFixed(2)}px, 0) rotate(${sway2.toFixed(2)}deg)`;
      if (cfBr) cfBr.style.transform = `translate3d(${(unfurl + float1).toFixed(2)}px, ${(unfurl + float1 * 0.7).toFixed(2)}px, 0) rotate(${(-sway1 * 0.85).toFixed(2)}deg)`;
    }

    // 4) INDEPENDENT FLORAL BLOOMS & BOTANICAL LEAVES
    //    Each sprite blends its scroll-transition offset + its unique slow idle dance!
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const sizeScale = isNarrow ? 0.72 : 1;

    for (let i = 0; i < spriteNodes.length; i++) {
      const { spec, el } = spriteNodes[i];
      let idleX = 0;
      let idleY = 0;
      let idleRot = 0;
      let idleS = 1;

      const ang = tSec * spec.speed * (spec.w >= 15 ? 1.6 : 1.33) + spec.phase;
      if (spec.idle === 'circular') {
        idleX = Math.cos(ang) * spec.amp;
        idleY = Math.sin(ang) * spec.amp;
        idleRot = Math.sin(ang * 0.65) * 6.5;
        idleS = 1 + 0.025 * Math.sin(ang * 0.8);
      } else if (spec.idle === 'pendulum') {
        idleRot = Math.sin(ang) * spec.amp;
        idleX = Math.sin(ang) * 4.5;
        idleY = Math.cos(ang * 2) * 2.2;
      } else if (spec.idle === 'horizontal') {
        idleX = Math.sin(ang) * spec.amp;
        idleY = Math.cos(ang * 0.7) * 3.5;
        idleRot = Math.sin(ang * 0.8) * 3.5;
      } else if (spec.idle === 'vertical') {
        idleY = Math.sin(ang) * spec.amp;
        idleX = Math.cos(ang * 0.6) * 3.0;
        idleRot = Math.sin(ang * 0.7) * 4.0;
      } else if (spec.idle === 'breeze') {
        // Multi-harmonic organic wind sway on botanical stems & leaves
        idleRot = (Math.sin(ang) + 0.36 * Math.sin(ang * 2.15 + 0.7)) * spec.amp;
        idleX = Math.sin(ang * 0.9) * 3.5;
        idleY = Math.cos(ang * 0.8) * 2.2;
      }

      // Smooth curated per-scene transition motion (never snaps or vanishes!)
      const transX = spec.px * ch.flowerSpread * (vw / 100) * 0.32 + Math.sin(smoothProgress * 0.65 + spec.phase) * 3;
      const transY = spec.py * ch.flowerSpread * (vh / 100) * 0.32 + Math.cos(smoothProgress * 0.65 + spec.phase) * 3;
      const transRot = ch.flowerRot * (spec.px >= 0 ? 0.24 : -0.24);

      // On portrait phones, keep side/corner blooms strictly in the extreme top/bottom corners
      // so zero static flowers ever sit behind the text or Bride/Groom name!
      let anchorY = spec.y;
      let anchorX = spec.x;
      // Slightly deepen the perimeter composition; preserve all original artwork.
      anchorX = 50 + (anchorX - 50) * 1.06;
      anchorY = 50 + (anchorY - 50) * 1.06;
      if (isNarrow) {
        if (anchorY > 18 && anchorY < 50) anchorY = 10;
        else if (anchorY >= 50 && anchorY < 86) anchorY = isSplitPortrait ? 92 : 89;
        if (anchorX > 16 && anchorX < 50) anchorX = 8;
        else if (anchorX >= 50 && anchorX < 84) anchorX = 92;
      }

      // A gentle shared crosswind with non-identical phase response keeps
      // each flower moving naturally from left to right on small screens.
      const sideGust=phoneFloral
        ? Math.sin(tSec*.94+spec.phase)*Math.min(15,vw*.038)
          + Math.sin(tSec*.53+spec.phase*.7)*Math.min(6,vw*.015)
        : 0;
      let finalX = (anchorX / 100) * vw + transX * (isNarrow ? 0.55 : 1) + idleX * (phoneFloral ? 1.30 : isNarrow ? 0.7 : 1) + sideGust;
      let finalY = (anchorY / 100) * vh + transY * (isNarrow ? 0.55 : 1) + idleY * (isNarrow ? 0.7 : 1);
      const finalRot = spec.rot + transRot + idleRot * (spec.w >= 15 ? 1.12 : 1.04);
      const finalW = (spec.w / 100) * Math.min(vw, vh * 1.55) * (isNarrow ? 0.85 * (1 + 0.60 * portraitPresence) : sizeScale);

      if(openingGuard>0){
        const ratio=el.naturalWidth?el.naturalHeight/el.naturalWidth:1.5;
        [finalX,finalY]=outsideOpening(finalX,finalY,finalW*.5*Math.hypot(1,ratio)*idleS);
      }
      el.style.width = `${finalW.toFixed(1)}px`;
      el.style.transform = `${translateMotion(finalX.toFixed(1)+'px',finalY.toFixed(1)+'px')} ${translateMotion('-50%','-50%')} rotate(${finalRot.toFixed(2)}deg) scale(${idleS.toFixed(4)})`;
    }

    // 5) FLOATING PETALS (Dreamy slow drift when idle + romantic swirl on scroll!)
    for (let i = 0; i < petalNodes.length; i++) {
      const { spec, el } = petalNodes[i];
      const ang = tSec * spec.speed * 1.34 + spec.phase;
      const driftX = Math.sin(ang) * (isNarrow ? 11 : 21) + Math.cos(smoothProgress * 0.7 + spec.phase) * (isNarrow ? 5 : 8);
      const driftY = Math.cos(ang * 0.85) * (isNarrow ? 9 : 17) + Math.sin(smoothProgress * 0.7 + spec.phase) * (isNarrow ? 5 : 8);
      const rot = tSec * spec.spin * 0.38 + smoothProgress * 12 * (i % 2 === 0 ? 1 : -1);
      // Keep floating petals in upper/lower sky bands on portrait phones so center text stays spotless
      let basePy = spec.y;
      if (isNarrow && basePy > 24 && basePy < 76) {
        basePy = basePy < 50 ? 14 + (i % 3) * 4 : 84 + (i % 3) * 4;
      }
      let px = (spec.x / 100) * vw + driftX;
      let py = (basePy / 100) * vh + driftY;
      const pw = (spec.w / 100) * Math.min(vw, vh * 1.5) * sizeScale * (isNarrow ? 1 + 0.35 * portraitPresence : 1);
      const op = 0.55 + 0.16 * Math.sin(ang * 1.2);

      if(openingGuard>0){
        const ratio=el.naturalWidth?el.naturalHeight/el.naturalWidth:1.5;
        [px,py]=outsideOpening(px,py,pw*.5*Math.hypot(1,ratio));
      }
      el.style.width = `${pw.toFixed(1)}px`;
      const bound=pw*.5*Math.hypot(1,el.naturalWidth?el.naturalHeight/el.naturalWidth:1.5);
      el.style.opacity = (petalClear(px,py,bound,openingCX,openingCY,openingRadius,smoothProgress)?Math.min(.95,op):0).toFixed(3);
      el.style.transform = `${translateMotion(px.toFixed(1)+'px',py.toFixed(1)+'px')} ${translateMotion('-50%','-50%')} rotate(${rot.toFixed(1)}deg)`;
    }

    // 5B) 3D TELESCOPE / ASTEROID FLY-BY FLORAL DEPTH FIELD
    //     As smoothProgress advances, small flowers in deep background accelerate
    //     toward the lens along curved radial side-trajectories, growing large +
    //     progressively bokeh-blurred and streaking off the side-front of the screen!
    //     Portrait Phone Mode: routes fly-by trajectories cleanly around the central text
    //     safe-zone toward the 4 outer corners & top/bottom edges so NO flower collides with text!
    const isPortraitPhone = isNarrow || vh > vw * 1.05;
    const minDim = Math.min(vw, vh * 1.48) * (isNarrow ? 0.68 : 1);
    for (let i = 0; i < flybyNodes.length; i++) {
      const item = flybyNodes[i];
      const sp = item.spec;

      // Normalized cyclic depth progress u in [0, 1): advances as user scrolls down
      const raw = (tSec * 0.086 + smoothProgress * 0.12 + sp.offset) % sp.cycle;
      const u = ((raw + sp.cycle) % sp.cycle) / sp.cycle;

      // True perspective projection: z shrinks from 1.75 (far space) -> 0.16 (lens edge)
      const z = lerp(1.75, 0.16, Math.pow(u, 1.18));
      const persp = 0.44 / z; // ~0.25 far -> ~0.62 mid-focus -> ~2.75 foreground streak

      // Radial slingshot trajectory curving past the side-front / outer corners of the viewport
      const radialBoost = 1 + 0.22 * u * u;
      const idleAng = tSec * sp.idleSpd * 1.32 + sp.phase;
      const idleX = Math.cos(idleAng) * (6 + 8 * persp * 0.4) * (phoneFloral ? 1.7 : isPortraitPhone ? 0.65 : 1);
      const idleY = Math.sin(idleAng * 0.85) * (5 + 6 * persp * 0.4) * (isPortraitPhone ? 0.65 : 1);
      const arcCurve = Math.sin(u * Math.PI) * sp.arcY;

      let offXPct = sp.dirX * (26 + sp.rx * 0.85 * persp * radialBoost);
      let offYPct = sp.dirY * (15 + sp.ry * 0.76 * persp * radialBoost) + arcCurve * 0.5;

      if (isPortraitPhone) {
        // Steer vertical phone trajectories away from the text safe zone toward the 4 outer corners
        const ySign = sp.dirY >= 0 ? 1 : -1;
        const xSign = sp.dirX >= 0 ? 1 : -1;
        const portraitDirY = ySign * Math.max(0.68, Math.abs(sp.dirY) * 1.48);
        const portraitDirX = xSign * Math.max(0.76, Math.abs(sp.dirX));
        offXPct = portraitDirX * (34 + sp.rx * 0.85 * persp * radialBoost);
        offYPct = portraitDirY * (28 + sp.ry * 0.96 * persp * radialBoost) + arcCurve * 0.4;
      }

      // Smooth Gravitational Safe-Zone Exclusion around active text (prevents ANY flower
      // from sitting behind SNEHAL / VIVEK or center Marathi copy on both Desktop & Phone!)
      let safeX = 0;
      let safeY = 0;
      let safeRx = isPortraitPhone ? 40 : 25;
      let safeRy = isPortraitPhone ? 28 : 24;
      if (isSplitPortrait) {
        if (isPortraitPhone && !isShortLandscape) {
          // Keep drifting flowers away from the upper bride or lower groom name.
          safeX = 0;
          safeY = lerp(-29, 29, ch.groomOp / Math.max(.01, portraitPresence));
          safeRx = 44;
          safeRy = 18;
        } else {
          // Desktop split: Bride name at (-20%, 0), Groom name at (+20%, 0)
          safeX = ch.groomOp >= ch.brideOp ? 20 : -20;
          safeY = 0;
          safeRx = 26;
          safeRy = 22;
        }
      }

      const dxS = (offXPct - safeX) / safeRx;
      const dyS = (offYPct - safeY) / safeRy;
      const dSafe = Math.hypot(dxS, dyS);
      let safeFade = 1;
      if (dSafe < 1.38) {
        // Gently slingshot flower radially outside the text safe ellipse
        const push = smoothstep(1 - dSafe / 1.38);
        const ux = dSafe > 0.001 ? dxS / dSafe : (sp.dirX >= 0 ? 1 : -1);
        const uy = dSafe > 0.001 ? dyS / dSafe : (sp.dirY >= 0 ? 1 : -1);
        const targetR = 1.38;
        const pushedX = safeX + ux * safeRx * targetR;
        const pushedY = safeY + uy * safeRy * targetR;
        offXPct = lerp(offXPct, pushedX, push * 0.92);
        offYPct = lerp(offYPct, pushedY, push * 0.92);
        if (dSafe < 0.95) {
          safeFade = smoothstep(Math.max(0, (dSafe - 0.45) / 0.50));
        }
      }

      let screenX = (0.5 + offXPct / 100) * vw + idleX;
      let screenY = (0.5 + offYPct / 100) * vh + idleY;

      // Only promote from back depth plane (z:5, behind mandala & text) to foreground bokeh plane (z:22)
      // AFTER the flower has cleared the active text safe zone!
      const clearOfCenter = isPortraitPhone
        ? (Math.abs(offXPct) > 42 || Math.abs(offYPct - safeY) > safeRy + 8) && u >= 0.62
        : dSafe >= 1.15 && u >= 0.50;
      // A stable depth host avoids expensive compositor reparenting.

      // Size scales organically with perspective (small far away -> huge near lens)
      const basePx = (sp.baseW / 100) * minDim;
      const scale = Math.max(0.16, Math.min(isPortraitPhone ? 1.25 : 1.62, persp * (isPortraitPhone ? 0.62 : 0.75)));
      if(openingGuard>0)[screenX,screenY]=outsideOpening(screenX,screenY,basePx*scale*Math.SQRT1_2);

      // Optical depth-of-field:
      // - u < 0.18: subtle far-distance atmospheric softness
      // - 0.18..0.52: crystal-sharp focal zone (normal crisp flower)
      // - u > 0.52: progressive close-lens bokeh blur + crossfade to real blurred flower asset!
      let blurPx = 0;
      let bokehMix = 0;
      if (u < 0.18) {
        blurPx = ((0.18 - u) / 0.18) * 1.8;
      } else if (u > 0.52) {
        const nearT = (u - 0.52) / 0.48;
        bokehMix = smoothstep(Math.min(1, nearT * 1.25));
        // If paired with real pre-blurred asset, add gentler extra CSS bokeh; else full optical ramp
        blurPx = Math.pow(nearT, 1.45) * (item.imgBlur ? 6.5 : 11.5);
      }

      // Smooth fade-in from distant depth & smooth fade-out past viewport side edge
      const fadeIn = smoothstep(Math.min(1, u / 0.16));
      const fadeOut = u > 0.88 ? 1 - smoothstep((u - 0.88) / 0.12) : 1;
      const depthAlpha = Math.max(0, Math.min(0.46, fadeIn * fadeOut * safeFade * (0.20 + 0.25 * Math.min(1, u * 1.8))));

      const rotDeg = sp.spin * u + Math.sin(idleAng * 0.65) * 9 + sp.phase * 18;
      const tiltX = Math.sin(idleAng * 0.5 + u * 3.1) * 14;
      const tiltY = Math.cos(idleAng * 0.45 + u * 2.6) * 16;

      item.el.style.width = `${basePx.toFixed(1)}px`;
      item.el.style.height = `${basePx.toFixed(1)}px`;
      item.el.style.opacity = depthAlpha.toFixed(3);
      item.el.style.filter = 'none';
      item.el.style.transform = mobileSafe ? `${translateMotion(screenX.toFixed(1)+'px',screenY.toFixed(1)+'px')} translate(-50%, -50%) rotate(${rotDeg.toFixed(1)}deg) scale(${scale.toFixed(4)})` : `translate3d(${screenX.toFixed(1)}px, ${screenY.toFixed(1)}px, 0) translate3d(-50%, -50%, 0) rotate(${rotDeg.toFixed(1)}deg) rotateX(${tiltX.toFixed(1)}deg) rotateY(${tiltY.toFixed(1)}deg) scale(${scale.toFixed(4)})`;

      if (item.imgBlur && !phoneFloral) {
        item.imgBlur.style.opacity = bokehMix.toFixed(3);
        item.imgSharp.style.opacity = (1 - bokehMix * 0.85).toFixed(3);
      }
    }

    // 6) SCENE TEXT CROSS-CHOREOGRAPHY (Smooth blur + depth dissolve — feels stationary!)
    for (let i = 0; i < sceneEls.length; i++) {
      const el = sceneEls[i];
      const dist = i - smoothProgress; // 0 when active, +1 ahead, -1 behind
      const absDist = Math.abs(dist);

      if (absDist >= 0.98) {
        setPaintVisible(el,0);
        el.style.opacity = '0';
        el.classList.remove('is-active');
        continue;
      }

      const vis = Math.max(0, 1 - absDist * 1.28);
      const easedVis = smoothstep(vis) * (i === 0 ? introContentVis : 1);
      const introScale = 1;
      const isBrideCopy = scenes[i]?.id === 'bride' || scenes[i]?.id === 'groom';
      const scale = i<2||isBrideCopy||mobileSafe ? 1 : (1 - absDist * 0.055) * introScale;
      const blur = 0;
      const openingCopy=i<2;
      const shiftX=openingCopy?hubX*window.innerWidth/100:0;
      const shiftY=openingCopy?hubY*window.innerHeight/100:isBrideCopy?0:dist*16;

      setPaintVisible(el,easedVis);
      el.style.opacity = easedVis.toFixed(3);
      el.style.transform = `${translateMotion(shiftX.toFixed(1)+'px',shiftY.toFixed(1)+'px')} scale(${scale.toFixed(4)})`;
      el.style.filter = blur > 0.25 ? `blur(${blur.toFixed(2)}px)` : 'none';
      el.classList.toggle('is-active', absDist < 0.35 && (i !== 0 || introContentVis > 0.5));
    }

    requestAnimationFrame(renderFrame);
  }

  // =========================================================================
  // 9. AMBIENT SOFT GOLDEN SHIMMER SPARKLE CANVAS
  // =========================================================================
  function initSparkles() {
    const canvas = document.getElementById('t3-sparkle-canvas');
    if (!canvas) return;
    const sctx = canvas.getContext('2d');

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const motes = Array.from({ length: mobileSafe?18:32 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 1.2 + Math.random() * 2.2,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -0.1 - Math.random() * 0.22,
      phase: Math.random() * Math.PI * 2,
    }));

    let lastSparkleTick=0;
    function tick(t) {
      if(document.hidden || (mobileSafe && t-lastSparkleTick<60)){requestAnimationFrame(tick);return;}
      lastSparkleTick=t;
      sctx.clearRect(0, 0, canvas.width, canvas.height);
      const sec = t * 0.001;
      for (const m of motes) {
        m.x += m.vx + Math.sin(sec * 0.6 + m.phase) * 0.16;
        m.y += m.vy;
        if (m.y < -8) {
          m.y = canvas.height + 8;
          m.x = Math.random() * canvas.width;
        }
        if (m.x < -8) m.x = canvas.width + 8;
        if (m.x > canvas.width + 8) m.x = -8;
        const a = 0.2 + 0.38 * (0.5 + 0.5 * Math.sin(sec * 1.8 + m.phase));
        sctx.beginPath();
        sctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        sctx.fillStyle = `rgba(217, 172, 86, ${a.toFixed(3)})`;
        sctx.fill();
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // =========================================================================
  // 10. MARATHI TEMPLATE CUSTOMIZATION STUDIO (FULL EDITOR DRAWER)
  // =========================================================================
  const editorDrawer = document.getElementById('t3-editor-drawer');
  const editorBackdrop = document.getElementById('t3-editor-backdrop');
  const editorBody = document.getElementById('t3-editor-body');
  const btnEditorClose = document.getElementById('t3-editor-close');
  const btnEditorDone = document.getElementById('t3-btn-done');
  const btnReset = document.getElementById('t3-btn-reset');

  function openEditor() {
    isDrawerOpen = true;
    renderEditor();
    editorDrawer.classList.add('open');
    editorBackdrop.classList.add('open');
    editorDrawer.setAttribute('aria-hidden', 'false');
  }

  function closeEditor() {
    isDrawerOpen = false;
    editorDrawer.classList.remove('open');
    editorBackdrop.classList.remove('open');
    editorDrawer.setAttribute('aria-hidden', 'true');
  }

  btnEditorClose.addEventListener('click', closeEditor);
  btnEditorDone.addEventListener('click', closeEditor);
  editorBackdrop.addEventListener('click', closeEditor);

  btnReset.addEventListener('click', () => {
    data = getDefaultData();
    saveData(data);
    renderAllScenes();
    renderEditor();
  });

  function renderPresetChips(presetList, targetAttr) {
    return `<div class="ed-presets">${presetList
      .map(
        (txt, i) =>
          `<button type="button" class="ed-preset-chip" data-preset-target="${targetAttr}" data-preset-val="${escapeHtml(txt)}">पर्याय ${toMarathiDigits(i + 1)}</button>`
      )
      .join('')}</div>`;
  }

  function readFileAsDataUrl(file, cb) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => cb(reader.result);
    reader.readAsDataURL(file);
  }

  function renderEditor() {
    const eventsHtml = data.events
      .map((ev, idx) => {
        if (!TEMPLATE3_EVENT_KINDS.has(ev.kind)) return '';
        const autoDay = getMarathiDay(ev.date);
        const presetList =
          ev.kind === 'sakharpuda'
            ? PRESETS.sakharpudaTexts
            : ev.kind === 'halad'
            ? PRESETS.haladTexts
            : ev.kind === 'wedding'
            ? PRESETS.weddingTexts
            : ev.kind === 'reception'
            ? PRESETS.receptionTexts
            : PRESETS.sakharpudaTexts;

        return `
          <div class="ed-card collapsed" data-ed-card="ev-${idx}">
            <div class="ed-card-head">
              <span class="ed-card-title">🪷 ${escapeHtml(ev.heading || 'नवीन कार्यक्रम')}</span>
              <div class="ed-card-controls" onclick="event.stopPropagation()">
                ${idx > 0 && TEMPLATE3_EVENT_KINDS.has(data.events[idx-1].kind) ? `<button type="button" class="ed-mini-btn" data-move-ev="${idx}" data-dir="-1" title="वर न्या">↑</button>` : ''}
                ${idx < data.events.length - 1 && TEMPLATE3_EVENT_KINDS.has(data.events[idx+1].kind) ? `<button type="button" class="ed-mini-btn" data-move-ev="${idx}" data-dir="1" title="खाली न्या">↓</button>` : ''}
                ${
                  ev.optional
                    ? `<label class="ed-toggle"><input type="checkbox" data-toggle-ev="${idx}" ${ev.enabled ? 'checked' : ''} /> चालू</label>`
                    : `<span style="font-size:0.68rem;color:var(--gold);font-weight:700">मुख्य</span>`
                }
                ${ev.kind === 'custom' ? `<button type="button" class="ed-mini-btn danger" data-del-ev="${idx}" title="काढा">✕</button>` : ''}
              </div>
            </div>
            <div class="ed-card-body">
              <div class="ed-field">
                <label>कार्यक्रमाचे नाव</label>
                <input type="text" data-ev-idx="${idx}" data-ev-key="heading" value="${escapeHtml(ev.heading)}" />
              </div>
              <div class="ed-grid-2">
                <div class="ed-field">
                  <label>दिनांक</label>
                  <input type="date" data-ev-idx="${idx}" data-ev-key="date" value="${escapeHtml(ev.date)}" />
                </div>
                <div class="ed-field">
                  <label>वार (आपोआप)</label>
                  <input type="text" value="${escapeHtml(autoDay)}" readonly data-auto-day="${idx}" />
                </div>
              </div>
              <div class="ed-field">
                <label>${ev.kind === 'wedding' ? 'मुहूर्त / वेळ' : 'वेळ'}</label>
                <input type="text" data-ev-idx="${idx}" data-ev-key="time" value="${escapeHtml(ev.time)}" />
              </div>
              <div class="ed-field">
                <label>LIVE कार्यक्रमाचा कालावधी (मिनिटे)</label>
                <input type="number" min="1" max="1440" step="1" inputmode="numeric" data-ev-idx="${idx}" data-ev-key="durationMinutes" value="${eventDuration(ev)}" />
                <small style="font-size:.72rem;color:var(--plum-soft)">LIVE स्थितीसाठी अंदाजित कालावधी / Scheduled duration</small>
              </div>
              <div class="ed-field">
                <label>स्थळाचे नाव</label>
                <input type="text" data-ev-idx="${idx}" data-ev-key="venueName" value="${escapeHtml(ev.venueName)}" />
              </div>
              <div class="ed-field">
                <label>संपूर्ण पत्ता</label>
                <input type="text" data-ev-idx="${idx}" data-ev-key="venueAddress" value="${escapeHtml(ev.venueAddress)}" />
              </div>
              ${
                ev.kind === 'halad' || ev.kind === 'custom'
                  ? `<div class="ed-field"><label>पोशाख / Dress Code (ऐच्छिक)</label><input type="text" data-ev-idx="${idx}" data-ev-key="dressCode" value="${escapeHtml(ev.dressCode || '')}" placeholder="उदा. पिवळा पारंपरिक पोशाख" /></div>`
                  : ''
              }
              ${
                ev.kind === 'wedding'
                  ? `<div class="ed-field"><label>मंगलाष्टक शीर्षक</label><input type="text" data-ev-idx="${idx}" data-ev-key="mangalHeading" value="${escapeHtml(ev.mangalHeading || 'मंगलाष्टक')}" /></div><div class="ed-field"><label>मंगलाष्टक ओळ (ऐच्छिक)</label><input type="text" data-ev-idx="${idx}" data-ev-key="mangalashtak" value="${escapeHtml(ev.mangalashtak || '')}" /></div>`
                  : ''
              }
              <div class="ed-field">
                <label>Google Maps Link (ऐच्छिक)</label>
                <input type="url" data-ev-idx="${idx}" data-ev-key="mapsLink" value="${escapeHtml(ev.mapsLink || '')}" placeholder="https://maps.google.com/..." />
              </div>
              <div class="ed-field">
                <label>निमंत्रण संदेश</label>
                <textarea rows="3" data-ev-idx="${idx}" data-ev-key="text">${escapeHtml(ev.text)}</textarea>
                ${renderPresetChips(presetList, `ev:${idx}:text`)}
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    editorBody.innerHTML = `
      <!-- 1. Ganesh Invocation -->
      <div class="ed-card">
        <div class="ed-card-head">
          <span class="ed-card-title">१. श्री गणेश वंदना</span>
        </div>
        <div class="ed-card-body">
          <div class="ed-field">
            <label>गणेश प्रतिमा अपलोड (ऐच्छिक)</label>
            <input type="file" accept="image/*" data-upload="ganesh" />
          </div>
          <div class="ed-field">
            <label>मुख्य शीर्षक</label>
            <input type="text" data-bind="ganesh.caption" value="${escapeHtml(data.ganesh.caption)}" />
            ${renderPresetChips(PRESETS.ganeshCaptions, 'ganesh.caption')}
          </div>
          <div class="ed-field">
            <label>अक्षरशैली / Heading font</label>
            <select data-bind="ganesh.captionFont">
              ${[['devanagari','देवनागरी (Calligraphy)'],['script','Script'],['serif','Classic Serif'],['sans','Simple Sans']].map(([value,label])=>`<option value="${value}" ${(data.ganesh.captionFont||'devanagari')===value?'selected':''}>${label}</option>`).join('')}
            </select>
          </div>
        </div>
      </div>

      <!-- 2. Family Greetings -->
      <div class="ed-card collapsed">
        <div class="ed-card-head">
          <span class="ed-card-title">२. सस्नेह निमंत्रण</span>
        </div>
        <div class="ed-card-body">
          <div class="ed-field">
            <label>परिवाराची ओळ / Family line</label>
            <input type="text" data-bind="family.senderLine" value="${escapeHtml(data.family.senderLine ?? 'समस्त पटेल परिवाराकडून')}" />
          </div>
          <div class="ed-field">
            <label>शीर्षक</label>
            <input type="text" data-bind="family.heading" value="${escapeHtml(data.family.heading)}" />
          </div>
          <div class="ed-field">
            <label>अक्षरशैली / Heading font</label>
            <select data-bind="family.headingFont">
              ${[['devanagari','मूळ अक्षरशैली / Original Calligraphy'],['script','Script'],['serif','Classic Serif'],['sans','Simple Sans']].map(([value,label])=>`<option value="${value}" ${(data.family.headingFont||'devanagari')===value?'selected':''}>${label}</option>`).join('')}
            </select>
          </div>
        </div>
      </div>

      <!-- 3. Bride & Groom -->
      <div class="ed-card collapsed">
        <div class="ed-card-head">
          <span class="ed-card-title">३. वधू-वर परिचय (अदिती व आदित्य)</span>
        </div>
        <div class="ed-card-body">
          <div class="ed-grid-2">
            <div class="ed-field">
              <label>वधूचे नाव</label>
              <input type="text" data-bind="couple.brideName" value="${escapeHtml(data.couple.brideName)}" />
            </div>
            <div class="ed-field">
              <label>वराचे नाव</label>
              <input type="text" data-bind="couple.groomName" value="${escapeHtml(data.couple.groomName)}" />
            </div>
          </div>
          <div class="ed-grid-2">
            <div class="ed-field">
              <label>वधूचे संबोधन / Bride prefix</label>
              <input type="text" data-bind="couple.bridePrefix" value="${escapeHtml(data.couple.bridePrefix ?? 'चि. सौ. कां.')}" />
            </div>
            <div class="ed-field">
              <label>वधूची अक्षरशैली / Bride font</label>
              <select data-bind="couple.brideNameFont">
                ${[['devanagari','मराठी सुलेखन / Marathi Calligraphy'],['serif','Classic Serif'],['script','Script'],['sans','Simple Sans']].map(([value,label])=>`<option value="${value}" ${(data.couple.brideNameFont||'devanagari')===value?'selected':''}>${label}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="ed-grid-2">
            <div class="ed-field">
              <label>वराचे संबोधन / Groom prefix</label>
              <input type="text" data-bind="couple.groomPrefix" value="${escapeHtml(data.couple.groomPrefix ?? 'चि.')}" />
            </div>
            <div class="ed-field">
              <label>वराची अक्षरशैली / Groom font</label>
              <select data-bind="couple.groomNameFont">
                ${[['devanagari','मराठी सुलेखन / Marathi Calligraphy'],['serif','Classic Serif'],['script','Script'],['sans','Simple Sans']].map(([value,label])=>`<option value="${value}" ${(data.couple.groomNameFont||'devanagari')===value?'selected':''}>${label}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="ed-field">
            <label>वधूच्या आई-वडिलांची नावे (ऐच्छिक)</label>
            <input type="text" data-bind="couple.brideParents" value="${escapeHtml(data.couple.brideParents)}" />
          </div>
          <div class="ed-field">
            <label>वराच्या आई-वडिलांची नावे (ऐच्छिक)</label>
            <input type="text" data-bind="couple.groomParents" value="${escapeHtml(data.couple.groomParents)}" />
          </div>
          <div class="ed-grid-2">
            <div class="ed-field">
              <label>वधूचा फोटो बदला</label>
              <input type="file" accept="image/*" data-upload="bride" />
            </div>
            <div class="ed-field">
              <label>वराचा फोटो बदला</label>
              <input type="file" accept="image/*" data-upload="groom" />
            </div>
          </div>
          <div class="ed-field">
            <label>घोषणा मजकूर</label>
            <textarea rows="4" data-bind="couple.announcementText">${escapeHtml(data.couple.announcementText)}</textarea>
            ${renderPresetChips(PRESETS.coupleTexts, 'couple.announcementText')}
          </div>
        </div>
      </div>

      <!-- 4-7. Dynamic Ceremonies (Reorder / Toggle / Add Custom) -->
      ${eventsHtml}

      <!-- Finale deliberately has no editable text, border or RSVP card. -->
        `;

    // Accordion expand/collapse
    editorBody.querySelectorAll('.ed-card-head').forEach((head) => {
      head.addEventListener('click', () => {
        head.parentElement.classList.toggle('collapsed');
      });
    });

    // Simple nested data-bind inputs
    editorBody.querySelectorAll('[data-bind]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const [sec, key] = inp.dataset.bind.split('.');
        data[sec][key] = inp.value;
        saveData(data);
        renderAllScenes();
      });
    });

    // Event field inputs + auto Marathi Day (वार)
    editorBody.querySelectorAll('[data-ev-idx]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const idx = Number(inp.dataset.evIdx);
        const key = inp.dataset.evKey;
        data.events[idx][key] = inp.value;
        if(key==='durationMinutes'){saveData(data);refreshLiveButton();return;}
        if (key === 'date') {
          const dayField = editorBody.querySelector(`[data-auto-day="${idx}"]`);
          if (dayField) dayField.value = getMarathiDay(inp.value);
        }
        saveData(data);
        renderAllScenes();
      });
    });

    // Preset wording chips
    editorBody.querySelectorAll('.ed-preset-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const target = chip.dataset.presetTarget;
        const val = chip.dataset.presetVal;
        if (target.startsWith('ev:')) {
          const [, idxStr, key] = target.split(':');
          const idx = Number(idxStr);
          data.events[idx][key] = val;
          const inp = editorBody.querySelector(`[data-ev-idx="${idx}"][data-ev-key="${key}"]`);
          if (inp) inp.value = val;
        } else {
          const [sec, key] = target.split('.');
          data[sec][key] = val;
          const inp = editorBody.querySelector(`[data-bind="${target}"]`);
          if (inp) inp.value = val;
        }
        saveData(data);
        renderAllScenes();
      });
    });

    // Toggle optional events
    editorBody.querySelectorAll('[data-toggle-ev]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const idx = Number(cb.dataset.toggleEv);
        data.events[idx].enabled = cb.checked;
        saveData(data);
        renderAllScenes();
      });
    });

    // Move events up / down
    editorBody.querySelectorAll('[data-move-ev]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.moveEv);
        const dir = Number(btn.dataset.dir);
        const swap = idx + dir;
        if (swap < 0 || swap >= data.events.length) return;
        const tmp = data.events[idx];
        data.events[idx] = data.events[swap];
        data.events[swap] = tmp;
        saveData(data);
        renderAllScenes();
        renderEditor();
      });
    });

    // Delete custom event
    editorBody.querySelectorAll('[data-del-ev]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.delEv);
        data.events.splice(idx, 1);
        saveData(data);
        renderAllScenes();
        renderEditor();
      });
    });

    // Add custom event
    const addBtn = document.getElementById('ed-add-custom-ev');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        data.events.push({
          id: `custom-${Date.now()}`,
          kind: 'custom',
          optional: true,
          enabled: true,
          heading: 'संगीत व मेहंदी सोहळा',
          date: '2027-02-13',
          time: 'संध्याकाळी ६:३० वाजता',
          venueName: 'मंगल लॉन्स',
          venueAddress: 'पुणे',
          dressCode: '',
          mangalashtak: '',
          mapsLink: '',
          text: 'आनंदाचे क्षण एकत्र साजरे करूया!',
        });
        saveData(data);
        renderAllScenes();
        renderEditor();
      });
    }

    // RSVP Toggle
    const rsvpToggle = document.getElementById('ed-toggle-rsvp');
    if (rsvpToggle) {
      rsvpToggle.addEventListener('change', () => {
        data.rsvp.enabled = rsvpToggle.checked;
        saveData(data);
        renderAllScenes();
      });
    }

    // Image uploads (Ganesh / Bride / Groom)
    editorBody.querySelectorAll('[data-upload]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const kind = inp.dataset.upload;
        const file = inp.files && inp.files[0];
        readFileAsDataUrl(file, (url) => {
          if (kind === 'ganesh') data.ganesh.customImage = url;
          else if (kind === 'bride') data.couple.bridePhoto = url;
          else if (kind === 'groom') data.couple.groomPhoto = url;
          saveData(data);
          renderAllScenes();
        });
      });
    });
  }

  // =========================================================================
  // 11. RSVP MODAL
  // =========================================================================
  const rsvpModal = document.getElementById('t3-rsvp-modal');
  const rsvpClose = document.getElementById('t3-rsvp-close');
  const rsvpForm = document.getElementById('t3-rsvp-form');
  const rsvpThanks = document.getElementById('t3-rsvp-thanks');
  const rsvpModalTitle = document.getElementById('t3-rsvp-modal-title');
  const rsvpModalMsg = document.getElementById('t3-rsvp-modal-msg');
  const rsvpWaLink = document.getElementById('t3-rsvp-whatsapp-link');

  function updateWhatsappHref() {
    const guest = document.getElementById('rsvp-guest-name').value.trim() || 'पाहुणे';
    const cnt = document.getElementById('rsvp-guest-count').value;
    const note = document.getElementById('rsvp-guest-note').value.trim();
    const num = (data.rsvp.whatsapp || '').replace(/\D/g, '');
    if (!num) {
      rsvpWaLink.style.display = 'none';
      return;
    }
    rsvpWaLink.style.display = 'inline-flex';
    const msg = `नमस्कार! मी ${guest} (${cnt} व्यक्ती), ${data.couple.brideName} आणि ${data.couple.groomName} यांच्या शुभविवाह सोहळ्यास सस्नेह उपस्थित राहणार आहे.${note ? `\nशुभेच्छा: ${note}` : ''}`;
    rsvpWaLink.href = `https://wa.me/${num}?text=${encodeURIComponent(msg)}`;
  }

  function openRsvpModal() {
    isModalOpen = true;
    rsvpModalTitle.textContent = data.rsvp.heading || 'उपस्थिती कळवा';
    rsvpModalMsg.textContent = data.rsvp.message || '';
    rsvpForm.hidden = false;
    rsvpThanks.hidden = true;
    updateWhatsappHref();
    rsvpModal.classList.add('open');
    rsvpModal.setAttribute('aria-hidden', 'false');
  }

  function closeRsvpModal() {
    isModalOpen = false;
    rsvpModal.classList.remove('open');
    rsvpModal.setAttribute('aria-hidden', 'true');
  }

  rsvpClose.addEventListener('click', closeRsvpModal);
  rsvpModal.addEventListener('click', (e) => {
    if (e.target === rsvpModal) closeRsvpModal();
  });

  ['rsvp-guest-name', 'rsvp-guest-count', 'rsvp-guest-note'].forEach((id) => {
    document.getElementById(id).addEventListener('input', updateWhatsappHref);
  });

  rsvpForm.addEventListener('submit', (e) => {
    e.preventDefault();
    rsvpForm.hidden = true;
    rsvpThanks.hidden = false;
  });

  // =========================================================================
  // 12. ASSET PRELOADER & BOOT
  // =========================================================================
  // The first paint used to show unpositioned full-size flower sprites, then
  // start the reveal even if the central WebP had not downloaded. Hide
  // unready images (including newly inserted editor content), and never expose
  // the stage until its first layout has run.
  const imageFallbacks = new Map([
    ['mandala_lineart.webp','assets/sprites/mandala-lineart-fast.png?v=start55'],
    ['ganesh-lineart.webp','assets/frame1/ganesh-fast.png?v=start55']
  ]);
  const imageRetries = new WeakMap();
  function watchImage(im) {
    if (!(im instanceof HTMLImageElement)) return;
    if (im.complete && im.naturalWidth > 0) {
      im.dataset.imageState='ready';
    } else if (im.complete && im.getAttribute('src')) {
      onImageError(im);
    } else {
      im.dataset.imageState='pending';
    }
  }
  function onImageError(im) {
    if (!(im instanceof HTMLImageElement)) return;
    im.dataset.imageState='missing';
    let source=im.getAttribute('src')||'';
    if(source.startsWith('data:')&&im.dataset.openingOriginal){
      im.dataset.imageState='pending';im.src=im.dataset.openingOriginal;return;
    }
    if (!source.startsWith('assets/') || imageRetries.get(im)===source) return;
    const filename=source.split('?')[0].split('/').pop();
    if (source.includes('retry=1')) return;
    const fallback=imageFallbacks.get(filename);
    imageRetries.set(im,source);
    im.dataset.imageState='pending';
    im.src=fallback || source+(source.includes('?')?'&':'?')+'retry=1';
  }
  document.addEventListener('load',e=>{
    if(e.target instanceof HTMLImageElement) e.target.dataset.imageState=e.target.naturalWidth?'ready':'missing';
  },true);
  document.addEventListener('error',e=>onImageError(e.target),true);
  const imageObserver=new MutationObserver(entries=>{
    for(const e of entries){
      if(e.type==='attributes') watchImage(e.target);
      else for(const n of e.addedNodes){
        if(n.nodeType!==1)continue;
        if(n instanceof HTMLImageElement)watchImage(n);
        n.querySelectorAll?.('img').forEach(watchImage);
      }
    }
  });
  imageObserver.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['src']});

  async function preloadAllSprites() {
    for(const im of document.querySelectorAll('img[data-opening-src]:not([data-petal])')){
      let path=im.getAttribute('data-opening-src');
      if(im===ringLineart&&mobileSafe)path='assets/sprites/mandala-lineart-fast.png?v=start55';
      assignOpeningImage(im,path);im.removeAttribute('data-opening-src');
    }
    if(phoneFloral){
      // Use the actual sharp, clean-edged counterparts rather than enlarging
      // the defocused bitmaps. At their phone display sizes these originals
      // provide sufficient pixel density even for high-DPI screens.
      const sharpByName={
        'bloom_a_1.webp':'bloom_a_6.webp',
        'bloom_a_2.webp':'bloom_b_2.webp',
        'bloom_a_3.webp':'bloom_b_4.webp',
        'bloom_a_4.webp':'bloom_b_3.webp',
        'bloom_a_5.webp':'bloom_b_6.webp'
      };
      for(const im of document.querySelectorAll('img[src], img[data-src], svg image[href], svg image[data-href]')){
        const key=im instanceof HTMLImageElement?(im.hasAttribute('data-src')?'data-src':'src'):(im.hasAttribute('data-href')?'data-href':'href');
        const path=im.getAttribute(key)||'';
        if(!path.startsWith('assets/sprites/'))continue;
        const filename=path.split('?')[0].split('/').pop();
        if(sharpByName[filename])im.setAttribute(key,'assets/sprites/'+sharpByName[filename]+'?v=edge51');
      }
    }
    const images=Array.from(document.querySelectorAll('img'));
    images.forEach(watchImage);
    // Explicit PNG versions of the two opening images avoid WebKit's
    // intermittent WebP paint failures and reduce the decoded texture size.
    const ganesh=sceneEls[0]?.querySelector('.t3-ganesh-symbol img');
    const plating=sceneEls[0]?.querySelector('.t3-ganesh-plating');
    if(plating&&ganesh){
      plating.style.maskImage='url("'+ganesh.src+'")';
      plating.style.webkitMaskImage=plating.style.maskImage;
    }
    const group=[ringLineart,ganesh,...spriteNodes.map(o=>o.el)].filter(Boolean);
    const sharedDecode=new Map();
    const decoded=im=>new Promise(resolve=>{
      let done=false,timer;
      const finish=()=>{if(done)return;done=true;clearTimeout(timer);im.removeEventListener('load',loaded);im.removeEventListener('error',failed);resolve()};
      const loaded=()=>{
        if(!im.naturalWidth)return;
        const src=im.currentSrc||im.src;
        let d=sharedDecode.get(src);
        if(!d){d=Promise.resolve(im.decode?.()).catch(()=>{});sharedDecode.set(src,d);}
        d.finally(finish);
      };
      const failed=()=>{if(im.dataset.imageState==='missing')finish()};
      im.addEventListener('load',loaded);im.addEventListener('error',failed);
      timer=setTimeout(finish,3000);
      if(im.complete&&im.naturalWidth)loaded();
      else if(im.dataset.imageState==='missing')finish();
      // All packed images are local data URLs. The bound only protects a
      // browser that cannot decode a particular file, never holds up paint.
    });
    // A second, lower-priority pack is purely decorative: petals and
    // fly-bys join together with a soft group fade, never one-by-one.
    let coreDone=0,airDone=0;
    const coreGroup=Promise.all(group.map(im=>decoded(im).then(()=>{
      coreDone++;updateLoader(18+49*coreDone/Math.max(1,group.length)+27*airDone);
    })));
    const airGroup=Promise.resolve(window.t3AirReady).then(async()=>{
      for(const im of document.querySelectorAll('img[data-opening-src][data-petal]')){
        assignOpeningImage(im,im.getAttribute('data-opening-src'));im.removeAttribute('data-opening-src');
      }
      initDepthFlybyField();
      const atlas=initOpeningPetals();
      const air=[...petalNodes.map(o=>o.el),...flybyNodes.flatMap(o=>[o.imgSharp,o.imgBlur]),atlas].filter(Boolean);
      let airCount=0;
      await Promise.all(air.map(im=>decoded(im).then(()=>{
        airDone=++airCount/Math.max(1,air.length);
        updateLoader(18+49*coreDone/Math.max(1,group.length)+27*airDone);
      })));
      for(const im of air)if(!im.complete||!im.naturalWidth)im.dataset.openingLate='1';
      document.documentElement.classList.add('t3-air-ready');
      performance.mark?.('t3-air-group-ready');
    });
    await Promise.all([coreGroup,airGroup]);
    for(const im of group)if(!im.complete||!im.naturalWidth)im.dataset.openingLate='1';
    performance.mark?.('t3-opening-group-ready');
    // The loading screen remains intact until the synchronized group is ready.
    // Start the original radial entrance while the loading card crossfades.
    window.Template3Ink?.prepareOpening(ganeshInkState);
    openingContentMetrics.forEach(measureOpeningContent);
    updateLoader(100);
    requestAnimationFrame(now=>{
      // Prepare the underlying scene while its opening clock is paused.
      revealStarted=false;revealCleared=false;
      const startOpening=()=>{
        if(revealStarted)return;
        revealStarted=true;revealStartMs=performance.now();
        document.documentElement.classList.add('t3-intro-started');
        performance.mark?.('t3-intro-start');
        window.dispatchEvent(new Event('t3-stage-ready'));
      };
      // Transition end is the authoritative visible handoff; a small
      // fallback covers reduced motion and engines which suppress the event.
      preloader.addEventListener('transitionend',e=>{
        if(e.target===preloader&&e.propertyName==='opacity')startOpening();
      },{once:true});
      lastFrameTime=now-34;
      renderFrame(now);
      document.documentElement.classList.add('t3-first-opening');
      document.documentElement.classList.remove('t3-booting');
      preloader.classList.add('hidden');preloader.setAttribute('aria-hidden','true');
      performance.mark?.('t3-stage-ready');
      if(matchMedia('(prefers-reduced-motion: reduce)').matches)startOpening();
      else setTimeout(startOpening,210);
      // After first paint queue remaining scenes in the background.
      // No source path, ornament, or choreography is changed.
      setTimeout(async()=>{
        const jobs=[...document.querySelectorAll('img[data-src],svg image[data-href]')];
        const groups=Array.from({length:scenes.length},()=>[]);
        const idxFor=el=>{
          const scene=el.closest('.t3-scene');if(scene)return Number(scene.dataset.sceneIdx)||1;
          if(el.closest('#asset-mandala-paint')||el===ringOuter||el===ringInner)return 1;
          if(el===portraitBride)return 2;if(el===portraitGroom)return 3;
          if(el.closest('#t3-frame5-border'))return 4;
          if(el.closest('#t3-frame6-sweep')||el.closest('#frame-hub'))return Math.max(1,scenes.findIndex(sc=>sc.choreoKey==='sakharpuda'));
          if(el.closest('#asset-corner-frame'))return Math.max(1,scenes.findIndex(sc=>sc.choreoKey==='halad'));
          if(el.closest('#t3-frame8-border'))return Math.max(1,scenes.findIndex(sc=>sc.choreoKey==='wedding'));
          return 8;
        };
        for(const el of jobs){
          if(mobileSafe && el.closest('#t3-frame6-art'))continue;
          if(!mobileSafe && el===frame6PhoneArt)continue;
          groups[Math.min(scenes.length-1,idxFor(el))].push(el);
        }
        const cache=new Map();
        const load=async(el)=>{
          const html=el instanceof HTMLImageElement,key=html?'data-src':'data-href',src=el.getAttribute(key);
          if(!src)return;
          if(!cache.has(src)){const im=new Image();im.decoding='async';im.src=src;cache.set(src,decoded(im));}
          await cache.get(src);
          el.setAttribute(html?'src':'href',src);el.removeAttribute(key);
          if(html){watchImage(el);await decoded(el);}
        };
        for(let i=1;i<groups.length;i++){
          const queue=groups[i].slice();
          const worker=async()=>{while(queue.length)await load(queue.shift());};
          await Promise.all(Array.from({length:mobileSafe?4:6},worker));
          // The frame is available only after its grouped assets have decoded.
          readyThrough=i;petalBoundsKey='';
          performance.mark?.('t3-frame-'+(i+1)+'-ready');
        }
        laterAssetsReady=true;
        performance.mark?.('t3-later-assets-ready');
      },220);
      if(new URLSearchParams(location.search).get('edit')==='1')openEditor();
    });
  }

  // Boot Template 3
  Promise.all([Promise.resolve(window.t3StyleReady),Promise.resolve(window.t3AirReady)]).then(()=>{
    updateLoader(18);
    performance.mark?.('t3-boot-start');
    renderAllScenes();
    performance.mark?.('t3-scenes-created');
    initSparkles();
    preloadAllSprites();
  });

})();
