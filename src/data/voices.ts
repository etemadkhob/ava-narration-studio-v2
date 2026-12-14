import type {
  PaceId,
  StudioMode,
  ThemeId,
  ToneId,
  VoiceCategory,
  VoiceProfile,
} from '../types/narration';

export interface ToneOption {
  id: ToneId;
  labelFa: string;
  labelEn: string;
  directive: string;
}

export const TONE_OPTIONS: ToneOption[] = [
  {
    id: 'natural',
    labelFa: 'طبیعی و گفتاری',
    labelEn: 'Natural Conversational',
    directive:
      'Speak naturally, warmly, and clearly as a refined native speaker having an engaging conversation with one attentive listener.',
  },
  {
    id: 'cinematic',
    labelFa: 'سینمایی و عمیق',
    labelEn: 'Cinematic Documentary',
    directive:
      'Deliver with deep chest resonance, controlled theatrical weight, unhurried gravitas, and warm close-microphone intimacy.',
  },
  {
    id: 'storyteller',
    labelFa: 'قصه‌گو و احساسی',
    labelEn: 'Warm Storyteller',
    directive:
      'Read with vivid emotional color, gentle expressive rises and falls, and intimate audiobook warmth.',
  },
  {
    id: 'news',
    labelFa: 'خبری و رسمی',
    labelEn: 'Broadcast News',
    directive:
      'Speak with crisp broadcast diction, balanced poise, clean punctuation pauses, and trustworthy studio authority.',
  },
  {
    id: 'educational',
    labelFa: 'آموزشی و تبیینی',
    labelEn: 'Clear Educational',
    directive:
      'Articulate every concept cleanly with reassuring patience, structured emphasis on key terms, and friendly clarity.',
  },
  {
    id: 'commercial',
    labelFa: 'تیزر و تبلیغاتی',
    labelEn: 'Commercial Energy',
    directive:
      'Project bright confident enthusiasm, crisp smiling consonants, and persuasive forward momentum.',
  },
  {
    id: 'calm',
    labelFa: 'آرامش‌بخش و مدیتیشن',
    labelEn: 'Calm & Soothing',
    directive:
      'Speak softly and unhurriedly with relaxed breath, velvety smoothness, and reassuring tranquility.',
  },
  {
    id: 'dramatic',
    labelFa: 'دراماتیک و پرکشش',
    labelEn: 'Dramatic Suspense',
    directive:
      'Build tension thoughtfully with deliberate micro-pauses, rich dynamic contrast, and magnetic focus.',
  },
];

export const PACE_DIRECTIVES: Record<
  PaceId,
  {
    labelFa: string;
    labelEn: string;
    wpm: number;
    directive: string;
  }
> = {
  slow: {
    labelFa: 'شمرده و آرام',
    labelEn: 'Measured & Slow',
    wpm: 118,
    directive:
      'Speak at a deliberate, unhurried pace with clear syllable separation and unhurried phrase endings.',
  },
  normal: {
    labelFa: 'استاندارد طبیعی',
    labelEn: 'Natural Standard',
    wpm: 142,
    directive:
      'Speak at a balanced natural conversational tempo with organic punctuation breathing.',
  },
  brisk: {
    labelFa: 'پرانرژی و سریع',
    labelEn: 'Brisk & Crisp',
    wpm: 165,
    directive:
      'Speak with energetic brisk flow and tight pauses while keeping every word crisp and intelligible.',
  },
};

export const VOICE_CATEGORY_LABELS: Record<
  VoiceCategory,
  { fa: string; en: string }
> = {
  dubbing: { fa: 'دوبله و سینمایی', en: 'Dubbing & Cinema' },
  documentary: { fa: 'مستند و روایت', en: 'Documentary' },
  news: { fa: 'خبری و رسمی', en: 'News & Broadcast' },
  storytelling: { fa: 'کتاب صوتی و شعر', en: 'Audiobook & Poetry' },
  educational: { fa: 'آموزشی و تبیینی', en: 'Educational' },
  commercial: { fa: 'تیزر و تبلیغات', en: 'Commercial' },
  custom: { fa: 'گویندگان سفارشی', en: 'Custom Voices' },
};

