import type { VoiceCoachGenre, VoiceCoachGenrePreset } from '../types/narration';

export const VOICE_COACH_GENRE_PRESETS: Record<VoiceCoachGenre, VoiceCoachGenrePreset> = {
  news: {
    id: 'news',
    labelFa: 'خبری و بولتن',
    labelEn: 'News Broadcast',
    subtitleFa: 'ریتم منظم، تلفظ قاطع و مکث‌های کوتاه و دقیق بین تیترها',
    subtitleEn: 'Crisp cadence, authoritative clarity, tight headline pauses',
    targetWpmMin: 138,
    targetWpmMax: 162,
    recommendedToneFa: 'قاطع، شفاف و متوازن',
    recommendedToneEn: 'Crisp, authoritative & balanced',
    pauseRhythmFa: 'مکث کوتاه ۰.۳ تا ۰.۵ ثانیه بین بندها، بدون کشش احساسی اضافی',
    pauseRhythmEn: 'Short 0.3–0.5s pauses between clauses; clean phrase endings',
    recommendedStudioToneId: 'news',
    recommendedPaceId: 'brisk',
  },
  documentary: {
    id: 'documentary',
    labelFa: 'مستند و روایی',
    labelEn: 'Documentary',
    subtitleFa: 'تنفس عمیق و کنترل‌شده، مکث‌های تأمل‌برانگیز و اقتدار آرام',
    subtitleEn: 'Deep controlled breath support, contemplative pauses, grounded warmth',
    targetWpmMin: 108,
    targetWpmMax: 132,
    recommendedToneFa: 'متین، عمیق و تأمل‌برانگیز',
    recommendedToneEn: 'Measured, resonant & contemplative',
    pauseRhythmFa: 'مکث‌های ۰.۶ تا ۱.۱ ثانیه‌ای پیش از نکات کلیدی و اعداد مهم',
    pauseRhythmEn: '0.6–1.1s reflective pauses before pivotal facts and turns',
    recommendedStudioToneId: 'cinematic',
    recommendedPaceId: 'slow',
  },
  commercial: {
    id: 'commercial',
    labelFa: 'تیزر تبلیغاتی',
    labelEn: 'Commercial & Promo',
    subtitleFa: 'انرژی بالا، تأکید کوبنده روی کلیدواژه‌ها و لبخند در صدا',
    subtitleEn: 'Bright projection, punchy keyword hooks, upward conversational lift',
    targetWpmMin: 135,
    targetWpmMax: 158,
    recommendedToneFa: 'پرانرژی، جذاب و متقاعدکننده',
    recommendedToneEn: 'Upbeat, persuasive & high-presence',
    pauseRhythmFa: 'درنگ‌های سریع پیش از معرفی برند یا فراخوان اقدام (CTA)',
    pauseRhythmEn: 'Snappy micro-beats right before the hook or call-to-action',
    recommendedStudioToneId: 'commercial',
    recommendedPaceId: 'brisk',
  },
  audiobook: {
    id: 'audiobook',
    labelFa: 'کتاب صوتی و داستانی',
    labelEn: 'Audiobook & Story',
    subtitleFa: 'صمیمیت مخاطب‌محور، پویایی لحن و کنترل نفس در جملات طولانی',
    subtitleEn: 'Intimate one-on-one storytelling, rich vocal color, sustained breath',
    targetWpmMin: 112,
    targetWpmMax: 138,
    recommendedToneFa: 'گرم، صمیمی و تصویرساز',
    recommendedToneEn: 'Warm, intimate & vivid',
    pauseRhythmFa: 'توقف‌های حسی متناسب با تصویرسازی، تغییر فضا و دیالوگ‌ها',
    pauseRhythmEn: 'Emotional breathing room around imagery shifts and dialogue',
    recommendedStudioToneId: 'storyteller',
    recommendedPaceId: 'normal',
  },
};

export interface WarmupTongueTwister {
  id: string;
  lang: 'fa' | 'en';
  focusFa: string;
  focusEn: string;
  text: string;
}

