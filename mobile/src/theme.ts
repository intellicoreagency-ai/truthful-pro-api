import {Platform, StyleSheet} from 'react-native';

/**
 * Single source of design tokens — luxury black/gold (owner design standard, 24 Dec 2026).
 * Ground #0A0A0B, glass card #141311, warm hairline #3A3325, gold #C9A45C / light #E8CF94 /
 * deep #A8823F, ivory text #F5F1E8, muted #B8B0A0, on-gold #1A1508.
 * Contrast (WCAG): ivory on ground 17.6:1, muted on ground 9.2:1, light gold on ground 13.0:1,
 * gold on card 7.9:1, on-gold on the deepest master stop (#A8823F) 5.1:1.
 * Key names predate the palette (white/orange/ivory/espresso…) and are kept so every screen
 * picks up the new values without a rename sweep; the comments give the current meaning.
 */
export const colors={
  background:'#0A0A0B',   // ground black (never pure #000 for large areas)
  white:'#141311',        // surface / glass card (solid fallback for the 160deg card gradient)
  ink:'#F5F1E8',          // primary text (ivory)
  muted:'#B8B0A0',        // secondary text (warm muted, 9.2:1 on ground)
  line:'#3A3325',         // warm hairline separators (never grey-blue)
  orange:'#C9A45C',       // primary action / progress (gold). Name kept so existing styles keep working.
  gold:'#C9A45C',         // gold accents
  brown:'#0A0A0B',        // ground black (dark grounds, shadows)
  brand:'#E8CF94',        // selected / brand text: light gold (13.0:1 on ground)
  brandTint:'#2A2110',    // selected fill (status-badge fill from the standard)
  danger:'#FF9D8F',       // danger text/icon on dark grounds (9.3:1 on card); fills use #2A1410
  chrome:'rgba(10,10,11,0.82)', // translucent bar tint over the blur
};

/** 4 pt rhythm. */
export const space={xs:4,sm:8,md:12,lg:16,xl:20,xxl:24} as const;
/** Master button / control radius 14 and glass-card radius 16, per the design standard. */
export const radius={control:14,card:16,pill:999} as const;
/** HIG text styles (pt). Nothing a user must read goes below `caption`. */
export const type={largeTitle:34,title:28,title2:22,headline:17,body:17,callout:16,subhead:15,footnote:13,caption:12,tabLabel:11} as const;
/**
 * Gold master button (owner-confirmed option 5, 25 Dec 2026): silk-wave gold pill,
 * bright highlight sweeping to deep gold, radius pill, dark bold label (#1A1508, ≥ 5.1:1 on every stop). One master CTA per screen;
 * secondary actions are ghost/hairline. The extra stop keeps `locations` aligned for the
 * gold arrow knob, which shares them.
 */
export const master={colors:['#FFF6D8','#F9E29C','#EFC26A','#D9A441','#B97F26'] as const,locations:[0,0.28,0.55,0.82,1] as const,text:'#241806',glow:'#E8BD63',edge:'#FFF0BD',radius:999,
  gold:['#FFF6D8','#F9E29C','#EFC26A','#D9A441','#B97F26'] as const,knobText:'#241806'};
export const layout={
  tabBar:49,                                   // HIG tab bar content height (excl. home-indicator inset)
  minTouch:Platform.OS==='android'?48:44,      // 48 dp on Android, 44 pt on iOS
  hairline:StyleSheet.hairlineWidth,
  maxFontScale:1.35,
} as const;

/**
 * Premium layer — black glass and gold: black grounds, #141311 glass cards, gold actions and details.
 * Key names predate the palette (ivory/espresso/orange) and are kept so every screen picks up the new values.
 */
export const lux={
  ivory:'#0A0A0B',                                        // ground black page
  sand:'#1D1A13',                                         // raised warm surface (card gradient top)
  espresso:'#1A1508',                                     // on-gold glyphs and the deepest dark ground
  espressoSoft:'#241E12',                                 // concierge / raised dark panel
  goldText:['#E8CF94','#C9A45C','#E8CF94'] as const,      // display text on dark grounds (≥ 7.9:1)
  goldBright:['#E8CF94','#C9A45C','#A8823F'] as const,    // borders, icons on dark grounds
  goldBadge:['#E8CF94','#C9A45C','#A8823F'] as const,     // icon badge fill (on-gold icon on top)
  goldBorder:['rgba(232,207,148,0.55)','rgba(201,164,92,0.35)','rgba(58,51,37,0.9)'] as const,
  sheen:['rgba(29,26,19,0.94)','rgba(16,15,13,0.9)'] as const, // glass card surface (160deg card gradient)
  shadow:'#000000',
  /** Primary action fill (gold master gradient) with on-gold text/icons (≥ 5.1:1). */
  orange:['#F9E29C','#EFC26A','#C99235'] as const,
  /** Deeper gold fill for icon-only buttons (on-gold glyph on top). */
  orangeDeep:['#C9A45C','#A8823F','#8A6A2F'] as const,
  onAction:'#1A1508',
  onDark:'#F5F1E8',
  onDarkSoft:'rgba(245,241,232,0.78)',
} as const;

/** Glass over the Dubai night photo / dark grounds: dark fill, ivory text, gold hairline. */
export const glass={
  fill:'rgba(20,19,17,0.55)',     // card tint over the blur
  field:'rgba(10,10,11,0.45)',    // inputs inside the card (dark so ivory text stays readable)
  border:'rgba(201,164,92,0.4)',
  text:'#F5F1E8',
  textSoft:'rgba(245,241,232,0.88)',
  placeholder:'rgba(184,176,160,0.75)',
  error:'#FFB4A8',
  link:'#E8CF94',
  scrim:'#0A0A0B',
} as const;

/** Sign-in / registration card: dark frosted glass over the Dubai night photo, ivory text, gold edges. */
export const authGlass={
  text:'#F5F1E8',
  soft:'rgba(245,241,232,0.88)',
  placeholder:'rgba(184,176,160,0.75)',
  field:'rgba(10,10,11,0.42)',
  fieldFocus:'rgba(10,10,11,0.58)',
  border:'rgba(201,164,92,0.45)',
  link:'#E8CF94',
  error:'#FFB4A8',
  box:'rgba(232,207,148,0.85)',
} as const;

/** Colours INSIDE the dark glass card: ivory text on #141311 glass. */
export const onGlass={
  text:'#F5F1E8',
  soft:'#D8D0BE',
  placeholder:'rgba(184,176,160,0.65)',
  field:'rgba(29,26,19,0.85)',
  border:'rgba(58,51,37,0.95)',
  link:'#E8CF94',
  error:'#FF9D8F',
  box:'#B8B0A0',
} as const;