export interface StudioThemeSpec {
  id: ThemeId;
  nameFa: string;
  nameEn: string;
  isDark: boolean;
  canvasSwatch: string;
  accentSwatch: string;
}

export const STUDIO_THEMES: StudioThemeSpec[] = [
  {
    id: 'studio-golden-grid',
    nameFa: 'استودیو آوا (سبز و طلایی)',
    nameEn: 'Ava Studio Gold & Forest',
    isDark: false,
    canvasSwatch: '#FEF3EB',
    accentSwatch: '#DCA959',
  },
  {
    id: 'daylight',
    nameFa: 'روز روشن کلاسیک',
    nameEn: 'Warm Daylight',
    isDark: false,
    canvasSwatch: '#FBF7F3',
    accentSwatch: '#1E3823',
  },
  {
    id: 'midnight',
    nameFa: 'شب استودیویی',
    nameEn: 'Midnight Forest',
    isDark: true,
    canvasSwatch: '#0F1712',
    accentSwatch: '#DCA959',
  },
  {
    id: 'editorial',
    nameFa: 'کاغذ تحریریه',
    nameEn: 'Editorial Cream',
    isDark: false,
    canvasSwatch: '#F8F5EF',
    accentSwatch: '#B45309',
  },
  {
    id: 'graphite',
    nameFa: 'گرافیت تاریک',
    nameEn: 'Dark Graphite',
    isDark: true,
    canvasSwatch: '#14161A',
    accentSwatch: '#F59E0B',
  },
  {
    id: 'nordic',
    nameFa: 'نوردیک آرام',
    nameEn: 'Nordic Slate',
    isDark: false,
    canvasSwatch: '#EEF4F5',
    accentSwatch: '#0F766E',
  },
];

