import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  Drum,
  Feather,
  Languages,
  LoaderCircle,
  MessageSquareQuote,
  Mic,
  Music2,
  Play,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Square,
  TrendingUp,
  Users,
  WandSparkles,
  X,
} from 'lucide-react';
import { PRESET_BGM_TRACKS } from '../data/bgmTracks';
import { postApiJson } from '../utils/api';
import {
  resolveSignatureFromMeter,
  startLiteraryBeatPulse,
  type LiteraryBeatHandle,
} from '../utils/literaryRhythm';
import { getPresetBgmWavUrl } from '../utils/musicMixer';
import type { CopyStrings } from '../data/i18n';
import type {
  DialogueSpeakerId,
  LiteraryCategory,
  LiteraryGenerationResult,
  LiteraryHarakatStyle,
  LiteraryLengthPreset,
  LiteraryTrendingTopic,
  ToneId,
  UiLanguage,
} from '../types/narration';

interface LiteraryStudioPanelProps {
  copy: CopyStrings;
  uiLang: UiLanguage;
  onUseInNarration: (payload: {
    text: string;
    voiceId: string;
    toneId: ToneId;
    lang: UiLanguage;
    bgmTrackId?: string;
  }) => void;
  onUseInDialogue: (payload: {
    turns: Array<{ speaker: DialogueSpeakerId; text: string }>;
    speakerAName?: string;
    speakerBName?: string;
    speakerCName?: string;
    lang: UiLanguage;
  }) => void;
}

interface FormOption {
  id: string;
  labelFa: string;
  labelEn: string;
  hintFa: string;
  hintEn: string;
  preferredLang?: UiLanguage | 'both';
  rhymePattern: string;
  idealLengthFa: string;
  idealLengthEn: string;
  defaultMeterId?: string;
  defaultBpm?: number;
  anatomyStepsFa: string[];
  anatomyStepsEn: string[];
}

interface MeterOption {
  id: string;
  lang: UiLanguage;
  nameFa: string;
  nameEn: string;
  pattern: string;
  feelFa: string;
  feelEn: string;
}