export const WARMUP_TONGUE_TWISTERS: WarmupTongueTwister[] = [
  {
    id: 'fa-gh-kh',
    lang: 'fa',
    focusFa: 'شفافیت مخارج حلقی (ق، غ، خ) و استقامت نفس',
    focusEn: 'Uvular articulation clarity & steady breath',
    text: 'قُسطَنطَنیه، قَلعهٔ قاف و قُدرتِ بیانِ قاطع در قرائتِ دقیقِ قَواعدِ گفتار.',
  },
  {
    id: 'fa-s-sh',
    lang: 'fa',
    focusFa: 'کنترل سوت و هیس حروف (س، ش، ص) بدون تیزی',
    focusEn: 'Sibilance control on crisp consonants',
    text: 'شِش سیخ جِگَرِ سیخی شِش هزار تومَن، سَرِ صُبحِ سَردِ شَهریور.',
  },
  {
    id: 'fa-t-d-p',
    lang: 'fa',
    focusFa: 'چابکی نوک زبان و لب‌ها (ت، د، پ، ب)',
    focusEn: 'Tip-of-tongue & bilabial agility',
    text: 'تاجِرِ تَندخو تَخته‌تَراشِ تِهرانی را تَشویق به تَغییرِ تَرتیبِ تَلفُظ کرد.',
  },
  {
    id: 'en-diction-1',
    lang: 'en',
    focusFa: 'تمایز واضح لَبه زبان و لب در انگلیسی',
    focusEn: 'Crisp dental & alveolar release',
    text: 'The tip of the tongue, the teeth, and the lips articulate crisp, clear consonants.',
  },
  {
    id: 'en-diction-2',
    lang: 'en',
    focusFa: 'چابکی تغییر مصوت‌ها و همخوان‌های مرکب',
    focusEn: 'Vowel transition & cluster agility',
    text: 'Unique New York, red leather yellow leather, breathing deeply before every phrase.',
  },
];

export const COACH_SAMPLE_SCRIPTS: Record<VoiceCoachGenre, { fa: string; en: string }> = {
  documentary: {
    fa: 'در عمق اقیانوس آرام، جایی که نور خورشید دیگر توان عبور ندارد، پژوهشگران با ساختارهایی روبه‌رو شدند که تاریخ زمین‌شناسی را دگرگون می‌کند. این کشف به ما یادآوری می‌کند که ناشناخته‌ترین بخش سیاره‌مان، درست زیر پای خود ما پنهان شده است.',
    en: 'Beneath the quiet floor of the Pacific, miles past the reach of sunlight, researchers uncovered mineral chimneys reshaping what we know about early Earth. Every measurement reminds us that the wildest frontiers remain hidden beneath our own oceans.',
  },
  news: {
    fa: 'بنا بر گزارش رسمی منتشرشده در صبح امروز، شاخص انرژی‌های پاک در سه فصل گذشته رشدی بیست‌ودو درصدی را تجربه کرده است. کارشناسان اقتصادی بر این باورند که سرمایه‌گذاری در شبکه‌های هوشمند، هزینه انتقال برق را به‌طور محسوسی کاهش خواهد داد.',
    en: 'According to official figures released this morning, clean-grid capacity grew by twenty-two percent over the past three quarters. Analysts say modernized storage networks are steadily cutting transmission losses across regional power corridors.',
  },
  commercial: {
    fa: 'تا حالا فکر کرده‌اید چرا بعضی صداها در همان ثانیه اول توجه‌تان را می‌ربایند؟ استودیو آوا، فناوری هوش مصنوعی را با ظرافت صدابرداری استودیویی ترکیب کرده است تا ایده شما با شفافیت و قدرتی ماندگار شنیده شود.',
    en: 'Ever wonder why certain voices capture your full attention in the very first second? Ava Studio blends broadcast-grade acoustic precision with warm human presence so your story lands with unforgettable clarity.',
  },
  audiobook: {
    fa: 'هوای ایستگاه بوی بارانِ پاییزی و قهوه دم‌کشیده می‌داد. پیرمرد ساعت جیبی‌اش را باز کرد، لبخند آرامی زد و گفت: گاهی تمام مسیرهایی که گمشان کرده‌ایم، در یک جمله ساده منتظر ما نشسته‌اند.',
    en: 'The platform carried the scent of autumn rain and fresh espresso. The old watchmaker clicked open his brass pocket watch, smiled softly, and whispered: sometimes the roads we thought we lost are only waiting for us to slow down.',
  },
};