export const VOICE_PROFILES: VoiceProfile[] = [
  {
    id: 'fa-dub-radmehr',
    geminiVoiceName: 'Charon',
    gender: 'male',
    language: 'fa',
    category: 'dubbing',
    nameFa: 'رادمهر (صدای گرم و بم سینمایی)',
    nameEn: 'Radmehr (Warm Deep Iranian Baritone)',
    roleFa: 'گوینده ارشد مستند، دوبله فاخر و کتاب صوتی',
    roleEn: 'Lead Iranian Documentary & Cinema Narrator',
    descriptionFa:
      'بم مخملی، نزدیک به میکروفون با طنین گرم سینه، لحن مطمئن و تلفظ اصیل تهرانی؛ ویژه نریشن‌های مستند و اشعار کلاسیک.',
    descriptionEn:
      'Velvety close-mic Iranian baritone with rich chest warmth, unhurried authority, and refined Tehran diction.',
    sampleTextFa:
      'در سکوتِ شب‌های پاییزی، هر واژه همچون شمعی روشن، راهِ خیال را به سوی داستان‌های ناگفته باز می‌کند.',
    sampleTextEn:
      'In the quiet glow of midnight studios, every measured sentence carries weight, warmth, and timeless human presence.',
    voiceStyleDirective:
      'Speak in native Standard Persian with a deep, warm, velvety close-microphone baritone chest resonance (inspired by seasoned Iranian cinema/documentary dubbing masters). Avoid thin, rushed, metallic, or robotic delivery. Keep vowel rounding gentle and warm, add natural silky breath at comma boundaries, and project intimate calm gravitas.',
    defaultTone: 'cinematic',
    pitchSemitones: -1.5,
    warmthPreset: 'warm-baritone',
  },
  {
    id: 'fa-pro-ava',
    geminiVoiceName: 'Aoede',
    gender: 'female',
    language: 'fa',
    category: 'storytelling',
    nameFa: 'آوا (صدای گرم و مخملی)',
    nameEn: 'Ava (Velvet Female Narrator)',
    roleFa: 'گوینده اصلی استودیو، پادکست و شعر',
    roleEn: 'Lead Studio & Literary Narrator',
    descriptionFa:
      'صدای زنانه گرم، لطیف و بسیار طبیعی با بیان صمیمی و دقیق برای کتاب صوتی، شعر و نریشن دوزبانه.',
    descriptionEn:
      'Warm, expressive female voice with refined Persian pronunciation and intimate storytelling presence.',
    sampleTextFa:
      'سلام، به استودیو آوا خوش آمدید. اینجا کلمات شما با لحنی زنده، گرم و طبیعی جان می‌گیرند.',
    sampleTextEn:
      'Welcome to Ava Narration Studio, where your scripts become warm, lifelike bilingual stories.',
    voiceStyleDirective:
      'Speak in graceful, warm, natural Standard Persian with velvety studio closeness, gentle emotional nuance, and crystal-clear articulation.',
    defaultTone: 'storyteller',
    warmthPreset: 'velvet-alto',
  },
  {
    id: 'fa-news-kian',
    geminiVoiceName: 'Orus',
    gender: 'male',
    language: 'fa',
    category: 'news',
    nameFa: 'کیان (خبری و تحلیلی)',
    nameEn: 'Kian (Broadcast & Investigative)',
    roleFa: 'گوینده خبر، گزارش تحقیقی و پادکست تحلیلی',
    roleEn: 'Broadcast Anchor & Investigative Desk',
    descriptionFa:
      'صدای مردانه قاطع، شفاف و متوازن برای اخبار، بولتن‌های رسمی، گزارش‌های تحلیلی و پرونده‌های مستند.',
    descriptionEn:
      'Crisp, poised male voice built for news bulletins, documentary investigations, and executive briefings.',
    sampleTextFa:
      'بنا بر تازه‌ترین گزارش‌های منتشرشده، فناوری‌های نوین صوتی تحول چشمگیری در تولید محتوای چندرسانه‌ای ایجاد کرده‌اند.',
    sampleTextEn:
      'Breaking analysis tonight examines how precision engineering reshaped modern global communications.',
    voiceStyleDirective:
      'Speak as an experienced broadcast anchor and investigative journalist with crisp consonants, steady authoritative cadence, and clear structural pauses.',
    defaultTone: 'news',
    warmthPreset: 'crisp-broadcast',
  },
  {
    id: 'fa-edu-niloofar',
    geminiVoiceName: 'Kore',
    gender: 'female',
    language: 'fa',
    category: 'educational',
    nameFa: 'نیلوفر (آموزشی و شفاف)',
    nameEn: 'Niloofar (Clear Educational)',
    roleFa: 'گوینده دوره‌های آموزشی، مستند علمی و معرفی محصول',
    roleEn: 'E-Learning & Science Narrator',
    descriptionFa:
      'بیان روشن، دلنشین و منظم برای آموزش‌های تخصصی، مستندهای علمی و راهنماهای صوتی.',
    descriptionEn:
      'Encouraging, articulate female voice ideal for courses, science explainers, and tutorials.',
    sampleTextFa:
      'در این بخش یاد می‌گیریم چگونه با تنظیم ریتم و لحن گفتار، انتقال مفاهیم علمی را ساده و جذاب کنیم.',
    sampleTextEn:
      'In this lesson, we explore how pacing and intonation transform complex ideas into memorable insights.',
    voiceStyleDirective:
      'Speak with warm instructional clarity, clean syllable emphasis, and welcoming approachable energy.',
    defaultTone: 'educational',
    warmthPreset: 'neutral',
  },
  {
    id: 'fa-doc-shahab',
    geminiVoiceName: 'Fenrir',
    gender: 'male',
    language: 'fa',
    category: 'documentary',
    nameFa: 'شهاب (حماسی و تاریخی)',
    nameEn: 'Shahab (Epic & Historical)',
    roleFa: 'راوی تاریخ باستان، شاهنامه و مستندهای حماسی',
    roleEn: 'Historical & Epic Narrator',
    descriptionFa:
      'طنین قدرتمند، باصلابت و پرشکوه برای تاریخ باستان، اشعار حماسی و مستندهای رازآلود.',
    descriptionEn:
      'Deep commanding voice crafted for ancient history, epic verse, and dramatic cinema.',
    sampleTextFa:
      'قرن‌ها پیش در دل کویرهای ایران، کاروان‌ها حامل داستان‌هایی بودند که هنوز در سنگ‌نگاره‌ها نفس می‌کشند.',
    sampleTextEn:
      'Centuries ago across ancient caravan routes, empires carved memories that still echo through history.',
    voiceStyleDirective:
      'Deliver with deep resonant gravitas, unhurried historical majesty, and dramatic emphasis on pivotal moments.',
    defaultTone: 'dramatic',
    pitchSemitones: -1.0,
    warmthPreset: 'warm-baritone',
  },
  {
    id: 'fa-com-parisa',
    geminiVoiceName: 'Zephyr',
    gender: 'female',
    language: 'fa',
    category: 'commercial',
    nameFa: 'پریسا (تیزر و پرانرژی)',
    nameEn: 'Parisa (Upbeat Commercial)',
    roleFa: 'گوینده تیزر، معرفی برند و محتوای شبکه‌های اجتماعی',
    roleEn: 'Brand Promo & Social Voice',
    descriptionFa:
      'صدای روشن، پرانرژی و جذاب با ریتم چابک و لبخند شنیدنی در بیان برای تبلیغات و تیزر.',
    descriptionEn:
      'Bright, smiling, energetic voice for brand promos, product launches, and engaging reels.',
    sampleTextFa:
      'با استودیو آوا، تنها در چند ثانیه متن خود را به صدایی حرفه‌ای و آماده انتشار تبدیل کنید!',
    sampleTextEn:
      'Bring every campaign to life in seconds with natural bilingual studio narration!',
    voiceStyleDirective:
      'Project upbeat smiling confidence, lively melodic lift, and crisp persuasive articulation.',
    defaultTone: 'commercial',
    warmthPreset: 'neutral',
  },
  {
    id: 'bi-host-dara',
    geminiVoiceName: 'Puck',
    gender: 'male',
    language: 'bilingual',
    category: 'dubbing',
    nameFa: 'دارا (دوزبانه فارسی–انگلیسی)',
    nameEn: 'Dara (Bilingual Host)',
    roleFa: 'گوینده تخصصی متون ترکیبی فارسی و انگلیسی',
    roleEn: 'Bilingual Tech & Podcast Host',
    descriptionFa:
      'انتقال روان و بی‌نقص بین واژگان فارسی و اصطلاحات تخصصی انگلیسی بدون تغییر ناگهانی لحن.',
    descriptionEn:
      'Seamless code-switching between fluent Persian and natural American/International English.',
    sampleTextFa:
      'در سیستم‌های Voice Synthesis امروزی، کیفیت طبیعی گفتار با مدل‌های Neural چندزبانه سنجیده می‌شود.',
    sampleTextEn:
      'Modern Bilingual AI Audio bridges Persian literature and global engineering effortlessly.',
    voiceStyleDirective:
      'Switch smoothly between warm fluent Standard Persian and natural idiomatic English without robotic pauses or accent whiplash.',
    defaultTone: 'natural',
    warmthPreset: 'warm-baritone',
  },
  {
    id: 'en-doc-marcus',
    geminiVoiceName: 'Charon',
    gender: 'male',
    language: 'en',
    category: 'documentary',
    nameFa: 'مارکوس (مستند انگلیسی گرم)',
    nameEn: 'Marcus (Warm Documentary Baritone)',
    roleFa: 'راوی انگلیسی مستند و کتاب صوتی',
    roleEn: 'English Documentary & Audiobook',
    descriptionFa:
      'باریتون گرم و سینمایی انگلیسی با ریتم مطمئن و صدای نزدیک به میکروفون.',
    descriptionEn:
      'Deep, measured documentary baritone with intimate close-mic clarity for investigative films and audiobooks.',
    sampleTextFa:
      'Every forgotten archive holds a clue waiting for someone patient enough to connect the evidence.',
    sampleTextEn:
      'Every forgotten archive holds a clue waiting for someone patient enough to connect the evidence.',
    voiceStyleDirective:
      'Speak in warm, grounded, close-mic documentary English with rich low-mid poise and thoughtful pacing.',
    defaultTone: 'cinematic',
    pitchSemitones: -1.0,
    warmthPreset: 'warm-baritone',
  },
  {
    id: 'en-nar-claire',
    geminiVoiceName: 'Aoede',
    gender: 'female',
    language: 'en',
    category: 'storytelling',
    nameFa: 'کلر (راوی انگلیسی لطیف)',
    nameEn: 'Claire (Warm Literary Voice)',
    roleFa: 'گوینده انگلیسی ادبیات، داستان و روایت احساسی',
    roleEn: 'English Fiction & Poetry Narrator',
    descriptionFa:
      'صدای زنانه لطیف، شفاف و احساسی انگلیسی مناسب داستان، شعر و پادکست فرهنگی.',
    descriptionEn:
      'Warm, lyrical English narrator with subtle emotional coloring for fiction, sonnets, and cultural podcasts.',
    sampleTextFa:
      'Light spilled across the wooden desk as the rain tapped softly against the library window.',
    sampleTextEn:
      'Light spilled across the wooden desk as the rain tapped softly against the library window.',
    voiceStyleDirective:
      'Deliver with gentle lyrical elegance, natural breathing pauses, and intimate literary warmth.',
    defaultTone: 'storyteller',
    warmthPreset: 'velvet-alto',
  },
  {
    id: 'en-news-elena',
    geminiVoiceName: 'Kore',
    gender: 'female',
    language: 'en',
    category: 'news',
    nameFa: 'النا (خبر و بیزنس انگلیسی)',
    nameEn: 'Elena (Executive & News Anchor)',
    roleFa: 'گوینده انگلیسی خبر، گزارش اقتصادی و کنفرانس',
    roleEn: 'English News & Corporate Anchor',
    descriptionFa:
      'بیان دقیق، شفاف و رسمی انگلیسی برای اخبار، ارائه‌های تجاری و پادکست‌های فناوری.',
    descriptionEn:
      'Articulate, authoritative English delivery for news briefings, keynotes, and product walkthroughs.',
    sampleTextFa:
      'Good evening. Tonight we examine the shifting global landscape of clean energy and autonomous infrastructure.',
    sampleTextEn:
      'Good evening. Tonight we examine the shifting global landscape of clean energy and autonomous infrastructure.',
    voiceStyleDirective:
      'Deliver with poised, crystal-clear broadcast precision and steady journalistic cadence.',
    defaultTone: 'news',
    warmthPreset: 'crisp-broadcast',
  },
];