const FORMS_BY_CATEGORY: Record<LiteraryCategory, FormOption[]> = {
  poetry: [
    {
      id: 'ghazal',
      labelFa: 'غزل کلاسیک فارسی',
      labelEn: 'Classical Persian Ghazal',
      hintFa: 'عاشقانه و عارفانه با ردیف و قافیه',
      hintEn: 'Lyrical couplets with radif & qafiyah',
      preferredLang: 'fa',
      rhymePattern: 'AA · BA · CA · DA (ردیف و قافیه)',
      idealLengthFa: '۵ تا ۹ بیت پیوسته',
      idealLengthEn: '5–9 linked couplets',
      defaultMeterId: 'mujtathth_musamman_makhbun',
      defaultBpm: 76,
      anatomyStepsFa: ['مطلع هم‌قافیه', 'بیت‌های تصویر و ایهام', 'شاه‌بیت اوج حسی', 'تخلص و مقطع'],
      anatomyStepsEn: ['Rhyming Matla', 'Unified Radif Images', 'Climax Shah-Beyt', 'Signed Maqta'],
    },
    {
      id: 'masnavi',
      labelFa: 'مثنوی داستانی و حکمی',
      labelEn: 'Masnavi Narrative Verse',
      hintFa: 'قافیه جفت مستقل در هر بیت مناسب حکایت',
      hintEn: 'Rhyming couplets for wise storytelling',
      preferredLang: 'fa',
      rhymePattern: 'AA · BB · CC · DD',
      idealLengthFa: '۷ تا ۱۶ بیت روایی',
      idealLengthEn: '7–16 narrative couplets',
      defaultMeterId: 'ramal_musaddas_mahzuf',
      defaultBpm: 82,
      anatomyStepsFa: ['ورود به حکایت', 'بسط ماجرا در قافیه جفت', 'گره یا پرسش اخلاقی', 'حکمت و فرود پایانی'],
      anatomyStepsEn: ['Story Hook', 'Pair-Rhymed Escalation', 'Wisdom Turn', 'Resonant Lesson'],
    },
    {
      id: 'rubai',
      labelFa: 'رُباعی فلسفی (خیامی)',
      labelEn: 'Classical Rubaiyat',
      hintFa: 'چهارمصراعی‌های موجز و کوبنده در وزن اصیل رباعی',
      hintEn: 'Epigrammatic 4-line philosophical quatrains',
      preferredLang: 'fa',
      rhymePattern: 'A · A · B · A',
      idealLengthFa: '۲ تا ۴ رباعی مستقل',
      idealLengthEn: '2–4 interlocking quatrains',
      defaultMeterId: 'hazaj_akhrab_rubai',
      defaultBpm: 68,
      anatomyStepsFa: ['طرح تصویر یا پرسش', 'تقویت در مصراع دوم', 'تغییر زاویه در مصراع سوم', 'ضربه پایانی در مصراع چهارم'],
      anatomyStepsEn: ['Premise Image', 'Echo & Depth', 'Unrhymed Pivot', 'Incisive Punchline'],
    },
    {
      id: 'dobeyti',
      labelFa: 'دوبیتی محلی و عاشقانه',
      labelEn: 'Persian Do-Bayti Quatrain',
      hintFa: 'صمیمی و دشتی‌وار در بحر هزج مسدس محذوف',
      hintEn: 'Warm, folkloric hazaj love quatrains',
      preferredLang: 'fa',
      rhymePattern: 'A · A · B · A  /  A · B · C · B',
      idealLengthFa: '۲ تا ۵ دوبیتی لطیف',
      idealLengthEn: '2–5 tender quatrains',
      defaultMeterId: 'hazaj_musaddas_do_bayti',
      defaultBpm: 74,
      anatomyStepsFa: ['آغاز محاوره‌ای و گرم', 'طبیعت‌نگاری بومی', 'درد یا آرزوی پنهان', 'حسرت یا نغمه پایانی'],
      anatomyStepsEn: ['Intimate Opening', 'Pastoral Motif', 'Heartache Turn', 'Lingering Refrain'],
    },
    {
      id: 'qitah',
      labelFa: 'قِطعه ادبی و اندیشه‌محور',
      labelEn: 'Classical Persian Qitah',
      hintFa: 'تک‌موضوعیِ پخته با تمرکز بر حکمت یا نقد اجتماعی',
      hintEn: 'Cohesive thematic verse with open first line',
      preferredLang: 'fa',
      rhymePattern: 'xA · xA · xA · xA',
      idealLengthFa: '۵ تا ۱۰ بیت هم‌بسته',
      idealLengthEn: '5–10 unified couplets',
      defaultMeterId: 'khafif_musaddas_makhbun',
      defaultBpm: 78,
      anatomyStepsFa: ['مصراع آغازین آزاد (بدون قافیه)', 'استدلال و تمثیل پیوسته', 'نکته اجتماعی یا پند', 'جمع‌بندی روشن'],
      anatomyStepsEn: ['Open Opening Hemistich', 'Cohesive Analogy', 'Moral Insight', 'Sharp Synthesis'],
    },
    {
      id: 'charpareh',
      labelFa: 'چهارپاره رمانتیک معاصر',
      labelEn: 'Charpareh Stanzaic Verse',
      hintFa: 'بندهای چهارمصراعی موزون با فضای نو و احساسی',
      hintEn: 'Connected rhyming quatrains in modern Persian mood',
      preferredLang: 'fa',
      rhymePattern: 'ABCB · DEFE · GHIH',
      idealLengthFa: '۳ تا ۶ بند چهارمصراعی',
      idealLengthEn: '3–6 fluid quatrains',
      defaultMeterId: 'ramal_musamman_mahzuf',
      defaultBpm: 78,
      anatomyStepsFa: ['فضاسازی بند اول', 'تداوم روایت حسی در بندها', 'اوج عاطفی میانی', 'فرود آرام و تصویری'],
      anatomyStepsEn: ['Scene Setting', 'Sensory Progression', 'Emotional Crest', 'Quiet Fade'],
    },
    {
      id: 'tarjiband',
      labelFa: 'ترجیع‌بند و ترکیب‌بند فاخر',
      labelEn: 'Tarjiband / Refrain Ode',
      hintFa: 'بندهای چندبیتی استوار متصل با بیت برگردان تکرارشونده',
      hintEn: 'Multi-stanza architecture linked by a returning refrain couplet',
      preferredLang: 'fa',
      rhymePattern: 'AA BA CA + [برگردان RR]',
      idealLengthFa: '۳ بند با برگردان موزون',
      idealLengthEn: '3 rich stanzas + refrain',
      defaultMeterId: 'hazaj_musamman_salim',
      defaultBpm: 76,
      anatomyStepsFa: ['بند اول با قافیه مستقل', 'بیت برگردان طنین‌انداز', 'تغییر قافیه در بند بعدی', 'تثبیت پیام در برگردان پایانی'],
      anatomyStepsEn: ['Stanza I Monorhyme', 'Resonant Refrain Couplet', 'Shifting Stanza Rhyme', 'Final Refrain Seal'],
    },
    {
      id: 'qasida',
      labelFa: 'قصیده فاخر و آیینی',
      labelEn: 'Classical Ceremonial Qasida',
      hintFa: 'تغزل، گریز و تنه پرصلابت مناسب خطابه شعری',
      hintEn: 'Grand ceremonial monorhyme ode',
      preferredLang: 'fa',
      rhymePattern: 'AA · BA · CA · DA',
      idealLengthFa: '۸ تا ۱۴ بیت پرطنین',
      idealLengthEn: '8–14 stately couplets',
      defaultMeterId: 'mudari_musamman_akhrab',
      defaultBpm: 72,
      anatomyStepsFa: ['تشبیب و تغزل باشکوه', 'حسن تخلص (گریز به موضوع)', 'تنه استوار و فاخر', 'دعائیه و مقطع باصلابت'],
      anatomyStepsEn: ['Majestic Prelude', 'Artful Pivot (Goriz)', 'Elevated Core', 'Ceremonial Close'],
    },
    {
      id: 'nimai',
      labelFa: 'شعر نو نیمایی',
      labelEn: 'Nimai Free-Meter Verse',
      hintFa: 'پایبند به وزن عروضی واحد با آزادی طول مصراع‌ها',
      hintEn: 'Variable-length Persian lines anchored in one meter',
      preferredLang: 'fa',
      rhymePattern: 'قافیه اندام‌وار + تساوی افاعیل آزاد',
      idealLengthFa: '۱۲ تا ۲۶ مصراع کوتاه و بلند',
      idealLengthEn: '12–26 sculpted lines',
      defaultMeterId: 'free_nimai_sepid',
      defaultBpm: 70,
      anatomyStepsFa: ['تنظیم بند آغازین کوتاه', 'کشش مصراع هم‌گام با نفس', 'قافیه در نقاط فرود معنا', 'پایان باز و اندیشه‌برانگیز'],
      anatomyStepsEn: ['Short Breath Opening', 'Organic Line Expansion', 'Structural Rhyme Landing', 'Open Resonance'],
    },
    {
      id: 'sepid',
      labelFa: 'شعر سپید معاصر',
      labelEn: 'Contemporary Sepid Poetry',
      hintFa: 'موسیقی درونی واژگان، تصویرسازی مدرن و سکوت دراماتیک',
      hintEn: 'Unrhymed lyrical imagery powered by internal cadence',
      preferredLang: 'fa',
      rhymePattern: 'ریتم درونی · جناس و مکث سطرآرایی',
      idealLengthFa: '۱۰ تا ۲۴ سطر آزاد',
      idealLengthEn: '10–24 rhythmic lines',
      defaultMeterId: 'free_nimai_sepid',
      defaultBpm: 66,
      anatomyStepsFa: ['تصویر حسی غافلگیرکننده', 'تکرار موسیقایی واژه کلیدی', 'تضاد و شکست سطری', 'سطر پایانی ماندگار'],
      anatomyStepsEn: ['Striking Sensory Image', 'Sonic Repetition', 'Line-Break Tension', 'Haunting Closing Line'],
    },
    {
      id: 'sonnet',
      labelFa: 'سونت کلاسیک (۱۴ سطری)',
      labelEn: 'Shakespearean / Petrarchan Sonnet',
      hintFa: 'قالب دقیق ۱۴ خطی با چرخش معنایی (Volta) و قافیه پایانی',
      hintEn: '14-line iambic pentameter sonnet with decisive volta',
      preferredLang: 'en',
      rhymePattern: 'ABAB · CDCD · EFEF · GG',
      idealLengthFa: '۱۴ مصراع دقیق',
      idealLengthEn: 'Exact 14 lines (3 quatrains + couplet)',
      defaultMeterId: 'iambic_pentameter',
      defaultBpm: 68,
      anatomyStepsFa: ['بند اول: معرفی تعارض', 'بند دوم و سوم: تعمیق استعاره', 'چرخش معنایی (Volta) در سطر ۹ یا ۱۳', 'دو بیتی ضربه‌زن پایانی GG'],
      anatomyStepsEn: ['Quatrain I Setup', 'Elaboration & Tension', 'Volta Turn (Line 9 / 13)', 'Epigrammatic GG Couplet'],
    },
    {
      id: 'villanelle',
      labelFa: 'ویلانیل (۱۹ سطری موزون)',
      labelEn: 'Classical Villanelle',
      hintFa: '۵ بند سه‌سطری + ۱ بند چهارسطری با دو ترجیع چرخشی مسحورکننده',
      hintEn: '19-line obsessive architecture weaving two alternating refrains',
      preferredLang: 'en',
      rhymePattern: 'A1bA2 · abA1 · abA2 · abA1 · abA2 · abA1A2',
      idealLengthFa: '۱۹ سطر در ۶ بند',
      idealLengthEn: '19 lines (5 tercets + 1 quatrain)',
      defaultMeterId: 'iambic_pentameter',
      defaultBpm: 68,
      anatomyStepsFa: ['تاسیس دو سطر ترجیع A1 و A2', 'تکرار نوبتی ترجیع‌ها در بند ۲ تا ۵', 'تغییر معنای ترجیع با بافت تازه', 'تلاقی A1 و A2 در بند پایانی'],
      anatomyStepsEn: ['Establish A1 & A2 Refrains', 'Alternate Across 4 Tercets', 'Reframe Refrain Meaning', 'Dual-Refrain Final Quatrain'],
    },
    {
      id: 'elegy',
      labelFa: 'مَرثیه و سوگ‌چکامه ادبی',
      labelEn: 'Classical Literary Elegy',
      hintFa: 'سفر سه‌مرحله‌ای از یادآوری و اندوه تا تأمل و آرامش',
      hintEn: 'Three-stage meditation moving from lament to reflection & solace',
      preferredLang: 'en',
      rhymePattern: 'ABAB · CDCD (Stanzaic Quatrains)',
      idealLengthFa: '۴ تا ۶ بند چهارسطری',
      idealLengthEn: '4–6 measured quatrains',
      defaultMeterId: 'iambic_pentameter',
      defaultBpm: 64,
      anatomyStepsFa: ['فراخوانی یاد و تصویر غایب', 'پرسش فلسفی از زمان و فقدان', 'چرخش نور در طبیعت یا حافظه', 'تسکین و آشتی پایانی'],
      anatomyStepsEn: ['Invocation & Lament', 'Meditation on Time', 'Consoling Image', 'Quiet Reconciliation'],
    },
    {
      id: 'haiku',
      labelFa: 'هایکوهای زنجیره‌ای',
      labelEn: 'Linked Haiku Sequence',
      hintFa: 'تصویرسازی لحظه‌ای ۵-۷-۵ هجایی با مکث برش (Kireji)',
      hintEn: 'Interconnected 5-7-5 syllabic tercets with sensory juxtaposition',
      preferredLang: 'en',
      rhymePattern: '5 · 7 · 5 Syllables × 4–6 Tercets',
      idealLengthFa: '۴ تا ۶ سه‌گانی کوتاه',
      idealLengthEn: '4–6 seasonal tercets',
      defaultMeterId: 'haiku_syllabic',
      defaultBpm: 62,
      anatomyStepsFa: ['جزئیات ملموس فصلی (Kigo)', 'مکث برش معنایی (Kireji)', 'هم‌جواری غیرمنتظره دو تصویر', 'ساده و بی‌قضاوت رها شدن'],
      anatomyStepsEn: ['Concrete Seasonal Anchor', 'Kireji Cutting Pause', 'Two-Image Spark', 'Weightless Ending'],
    },
    {
      id: 'ballad',
      labelFa: 'بالاد و تصنیف روایی',
      labelEn: 'Narrative Ballad',
      hintFa: 'بندهای آهنگین ۴ خطی برای روایت یک ماجرا یا افسانه',
      hintEn: 'Musical ABCB storytelling quatrains',
      preferredLang: 'en',
      rhymePattern: 'ABCB (Alternating 4-beat / 3-beat)',
      idealLengthFa: '۵ تا ۸ بند روایی',
      idealLengthEn: '5–8 ballad quatrains',
      defaultMeterId: 'anapestic_ballad',
      defaultBpm: 80,
      anatomyStepsFa: ['معرفی مسافر یا ماجرا', 'اوج‌گیری با ریتم کوبنده', 'نقطه عطف سرنوشت‌ساز', 'پژواک افسانه‌ای در بند آخر'],
      anatomyStepsEn: ['Set the Legend', 'Galloping Escalation', 'Crucial Reversal', 'Echoing Final Stanza'],
    },
    {
      id: 'ode',
      labelFa: 'چکامه فاخر (Ode)',
      labelEn: 'Lyrical Stanzaic Ode',
      hintFa: 'سرود فاخر در ستایش زیبایی، هنر یا خاطره با شکوه موسیقایی',
      hintEn: 'Elevated stanzaic celebration of a moment or ideal',
      preferredLang: 'en',
      rhymePattern: 'Strophe · Antistrophe · Epode',
      idealLengthFa: '۳ تا ۵ بند بلند',
      idealLengthEn: '3–5 rich stanzas',
      defaultMeterId: 'iambic_pentameter',
      defaultBpm: 70,
      anatomyStepsFa: ['خطاب باشکوه آغازین', 'گسترش حسی و موسیقایی', 'تردید یا تعمیق فکری', 'اوج شکوه و تثبیت یادگار'],
      anatomyStepsEn: ['Noble Apostrophe', 'Rich Sensory Swell', 'Counter-Reflection', 'Triumphant Epode'],
    },
    {
      id: 'blank_verse',
      labelFa: 'نظم مُرسَل (Blank Verse)',
      labelEn: 'Dramatic Blank Verse',
      hintFa: 'شعر بدون قافیه با وزن پنج‌وتدی شکسپیری و جاری‌شدن جملات (Enjambment)',
      hintEn: 'Unrhymed iambic pentameter built for dramatic speech',
      preferredLang: 'en',
      rhymePattern: 'Unrhymed · 5 Iambs per line',
      idealLengthFa: '۱۴ تا ۲۸ سطر پیوسته',
      idealLengthEn: '14–28 flowing lines',
      defaultMeterId: 'iambic_pentameter',
      defaultBpm: 72,
      anatomyStepsFa: ['ریتم ۱۰هجایی بی‌تکلف', 'توقف میانه سطر (Caesura)', 'جهش جمله به سطر بعد (Enjambment)', 'جمله پایانی محکم'],
      anatomyStepsEn: ['10-Syllable Iambic Pulse', 'Natural Mid-Line Caesura', 'Sweeping Enjambment', 'Decisive Final Line'],
    },
    {
      id: 'free_verse',
      labelFa: 'شعر آزاد مدرن انگلیسی',
      labelEn: 'Contemporary Free Verse',
      hintFa: 'ریتم طبیعی گفتار، شکست‌های حساب‌شده سطر و آواهای درونی',
      hintEn: 'Speech-driven modern line music & internal consonance',
      preferredLang: 'en',
      rhymePattern: 'Organic Cadence · Assonance & Breath Breaks',
      idealLengthFa: '۱۲ تا ۲۴ سطر آزاد',
      idealLengthEn: '12–24 sculpted lines',
      defaultMeterId: 'free_cadence',
      defaultBpm: 68,
      anatomyStepsFa: ['قلاب آغازین ملموس', 'تنوع آگاهانه در کشش سطرها', 'هم‌صدایی درونی واژگان', 'فرود شاعرانه و باز'],
      anatomyStepsEn: ['Tactile Opening Hook', 'Varied Line Tempo', 'Internal Sound Bridges', 'Open Closing Image'],
    },
  ],
  prose: [
    {
      id: 'classical_prose',
      labelFa: 'نثر مسجع و آهنگین',
      labelEn: 'Rhythmic Poetic Prose',
      hintFa: 'جملات متوازن، سجع و قرینه‌سازی فاخر مناسب دکلمه',
      hintEn: 'Balanced, musical clauses crafted for vocal cadence',
      preferredLang: 'both',
      rhymePattern: 'استهلال ← قرینه‌سازی مسجع ← حسن ختام',
      idealLengthFa: '۳ تا ۵ بند متوازن',
      idealLengthEn: '3–5 parallel prose movements',
      defaultBpm: 74,
      anatomyStepsFa: ['استهلال آهنگین و دعوت‌کننده', 'قرینه‌سازی عبارات هم‌وزن', 'اوج تصویرسازی و تشبیه', 'حسن ختام ماندگار'],
      anatomyStepsEn: ['Musical Invocation', 'Balanced Clause Echoes', 'Metaphoric Swell', 'Cadenced Finale'],
    },
    {
      id: 'poetic_monologue',
      labelFa: 'دل‌نوشته و نامه رادیویی',
      labelEn: 'Intimate Radio Letter',
      hintFa: 'متن صمیمی و احساسی نزدیک به میکروفون با مکث‌های طبیعی',
      hintEn: 'Close-mic lyrical confession with natural breath pauses',
      preferredLang: 'both',
      rhymePattern: 'مخاطبه نزدیک ← خاطره ← اعتراف ← مکث آخر',
      idealLengthFa: '۳ تا ۴ پاراگراف صمیمی',
      idealLengthEn: '3–4 intimate paragraphs',
      defaultBpm: 68,
      anatomyStepsFa: ['شروع صمیمی با یک جزئیات کوچک', 'بازگشت به خاطره محوری', 'گره سکوت یا اعتراف پنهان', 'وداع یا جمله نجواگونه پایانی'],
      anatomyStepsEn: ['Close-Mic Detail', 'Central Memory', 'Quiet Turning Truth', 'Whispered Sign-off'],
    },
    {
      id: 'literary_essay',
      labelFa: 'جُستار ادبی و تأمل فلسفی',
      labelEn: 'Reflective Literary Essay',
      hintFa: 'ترکیب مشاهده ملموس، پرسش فلسفی و تصویرپردازی درخشان',
      hintEn: 'Personal observation woven into philosophical inquiry',
      preferredLang: 'both',
      rhymePattern: 'مشاهده جزئی ← پرسش کلان ← قیاس ← بازگشت حلقوی',
      idealLengthFa: '۴ تا ۶ بند اندیشه‌محور',
      idealLengthEn: '4–6 reflective movements',
      defaultBpm: 72,
      anatomyStepsFa: ['شروع از یک شیء یا صحنه واقعی', 'پیوند با پرسش عمیق انسانی', 'آوردن قیاس غیرمنتظره', 'بازگشت دایره‌وار به تصویر اول'],
      anatomyStepsEn: ['Concrete Object Hook', 'Philosophical Inquiry', 'Unexpected Analogy', 'Circular Return'],
    },
    {
      id: 'epic_declamation',
      labelFa: 'خطابه حماسی و نقالی',
      labelEn: 'Epic Declamation / Naqqali',
      hintFa: 'بیان پرطنین، تکرار سه‌گانه کوبنده و ریتم صحنه‌ای',
      hintEn: 'Commanding theatrical cadence & rhythmic triads',
      preferredLang: 'both',
      rhymePattern: 'فراخوان ← تصاعد سه‌گانه ← اوج ← فرمان یا سوگند',
      idealLengthFa: '۳ تا ۵ بند کوبنده',
      idealLengthEn: '3–5 rising movements',
      defaultBpm: 80,
      anatomyStepsFa: ['ضربه آغازین بیدارکننده', 'ضرباهنگ صعودی با تکرار سه‌گانه', 'نقطه اوج باصلابت', 'جمله پایانی مثل ضرب طبل'],
      anatomyStepsEn: ['Commanding Strike', 'Rhetorical Triads', 'Heroic Crest', 'Drumbeat Final Line'],
    },
    {
      id: 'soliloquy',
      labelFa: 'تک‌گویی دراماتیک (مونولوگ)',
      labelEn: 'Dramatic Soliloquy',
      hintFa: 'درگیری درونی شخصیت، تردیدهای میانه جمله و چرخش عاطفی',
      hintEn: 'Inner conflict, hesitation beats & sudden self-revelation',
      preferredLang: 'both',
      rhymePattern: 'تردید ← دفاع ← شکستن نقاب ← تصمیم نهایی',
      idealLengthFa: '۳ تا ۵ ضرب دراماتیک',
      idealLengthEn: '3–5 dramatic beats',
      defaultBpm: 70,
      anatomyStepsFa: ['تلاش شخصیت برای پنهان‌کاری', 'وقفه و شک به خود', 'برملا شدن حقیقت درونی', 'تصمیم یا اعتراف بی‌بازگشت'],
      anatomyStepsEn: ['Guarded Opening', 'Hesitation & Fracture', 'Unvarnished Truth', 'Irreversible Choice'],
    },
    {
      id: 'cinematic_narration',
      labelFa: 'نریشن مستند ادبی و سینمایی',
      labelEn: 'Cinematic Voiceover Essay',
      hintFa: 'جملات کوتاه تصویرساز، تعلیق حساب‌شده و پایان تامل‌برانگیز',
      hintEn: 'Visual storytelling prose calibrated for film narration',
      preferredLang: 'both',
      rhymePattern: 'نمای باز ← جزئیات تعلیق ← تز محوری ← برش سیاه',
      idealLengthFa: '۳ تا ۵ بند ریتمیک',
      idealLengthEn: '3–5 visual narration beats',
      defaultBpm: 72,
      anatomyStepsFa: ['تصویرسازی سینمایی با جمله کوتاه', 'ایجاد کنجکاوی و مکث صوتی', 'تغییر زاویه دید مخاطب', 'تز پایانی برش‌خورده'],
      anatomyStepsEn: ['Wide Visual Hook', 'Paced Mystery', 'Perspective Flip', 'Sharp Cut-to-Black Line'],
    },
  ],
  dialogue: [
    {
      id: 'cinema_drama',
      labelFa: 'دیالوگ فیلم و درام سینمایی',
      labelEn: 'Cinema Screenplay Scene',
      hintFa: 'ورود در میانه تنش، زیرمتن قوی و جابه‌جایی قدرت میان شخصیت‌ها',
      hintEn: 'In-medias-res tension, subtext & shifting power balance',
      preferredLang: 'both',
      rhymePattern: 'ورود میانه کشمکش ← زیرمتن ← تغییر موازنه قدرت ← برش',
      idealLengthFa: '۸ تا ۱۶ نوبت دیالوگ پویا',
      idealLengthEn: '8–16 sharp dramatic turns',
      anatomyStepsFa: ['شروع ناگهانی بی‌مقدمه', 'گفت‌وگوی دوپهلو با زیرمتن', 'افشای راز یا جابه‌جایی قدرت', 'جمله پایانی سنگین پیش از کات'],
      anatomyStepsEn: ['Enter Late in Conflict', 'Subtext & Deflection', 'Power Flip Beat', 'Exit Early on Tension'],
    },
    {
      id: 'podcast_talk',
      labelFa: 'گفت‌وگوی فکری و پادکست',
      labelEn: 'Intellectual Podcast Talk',
      hintFa: 'قلاب کنجکاوی، پرسش چالشی، مثال زنده و هم‌افزایی طبیعی',
      hintEn: 'Cold open hook, probing inquiry & natural rapport',
      preferredLang: 'both',
      rhymePattern: 'قلاب آغازین ← چالش ذهنی ← مثال ملموس ← جمع‌بندی',
      idealLengthFa: '۱۰ تا ۱۸ نوبت گرم و صمیمی',
      idealLengthEn: '10–18 lively exchanges',
      anatomyStepsFa: ['طرح معما یا پارادوکس روز', 'چالش محترمانه دیدگاه مقابل', 'مثال داستانی قابل لمس', 'بینش مشترک پایانی'],
      anatomyStepsEn: ['Curiosity Hook', 'Steel-Man Counterpoint', 'Vivid Example', 'Takeaway Synthesis'],
    },
    {
      id: 'philosophical_debate',
      labelFa: 'مناظره فلسفی و ادبی',
      labelEn: 'Socratic / Philosophical Debate',
      hintFa: 'تقابل تز و آنتی‌تز با استدلال زیبا و پرسش‌های بیدارگر',
      hintEn: 'Structured thesis, antithesis & illuminating synthesis',
      preferredLang: 'both',
      rhymePattern: 'تز ← آنتی‌تز ← پرسش سقراطی ← سنتز باز',
      idealLengthFa: '۱۰ تا ۱۶ نوبت اندیشمندانه',
      idealLengthEn: '10–16 dialectical turns',
      anatomyStepsFa: ['بیان صریح مدعای اول', 'شکافتن تناقض درونی', 'پاسخ تمثیلی یا شهودی', 'پایان‌بندی باز برای فکر مخاطب'],
      anatomyStepsEn: ['Crisp Thesis', 'Dialectical Probe', 'Metaphorical Turn', 'Open Synthesis'],
    },
    {
      id: 'radio_play',
      labelFa: 'نمایشنامه صوتی رادیویی',
      labelEn: 'Audio Radio Drama',
      hintFa: 'فضاسازی مکان و کنش صرفاً از دل گفتار و مکث‌های شنیداری',
      hintEn: 'Scene & suspense sculpted purely for blind-listening audio',
      preferredLang: 'both',
      rhymePattern: 'کد فضاسازی ← تنش صوتی ← پیچش غیرمنتظره ← فرود',
      idealLengthFa: '۱۰ تا ۱۸ نوبت نمایشی',
      idealLengthEn: '10–18 audio-first lines',
      anatomyStepsFa: ['القای محیط در گفتار طبیعی', 'شتاب گرفتن ریتم هنگام خطر', 'کشف شنیداری غیرمنتظره', 'سکوت و خط آخر کوبنده'],
      anatomyStepsEn: ['Acoustic Grounding', 'Accelerating Pace', 'Aural Reveal', 'Lingering Final Echo'],
    },
    {
      id: 'stage_play',
      labelFa: 'صحنه تئاتر کلاسیک (تک‌پرده‌ای)',
      labelEn: 'One-Act Stage Play',
      hintFa: 'دیالوگ‌های کوتاهِ رفت‌وبرگشتی (Stichomythia) و اعتراف اوج صحنه',
      hintEn: 'Crisp alternating stichomythia & theatrical climax',
      preferredLang: 'both',
      rhymePattern: 'میزانسن کلامی ← ضرب‌المثل سریع ← مونولوگ اوج ← خروج',
      idealLengthFa: '۱۰ تا ۱۸ نوبت صحنه‌ای',
      idealLengthEn: '10–18 theatrical turns',
      anatomyStepsFa: ['رویارویی رودررو در صحنه', 'پاسخ‌های کوتاه ریتمیک', 'تک‌گویی انفجاری اوج', 'خروج یا تغییر وضعیت'],
      anatomyStepsEn: ['Stage Confrontation', 'Rapid Stichomythia', 'Climactic Aria Speech', 'Dramatic Exit'],
    },
    {
      id: 'interview_portrait',
      labelFa: 'مصاحبه پرتره و مستند عمیق',
      labelEn: 'Intimate Portrait Dialogue',
      hintFa: 'از پاسخ‌های محتاطانه تا پرسش کلیدی و لحظه صداقت انسانی',
      hintEn: 'Layered empathy peeling back guarded answers to raw honesty',
      preferredLang: 'both',
      rhymePattern: 'پرده دفاعی ← پرسش کلیدی ← وقفه ← اعتراف صمیمی',
      idealLengthFa: '۸ تا ۱۶ نوبت صمیمی',
      idealLengthEn: '8–16 revealing turns',
      anatomyStepsFa: ['پرسش افتتاحیه غیرکلیشه‌ای', 'پیگیری جزئیات فراموش‌شده', 'لحظه تردید و حقیقت', 'بدرود آرام و تأمل‌برانگیز'],
      anatomyStepsEn: ['Warm Unscripted Entry', 'Probing Specific Detail', 'Moment of Candor', 'Quiet Closure'],
    },
  ],
  story: [
    {
      id: 'literary_realism',
      labelFa: 'داستان کوتاه رئالیسم ادبی',
      labelEn: 'Literary Realism Story',
      hintFa: 'جزئیات ملموس زندگی، نماد ظریف و تکانِ آرام درونی در پایان',
      hintEn: 'Quiet human observation, motif & psychological resonance',
      preferredLang: 'both',
      rhymePattern: 'موقعیت روزمره ← نماد پنهان ← شکاف روانی ← پایان باز',
      idealLengthFa: '۳۵۰ تا ۹۰۰ کلمه',
      idealLengthEn: '350–900 evocative words',
      anatomyStepsFa: ['شروع در دل یک صحنه واقعی', 'کاشت یک نشانه یا شیء نمادین', 'رخداد کوچک اما دگرگون‌کننده', 'پایان ظریف با پژواک معنایی'],
      anatomyStepsEn: ['Grounded Scene', 'Recurring Object Motif', 'Subtle Internal Shift', 'Resonant Open Close'],
    },
    {
      id: 'mystery_noir',
      labelFa: 'داستان معمایی و نوآر',
      labelEn: 'Mystery & Film Noir',
      hintFa: 'نور و سایه، سرنخ دقیق، تردید راوی و کشف غافلگیرکننده',
      hintEn: 'Chiaroscuro atmosphere, planted clue & crisp twist',
      preferredLang: 'both',
      rhymePattern: 'فضاسازی سایه ← سرنخ ← سوءظن ← کشف تلخ',
      idealLengthFa: '۳۰۰ تا ۸۵۰ کلمه',
      idealLengthEn: '300–850 taut words',
      anatomyStepsFa: ['اتمسفر بارانی/شبانه و معما', 'ثبت سرنخی که بعداً معنا می‌شود', 'بن‌بست یا فریب موقت', 'افشاگری منطقی اما شوکه‌کننده'],
      anatomyStepsEn: ['Shadow-Lit Premise', 'Fair-Play Clue', 'Deceptive Detour', 'Bitter Decisive Reveal'],
    },
    {
      id: 'mythic_historical',
      labelFa: 'داستان تاریخی و اسطوره‌ای',
      labelEn: 'Historical & Mythic Tale',
      hintFa: 'بافت کهن، نثر باشکوه، آزمون قهرمان و حس ماندگار اسطوره',
      hintEn: 'Timeless legend, ceremonial diction & mythic trial',
      preferredLang: 'both',
      rhymePattern: 'آستانه کهن ← آزمون ← دیدار نمادین ← یادگار ابدی',
      idealLengthFa: '۳۵۰ تا ۹۰۰ کلمه',
      idealLengthEn: '350–900 timeless words',
      anatomyStepsFa: ['استقرار عصر و اقلیم تاریخی', 'عبور قهرمان از آستانه آزمون', 'مواجهه با سرنوشت یا نماد', 'پژواک افسانه‌ای در نسل‌ها'],
      anatomyStepsEn: ['Period Tapestry', 'Crossing the Threshold', 'Symbolic Encounter', 'Mythic Echo'],
    },
    {
      id: 'magical_realism',
      labelFa: 'رئالیسم جادویی (شاعرانه)',
      labelEn: 'Magical Realism Story',
      hintFa: 'آمیختن پدیده ناممکن در دل واقعیت عادی با لحن خونسرد و شاعرانه',
      hintEn: 'Impossible wonder woven calmly into everyday life',
      preferredLang: 'both',
      rhymePattern: 'واقعیت روزمره ← ورود امر جادویی ← پذیرش ← حقیقت پنهان',
      idealLengthFa: '۳۰۰ تا ۸۰۰ کلمه',
      idealLengthEn: '300–800 lyrical words',
      anatomyStepsFa: ['معرفی محله یا خانه عادی', 'ظهور طبیعی امر شگفت‌انگیز', 'واکنش خونسرد شخصیت‌ها', 'استعاره عمیق از تنهایی یا عشق'],
      anatomyStepsEn: ['Everyday Detail', 'Matter-of-Fact Wonder', 'Emotional Truth', 'Poetic Afterglow'],
    },
    {
      id: 'scifi_twist',
      labelFa: 'داستان کوتاه علمی‌تخیلی فلسفی',
      labelEn: 'Speculative Sci-Fi',
      hintFa: 'یک فرض فناورانه دقیق با محوریت دل‌نگرانی انسانی و پیچش نهایی',
      hintEn: 'Focused speculative premise anchored in human cost & twist',
      preferredLang: 'both',
      rhymePattern: 'قانون جهان ← بهای انسانی ← دوراهی ← پیچش پایانی',
      idealLengthFa: '۳۰۰ تا ۸۵۰ کلمه',
      idealLengthEn: '300–850 sharp words',
      anatomyStepsFa: ['معرفی سریع قاعده جهان تازه', 'تمرکز بر عاطفه یا حافظه انسانی', 'تلاقی فناوری با اخلاق', 'پیچش نهایی وارونه‌کننده دید'],
      anatomyStepsEn: ['Single World Rule', 'Human Vulnerability', 'Ethical Collision', 'Perspective-Flipping Twist'],
    },
    {
      id: 'flash_fiction',
      labelFa: 'داستانک (فلش فیکشن)',
      labelEn: 'Flash Fiction',
      hintFa: 'شروع در میانه رخداد، ایجاز بی‌رحمانه و ضربه کوبنده در سطر آخر',
      hintEn: 'Compressed narrative strike turning on its final sentence',
      preferredLang: 'both',
      rhymePattern: 'شروع ضربتی ← حذف زوائد ← جابه‌جایی معنا ← خط پایانی',
      idealLengthFa: '۱۲۰ تا ۲۶۰ کلمه موجز',
      idealLengthEn: '120–260 razor-tight words',
      anatomyStepsFa: ['نخستین جمله قلاب‌دار', 'حذف کامل مقدمه‌چینی اضافی', 'تراکم حس در یک جزئیات', 'برگشت کل داستان در سطر آخر'],
      anatomyStepsEn: ['Instant Hook Sentence', 'Zero Exposition', 'High-Density Image', 'Final-Line Reversal'],
    },
  ],
};

const METERS_LIST: MeterOption[] = [
  {
    id: 'hazaj_musamman_salim',
    lang: 'fa',
    nameFa: 'هَزَج مُثَمَّنِ سالم',
    nameEn: 'Hazaj Musamman Salim',
    pattern: 'مَفاعیلُن مَفاعیلُن مَفاعیلُن مَفاعیلُن',
    feelFa: 'آهنگین، عاشقانه و پرطنین (غزل‌های لطیف)',
    feelEn: 'Flowing romantic ghazal meter (6/8 sway)',
  },
  {
    id: 'ramal_musamman_mahzuf',
    lang: 'fa',
    nameFa: 'رَمَل مُثَمَّنِ محذوف',
    nameEn: 'Ramal Musamman Mahzuf',
    pattern: 'فاعِلاتُن فاعِلاتُن فاعِلاتُن فاعِلُن',
    feelFa: 'شور انگیز، عارفانه و محبوب غزلیات مولانا',
    feelEn: 'Ecstatic Rumi-style lyrical pulse',
  },
  {
    id: 'ramal_musaddas_mahzuf',
    lang: 'fa',
    nameFa: 'رَمَل مُسَدَّسِ محذوف (وزن مثنوی)',
    nameEn: 'Masnavi Meter (Ramal Musaddas)',
    pattern: 'فاعِلاتُن فاعِلاتُن فاعِلُن',
    feelFa: 'وزنِ جاودان مثنوی معنوی، منطق‌الطیر و قصه‌گویی',
    feelEn: 'Classic narrative couplet meter of Masnavi',
  },
  {
    id: 'mujtathth_musamman_makhbun',
    lang: 'fa',
    nameFa: 'مُجتَثّ مُثَمَّنِ مخبون محذوف',
    nameEn: 'Mujtathth Makhbun Mahzuf',
    pattern: 'مَفاعِلُن فَعِلاتُن مَفاعِلُن فَعَلُن',
    feelFa: 'نرم، مواج و دلنشین؛ پرکاربرد در دیوان حافظ و سعدی',
    feelEn: 'Graceful undulating meter favored by Hafez',
  },
  {
    id: 'mudari_musamman_akhrab',
    lang: 'fa',
    nameFa: 'مُضارِع مُثَمَّنِ اخرب مکفوف محذوف',
    nameEn: 'Mudari Musamman Akhrab',
    pattern: 'مَفعولُ فاعِلاتُ مَفاعیلُ فاعِلُن',
    feelFa: 'باصلابت، نجیب و تأمل‌برانگیز در غزل و قصیده',
    feelEn: 'Dignified reflective classical meter',
  },
  {
    id: 'mutaqarib_musamman_mahzuf',
    lang: 'fa',
    nameFa: 'مُتَقارِب مُثَمَّنِ محذوف (وزن شاهنامه)',
    nameEn: 'Mutaqarib Epic Meter',
    pattern: 'فَعولُن فَعولُن فَعولُن فَعَل',
    feelFa: 'کوبنده، حماسی و استوار؛ وزنِ فردوسی و ساقی‌نامه',
    feelEn: 'Heroic, thunderous Shahnameh narrative cadence',
  },
  {
    id: 'khafif_musaddas_makhbun',
    lang: 'fa',
    nameFa: 'خَفیف مُسَدَّسِ مخبون محذوف',
    nameEn: 'Khafif Musaddas',
    pattern: 'فَعِلاتُن مَفاعِلُن فَعَلُن',
    feelFa: 'متین و حکمی، مناسب پندنامه، قصیده و منظومه',
    feelEn: 'Crisp didactic & philosophical stanza rhythm',
  },
  {
    id: 'hazaj_akhrab_rubai',
    lang: 'fa',
    nameFa: 'اَخرَبِ رُباعی (وزن خیام)',
    nameEn: 'Classical Rubai Meter',
    pattern: 'مَفعولُ مَفاعیلُ مَفاعیلُ فَعَل',
    feelFa: 'وزن اصیل رباعیات فلسفی و موجز خیام',
    feelEn: 'Epigrammatic quatrain cadence of Khayyam',
  },
  {
    id: 'hazaj_musaddas_do_bayti',
    lang: 'fa',
    nameFa: 'هَزَج مُسَدَّسِ محذوف (دوبیتی)',
    nameEn: 'Do-Bayti Folk Quatrain',
    pattern: 'مَفاعیلُن مَفاعیلُن فَعولُن',
    feelFa: 'ساده، گرم و دشتی‌وار؛ وزن دوبیتی‌های باباطاهر',
    feelEn: 'Intimate folk-quatrain lyrical warmth',
  },
  {
    id: 'free_nimai_sepid',
    lang: 'fa',
    nameFa: 'وزن آزاد نیمایی / موسیقی سپید',
    nameEn: 'Nimai / Sepid Free Cadence',
    pattern: 'تقطیع طبیعی مصراع‌های کوتاه و بلند بر پایه لحن',
    feelFa: 'آزادی مصراع با حفظ موسیقی درونی و مکث شاعرانه',
    feelEn: 'Modern variable-length phrasing & internal music',
  },
  {
    id: 'iambic_pentameter',
    lang: 'en',
    nameFa: 'پنج‌وتدی آیمبیک',
    nameEn: 'Iambic Pentameter',
    pattern: 'da-DUM · da-DUM · da-DUM · da-DUM · da-DUM',
    feelFa: 'وزن کلاسیک سونت شکسپیری و درام منظوم انگلیسی',
    feelEn: 'Classic heartbeat of English sonnets & blank verse',
  },
  {
    id: 'trochaic_tetrameter',
    lang: 'en',
    nameFa: 'چهاروتدی تروکائیک',
    nameEn: 'Trochaic Tetrameter',
    pattern: 'DUM-da · DUM-da · DUM-da · DUM-da',
    feelFa: 'ضرب‌آهنگ جادویی و تکرارشونده مناسب شعر رمزی',
    feelEn: 'Chanting, hypnotic stress-first pulse (Blake/Poe)',
  },
  {
    id: 'anapestic_ballad',
    lang: 'en',
    nameFa: 'وزن روایی آناپستیک (بالاد)',
    nameEn: 'Anapestic Ballad Meter',
    pattern: 'da-da-DUM · da-da-DUM · da-da-DUM',
    feelFa: 'ریتم موج‌دار قصه‌گویی و بالادهای دریایی',
    feelEn: 'Galloping, sweeping musical ballad rhythm',
  },
  {
    id: 'dactylic_hexameter',
    lang: 'en',
    nameFa: 'حماسی داکتیلیک',
    nameEn: 'Dactylic / Heroic Cadence',
    pattern: 'DUM-da-da · DUM-da-da · DUM-da',
    feelFa: 'آهنگ پرصلابت حماسی و سرودهای تاریخی',
    feelEn: 'Grand ceremonial classical epic sweep',
  },
  {
    id: 'haiku_syllabic',
    lang: 'en',
    nameFa: 'هجاشمار هایکو (۵-۷-۵)',
    nameEn: 'Syllabic Haiku (5-7-5)',
    pattern: '5 syllables · 7 syllables · 5 syllables',
    feelFa: 'موجز، تصویری و لحظه‌نگار',
    feelEn: 'Crisp three-breath seasonal miniature',
  },
  {
    id: 'free_cadence',
    lang: 'en',
    nameFa: 'ریتم آزاد و نثر آهنگین',
    nameEn: 'Organic Free Verse / Prose',
    pattern: 'Breath-timed natural speech cadence',
    feelFa: 'موسیقی آزاد کلمات و مکث‌های رادیویی',
    feelEn: 'Speech-driven flow for free verse & literary fiction',
  },
];