export const SAMPLE_SCRIPTS: Record<'fa' | 'en' | 'bilingual', string> = {
  fa: 'در عمق تاریخ و فرهنگ این سرزمین، هر صدا روایتگرِ احساسی پنهان است. در استودیو آوا، متن‌های فارسی و انگلیسی با لحنی گرم، طبیعی و نزدیک به گوشِ مخاطب جان می‌گیرند تا پیام شما ماندگارترین اثر خود را بگذارد.',
  en: 'Beneath the surface of every great story lies a human voice that makes the listener lean in. Welcome to Ava Narration Studio, where thoughtful scripts meet warm, lifelike bilingual performance.',
  bilingual:
    'امروز با کمک هوش مصنوعیِ Audio Synthesis، می‌توانیم نریشن‌های فارسی و انگلیسی را با لحنی کاملاً Natural و گرم تولید کنیم تا روایتِ مستند یا پادکست شما کیفیتی استودیویی داشته باشد.',
};

export const SAMPLE_DIALOGUE: Array<{ speaker: 'A' | 'B' | 'C'; text: string }> = [
  {
    speaker: 'A',
    text: 'به برنامه امشب خوش آمدید. موضوع امشب ما نقش صدا و ریتم در جذابیت مستندهای مدرن است.',
  },
  {
    speaker: 'B',
    text: 'بله، وقتی مکث‌ها و گرمای صدای راوی با تصویر همگام باشد، مخاطب بدون خستگی تا پایان داستان همراه می‌ماند.',
  },
  {
    speaker: 'C',
    text: 'و فراموش نکنیم که درست‌نویسی و تلفظ دقیق واژه‌های تخصصی اعتبار کل برنامه را دوچندان می‌کند.',
  },
];

export const SAMPLE_DIALOGUE_EN: Array<{ speaker: 'A' | 'B' | 'C'; text: string }> = [
  {
    speaker: 'A',
    text: 'Welcome back to Studio Notebook. Tonight we are unpacking how pacing transforms a documentary script.',
  },
  {
    speaker: 'B',
    text: 'Exactly—when intentional pauses align with the visual reveal, even complex facts feel effortless to follow.',
  },
  {
    speaker: 'C',
    text: 'And clean pronunciation across technical terms gives listeners instant trust in the story.',
  },
];

export const DEFAULT_MODE: StudioMode = 'single';