interface MuseOption {
  value: string;
  fa: string;
  en: string;
}

const MUSES_MATRIX: Record<UiLanguage, Record<'poetry' | 'narrative', MuseOption[]>> = {
  fa: {
    poetry: [
      { value: 'سبک عراقی و حافظ (غزل رندانه و ایهام)', fa: 'سبک عراقی و حافظ (غزل رندانه و ایهام)', en: 'Hafez / Iraqi Lyricism & Wordplay' },
      { value: 'سبک شمس و مولانا (شور و وجد عارفانه)', fa: 'سبک شمس و مولانا (شور و وجد عارفانه)', en: 'Rumi Ecstatic Mystical Whirl' },
      { value: 'سبک سعدی (شیرینی، روانی و عشق متین)', fa: 'سبک سعدی (شیرینی، روانی و عشق متین)', en: 'Saadi Sweetness & Poised Romance' },
      { value: 'سبک خراسانی و فردوسی (صلابت حماسی)', fa: 'سبک خراسانی و فردوسی (صلابت حماسی)', en: 'Ferdowsi Khorasan Epic Might' },
      { value: 'سبک خیام (تأمل فلسفی و رمز هستی)', fa: 'سبک خیام (تأمل فلسفی و رمز هستی)', en: 'Khayyam Philosophical Reflection' },
      { value: 'سبک هندی و صائب / بیدل (مضمون‌سازی باریک)', fa: 'سبک هندی و صائب / بیدل (مضمون‌سازی باریک)', en: 'Saeb & Bidel Subtle Metaphor' },
      { value: 'سبک نیما یوشیج (تصویر طبیعت شمال و نوآوری)', fa: 'سبک نیما یوشیج (تصویر طبیعت شمال و نوآوری)', en: 'Nima Yushij Modern Nature Cadence' },
      { value: 'سبک احمد شاملو (سپید باصلابت و موسیقایی)', fa: 'سبک احمد شاملو (سپید باصلابت و موسیقایی)', en: 'Ahmad Shamloo Grand Free Verse' },
      { value: 'سبک فروغ فرخزاد (صمیمیت و حس‌گرایی معاصر)', fa: 'سبک فروغ فرخزاد (صمیمیت و حس‌گرایی معاصر)', en: 'Forough Intimate Modern Voice' },
      { value: 'سبک سهراب سپهری (عرفان آب و آیینه و آرامش)', fa: 'سبک سهراب سپهری (عرفان آب و آیینه و آرامش)', en: 'Sohrab Sepehri Water & Mirror Calm' },
      { value: 'حال‌وهوای پاییزی، بارانی و نوستالژیک', fa: 'حال‌وهوای پاییزی، بارانی و نوستالژیک', en: 'Rainy Autumn Nostalgia' },
      { value: 'فضای شبانه، مهتابی و مناجات آرام', fa: 'فضای شبانه، مهتابی و مناجات آرام', en: 'Moonlit Night Prayer' },
    ],
    narrative: [
      { value: 'نثر کلاسیک بیهقی و گلستان (کوتاه و فاخر)', fa: 'نثر کلاسیک بیهقی و گلستان (کوتاه و فاخر)', en: 'Golestan & Beyhaqi Classical Prose' },
      { value: 'فضای نوآر و تنهاییِ صادق هدایت', fa: 'فضای نوآر و تنهاییِ صادق هدایت', en: 'Sadegh Hedayat Solitary Noir' },
      { value: 'رئالیسم اجتماعی و جزئی‌نگری معاصر', fa: 'رئالیسم اجتماعی و جزئی‌نگری معاصر', en: 'Contemporary Social Realism' },
      { value: 'رئالیسم جادویی و افسانه‌های شرقی', fa: 'رئالیسم جادویی و افسانه‌های شرقی', en: 'Eastern Magical Realism' },
      { value: 'حماسه، اسطوره و نقالی شاهنامه‌ای', fa: 'حماسه، اسطوره و نقالی شاهنامه‌ای', en: 'Mythic Naqqali & Epic Storytelling' },
      { value: 'نامه رادیویی شبانه، گرم و صمیمی', fa: 'نامه رادیویی شبانه، گرم و صمیمی', en: 'Intimate Midnight Radio Letter' },
      { value: 'دیالوگ تند، زیرمتنی و سینمایی معاصر', fa: 'دیالوگ تند، زیرمتنی و سینمایی معاصر', en: 'Sharp Cinematic Subtext' },
      { value: 'طنز گزنده و کنایه‌های ظریف ادبی', fa: 'طنز گزنده و کنایه‌های ظریف ادبی', en: 'Subtle Literary Satire & Irony' },
      { value: 'معمای گوتیک، عمارت کهن و تعلیق', fa: 'معمای گوتیک، عمارت کهن و تعلیق', en: 'Gothic Mystery & Old Manor Suspense' },
      { value: 'علمی‌تخیلی شاعرانه و فلسفی آینده‌نگر', fa: 'علمی‌تخیلی شاعرانه و فلسفی آینده‌نگر', en: 'Poetic Philosophical Sci-Fi' },
    ],
  },
  en: {
    poetry: [
      { value: 'Shakespearean Wit & Sonnet Symmetry', fa: 'طبع شکسپیر (تقارن سونت و ظرافت بیان)', en: 'Shakespearean Wit & Sonnet Symmetry' },
      { value: 'John Keats & Shelley Romantic Lushness', fa: 'رمانتیسیسم کیتس و شِلی (لطافت خیال)', en: 'John Keats & Shelley Romantic Lushness' },
      { value: 'Rumi / Ecstatic Sufi Lyricism', fa: 'شور عارفانه مولانا (ترجمه ادبی انگلیسی)', en: 'Rumi / Ecstatic Sufi Lyricism' },
      { value: 'Edgar Allan Poe Gothic Melancholy', fa: 'اندوه گوتیک و رازآلودِ ادگار آلن پو', en: 'Edgar Allan Poe Gothic Melancholy' },
      { value: 'Walt Whitman Expansive Open-Road Song', fa: 'سرود آزاد و فراخِ والت ویتمن', en: 'Walt Whitman Expansive Open-Road Song' },
      { value: 'Emily Dickinson Crisp Metaphysical Gem', fa: 'موجزگویی متافیزیکی امیلی دیکینسون', en: 'Emily Dickinson Crisp Metaphysical Gem' },
      { value: 'T.S. Eliot Modernist Fragment & Echo', fa: 'مدرنیسم چندصدایی تی. اس. الیوت', en: 'T.S. Eliot Modernist Fragment & Echo' },
      { value: 'Mary Oliver Reverent Nature Observation', fa: 'ستایش آرام طبیعت (سبک مری الیور)', en: 'Mary Oliver Reverent Nature Observation' },
      { value: 'Lantern-Lit Maritime & Rainy Mood', fa: 'فضای بندری، فانوس‌دار و بارانی', en: 'Lantern-Lit Maritime & Rainy Mood' },
      { value: 'Quiet Nocturne & Philosophical Solitude', fa: 'شبانهٔ آرام و تنهایی فیلسوفانه', en: 'Quiet Nocturne & Philosophical Solitude' },
    ],
    narrative: [
      { value: 'Ernest Hemingway Crisp Iceberg Minimalism', fa: 'مینیمالیسم موجز همینگوی (سبک کوه یخ)', en: 'Ernest Hemingway Crisp Iceberg Minimalism' },
      { value: 'Virginia Woolf Flowing Interior Consciousness', fa: 'جریان سیال ذهن (سبک ویرجینیا وولف)', en: 'Virginia Woolf Flowing Interior Consciousness' },
      { value: 'Raymond Chandler Shadow-Lit Noir Detective', fa: 'کارآگاهی نوآر و سایه‌روشنِ چندلر', en: 'Raymond Chandler Shadow-Lit Noir Detective' },
      { value: 'Ray Bradbury Poetic Nostalgic Sci-Fi', fa: 'علمی‌تخیلی شاعرانه و نوستالژیک بردبری', en: 'Ray Bradbury Poetic Nostalgic Sci-Fi' },
      { value: 'Jorge Luis Borges Philosophical Labyrinth', fa: 'هزارتوی فلسفی خورخه لوئیس بورخس', en: 'Jorge Luis Borges Philosophical Labyrinth' },
      { value: 'Classic BBC Radio Drama & Hearth Warmth', fa: 'نمایش رادیویی کلاسیک و گرم بی‌بی‌سی', en: 'Classic BBC Radio Drama & Hearth Warmth' },
      { value: 'Prestige Cinema Screenplay & Sharp Subtext', fa: 'فیلمنامه سینمایی فاخر با زیرمتن قوی', en: 'Prestige Cinema Screenplay & Sharp Subtext' },
      { value: 'Jane Austen Social Irony & Refined Dialogue', fa: 'طنز ظریف اجتماعی و دیالوگ جین آستین', en: 'Jane Austen Social Irony & Refined Dialogue' },
    ],
  },
};

const STARTER_TOPICS: Record<
  LiteraryCategory,
  { fa: string[]; en: Array<{ text: string; fa: string }> }
> = {
  poetry: {
    fa: [
      'چراغ‌های روشن کافه در شب بارانی پاییز و یاد رفیق قدیمی',
      'بازگشت کاروان صبح از دل کویر خاموش',
      'امید و ایستادگی در میان توفان دریا',
    ],
    en: [
      {
        text: 'Lanterns flickering along a misty harbor at dawn',
        fa: 'سوسوی فانوس‌ها در بندری مه‌آلود هنگام سپیده‌دم',
      },
      {
        text: 'An unanswered letter left inside a winter coat pocket',
        fa: 'نامه‌ای بی‌پاسخ جا مانده در جیب پالتوی زمستانی',
      },
      {
        text: 'Time passing softly through an old stone library',
        fa: 'گذر آرام زمان در کتابخانه‌ای سنگی و کهن',
      },
    ],
  },
  prose: {
    fa: [
      'نامه‌ای برای خودِ ده سال آینده‌ام در شب سال نو',
      'ستایشِ شهرهای بیدار و صدای قطارهای نیمه‌شب',
      'خطابه یک دریانورد پیر پیش از آخرین سفر به اقیانوس',
    ],
    en: [
      {
        text: 'A midnight letter addressed to who I will be ten years from now',
        fa: 'نامه‌ای نیمه‌شب خطاب به خودِ ده سال آینده‌ام',
      },
      {
        text: 'The quiet dignity of craftsmen who work before the city wakes',
        fa: 'شکوه آرام صنعتگرانی که پیش از بیدار شدن شهر کار می‌کنند',
      },
      {
        text: 'A final speech from an astronomer retiring atop a winter observatory',
        fa: 'خطابهٔ پایانی یک ستاره‌شناس بازنشسته بر فراز رصدخانهٔ زمستانی',
      },
    ],
  },
  dialogue: {
    fa: [
      'گفت‌وگوی دو همکار قدیمی که پس از ده سال در فرودگاه روبه‌رو می‌شوند',
      'بازجویی هوشمندانه یک کارآگاه از ساعت‌سازی که زمان جنایت را دستکاری کرده',
      'بحث فلسفی یک هوش مصنوعی و یک شاعر درباره معنای دلتنگی',
    ],
    en: [
      {
        text: 'Two former partners meeting unexpectedly in a midnight airport lounge',
        fa: 'رویارویی غیرمنتظرهٔ دو همکار قدیمی در سالن نیمه‌شب فرودگاه',
      },
      {
        text: 'A quiet interrogation inside a botanical conservatory after closing hours',
        fa: 'بازجویی آرام در یک باغ گیاه‌شناسی سرپوشیده پس از ساعت تعطیلی',
      },
      {
        text: 'A philosopher and a musician debating whether memory belongs to sound or silence',
        fa: 'مناظرهٔ فیلسوف و موسیقی‌دان درباره اینکه خاطره به صدا تعلق دارد یا سکوت',
      },
    ],
  },
  story: {
    fa: [
      'کلید برنجی در جیب کُت که فقط درِ یک کتابفروشی متروک را باز می‌کند',
      'ساعت‌ساز نابینایی که صدای گذشته‌ی هر مسافر را از تیک‌تاک ساعتش می‌شنید',
      'نامه‌ای بی‌امضا در طبقه زیرزمین بایگانی رادیو تهران',
    ],
    en: [
      {
        text: 'An antique brass key found inside a library book that fits a forgotten door',
        fa: 'کلید برنجی عتیقه‌ای لای یک کتاب که درِ فراموش‌شده‌ای را باز می‌کند',
      },
      {
        text: 'A blind watchmaker who can hear what every customer regrets',
        fa: 'ساعت‌ساز نابینایی که حسرت هر مشتری را از تیک‌تاک ساعتش می‌شنود',
      },
      {
        text: 'The last lighthouse keeper decoding a signal broadcast from fifty years ago',
        fa: 'آخرین نگهبان فانوس دریایی در حال رمزگشایی پیامی از پنجاه سال پیش',
      },
    ],
  },
};

export function LiteraryStudioPanel({
  copy,
  uiLang,
  onUseInNarration,
  onUseInDialogue,
}: LiteraryStudioPanelProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const beatHandleRef = useRef<LiteraryBeatHandle | null>(null);

  const [category, setCategory] = useState<LiteraryCategory>('poetry');
  const [compositionLang, setCompositionLang] = useState<UiLanguage>(uiLang);
  const [formId, setFormId] = useState<string>(uiLang === 'en' ? 'sonnet' : 'ghazal');
  const [meterId, setMeterId] = useState<string>('auto');
  const [showMeterPicker, setShowMeterPicker] = useState<boolean>(false);

  const [styleMuse, setStyleMuse] = useState<string>('');
  const [customStyleMuse, setCustomStyleMuse] = useState<string>('');
  const [topic, setTopic] = useState<string>('');
  const [lengthPreset, setLengthPreset] = useState<LiteraryLengthPreset>('medium');
  const [harakatStyle, setHarakatStyle] = useState<LiteraryHarakatStyle>('literary_ezafe');
  const [speakerCount, setSpeakerCount] = useState<2 | 3>(2);

  const [isComposing, setIsComposing] = useState(false);
  const [isPolishingProsody, setIsPolishingProsody] = useState(false);
  const [isLoadingTrends, setIsLoadingTrends] = useState(false);
  const [trendingTopics, setTrendingTopics] = useState<LiteraryTrendingTopic[]>([]);
  const [trendingGrounded, setTrendingGrounded] = useState(false);
  const [trendingSourcesCount, setTrendingSourcesCount] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<LiteraryGenerationResult | null>(null);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [copiedTranslationNotice, setCopiedTranslationNotice] = useState(false);
  const [showScansionDetails, setShowScansionDetails] = useState(true);
  const [manuscriptViewMode, setManuscriptViewMode] = useState<'editorial' | 'edit'>('editorial');

  // Accompaniment music & live meter beat state
  const [selectedBgmTrackId, setSelectedBgmTrackId] = useState<string>('bgm-lit-ghazal-shour');
  const [liveBpm, setLiveBpm] = useState<number>(76);
  const [isMusicLoading, setIsMusicLoading] = useState(false);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [isBeatPlaying, setIsBeatPlaying] = useState(false);
  const [activeBeatStep, setActiveBeatStep] = useState<number>(-1);
  const [beatTotalSteps, setBeatTotalSteps] = useState<number>(6);

  // Cleanup active preview audio/metronome on unmount
  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      beatHandleRef.current?.stop();
    };
  }, []);

  // Sync default composition language if user hasn't started composing
  useEffect(() => {
    if (!result && !topic.trim()) {
      setCompositionLang(uiLang);
      setMeterId('auto');
      setStyleMuse('');
      if (category === 'poetry') {
        setFormId(uiLang === 'en' ? 'sonnet' : 'ghazal');
      }
    }
  }, [uiLang]);

  const stopMusicAndBeat = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsMusicPlaying(false);
    }
    if (beatHandleRef.current) {
      beatHandleRef.current.stop();
      beatHandleRef.current = null;
    }
    setIsBeatPlaying(false);
    setActiveBeatStep(-1);
  };

  const availableForms = useMemo(() => {
    const list = FORMS_BY_CATEGORY[category];
    return list.filter(
      (f) => f.preferredLang === compositionLang || f.preferredLang === 'both'
    );
  }, [category, compositionLang]);

  const selectedFormObj = useMemo(
    () =>
      availableForms.find((f) => f.id === formId) ??
      FORMS_BY_CATEGORY[category].find((f) => f.id === formId) ??
      availableForms[0] ??
      null,
    [availableForms, formId, category]
  );

  const selectedFormSignatureMeter = useMemo(
    () =>
      selectedFormObj?.defaultMeterId
        ? METERS_LIST.find((m) => m.id === selectedFormObj.defaultMeterId) ?? null
        : null,
    [selectedFormObj]
  );

  const availableMeters = useMemo(
    () => METERS_LIST.filter((m) => m.lang === compositionLang),
    [compositionLang]
  );

  const selectedMeterObj = useMemo(
    () => (meterId !== 'auto' ? METERS_LIST.find((m) => m.id === meterId) ?? null : null),
    [meterId]
  );

  const curatedLiteraryBgms = useMemo(() => {
    const priorityIds = [
      'bgm-lit-ghazal-shour',
      'bgm-lit-masnavi-dastgah',
      'bgm-lit-epic-shahnameh',
      'bgm-lit-chamber-sonnet',
      'bgm-doc-persian',
      'bgm-doc-setar',
      'bgm-ambient-santur-garden',
      'bgm-ambient-velvet',
      'bgm-ambient-rain',
      'bgm-ambient-oud',
      'bgm-ambient-starlight',
      'bgm-cinematic-piano-voyage',
      'bgm-cinematic-noir',
      'bgm-cinematic-dawn',
    ];
    const prioritized = priorityIds
      .map((id) => PRESET_BGM_TRACKS.find((t) => t.id === id))
      .filter((t): t is (typeof PRESET_BGM_TRACKS)[number] => Boolean(t));
    const rest = PRESET_BGM_TRACKS.filter((t) => !priorityIds.includes(t.id));
    return [...prioritized, ...rest];
  }, []);

  const handleSelectCategory = (nextCat: LiteraryCategory) => {
    setCategory(nextCat);
    setErrorMsg(null);
    setStyleMuse('');
    setTrendingTopics([]);
    const list = FORMS_BY_CATEGORY[nextCat];
    const defaultForLang =
      list.find((f) => f.preferredLang === compositionLang) || list[0];
    if (defaultForLang) setFormId(defaultForLang.id);
    if (nextCat !== 'poetry' && nextCat !== 'prose') {
      setShowMeterPicker(false);
    }
  };

  const handleSwitchCompositionLang = (nextLang: UiLanguage) => {
    setCompositionLang(nextLang);
    setMeterId('auto');
    setStyleMuse('');
    setTrendingTopics([]);
    const list = FORMS_BY_CATEGORY[category];
    const matched = list.filter(
      (f) => f.preferredLang === nextLang || f.preferredLang === 'both'
    );
    if (matched.length > 0 && !matched.some((f) => f.id === formId)) {
      setFormId(matched[0].id);
    }
    if (!result) {
      setSelectedBgmTrackId(
        nextLang === 'en' ? 'bgm-lit-chamber-sonnet' : 'bgm-lit-ghazal-shour'
      );
      setLiveBpm(nextLang === 'en' ? 68 : 76);
    }
  };

  const handleSuggestTrendingTopics = async () => {
    setIsLoadingTrends(true);
    setErrorMsg(null);
    try {
      const data = await postApiJson<{
        topics: LiteraryTrendingTopic[];
        grounded?: boolean;
        sourcesCount?: number;
      }>(
        '/api/literary/trending-topics',
        {
          category,
          formId,
          lang: compositionLang,
          styleMuse: customStyleMuse.trim() || styleMuse.trim(),
          excludeTopics: trendingTopics.map((t) => t.topic),
        },
        uiLang,
        { timeoutMs: 32_000 }
      );
      if (Array.isArray(data.topics) && data.topics.length > 0) {
        setTrendingTopics(data.topics.slice(0, 5));
        setTrendingGrounded(Boolean(data.grounded));
        setTrendingSourcesCount(Number(data.sourcesCount || 0));
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : uiLang === 'fa'
            ? 'دریافت موضوعات ترند روز ناموفق بود.'
            : 'Could not load daily trending ideas.'
      );
    } finally {
      setIsLoadingTrends(false);
    }
  };

  const handleCompose = async () => {
    const cleanTopic = topic.trim();
    if (!cleanTopic) {
      setErrorMsg(
        uiLang === 'fa'
          ? 'لطفاً ابتدا موضوع یا ایده اثر ادبی خود را بنویسید (یا یکی از پیشنهادها را انتخاب کنید).'
          : 'Please enter a theme or choose one of the starter premises below.'
      );
      return;
    }

    stopMusicAndBeat();
    setIsComposing(true);
    setErrorMsg(null);
    setCopiedNotice(false);
    try {
      const data = await postApiJson<{ result: LiteraryGenerationResult }>(
        '/api/literary/generate',
        {
          category,
          formId,
          meterId,
          styleMuse: styleMuse.trim(),
          customStyleMuse: customStyleMuse.trim(),
          topic: cleanTopic,
          lengthPreset,
          lang: compositionLang,
          harakatStyle:
            compositionLang === 'fa' && category !== 'dialogue' ? harakatStyle : 'none',
          speakerCount,
        },
        uiLang,
        { timeoutMs: 42_000 }
      );
      if (data.result) {
        setResult(data.result);
        if (data.result.suggestedBgmTrackId) {
          setSelectedBgmTrackId(data.result.suggestedBgmTrackId);
        }
        if (data.result.suggestedBpm) {
          setLiveBpm(data.result.suggestedBpm);
        }
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : uiLang === 'fa'
            ? 'نگارش اثر ادبی ناموفق بود.'
            : 'Could not compose manuscript.'
      );
    } finally {
      setIsComposing(false);
    }
  };

  const handlePolishProsody = async (overrideStyle?: LiteraryHarakatStyle) => {
    if (!result?.text.trim()) return;
    const styleToUse = overrideStyle ?? harakatStyle;
    setIsPolishingProsody(true);
    setErrorMsg(null);
    try {
      const data = await postApiJson<{
        polishedText: string;
        translationFa?: string;
        meterName?: string;
        meterPattern?: string;
        meterScansionSample?: string;
        suggestedBpm?: number;
        suggestedBgmTrackId?: string;
        suggestedMusicMood?: string;
        readingNote?: string;
        harakatStyle?: LiteraryHarakatStyle;
      }>(
        '/api/literary/polish-prosody',
        {
          text: result.text,
          lang: result.lang,
          harakatStyle: styleToUse,
          meterId: meterId !== 'auto' ? meterId : result.meterId || 'auto',
        },
        uiLang,
        { timeoutMs: 32_000 }
      );

      setResult((prev) =>
        prev
          ? {
              ...prev,
              text: data.polishedText || prev.text,
              translationFa: data.translationFa || prev.translationFa,
              meterName: data.meterName || prev.meterName,
              meterPattern: data.meterPattern || prev.meterPattern,
              meterScansionSample: data.meterScansionSample || prev.meterScansionSample,
              suggestedBpm: data.suggestedBpm || prev.suggestedBpm,
              suggestedBgmTrackId: data.suggestedBgmTrackId || prev.suggestedBgmTrackId,
              suggestedMusicMood: data.suggestedMusicMood || prev.suggestedMusicMood,
              readingNote: data.readingNote || prev.readingNote,
              harakatStyle: data.harakatStyle ?? styleToUse,
            }
          : prev
      );
      if (data.suggestedBpm) setLiveBpm(data.suggestedBpm);
      if (data.suggestedBgmTrackId) setSelectedBgmTrackId(data.suggestedBgmTrackId);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : uiLang === 'fa'
            ? 'اصلاح اعراب و بررسی وزن ناموفق بود.'
            : 'Could not refine harakat and prosody.'
      );
    } finally {
      setIsPolishingProsody(false);
    }
  };

  const handleToggleMusicPreview = async () => {
    if (isMusicPlaying && audioRef.current) {
      audioRef.current.pause();
      setIsMusicPlaying(false);
      return;
    }

    setIsMusicLoading(true);
    setErrorMsg(null);
    try {
      const wavUrl = await getPresetBgmWavUrl(selectedBgmTrackId);
      if (audioRef.current) {
        audioRef.current.pause();
      }
      const audio = new Audio(wavUrl);
      audio.loop = true;
      audio.volume = 0.65;
      audio.onended = () => setIsMusicPlaying(false);
      audio.onerror = () => setIsMusicPlaying(false);
      audioRef.current = audio;
      await audio.play();
      setIsMusicPlaying(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : uiLang === 'fa'
            ? 'پخش موسیقی متناسب ناموفق بود.'
            : 'Failed to play accompaniment track.'
      );
    } finally {
      setIsMusicLoading(false);
    }
  };

  const handleToggleBeatPulse = () => {
    if (isBeatPlaying) {
      beatHandleRef.current?.stop();
      beatHandleRef.current = null;
      setIsBeatPlaying(false);
      setActiveBeatStep(-1);
      return;
    }

    const sig = resolveSignatureFromMeter(result?.meterId || meterId, result?.category || category);
    const total = sig === '6/8' ? 6 : sig === '3/4' ? 3 : sig === '2/4' ? 2 : 4;
    setBeatTotalSteps(total);
    setIsBeatPlaying(true);
    beatHandleRef.current = startLiteraryBeatPulse({
      bpm: liveBpm,
      signature: sig,
      onBeatTick: (step, tSteps) => {
        setBeatTotalSteps(tSteps);
        setActiveBeatStep(step);
      },
    });
  };

  // Update beat rate if BPM changes while playing
  useEffect(() => {
    if (!isBeatPlaying) return;
    beatHandleRef.current?.stop();
    const sig = resolveSignatureFromMeter(result?.meterId || meterId, result?.category || category);
    beatHandleRef.current = startLiteraryBeatPulse({
      bpm: liveBpm,
      signature: sig,
      onBeatTick: (step, tSteps) => {
        setBeatTotalSteps(tSteps);
        setActiveBeatStep(step);
      },
    });
    return () => {
      beatHandleRef.current?.stop();
      beatHandleRef.current = null;
    };
  }, [liveBpm]);

  const handleCopyText = async () => {
    if (!result?.text) return;
    try {
      await navigator.clipboard.writeText(result.text);
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 2500);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleCopyTranslation = async () => {
    if (!result?.translationFa) return;
    try {
      await navigator.clipboard.writeText(result.translationFa);
      setCopiedTranslationNotice(true);
      window.setTimeout(() => setCopiedTranslationNotice(false), 2500);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const categories: Array<{ id: LiteraryCategory; label: string; icon: typeof Feather }> = [
    { id: 'poetry', label: copy.litCatPoetry, icon: Feather },
    { id: 'prose', label: copy.litCatProse, icon: BookOpen },
    { id: 'dialogue', label: copy.litCatDialogue, icon: MessageSquareQuote },
    { id: 'story', label: copy.litCatStory, icon: Sparkles },
  ];

  const startersFa = STARTER_TOPICS[category].fa;
  const startersEn = STARTER_TOPICS[category].en;
  const muses =
    category === 'poetry'
      ? MUSES_MATRIX[compositionLang].poetry
      : MUSES_MATRIX[compositionLang].narrative;

  return (
    <section className="studio-card overflow-hidden">
      {/* Studio Header */}
      <div className="px-4 sm:px-6 py-4 border-b studio-border flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h2 className="text-base sm:text-lg font-bold studio-ink flex items-center gap-2">
            <Feather className="w-5 h-5 studio-accent-text shrink-0" aria-hidden="true" />
            <span>{copy.litStudioTitle}</span>
          </h2>
          <p className="text-xs sm:text-sm studio-ink-muted leading-relaxed">
            {copy.litStudioSubtitle}
          </p>
        </div>
      </div>

      <div className="p-4 sm:p-6 space-y-5">
        {/* Category Switcher + Composition Language + Length */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-6 space-y-2">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {categories.map((cat) => {
                const Icon = cat.icon;
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectCategory(cat.id)}
                    className={`min-h-[46px] px-3 rounded-xl border text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      active
                        ? 'studio-accent-bg border-transparent shadow-xs'
                        : 'studio-border studio-surface-muted studio-ink hover:border-[var(--studio-accent)]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-3 space-y-1.5">
            <div className="text-xs font-bold studio-ink-muted">{copy.litLangLabel}</div>
            <div className="grid grid-cols-2 p-1 rounded-xl border studio-border studio-surface-muted">
              <button
                type="button"
                aria-pressed={compositionLang === 'fa'}
                onClick={() => handleSwitchCompositionLang('fa')}
                className={`min-h-[40px] rounded-lg text-xs sm:text-sm font-bold cursor-pointer ${
                  compositionLang === 'fa' ? 'studio-accent-bg' : 'studio-ink-muted'
                }`}
              >
                فارسی
              </button>
              <button
                type="button"
                aria-pressed={compositionLang === 'en'}
                onClick={() => handleSwitchCompositionLang('en')}
                className={`min-h-[40px] rounded-lg text-xs sm:text-sm font-bold cursor-pointer ${
                  compositionLang === 'en' ? 'studio-accent-bg' : 'studio-ink-muted'
                }`}
              >
                English
              </button>
            </div>
          </div>

          <div className="lg:col-span-3 space-y-1.5">
            <div className="text-xs font-bold studio-ink-muted">{copy.litLengthLabel}</div>
            <div className="grid grid-cols-3 p-1 rounded-xl border studio-border studio-surface-muted">
              {(
                [
                  { id: 'short', label: copy.litLengthShort },
                  { id: 'medium', label: copy.litLengthMedium },
                  { id: 'long', label: copy.litLengthLong },
                ] as const
              ).map((len) => (
                <button
                  key={len.id}
                  type="button"
                  aria-pressed={lengthPreset === len.id}
                  onClick={() => setLengthPreset(len.id)}
                  className={`min-h-[40px] px-2 rounded-lg text-xs font-bold cursor-pointer ${
                    lengthPreset === len.id ? 'studio-accent-bg' : 'studio-ink-muted'
                  }`}
                >
                  {len.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Literary Forms Grid + Form Architecture Inspector */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs sm:text-sm font-bold studio-ink">{copy.litFormLabel}</div>
            {selectedFormObj && (
              <span className="text-xs font-mono tabular-nums studio-ink-subtle">
                {uiLang === 'fa' ? selectedFormObj.idealLengthFa : selectedFormObj.idealLengthEn}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {availableForms.map((f) => {
              const active = formId === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFormId(f.id)}
                  className={`min-h-[76px] p-3 rounded-xl border text-start transition-colors cursor-pointer space-y-1 flex flex-col justify-between ${
                    active
                      ? 'studio-accent-soft border-[var(--studio-accent)] ring-2 ring-[var(--studio-accent)]/20'
                      : 'studio-border studio-canvas hover:border-[var(--studio-accent)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs sm:text-sm font-bold studio-ink leading-snug">
                      {uiLang === 'fa' ? f.labelFa : f.labelEn}
                    </span>
                    {uiLang === 'fa' && compositionLang === 'en' && (
                      <span
                        dir="ltr"
                        className="text-[11px] font-semibold studio-accent-text shrink-0"
                      >
                        {f.labelEn}
                      </span>
                    )}
                  </div>
                  <div className="text-xs studio-ink-muted line-clamp-1">
                    {uiLang === 'fa' ? f.hintFa : f.hintEn}
                  </div>
                  <div className="text-[11px] font-mono tabular-nums studio-accent-text truncate pt-0.5 border-t studio-border-subtle">
                    {f.rhymePattern}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Architectural Structural Blueprint of Selected Form */}
          {selectedFormObj && (
            <div className="p-3.5 sm:p-4 rounded-2xl border studio-border studio-canvas space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs font-extrabold studio-ink flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 studio-accent-text shrink-0" />
                    <span>{copy.litFormArchitectureTitle}</span>
                    <span className="studio-accent-text font-bold">
                      · {uiLang === 'fa' ? selectedFormObj.labelFa : selectedFormObj.labelEn}
                    </span>
                  </div>
                  <div className="text-xs studio-ink-muted flex flex-wrap items-center gap-x-3 gap-y-0.5">
                    <span>
                      <strong className="studio-ink">{copy.litFormRhymeLabel}</strong>{' '}
                      <span className="font-mono tabular-nums studio-accent-text font-semibold">
                        {selectedFormObj.rhymePattern}
                      </span>
                    </span>
                    {selectedFormSignatureMeter && (
                      <span>
                        <strong className="studio-ink">{copy.litFormMeterPairingLabel}</strong>{' '}
                        <span className="font-semibold">
                          {uiLang === 'fa'
                            ? selectedFormSignatureMeter.nameFa
                            : selectedFormSignatureMeter.nameEn}
                        </span>
                      </span>
                    )}
                  </div>
                </div>

                {selectedFormSignatureMeter && (
                  <button
                    type="button"
                    onClick={() => {
                      setMeterId(selectedFormSignatureMeter.id);
                      if (selectedFormObj.defaultBpm) {
                        setLiveBpm(selectedFormObj.defaultBpm);
                      }
                    }}
                    className={`min-h-[36px] px-3 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors ${
                      meterId === selectedFormSignatureMeter.id
                        ? 'studio-success-soft border-[var(--studio-success)]'
                        : 'studio-border studio-surface hover:border-[var(--studio-accent)] studio-ink'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {meterId === selectedFormSignatureMeter.id
                        ? copy.litFormMeterLockedBadge
                        : copy.litFormApplyMeterBtn}
                    </span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {(uiLang === 'fa'
                  ? selectedFormObj.anatomyStepsFa
                  : selectedFormObj.anatomyStepsEn
                ).map((stepLabel, idx) => (
                  <div
                    key={`${selectedFormObj.id}-step-${idx}`}
                    className="rounded-xl border studio-border studio-surface px-3 py-2 flex items-start gap-2 text-xs"
                  >
                    <span className="font-mono tabular-nums font-extrabold studio-accent-text shrink-0">
                      0{idx + 1}
                    </span>
                    <span className="studio-ink leading-snug">{stepLabel}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Poetic Meter / Bahrs Picker (Poetry & Prose) */}
        {(category === 'poetry' || category === 'prose') && (
          <div className="p-4 rounded-2xl border studio-border studio-canvas space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="text-xs sm:text-sm font-bold studio-ink flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 studio-accent-text shrink-0" />
                  <span>{copy.litMeterLabel}</span>
                </div>
                <div className="text-xs studio-ink-muted">
                  {selectedMeterObj
                    ? `${uiLang === 'fa' ? selectedMeterObj.nameFa : selectedMeterObj.nameEn} — ${selectedMeterObj.pattern}`
                    : copy.litMeterAuto}
                </div>
              </div>

              <button
                type="button"
                aria-expanded={showMeterPicker}
                onClick={() => setShowMeterPicker((v) => !v)}
                className="min-h-[40px] px-3.5 rounded-xl border studio-border studio-surface hover:border-[var(--studio-accent)] text-xs font-bold studio-ink inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>{copy.litMeterGuideBtn}</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${showMeterPicker ? 'rotate-180' : ''}`}
                />
              </button>
            </div>

            {showMeterPicker && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-2 border-t studio-border-subtle">
                <button
                  type="button"
                  aria-pressed={meterId === 'auto'}
                  onClick={() => setMeterId('auto')}
                  className={`min-h-[58px] p-3 rounded-xl border text-start transition-colors cursor-pointer space-y-0.5 ${
                    meterId === 'auto'
                      ? 'studio-accent-soft border-[var(--studio-accent)]'
                      : 'studio-border studio-surface hover:border-[var(--studio-accent)]'
                  }`}
                >
                  <div className="text-xs font-bold studio-ink">{copy.litMeterAuto}</div>
                  <div className="text-xs studio-ink-muted">
                    {uiLang === 'fa'
                      ? 'برگزیدن بهترین وزن متناسب با قالب و موضوع'
                      : 'Select optimal rhythmic meter for your form & mood'}
                  </div>
                </button>

                {availableMeters.map((m) => {
                  const active = meterId === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setMeterId(m.id)}
                      className={`min-h-[68px] p-3 rounded-xl border text-start transition-colors cursor-pointer space-y-1 ${
                        active
                          ? 'studio-accent-soft border-[var(--studio-accent)] ring-2 ring-[var(--studio-accent)]/20'
                          : 'studio-border studio-surface hover:border-[var(--studio-accent)]'
                      }`}
                    >
                      <div className="text-xs font-extrabold studio-ink">
                        {uiLang === 'fa' ? m.nameFa : m.nameEn}
                      </div>
                      <div
                        dir={compositionLang === 'fa' ? 'rtl' : 'ltr'}
                        className="text-xs font-semibold studio-accent-text truncate"
                      >
                        {m.pattern}
                      </div>
                      <div className="text-[11px] studio-ink-muted line-clamp-1">
                        {uiLang === 'fa' ? m.feelFa : m.feelEn}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Style Muse Grid + Custom Muse Input + Premise + Harakat Level */}
        <div className="space-y-4 p-4 rounded-2xl border studio-border studio-canvas">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="lit-topic-input" className="text-xs sm:text-sm font-bold studio-ink">
                {copy.litTopicLabel}
              </label>

              <button
                type="button"
                onClick={() => void handleSuggestTrendingTopics()}
                disabled={isLoadingTrends}
                className="min-h-[40px] px-3.5 rounded-xl border border-[var(--studio-accent)]/45 studio-accent-soft text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:border-[var(--studio-accent)] disabled:opacity-60 transition-colors"
              >
                {isLoadingTrends ? (
                  <>
                    <LoaderCircle className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span>{copy.litTrendSuggestLoading}</span>
                  </>
                ) : (
                  <>
                    <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                    <span>{copy.litTrendSuggestBtn}</span>
                  </>
                )}
              </button>
            </div>

            <textarea
              id="lit-topic-input"
              rows={2}
              dir={compositionLang === 'fa' ? 'rtl' : 'ltr'}
              value={topic}
              onChange={(e) => {
                setTopic(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder={
                compositionLang === 'en'
                  ? uiLang === 'fa'
                    ? 'مثلاً: Lanterns flickering along a misty harbor at dawn (یا موضوع انگلیسی خود را بنویسید)...'
                    : copy.litTopicPlaceholder
                  : uiLang === 'fa'
                    ? copy.litTopicPlaceholder
                    : 'e.g., انتظار در ایستگاه قطار بارانی پاییز (enter Persian theme)...'
              }
              className="w-full p-3.5 rounded-xl border studio-border studio-surface text-sm studio-ink leading-relaxed focus:outline-none focus:border-[var(--studio-accent)]"
            />

            {trendingTopics.length > 0 && (
              <div className="p-3.5 sm:p-4 rounded-xl border border-[var(--studio-accent)]/35 studio-surface space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-extrabold studio-ink">
                      <Sparkles className="w-3.5 h-3.5 studio-accent-text shrink-0" />
                      <span>{copy.litTrendSectionTitle}</span>
                      {trendingGrounded && (
                        <span className="text-xs font-bold studio-accent-text">
                          · {copy.litTrendGroundedBadge}
                          {trendingSourcesCount > 0 && (
                            <span className="font-mono tabular-nums">
                              {' '}
                              ({trendingSourcesCount} {copy.litTrendSourcesUnit})
                            </span>
                          )}
                        </span>
                      )}
                    </div>
                    {(() => {
                      const topItem = [...trendingTopics].sort(
                        (a, b) => (b.trendMultiplier ?? 0) - (a.trendMultiplier ?? 0)
                      )[0];
                      if (!topItem || topItem.trendMultiplier === undefined) return null;
                      return (
                        <div className="text-xs studio-ink-muted font-mono tabular-nums">
                          {copy.litTrendPeakSummary}{' '}
                          <strong className="studio-accent-text">{topItem.trendMultiplier}×</strong>
                          {topItem.trendScore !== undefined ? ` · ${topItem.trendScore}/100` : ''}
                        </div>
                      );
                    })()}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleSuggestTrendingTopics()}
                      disabled={isLoadingTrends}
                      className="min-h-[36px] px-2.5 rounded-lg border studio-border studio-canvas hover:border-[var(--studio-accent)] text-xs font-bold studio-ink inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${isLoadingTrends ? 'animate-spin' : ''}`}
                      />
                      <span>{copy.litTrendRefreshBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTrendingTopics([])}
                      aria-label={copy.litTrendCloseBtn}
                      className="min-h-[36px] px-2.5 rounded-lg border studio-border studio-canvas hover:border-[var(--studio-accent)] text-xs font-bold studio-ink-muted hover:studio-ink inline-flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>{copy.litTrendCloseBtn}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {trendingTopics.map((item) => {
                    const isPicked = topic.trim() === item.topic.trim();
                    const score = item.trendScore ?? 85;
                    const mult =
                      item.trendMultiplier ?? Number((1.4 + (score - 72) * 0.095).toFixed(1));
                    const windowLabel =
                      uiLang === 'fa' ? item.trendWindowFa : item.trendWindowEn;
                    const volumeLabel =
                      uiLang === 'fa' ? item.trendVolumeFa : item.trendVolumeEn;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={isPicked}
                        dir={compositionLang === 'fa' ? 'rtl' : 'ltr'}
                        onClick={() => {
                          setTopic(item.topic);
                          if (
                            item.suggestedMuse &&
                            !styleMuse.trim() &&
                            !customStyleMuse.trim()
                          ) {
                            setCustomStyleMuse(item.suggestedMuse);
                          }
                          setErrorMsg(null);
                        }}
                        className={`p-3.5 rounded-xl border text-start transition-colors cursor-pointer space-y-2 flex flex-col justify-between ${
                          isPicked
                            ? 'studio-accent-soft border-[var(--studio-accent)] ring-2 ring-[var(--studio-accent)]/20'
                            : 'studio-border studio-canvas hover:border-[var(--studio-accent)]'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-bold studio-accent-text">
                              {item.trendTag}
                              {windowLabel ? (
                                <span className="studio-ink-muted font-normal"> · {windowLabel}</span>
                              ) : null}
                            </span>
                            <div className="flex items-center gap-2 font-mono tabular-nums shrink-0">
                              <span className="font-extrabold studio-accent-text">{mult}×</span>
                              <span className="studio-ink-subtle">{score}/100</span>
                              {isPicked && <Check className="w-4 h-4 studio-accent-text" />}
                            </div>
                          </div>

                          {/* Proportional Trend Velocity Bar */}
                          <div className="h-1.5 w-full rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                            <div
                              className="h-full bg-[var(--studio-accent)]"
                              style={{ width: `${Math.max(25, Math.min(100, score))}%` }}
                            />
                          </div>

                          <div className="text-xs sm:text-[13px] font-bold studio-ink leading-relaxed pt-0.5">
                            {item.topic}
                          </div>
                          {item.hook && (
                            <div className="text-xs studio-ink-muted leading-relaxed">
                              {item.hook}
                            </div>
                          )}
                          {volumeLabel && (
                            <div className="text-[11px] font-mono tabular-nums studio-ink-subtle pt-0.5">
                              {copy.litTrendRatioLabel}: <strong className="studio-ink">{mult}×</strong>{' '}
                              · {volumeLabel}
                              {item.groundedSourcesCount ? (
                                <span>
                                  {' '}
                                  · {item.groundedSourcesCount} {copy.litTrendSourcesUnit}
                                </span>
                              ) : null}
                            </div>
                          )}
                        </div>

                        {compositionLang === 'en' && (item.topicFa || item.hookFa) && (
                          <div
                            dir="rtl"
                            className="pt-2 mt-1 border-t studio-border-subtle space-y-1 text-right"
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px] font-bold studio-accent-text">
                              <span className="inline-flex items-center gap-1">
                                <Languages className="w-3 h-3 shrink-0" />
                                <span>{copy.litPersianCompanionBadge}</span>
                              </span>
                              {item.trendTagFa && <span>{item.trendTagFa}</span>}
                            </div>
                            {item.topicFa && (
                              <div className="text-xs font-semibold studio-ink leading-relaxed">
                                {item.topicFa}
                              </div>
                            )}
                            {item.hookFa && (
                              <div className="text-[11px] studio-ink-muted leading-relaxed">
                                {item.hookFa}
                              </div>
                            )}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-stretch gap-2">
              {compositionLang === 'fa'
                ? startersFa.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setTopic(s);
                        setErrorMsg(null);
                      }}
                      className="min-h-[34px] px-3 py-1 rounded-lg border studio-border studio-surface-muted hover:border-[var(--studio-accent)] text-xs studio-ink-muted hover:studio-ink text-start cursor-pointer"
                    >
                      {s}
                    </button>
                  ))
                : startersEn.map((s) => (
                    <button
                      key={s.text}
                      type="button"
                      onClick={() => {
                        setTopic(s.text);
                        setErrorMsg(null);
                      }}
                      className="min-h-[42px] px-3 py-1.5 rounded-lg border studio-border studio-surface-muted hover:border-[var(--studio-accent)] text-start cursor-pointer space-y-0.5"
                    >
                      <div dir="ltr" className="text-xs font-semibold studio-ink">
                        {s.text}
                      </div>
                      <div dir="rtl" className="text-[11px] studio-ink-muted">
                        {s.fa}
                      </div>
                    </button>
                  ))}
            </div>
          </div>

          <div className="pt-3 border-t studio-border-subtle space-y-2.5">
            <div className="text-xs font-bold studio-ink-muted">{copy.litMuseLabel}</div>
            <div className="flex flex-wrap items-center gap-1.5">
              {muses.map((m) => {
                const active = styleMuse === m.value;
                return (
                  <button
                    key={m.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setStyleMuse((prev) => (prev === m.value ? '' : m.value))
                    }
                    className={`min-h-[38px] px-3 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                      active
                        ? 'studio-accent-soft border-[var(--studio-accent)] font-bold'
                        : 'studio-border studio-surface studio-ink-muted hover:studio-ink'
                    }`}
                  >
                    {uiLang === 'fa' ? m.fa : m.en}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              dir={compositionLang === 'fa' ? 'rtl' : 'ltr'}
              value={customStyleMuse}
              onChange={(e) => setCustomStyleMuse(e.target.value)}
              placeholder={
                compositionLang === 'en'
                  ? uiLang === 'fa'
                    ? 'یا نام شاعر، نویسنده یا حال‌وهوای انگلیسی بنویسید (مثلاً: John Keats, noir harbor, Borges)...'
                    : copy.litCustomMusePlaceholder
                  : copy.litCustomMusePlaceholder
              }
              aria-label={copy.litMuseLabel}
              className="w-full min-h-[42px] px-3.5 rounded-xl border studio-border studio-surface text-xs sm:text-sm studio-ink focus:outline-none focus:border-[var(--studio-accent)]"
            />
          </div>

          {/* Persian Prosodic Harakat Selector / Dialogue Speakers + Primary Compose CTA */}
          <div className="pt-3 border-t studio-border-subtle flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              {compositionLang === 'fa' && category !== 'dialogue' && (
                <div className="space-y-1">
                  <div className="text-xs font-bold studio-ink-muted">{copy.litHarakatLabel}</div>
                  <div className="flex flex-wrap p-1 rounded-xl border studio-border studio-surface-muted gap-1">
                    {(
                      [
                        { id: 'none', label: copy.litHarakatNone },
                        { id: 'literary_ezafe', label: copy.litHarakatEzafe },
                        { id: 'full_prosody', label: copy.litHarakatFull },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={harakatStyle === opt.id}
                        onClick={() => setHarakatStyle(opt.id)}
                        className={`min-h-[38px] px-3 rounded-lg text-xs font-bold cursor-pointer ${
                          harakatStyle === opt.id ? 'studio-accent-bg' : 'studio-ink-muted'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {category === 'dialogue' && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold studio-ink-muted">{copy.litSpeakersLabel}:</span>
                  {([2, 3] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      aria-pressed={speakerCount === cnt}
                      onClick={() => setSpeakerCount(cnt)}
                      className={`min-h-[38px] px-3 rounded-lg border text-xs font-bold cursor-pointer ${
                        speakerCount === cnt
                          ? 'studio-accent-soft'
                          : 'studio-border studio-surface studio-ink-muted'
                      }`}
                    >
                      {cnt === 2 ? copy.dialogueTwoSpeakersBtn : copy.dialogueThreeSpeakersBtn}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => void handleCompose()}
              disabled={isComposing}
              className="studio-btn-primary px-6 rounded-xl studio-accent-bg text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 w-full lg:w-auto shrink-0"
            >
              {isComposing ? (
                <>
                  <LoaderCircle className="w-4 h-4 animate-spin" />
                  <span>{copy.litComposingBtn}</span>
                </>
              ) : (
                <>
                  <Feather className="w-4 h-4" />
                  <span>{copy.litComposeBtn}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="studio-alert-error rounded-xl px-4 py-3 text-xs sm:text-sm flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="font-bold">{errorMsg}</div>
              <div className="text-xs opacity-90">{copy.errorRecoveryHint}</div>
            </div>
          </div>
        )}

        {/* Editable Generated Manuscript + Meter Scansion + Musical Rhythm Strip */}
        {result && (
          <div className="rounded-2xl border border-[var(--studio-accent)]/35 studio-surface p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="text-xs font-bold studio-accent-text">
                  {result.formLabel}
                  {result.subtitle ? ` · ${result.subtitle}` : ''}
                </div>
                <h3 className="text-base sm:text-lg font-extrabold studio-ink">
                  {result.title}
                </h3>
                {result.lang === 'en' && result.titleFa && (
                  <div dir="rtl" className="text-xs sm:text-sm font-bold studio-ink-muted">
                    {result.titleFa}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {result.category !== 'dialogue' && (
                  <button
                    type="button"
                    onClick={() => void handlePolishProsody()}
                    disabled={isPolishingProsody}
                    className="min-h-[40px] px-3.5 rounded-xl border studio-border studio-surface-muted hover:border-[var(--studio-accent)] text-xs font-bold studio-ink inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {isPolishingProsody ? (
                      <LoaderCircle className="w-4 h-4 animate-spin studio-accent-text" />
                    ) : (
                      <WandSparkles className="w-4 h-4 studio-accent-text" />
                    )}
                    <span>
                      {isPolishingProsody ? copy.litPolishingHarakatBtn : copy.litPolishHarakatBtn}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void handleCopyText()}
                  className="min-h-[40px] px-3.5 rounded-xl border studio-border studio-surface-muted text-xs font-bold studio-ink inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedNotice ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedNotice ? copy.litCopiedMsg : copy.litCopyBtn}</span>
                </button>
              </div>
            </div>

            {/* Meter Name, Pattern, Rhyme Scheme, Structural Outline & Scansion Box */}
            {(result.meterName ||
              result.meterPattern ||
              result.rhymeScheme ||
              (result.structuralOutline && result.structuralOutline.length > 0)) && (
              <div className="rounded-xl border studio-border studio-canvas p-3.5 sm:p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-xs sm:text-sm font-extrabold studio-ink">
                      {result.meterName || copy.litGeneratedBlueprintLabel}
                      {result.rhymeScheme && (
                        <span className="font-mono tabular-nums font-bold studio-accent-text">
                          {' '}
                          · {result.rhymeScheme}
                        </span>
                      )}
                    </div>
                    {result.meterPattern && (
                      <div
                        dir={result.lang === 'fa' ? 'rtl' : 'ltr'}
                        className="text-xs sm:text-sm font-bold studio-accent-text"
                      >
                        {copy.litMeterPatternLabel} {result.meterPattern}
                      </div>
                    )}
                  </div>

                  {result.meterScansionSample && (
                    <button
                      type="button"
                      onClick={() => setShowScansionDetails((v) => !v)}
                      className="min-h-[34px] px-3 rounded-lg border studio-border studio-surface text-xs font-semibold studio-ink inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>{copy.litMeterScansionLabel}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${
                          showScansionDetails ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  )}
                </div>

                {result.structuralOutline && result.structuralOutline.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t studio-border-subtle">
                    {result.structuralOutline.map((stepText, idx) => (
                      <div
                        key={`res-struct-${idx}`}
                        className="rounded-lg border studio-border studio-surface px-2.5 py-2 flex items-start gap-2 text-xs"
                      >
                        <span className="font-mono tabular-nums font-bold studio-accent-text shrink-0">
                          0{idx + 1}
                        </span>
                        <span className="studio-ink-muted leading-snug">{stepText}</span>
                      </div>
                    ))}
                  </div>
                )}

                {showScansionDetails && result.meterScansionSample && (
                  <pre
                    dir={result.lang === 'fa' ? 'rtl' : 'ltr'}
                    className="whitespace-pre-wrap text-xs studio-ink-muted leading-relaxed pt-2 border-t studio-border-subtle font-sans"
                  >
                    {result.meterScansionSample}
                  </pre>
                )}
              </div>
            )}

            {/* Editorial Stanza/Script View Toggle + Editable Manuscript */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex p-1 rounded-xl border studio-border studio-surface-muted gap-1">
                  <button
                    type="button"
                    aria-pressed={manuscriptViewMode === 'editorial'}
                    onClick={() => setManuscriptViewMode('editorial')}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-bold cursor-pointer ${
                      manuscriptViewMode === 'editorial' ? 'studio-accent-bg' : 'studio-ink-muted'
                    }`}
                  >
                    {copy.litViewEditorialBtn}
                  </button>
                  <button
                    type="button"
                    aria-pressed={manuscriptViewMode === 'edit'}
                    onClick={() => setManuscriptViewMode('edit')}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-bold cursor-pointer ${
                      manuscriptViewMode === 'edit' ? 'studio-accent-bg' : 'studio-ink-muted'
                    }`}
                  >
                    {copy.litViewEditBtn}
                  </button>
                </div>

                <span className="text-xs font-mono tabular-nums studio-ink-subtle">
                  {result.text.trim().split(/\s+/).filter(Boolean).length} {copy.wordCountUnit}
                </span>
              </div>

              {manuscriptViewMode === 'editorial' ? (
                <div
                  dir={result.lang === 'fa' ? 'rtl' : 'ltr'}
                  className="p-4 sm:p-6 rounded-xl border studio-border studio-canvas space-y-4"
                >
                  {result.category === 'dialogue' && result.turns.length > 0 ? (
                    <div className="space-y-3">
                      {result.turns.map((turn, idx) => {
                        const speakerLabel =
                          turn.speaker === 'A'
                            ? result.speakerAName || copy.dialogueSpeakerA
                            : turn.speaker === 'B'
                              ? result.speakerBName || copy.dialogueSpeakerB
                              : result.speakerCName || copy.dialogueSpeakerC;
                        return (
                          <div
                            key={`ed-turn-${idx}`}
                            className="p-3 rounded-xl border studio-border studio-surface space-y-1"
                          >
                            <div className="text-xs font-extrabold studio-accent-text">
                              {speakerLabel}
                            </div>
                            <p className="text-sm sm:text-base studio-ink leading-relaxed">
                              {turn.text}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  ) : result.category === 'poetry' ? (
                    <div className="space-y-3">
                      {result.text
                        .split(/\n{2,}/)
                        .filter((block) => block.trim())
                        .map((stanza, sIdx) => {
                          const lines = stanza
                            .split(/\r?\n/)
                            .map((l) => l.trim())
                            .filter(Boolean);
                          const isClassicalBaytBlock =
                            result.lang === 'fa' &&
                            lines.length >= 2 &&
                            !['nimai', 'sepid'].includes(formId) &&
                            lines.every((l) => !l.includes('|'));
                          if (isClassicalBaytBlock && lines.length % 2 === 0) {
                            const bayts: Array<[string, string]> = [];
                            for (let b = 0; b < lines.length; b += 2) {
                              bayts.push([lines[b], lines[b + 1]]);
                            }
                            return (
                              <div key={`stanza-${sIdx}`} className="space-y-2.5">
                                {bayts.map(([hem1, hem2], bIdx) => (
                                  <div
                                    key={`bayt-${sIdx}-${bIdx}`}
                                    className="grid grid-cols-1 md:grid-cols-12 gap-2 items-baseline py-2 border-b last:border-b-0 studio-border-subtle"
                                  >
                                    <span className="md:col-span-1 text-[11px] font-mono tabular-nums studio-accent-text font-bold">
                                      {String(bIdx + 1).padStart(2, '0')}
                                    </span>
                                    <div className="md:col-span-5 text-sm sm:text-base font-medium studio-ink leading-loose">
                                      {hem1}
                                    </div>
                                    <div className="md:col-span-6 text-sm sm:text-base font-medium studio-ink leading-loose">
                                      {hem2}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            );
                          }
                          return (
                            <div
                              key={`stanza-${sIdx}`}
                              className="py-2.5 border-b last:border-b-0 studio-border-subtle space-y-1.5"
                            >
                              <div className="text-[11px] font-mono tabular-nums studio-accent-text font-bold">
                                {result.lang === 'fa' ? `بند ${sIdx + 1}` : `Stanza ${sIdx + 1}`}
                              </div>
                              {lines.map((line, lIdx) => (
                                <p
                                  key={`line-${sIdx}-${lIdx}`}
                                  className="text-sm sm:text-base studio-ink leading-loose"
                                >
                                  {line}
                                </p>
                              ))}
                            </div>
                          );
                        })}
                    </div>
                  ) : (
                    <div className="space-y-3.5 max-w-[70ch]">
                      {result.text
                        .split(/\n{2,}/)
                        .filter((p) => p.trim())
                        .map((para, pIdx) => (
                          <p
                            key={`para-${pIdx}`}
                            className="text-sm sm:text-base studio-ink leading-loose"
                          >
                            {para.trim()}
                          </p>
                        ))}
                    </div>
                  )}
                </div>
              ) : (
                <textarea
                  rows={Math.min(18, Math.max(7, result.text.split('\n').length + 2))}
                  dir={result.lang === 'fa' ? 'rtl' : 'ltr'}
                  value={result.text}
                  onChange={(e) => setResult({ ...result, text: e.target.value })}
                  aria-label={result.title}
                  className="w-full p-4 rounded-xl border studio-border studio-canvas studio-ink text-sm sm:text-base leading-loose focus:outline-none focus:border-[var(--studio-accent)]"
                />
              )}
            </div>

            {/* Persian Translation Companion for Generated English Works */}
            {result.lang === 'en' && (result.translationFa || result.readingNoteFa) && (
              <div
                dir="rtl"
                className="rounded-xl border border-[var(--studio-accent)]/30 studio-canvas p-4 space-y-2.5 text-right"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold studio-accent-text">
                    <Languages className="w-4 h-4 shrink-0" />
                    <span>{copy.litTranslationFaTitle}</span>
                  </div>
                  {result.translationFa && (
                    <button
                      type="button"
                      onClick={() => void handleCopyTranslation()}
                      className="min-h-[34px] px-3 rounded-lg border studio-border studio-surface text-xs font-bold studio-ink inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedTranslationNotice ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {copiedTranslationNotice
                          ? copy.litCopiedTranslationMsg
                          : copy.litCopyTranslationBtn}
                      </span>
                    </button>
                  )}
                </div>

                {result.translationFa && (
                  <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm studio-ink leading-loose">
                    {result.translationFa}
                  </pre>
                )}

                {result.readingNoteFa && (
                  <p className="text-xs studio-ink-muted pt-2 border-t studio-border-subtle leading-relaxed">
                    <strong className="studio-ink">{copy.litReadingNoteLabel}</strong>{' '}
                    {result.readingNoteFa}
                  </p>
                )}
              </div>
            )}

            {result.readingNote && (
              <p className="text-xs sm:text-sm studio-ink-muted leading-relaxed">
                <strong className="studio-ink">{copy.litReadingNoteLabel}</strong>{' '}
                {result.readingNote}
              </p>
            )}

            {/* Rhythm Pulse + Matching Literary Musical Accompaniment Bar */}
            <div className="rounded-xl border studio-border studio-canvas p-3.5 sm:p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Music2 className="w-4 h-4 studio-accent-text shrink-0" />
                  <span className="text-xs sm:text-sm font-bold studio-ink">
                    {copy.litRhythmSectionTitle}
                  </span>
                </div>
                {result.suggestedMusicMood && (
                  <span className="text-xs studio-ink-muted truncate">
                    {result.suggestedMusicMood}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
                <div className="lg:col-span-5">
                  <label htmlFor="lit-bgm-select" className="sr-only">
                    {copy.litTrackSelectLabel}
                  </label>
                  <select
                    id="lit-bgm-select"
                    value={selectedBgmTrackId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSelectedBgmTrackId(nextId);
                      const chosen = PRESET_BGM_TRACKS.find((t) => t.id === nextId);
                      if (chosen) setLiveBpm(chosen.bpm);
                      if (isMusicPlaying && audioRef.current) {
                        audioRef.current.pause();
                        setIsMusicPlaying(false);
                      }
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl border studio-border studio-surface studio-ink text-xs sm:text-sm font-semibold focus:outline-none focus:border-[var(--studio-accent)]"
                  >
                    {curatedLiteraryBgms.map((track) => (
                      <option key={track.id} value={track.id}>
                        {uiLang === 'fa' ? track.titleFa : track.titleEn} ({track.bpm} BPM)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="lg:col-span-3 flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl border studio-border studio-surface">
                  <span className="text-xs font-bold studio-ink-muted">{copy.litBpmLabel}</span>
                  <div className="flex items-center gap-1.5 font-mono tabular-nums text-xs font-bold studio-ink">
                    <button
                      type="button"
                      onClick={() => setLiveBpm((b) => Math.max(48, b - 4))}
                      aria-label="-4 BPM"
                      className="w-7 h-7 rounded-lg border studio-border hover:border-[var(--studio-accent)] cursor-pointer"
                    >
                      -
                    </button>
                    <span className="min-w-[54px] text-center">{liveBpm} BPM</span>
                    <button
                      type="button"
                      onClick={() => setLiveBpm((b) => Math.min(136, b + 4))}
                      aria-label="+4 BPM"
                      className="w-7 h-7 rounded-lg border studio-border hover:border-[var(--studio-accent)] cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleToggleMusicPreview()}
                    disabled={isMusicLoading}
                    className={`flex-1 min-h-[42px] px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      isMusicPlaying
                        ? 'studio-accent-bg border-transparent'
                        : 'studio-border studio-surface hover:border-[var(--studio-accent)] studio-ink'
                    }`}
                  >
                    {isMusicLoading ? (
                      <LoaderCircle className="w-4 h-4 animate-spin" />
                    ) : isMusicPlaying ? (
                      <Square className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4 studio-accent-text" />
                    )}
                    <span>{isMusicPlaying ? copy.litStopMusicBtn : copy.litPlayMusicBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleBeatPulse}
                    className={`flex-1 min-h-[42px] px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      isBeatPlaying
                        ? 'studio-accent-soft border-[var(--studio-accent)]'
                        : 'studio-border studio-surface hover:border-[var(--studio-accent)] studio-ink'
                    }`}
                  >
                    <Drum className="w-4 h-4 studio-accent-text" />
                    <span>{isBeatPlaying ? copy.litStopBeatBtn : copy.litPlayBeatBtn}</span>
                  </button>
                </div>
              </div>

              {/* Quiet Visual Cadence Bars when Meter Beat is Running */}
              {isBeatPlaying && (
                <div className="flex items-center gap-1.5 pt-1" aria-hidden="true">
                  {Array.from({ length: beatTotalSteps }).map((_, idx) => (
                    <div
                      key={idx}
                      className={`h-2 flex-1 rounded-sm transition-colors ${
                        activeBeatStep === idx
                          ? idx === 0
                            ? 'bg-[var(--studio-accent)]'
                            : 'bg-[var(--studio-accent)]/60'
                          : 'bg-[var(--studio-border)]'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Transfer to Audio / Dialogue Studio Buttons */}
            <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t studio-border-subtle">
              <button
                type="button"
                onClick={() => {
                  stopMusicAndBeat();
                  onUseInNarration({
                    text: result.text,
                    voiceId: result.recommendedVoiceId,
                    toneId: result.recommendedToneId,
                    lang: result.lang,
                    bgmTrackId: selectedBgmTrackId,
                  });
                }}
                className="studio-btn-primary px-5 rounded-xl studio-accent-bg text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <Mic className="w-4 h-4" />
                <span>{copy.litSendToSingleWithMusicBtn}</span>
              </button>

              {(result.turns.length > 0 || result.category === 'dialogue' || result.category === 'story') && (
                <button
                  type="button"
                  onClick={() => {
                    stopMusicAndBeat();
                    onUseInDialogue({
                      turns:
                        result.turns.length > 0
                          ? result.turns
                          : result.text
                              .split(/\n{2,}/)
                              .filter((p) => p.trim())
                              .map((p, idx) => ({
                                speaker: idx % 2 === 0 ? ('A' as const) : ('B' as const),
                                text: p.trim(),
                              })),
                      speakerAName: result.speakerAName,
                      speakerBName: result.speakerBName,
                      speakerCName: result.speakerCName,
                      lang: result.lang,
                    });
                  }}
                  className="min-h-[44px] px-4 rounded-xl border studio-border studio-surface-muted hover:border-[var(--studio-accent)] text-xs sm:text-sm font-bold studio-ink inline-flex items-center gap-2 cursor-pointer"
                >
                  <Users className="w-4 h-4 studio-accent-text" />
                  <span>{copy.litSendToDialogueBtn}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
