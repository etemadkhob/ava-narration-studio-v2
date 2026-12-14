import type { UiLanguage } from '../types/narration';

export interface CopyStrings {
  appName: string;
  appTagline: string;
  heroTitle: string;
  heroSubtitle: string;
  studioCleanSubtitle: string;
  heroFeatureVoices: string;
  heroFeatureDialogue: string;
  heroFeatureExport: string;
  navStudio: string;
  navProjects: string;
  navVoices: string;
  navFavorites: string;
  navVisuals: string;
  navVideoAudio: string;
  navHistory: string;
  navReports: string;
  navHelp: string;
  navSettings: string;
  dashDocWizardTitle: string;
  modeSingle: string;
  modeDialogue: string;
  modeLiterary: string;
  generateBtn: string;
  generatingBtn: string;
  cancelGenerateBtn: string;
  generateCancellingNotice: string;
  previewAudioBtn: string;
  playAudio: string;
  pauseAudio: string;
  downloadWavBtn: string;
  downloadMp3Btn: string;
  wordCountUnit: string;
  errorRecoveryHint: string;
  customVoiceCloseBtn: string;
  customVoiceTitle: string;
  customVoiceSubtitle: string;
  customVoiceOpenBtn: string;
  scriptTitle: string;
  scriptPlaceholder: string;
  scriptClearBtn: string;
  scriptSampleBtn: string;
  scriptUploadTxtBtn: string;
  scriptImportUrlBtn: string;
  scriptImportUrlPlaceholder: string;
  scriptLangHintLabel: string;
  hintAuto: string;
  hintFa: string;
  hintEn: string;
  scriptDirectionLabel: string;
  dirAuto: string;
  dirRtl: string;
  dirLtr: string;
  paceLabel: string;
  toneLabel: string;
  voiceSelectLabel: string;
  voicePreviewBtn: string;
  voiceFilterAll: string;
  voiceFilterFa: string;
  voiceFilterEn: string;
  voiceFilterBi: string;
  voiceSearchPlaceholder: string;
  voiceFavoriteAdd: string;
  voiceFavoriteRemove: string;
  dialogueTitle: string;
  dialogueSubtitle: string;
  dialogueTwoSpeakersBtn: string;
  dialogueThreeSpeakersBtn: string;
  dialogueSpeakerA: string;
  dialogueSpeakerB: string;
  dialogueSpeakerC: string;
  dialogueAddTurnBtn: string;
  dialogueAutoFormatBtn: string;
  dialogueSampleBtn: string;
  advisorTitle: string;
  advisorSubtitle: string;
  advisorAnalyzeBtn: string;
  advisorAnalyzingBtn: string;
  advisorApplyBtn: string;
  playerTitle: string;
  playerSubtitle: string;
  playerEmptyTitle: string;
  playerEmptyBody: string;
  playerConfirmDelete: string;
  playerRepairWordBtn: string;
  playerRepairPartBtn: string;
  bgmTitle: string;
  bgmSubtitle: string;
  bgmEnableLabel: string;
  bgmTrackLabel: string;
  bgmVolumeLabel: string;
  bgmDuckLabel: string;
  bgmMixDownloadBtn: string;
  coachTitle: string;
  coachSubtitle: string;
  warmupLaunchBtn: string;
  complexityModeLabel: string;
  complexityBeginner: string;
  complexityBeginnerHint: string;
  complexityAdvanced: string;
  complexityAdvancedHint: string;
  fontSizeLabel: string;
  fontSizeStandard: string;
  fontSizeLarge: string;
  fontSizeXLarge: string;
  themeLabel: string;
  settingsTitle: string;
  settingsSubtitle: string;
  settingsSectionAppearance: string;
  settingsSectionWorkspace: string;
  settingsSectionAudio: string;
  settingsUiLanguageLabel: string;
  settingsDirectionLabel: string;
  settingsAutoPlayLabel: string;
  settingsAutoPlayDesc: string;
  settingsResetBtn: string;
  settingsDoneBtn: string;
  projectsTitle: string;
  projectsSubtitle: string;
  projectsSaveCurrentBtn: string;
  projectsSearchPlaceholder: string;
  projectsEmptyTitle: string;
  projectsEmptyBody: string;
  projectsLoadBtn: string;
  projectsDeleteBtn: string;
  reportsTitle: string;
  reportsSubtitle: string;
  reportsEmptyNotice: string;
  helpTitle: string;
  helpSubtitle: string;
  helpServerStatusLabel: string;
  helpConnected: string;
  helpNotConfigured: string;
  studioHistoryTitle: string;
  studioHistorySubtitle: string;
  studioHistoryViewAll: string;
  studioHistoryRestoreScript: string;
  historyDrawerOpenBtn: string;
  historyDrawerCloseBtn: string;
  historyDelete: string;
  historyEmptyBody: string;
  historyTitle: string;
  historySubtitle: string;
  historyClearAll: string;
  videoAudioTitle: string;
  videoAudioSubtitle: string;
  wizardStep1Label: string;
  wizardStep2Label: string;
  wizardStep3Label: string;
  docStage1Badge: string;
  docStage1Title: string;
  docStage1Subtitle: string;
  docStage1LiveNewsBtn: string;
  docStage1TrendingLiveBtn: string;
  docStage1Refresh5Btn: string;
  docStage1SelectedLabel: string;
  docCatNews: string;
  docCatHistorical: string;
  docCatTrending: string;
  docCatCrime: string;
  docCatUfo: string;
  docNewsFocusAll: string;
  docNewsFocusGlobal: string;
  docNewsFocusScience: string;
  docNewsFocusTech: string;
  docHistFocusAll: string;
  docHistFocusAncient: string;
  docHistFocusColdWar: string;
  docHistFocusExpedition: string;
  docTrendFocusAll: string;
  docTrendFocusAiPrivacy: string;
  docTrendFocusHiddenEconomy: string;
  docTrendFocusInternetMystery: string;
  docUfoFocusAll: string;
  docUfoFocusDeclassified: string;
  docUfoFocusMassSighting: string;
  docUfoFocusRadar: string;
  docTimeFilterLabel: string;
  docTimeAll: string;
  docTimeRecent: string;
  docTime2025_2026: string;
  docTime2020_2024: string;
  docTime2000_2019: string;
  docTime1950_1999: string;
  docTime1900_1949: string;
  docTimeAncient: string;
  docTimeCustomBtn: string;
  docYearFromPlaceholder: string;
  docYearToPlaceholder: string;
  docTimeApplyFetchBtn: string;
  docTimeResetBtn: string;
  docClearTimeBtn: string;
  docClearTopicBtn: string;
  docClearAllBtn: string;
  docTimeNoLocalMatchTitle: string;
  docTimeNoLocalMatchHint: string;
  docFiltersToggleBtn: string;
  docSearchPlaceholder: string;
  docSearchBtn: string;
  docSearchingBtn: string;
  docSearchClearReset: string;
  docSearchResultsFor: string;
  docBestPickBannerTitle: string;
  docSelectBestPickBtn: string;
  docTrendScoreLabel: string;
  docTrendMultiplierLabel?: string;
  docTrendRatioLabel: string;
  docTrendPeakLabel: string;
  docTrendSourcesUnit: string;
  docGroundedSourcesLabel: string;
  docCustomTopicPlaceholder: string;
  docDurationLabel: string;
  docFormatLabel: string;
  docFormatSingle: string;
  docFormatDialogue: string;
  docFormatThreeSpeaker: string;
  docBuildScriptBtn: string;
  docBuildingScript: string;
  docResumeChaptersBtn: string;
  docSequentialPlanTitle: string;
  docSequentialPlanHint: string;
  docSequentialPartsBadge: string;
  docStorySummaryLabel: string;
  docUseCleanScriptBtn: string;
  docTransferDialogueBtn: string;
  docTopicHistoryBtn: string;
  docTopicHistoryTitle: string;
  docTopicHistoryEmpty: string;
  docTopicHistoryHasPlan: string;
  docTopicHistoryRestoreBtn: string;
  docTopicHistorySaveBtn: string;
  docTopicHistorySavedMsg: string;
  docTopicHistoryClearAll: string;
  timelineSectionTitle: string;
  timelineSectionSubtitle: string;
  timelineExtractBtn: string;
  timelineExtractingBtn: string;
  timelineGenerateFromTableBtn: string;
  timelineColSeconds: string;
  timelineColAudioEvent: string;
  timelineColVisualSfx: string;
  timelineAuditionSliceBtn: string;
  timelineAddRowBtn: string;
  timelineApplyToScenesBtn: string;
  timelineEmptyHint: string;
  visualsBeginnerGuide: string;
  visualsTitle: string;
  visualsSubtitle: string;
  visualsNeedsAudioNote: string;
  visualsGenerateBtn: string;
  visualsGenerating: string;
  visualsSurfaceLabel: string;
  visualsSurfaceMapBoard: string;
  visualsSurfacePaperPress: string;
  visualsSurfaceScrapbook: string;
  visualsSurfaceChalk: string;
  visualsSurfaceDigital: string;
  visualsSurfaceMuseum: string;
  visualsSurfaceNoir: string;
  visualsSurfaceMagazine: string;
  visualsEmptyTitle: string;
  visualsEmptyBody: string;
  visualsPlaySyncedBtn: string;
  visualsPauseSyncedBtn: string;
  visualsResyncNowBtn: string;
  visualsRefreshRealPhotosBtn: string;
  visualsPlaybackRateLabel: string;
  visualsExportVideoBtn: string;
  visualsExportingVideo: string;
  visualsSearchPhotoBtn: string;
  visualsPhotoSearchPlaceholder: string;
  visualsUploadPhotoBtn: string;
  visualsClearPhotoBtn: string;
  visualsDeleteSceneBtn: string;
  visualsDownloadPngBtn: string;
  visualsSceneStartLabel: string;
  visualsSceneEndLabel: string;
  litStudioTitle: string;
  litStudioSubtitle: string;
  litCatPoetry: string;
  litCatProse: string;
  litCatStory: string;
  litCatDialogue: string;
  litLangLabel: string;
  litFormLabel: string;
  litMeterLabel: string;
  litMeterAuto: string;
  litMeterGuideBtn: string;
  litMeterPatternLabel: string;
  litMeterScansionLabel: string;
  litFormArchitectureTitle: string;
  litFormRhymeLabel: string;
  litFormMeterPairingLabel: string;
  litFormMeterLockedBadge: string;
  litFormApplyMeterBtn: string;
  litMuseLabel: string;
  litCustomMusePlaceholder: string;
  litTopicLabel: string;
  litTopicPlaceholder: string;
  litLengthLabel: string;
  litLengthShort: string;
  litLengthMedium: string;
  litLengthLong: string;
  litHarakatLabel: string;
  litHarakatNone: string;
  litHarakatEzafe: string;
  litHarakatFull: string;
  litSpeakersLabel: string;
  litComposeBtn: string;
  litComposingBtn: string;
  litPolishHarakatBtn: string;
  litPolishingHarakatBtn: string;
  litCopyBtn: string;
  litCopiedMsg: string;
  litCopyTranslationBtn: string;
  litCopiedTranslationMsg: string;
  litTranslationFaTitle: string;
  litPersianCompanionBadge: string;
  litReadingNoteLabel: string;
  litViewEditBtn: string;
  litViewEditorialBtn: string;
  litGeneratedBlueprintLabel: string;
  litRhythmSectionTitle: string;
  litBpmLabel: string;
  litTrackSelectLabel: string;
  litPlayBeatBtn: string;
  litStopBeatBtn: string;
  litPlayMusicBtn: string;
  litStopMusicBtn: string;
  litSendToSingleWithMusicBtn: string;
  litSendToDialogueBtn: string;
  litTrendSuggestBtn: string;
  litTrendSuggestLoading: string;
  litTrendSectionTitle: string;
  litTrendRefreshBtn: string;
  litTrendCloseBtn: string;
  litTrendGroundedBadge: string;
  litTrendRatioLabel: string;
  litTrendPeakSummary: string;
  litTrendSourcesUnit: string;
  footerCreatorLabel: string;
}

const FA_COPY: CopyStrings = {
  appName: 'استودیو آوا',
  appTagline: 'تبدیل متن به نریشن دوزبانه',
  heroTitle: 'استودیو تبدیل متن به نریشن دوزبانه',
  heroSubtitle:
    'متن فارسی، انگلیسی یا ترکیبی خود را بنویسید، با گوینده حرفه‌ای هوشمند بررسی کنید و صدای استودیویی با کیفیت بالا بشنوید و خروجی بگیرید.',
  studioCleanSubtitle: 'محیط یکپارچه تولید نریشن، دیالوگ چندگوینده، ادبیات و مستندسازی',
  heroFeatureVoices: 'کیفیت صدای استودیویی',
  heroFeatureDialogue: 'پشتیبانی از زبان‌های مختلف',
  heroFeatureExport: 'تولید سریع و آسان',
  navStudio: 'استودیو اصلی',
  navProjects: 'پروژه‌های من',
  navVoices: 'بانک صداها',
  navFavorites: 'صداهای محبوب',
  navVisuals: 'بوم و ویدیوی مستند',
  navVideoAudio: 'جداکننده صدا از فیلم',
  navHistory: 'تاریخچه تولید',
  navReports: 'آمار و گزارش‌ها',
  navHelp: 'سوالات متداول',
  navSettings: 'تنظیمات پیشرفته',
  dashDocWizardTitle: 'مستندساز هوشمند',
  modeSingle: 'نریشن تک‌گوینده',
  modeDialogue: 'دیالوگ دو یا سه‌نفره',
  modeLiterary: 'استودیو ادبی و شعر',
  generateBtn: 'تولید نریشن',
  generatingBtn: 'در حال تولید صدا...',
  cancelGenerateBtn: 'توقف / لغو',
  generateCancellingNotice: 'در حال توقف عملیات تولید صدا...',
  previewAudioBtn: 'پیشنمایش صدا',
  playAudio: 'پخش صدا',
  pauseAudio: 'توقف پخش',
  downloadWavBtn: 'دانلود WAV',
  downloadMp3Btn: 'دانلود MP3',
  wordCountUnit: 'کلمه',
  errorRecoveryHint: 'لطفاً اتصال یا متن را بررسی کرده و دوباره تلاش کنید.',
  customVoiceCloseBtn: 'بستن',
  customVoiceTitle: 'ساخت گوینده سفارشی',
  customVoiceSubtitle: 'نمونه صوتی ضبط یا آپلود کنید تا لحن و ویژگی‌های آن تحلیل شود.',
  customVoiceOpenBtn: 'ساخت صدای سفارشی',
  scriptTitle: 'ورودی متن نریشن',
  scriptPlaceholder: 'متن فارسی، انگلیسی یا دوزبانه خود را اینجا وارد کنید...',
  scriptClearBtn: 'پاک کردن',
  scriptSampleBtn: 'نمونه متن پیشنهادی',
  scriptUploadTxtBtn: 'آپلود فایل متنی',
  scriptImportUrlBtn: 'دریافت از لینک',
  scriptImportUrlPlaceholder: 'آدرس مقاله یا خبر (https://...)',
  scriptLangHintLabel: 'زبان متن',
  hintAuto: 'خودکار (دوزبانه)',
  hintFa: 'فارسی',
  hintEn: 'انگلیسی',
  scriptDirectionLabel: 'جهت نگارش',
  dirAuto: 'خودکار',
  dirRtl: 'راست‌به‌چپ',
  dirLtr: 'چپ‌به‌چپ',
  paceLabel: 'سرعت گفتار',
  toneLabel: 'لحن اجرا',
  voiceSelectLabel: 'انتخاب گوینده',
  voicePreviewBtn: 'شنیدن نمونه',
  voiceFilterAll: 'همه صداها',
  voiceFilterFa: 'فارسی',
  voiceFilterEn: 'انگلیسی',
  voiceFilterBi: 'دوزبانه',
  voiceSearchPlaceholder: 'جستجو در نام یا ویژگی گوینده...',
  voiceFavoriteAdd: 'افزودن به محبوب‌ها',
  voiceFavoriteRemove: 'حذف از محبوب‌ها',
  dialogueTitle: 'کارگردانی دیالوگ چندگوینده',
  dialogueSubtitle: 'نوبت‌های گفتگو بین دو یا سه گوینده را با صدای مجزا بسازید.',
  dialogueTwoSpeakersBtn: 'دو گوینده (A / B)',
  dialogueThreeSpeakersBtn: 'سه گوینده (A / B / C)',
  dialogueSpeakerA: 'گوینده اول (A)',
  dialogueSpeakerB: 'گوینده دوم (B)',
  dialogueSpeakerC: 'گوینده سوم (C)',
  dialogueAddTurnBtn: 'افزودن نوبت جدید',
  dialogueAutoFormatBtn: 'تبدیل خودکار متن به دیالوگ',
  dialogueSampleBtn: 'نمونه دیالوگ',
  advisorTitle: 'مشاور هوشمند کارگردانی متن',
  advisorSubtitle: 'پیشنهاد خودکار گوینده، لحن، سرعت و موسیقی زمینه متناسب با متن.',
  advisorAnalyzeBtn: 'تحلیل و پیشنهاد هوشمند',
  advisorAnalyzingBtn: 'در حال تحلیل متن...',
  advisorApplyBtn: 'اعمال پیشنهادات در استودیو',
  playerTitle: 'پخش‌کننده و ویرایشگر تلفظ مستر',
  playerSubtitle: 'پخش بخش‌ها، اصلاح تلفظ هر واژه و خروجی WAV / MP3 با کیفیت استودیویی.',
  playerEmptyTitle: 'هنوز صدایی تولید نشده است',
  playerEmptyBody: 'متن خود را بنویسید، گوینده را برگزینید و دکمه «تولید نریشن» را بزنید.',
  playerConfirmDelete: 'تأیید حذف',
  playerRepairWordBtn: 'اصلاح تلفظ این بخش',
  playerRepairPartBtn: 'بازتولید این قسمت',
  bgmTitle: 'موسیقی زمینه و میکس استودیویی',
  bgmSubtitle: 'افزودن موسیقی ملایم با کاهش خودکار صدا حین گفتار (Auto-Ducking).',
  bgmEnableLabel: 'فعال‌سازی موسیقی زمینه در میکس',
  bgmTrackLabel: 'انتخاب قطعه موسیقی',
  bgmVolumeLabel: 'بلندی موسیقی زمینه',
  bgmDuckLabel: 'میزان کاهش هنگام گفتار',
  bgmMixDownloadBtn: 'دانلود میکس نهایی با موسیقی',
  coachTitle: 'گوینده حرفه‌ای هوشمند',
  coachSubtitle:
    'بررسی جامع املایی و گرامری، اعراب و تقطیع هجایی، کارگردانی نفس و لحن، تمرین ۲ دقیقه‌ای گرم‌کردن صدا و تحلیلگر صوتی اجرا.',
  warmupLaunchBtn: 'تمرین ۲ دقیقه‌ای گرم‌کردن صدا و تنفس',
  complexityModeLabel: 'حالت میز کار',
  complexityBeginner: 'حالت روان و متمرکز',
  complexityBeginnerHint: 'نمایش ابزارهای ضروری برای تولید سریع نریشن و مستند',
  complexityAdvanced: 'حالت پیشرفته کارگردانی',
  complexityAdvancedHint: 'دسترسی کامل به جدول زمان‌بندی، اعراب دستی و کنترل‌های دقیق',
  fontSizeLabel: 'اندازه قلم',
  fontSizeStandard: 'معمولی',
  fontSizeLarge: 'بزرگ',
  fontSizeXLarge: 'خیلی بزرگ',
  themeLabel: 'پوسته رنگی استودیو',
  settingsTitle: 'تنظیمات محیط استودیو',
  settingsSubtitle: 'زبان، پوسته رنگی، ابعاد نوشتار و رفتار پخش را تنظیم کنید.',
  settingsSectionAppearance: 'ظاهر و خوانایی',
  settingsSectionWorkspace: 'میز کار و ویرایشگر',
  settingsSectionAudio: 'صدا و پخش خودکار',
  settingsUiLanguageLabel: 'زبان رابط کاربری',
  settingsDirectionLabel: 'جهت پیش‌فرض ویرایشگر',
  settingsAutoPlayLabel: 'پخش خودکار پس از تولید',
  settingsAutoPlayDesc: 'بلافاصله پس از پایان سنتز، نریشن به صورت خودکار پخش شود.',
  settingsResetBtn: 'بازگشت به پیش‌فرض',
  settingsDoneBtn: 'ذخیره و بستن',
  projectsTitle: 'پروژه‌های ذخیره‌شده',
  projectsSubtitle: 'نسخه‌های ذخیره‌شده از متن‌ها، دیالوگ‌ها و تنظیمات گوینده شما.',
  projectsSaveCurrentBtn: 'ذخیره پروژه فعلی',
  projectsSearchPlaceholder: 'جستجو در عنوان یا متن پروژه‌ها...',
  projectsEmptyTitle: 'هنوز پروژه‌ای ذخیره نشده است',
  projectsEmptyBody: 'از دکمه بالا پروژه فعلی استودیو را ذخیره کنید تا همیشه در دسترس باشد.',
  projectsLoadBtn: 'باز کردن در استودیو',
  projectsDeleteBtn: 'حذف پروژه',
  reportsTitle: 'گزارش واقعی تولیدات شما',
  reportsSubtitle: 'آمار دقیق محاسبه‌شده صرفاً از تاریخچه واقعی نریشن‌ها و پروژه‌های شما.',
  reportsEmptyNotice: 'پس از تولید اولین نریشن، گزارش‌های واقعی مدت زمان و صداها اینجا نمایش داده می‌شود.',
  helpTitle: 'راهنما و وضعیت سرور استودیو',
  helpSubtitle: 'پاسخ پرسش‌های رایج دوزبانه و بررسی اتصال موتور تولید صدا.',
  helpServerStatusLabel: 'وضعیت اتصال موتور تولید گفتار',
  helpConnected: 'متصل و آماده تولید نریشن',
  helpNotConfigured: 'کلید سرور پیکربندی نشده است',
  studioHistoryTitle: 'تاریخچه سریع استودیو',
  studioHistorySubtitle: 'آخرین نریشن‌های تولیدشده با امکان بازیابی فوری متن و دانلود',
  studioHistoryViewAll: 'مشاهده همه تاریخچه',
  studioHistoryRestoreScript: 'بازیابی متن در استودیو',
  historyDrawerOpenBtn: 'باز کردن کشو',
  historyDrawerCloseBtn: 'بستن کشو',
  historyDelete: 'حذف مورد',
  historyEmptyBody: 'هنوز نریشنی در تاریخچه این مرورگر ثبت نشده است.',
  historyTitle: 'آرشیو کامل تاریخچه نریشن‌ها',
  historySubtitle: 'پخش، دانلود مجدد WAV/MP3 یا بازیابی متن تمام فایل‌های تولیدشده.',
  historyClearAll: 'پاک کردن کل تاریخچه',
  videoAudioTitle: 'جداکننده و مبدل صدا از ویدیو',
  videoAudioSubtitle: 'از فایل ویدیویی یا صوتی ترک استاندارد WAV استخراج کنید یا مستقیماً گوینده بسازید.',
  wizardStep1Label: '۱. موضوع و زمان',
  wizardStep2Label: '۲. متن و گوینده',
  wizardStep3Label: '۳. بوم و ویدیو',
  docStage1Badge: 'مرحله ۱ · انتخاب موضوع و زمان مستند',
  docStage1Title: 'انتخاب یا جستجوی موضوع، بازه تاریخی و ساختار اجرایی مستند',
  docStage1Subtitle:
    'موضوعات روز و تاریخی را با اعداد دقیق ترند ببینید، بازه سال را فیلتر کنید و سناریوی استاندارد بخش‌بندی‌شده (حداکثر ۲ دقیقه به ازای هر بخش) تحویل بگیرید.',
  docStage1LiveNewsBtn: 'خبرهای داغ و زنده امروز',
  docStage1TrendingLiveBtn: 'پربازدیدترین ترندهای امروز',
  docStage1Refresh5Btn: 'به‌روزرسانی ۵ موضوع',
  docStage1SelectedLabel: 'موضوع انتخاب‌شده:',
  docCatNews: 'اخبار و فناوری',
  docCatHistorical: 'تاریخی و باستان',
  docCatTrending: 'ترندها و معماهای وب',
  docCatCrime: 'پرونده جنایی واقعی',
  docCatUfo: 'ناشناخته‌ها و UAP',
  docNewsFocusAll: 'همه حوزه‌ها',
  docNewsFocusGlobal: 'جهان و ژئوپلیتیک',
  docNewsFocusScience: 'علم و کشفیات',
  docNewsFocusTech: 'فناوری و سایبری',
  docHistFocusAll: 'همه دوره‌ها',
  docHistFocusAncient: 'باستان و تمدن‌ها',
  docHistFocusColdWar: 'جنگ سرد و معاصر',
  docHistFocusExpedition: 'اکتشافات گمشده',
  docTrendFocusAll: 'همه ترندها',
  docTrendFocusAiPrivacy: 'هوش مصنوعی و حریم خصوصی',
  docTrendFocusHiddenEconomy: 'اقتصاد پنهان',
  docTrendFocusInternetMystery: 'معماهای اینترنتی',
  docUfoFocusAll: 'همه پرونده‌ها',
  docUfoFocusDeclassified: 'اسناد محرمانه',
  docUfoFocusMassSighting: 'رؤیت جمعی',
  docUfoFocusRadar: 'رادار و صوتی',
  docTimeFilterLabel: 'فیلتر زمان و سال',
  docTimeAll: 'همه زمان‌ها',
  docTimeRecent: 'ترندهای روز و زنده',
  docTime2025_2026: '۲۰۲۵ – ۲۰۲۶ (۱۴۰۴)',
  docTime2020_2024: '۲۰۲۰ – ۲۰۲۴',
  docTime2000_2019: '۲۰۰۰ – ۲۰۱۹',
  docTime1950_1999: '۱۹۵۰ – ۱۹۹۹',
  docTime1900_1949: '۱۹۰۰ – ۱۹۴۹',
  docTimeAncient: 'پیش از ۱۹۰۰ / باستان',
  docTimeCustomBtn: 'بازه سال دلخواه',
  docYearFromPlaceholder: 'از سال (مثلاً 1979 یا 1357)',
  docYearToPlaceholder: 'تا سال (مثلاً 2026)',
  docTimeApplyFetchBtn: 'دریافت موضوعات این بازه',
  docTimeResetBtn: 'بازنشانی زمان',
  docClearTimeBtn: 'پاک کردن فیلتر زمان',
  docClearTopicBtn: 'پاک کردن موضوع',
  docClearAllBtn: 'پاک کردن همه',
  docTimeNoLocalMatchTitle: 'در فهرست فعلی موردی برای این بازه زمانی یافت نشد.',
  docTimeNoLocalMatchHint: 'روی دکمه «دریافت موضوعات این بازه» کلیک کنید تا پرونده‌های واقعی آن سال‌ها جستجو شود.',
  docFiltersToggleBtn: 'فیلترهای دوره و زمان',
  docSearchPlaceholder: 'جستجوی موضوع خاص (مثلاً: تخت جمشید، هوش مصنوعی، کشتی گمشده...)',
  docSearchBtn: 'جستجو',
  docSearchingBtn: 'در حال جستجو...',
  docSearchClearReset: 'پاک کردن جستجو',
  docSearchResultsFor: 'نتایج جستجو برای:',
  docBestPickBannerTitle: 'پیشنهاد هوشمند با بالاترین امتیاز ترند',
  docSelectBestPickBtn: 'انتخاب این موضوع',
  docTrendScoreLabel: 'امتیاز ترند',
  docTrendMultiplierLabel: 'نسبت رشد',
  docTrendRatioLabel: 'نسبت رشد جستجو',
  docTrendPeakLabel: 'موج بازتاب',
  docTrendSourcesUnit: 'منبع مستند',
  docGroundedSourcesLabel: 'منابع تأییدشده وب:',
  docCustomTopicPlaceholder: 'عنوان دلخواه مستند خود را بنویسید یا از بالا برگزینید...',
  docDurationLabel: 'زمان هدف مستند (دقیقه)',
  docFormatLabel: 'فرمت اجرا',
  docFormatSingle: 'تک‌گوینده روایی',
  docFormatDialogue: 'دو گوینده گفتگو',
  docFormatThreeSpeaker: 'سه گوینده تحلیلی',
  docBuildScriptBtn: 'ساخت سناریوی مستند',
  docBuildingScript: 'در حال تدوین بخش‌به‌بخش سناریو...',
  docResumeChaptersBtn: 'ادامه تولید بخش‌های باقیمانده',
  docSequentialPlanTitle: 'برنامه تولید فصل‌به‌فصل (ساختار حداکثر ۲ دقیقه در هر بخش)',
  docSequentialPlanHint: 'متن هر بخش زیر به صورت پیوسته تولید و به هم متصل می‌شود تا صدای نهایی بدون افت کیفیت ساخته شود.',
  docSequentialPartsBadge: 'بخش‌های استاندارد ۲ دقیقه‌ای',
  docStorySummaryLabel: 'متن نهایی آماده انتقال به استودیو',
  docUseCleanScriptBtn: 'انتقال متن به نریشن تک‌گوینده',
  docTransferDialogueBtn: 'انتقال به دیالوگ چندگوینده',
  docTopicHistoryBtn: 'آرشیو موضوعات قبلی',
  docTopicHistoryTitle: 'موضوعات و سناریوهای ذخیره‌شده قبلی',
  docTopicHistoryEmpty: 'هنوز موضوعی در آرشیو مستند ذخیره نشده است.',
  docTopicHistoryHasPlan: 'دارای سناریوی کامل',
  docTopicHistoryRestoreBtn: 'بازیابی',
  docTopicHistorySaveBtn: 'ذخیره در آرشیو',
  docTopicHistorySavedMsg: 'ذخیره شد!',
  docTopicHistoryClearAll: 'پاک کردن آرشیو',
  timelineSectionTitle: 'جدول زمان‌بندی صوت و تصویر (اختیاری / قابل ویرایش)',
  timelineSectionSubtitle: 'رویدادهای صوتی و افکت‌های هر ثانیه را استخراج و روی صحنه‌ها همگام کنید.',
  timelineExtractBtn: 'استخراج خودکار جدول زمان‌بندی',
  timelineExtractingBtn: 'در حال تحلیل صوت و متن...',
  timelineGenerateFromTableBtn: 'تولید صحنه‌ها از روی جدول',
  timelineColSeconds: 'بازه (ثانیه)',
  timelineColAudioEvent: 'رویداد گفتار و روایت',
  timelineColVisualSfx: 'نمای بصری و افکت',
  timelineAuditionSliceBtn: 'شنیدن این بازه',
  timelineAddRowBtn: 'افزودن ردیف زمان',
  timelineApplyToScenesBtn: 'اعمال تغییرات جدول روی صحنه‌ها',
  timelineEmptyHint: 'برای کنترل دقیق ثانیه‌به‌ثانیه، دکمه «استخراج خودکار جدول زمان‌بندی» را بزنید.',
  visualsBeginnerGuide:
    'ابتدا نریشن را تولید کنید، سپس با یک کلیک صحنه‌های تصویری هماهنگ با صدای خود را بسازید و ویدیو را دقیقاً بر اساس سرعت انتخاب‌شده دانلود کنید.',
  visualsTitle: 'بوم بصری و استوری‌برد ویدیوی مستند (HD)',
  visualsSubtitle: 'انتخاب سبک هنری، عکس‌های واقعی آرشیوی، سرعت پخش صوت و خروجی مستقیم ویدیو.',
  visualsNeedsAudioNote: 'هنوز صدایی تولید نشده است؛ برای همگام‌سازی دقیق تصویر و صدا ابتدا در استودیو نریشن را بسازید.',
  visualsGenerateBtn: 'تولید خودکار صحنه‌ها و بوم بصری',
  visualsGenerating: 'در حال طراحی صحنه‌ها و دریافت عکس...',
  visualsSurfaceLabel: 'سبک و قالب بصری',
  visualsSurfaceMapBoard: 'نقشه تحقیقاتی',
  visualsSurfacePaperPress: 'نشریه آرشیوی',
  visualsSurfaceScrapbook: 'پرونده اسکرپ‌بوک',
  visualsSurfaceChalk: 'تخته پرونده تیره',
  visualsSurfaceDigital: 'تایم‌لاین دیجیتال',
  visualsSurfaceMuseum: 'گالری موزه',
  visualsSurfaceNoir: 'سینمای نوار',
  visualsSurfaceMagazine: 'مجله تحریریه مدرن',
  visualsEmptyTitle: 'صحنه‌ای برای نمایش ساخته نشده است',
  visualsEmptyBody: 'متن نریشن خود را آماده کنید و روی «تولید خودکار صحنه‌ها» بزنید تا تصاویر و پارتیتور بصری آماده شود.',
  visualsPlaySyncedBtn: 'پخش همگام با صدا',
  visualsPauseSyncedBtn: 'توقف پخش همگام',
  visualsResyncNowBtn: 'همگام‌سازی دقیق زمان‌ها',
  visualsRefreshRealPhotosBtn: 'دریافت عکس‌های آرشیوی واقعی',
  visualsPlaybackRateLabel: 'سرعت صوت و ویدیو',
  visualsExportVideoBtn: 'خروجی ویدیو (هماهنگ با سرعت صوت)',
  visualsExportingVideo: 'در حال رندر ویدیو',
  visualsSearchPhotoBtn: 'جستجوی عکس واقعی',
  visualsPhotoSearchPlaceholder: 'عبارت جستجو (انگلیسی یا فارسی)...',
  visualsUploadPhotoBtn: 'آپلود عکس دلخواه',
  visualsClearPhotoBtn: 'حذف عکس',
  visualsDeleteSceneBtn: 'حذف این صحنه',
  visualsDownloadPngBtn: 'دانلود تصویر HD',
  visualsSceneStartLabel: 'شروع صحنه',
  visualsSceneEndLabel: 'پایان صحنه',
  litStudioTitle: 'استودیو تخصصی ادبیات، شعر و دکلمه',
  litStudioSubtitle:
    'سرایش و نگارش حرفه‌ای شعر کلاسیک و نو، نثر ادبی، داستان و نمایشنامه همراه با وزن عروضی، اعراب، مترونوم زنده و موسیقی هم‌نوا.',
  litCatPoetry: 'شعر و غزل و حماسه',
  litCatProse: 'نثر و دل‌نوشته فاخر',
  litCatStory: 'داستان کوتاه و تمثیل',
  litCatDialogue: 'نمایشنامه و گفت‌وگوی ادبی',
  litLangLabel: 'زبان اثر',
  litFormLabel: 'قالب ادبی',
  litMeterLabel: 'وزن عروضی / ریتم',
  litMeterAuto: 'انتخاب هوشمند وزن متناسب',
  litMeterGuideBtn: 'راهنمای اوزان و تقطیع',
  litMeterPatternLabel: 'ارکان عروضی:',
  litMeterScansionLabel: 'نمونه تقطیع:',
  litFormArchitectureTitle: 'معماری ساختاری این قالب ادبی',
  litFormRhymeLabel: 'آرایش قافیه:',
  litFormMeterPairingLabel: 'وزن پیشنهادی اصیل:',
  litFormMeterLockedBadge: 'قفل روی وزن کلاسیک قالب',
  litFormApplyMeterBtn: 'تنظیم روی وزن اصلی قالب',
  litMuseLabel: 'سبک و الهام ادبی (اختیاری)',
  litCustomMusePlaceholder: 'یا نام شاعر/نویسنده دلخواه را بنویسید (مثلاً: حافظ، شاملو، سعدی...)',
  litTopicLabel: 'موضوع، بن‌مایه یا تصویر آغازین',
  litTopicPlaceholder: 'موضوع اثر ادبی خود را بنویسید یا از پیشنهادهای ترند کمک بگیرید...',
  litLengthLabel: 'حجم و طول اثر',
  litLengthShort: 'کوتاه و موجز',
  litLengthMedium: 'استاندارد',
  litLengthLong: 'مفصل و کامل',
  litHarakatLabel: 'سطح اعراب و علامت‌گذاری آوایی',
  litHarakatNone: 'بدون اعراب',
  litHarakatEzafe: 'کسره اضافه و کلیدواژه‌ها',
  litHarakatFull: 'اعراب‌گذاری کامل دکلمه',
  litSpeakersLabel: 'تعداد گوینده‌های نمایشنامه',
  litComposeBtn: 'آفرینش اثر ادبی',
  litComposingBtn: 'در حال سرایش و پردازش...',
  litPolishHarakatBtn: 'اصلاح اعراب و بررسی وزن',
  litPolishingHarakatBtn: 'در حال بررسی عروض و اعراب...',
  litCopyBtn: 'کپی متن اثر',
  litCopiedMsg: 'کپی شد!',
  litCopyTranslationBtn: 'کپی ترجمه فارسی',
  litCopiedTranslationMsg: 'ترجمه کپی شد!',
  litTranslationFaTitle: 'ترجمه ادبی همراه به فارسی',
  litPersianCompanionBadge: 'همراه فارسی دوزبانه',
  litReadingNoteLabel: 'نکته اجرایی و خوانش:',
  litViewEditBtn: 'حالت ویرایش متن',
  litViewEditorialBtn: 'نمای تحریریه',
  litGeneratedBlueprintLabel: 'ساختار و نقشه وزن اثر',
  litRhythmSectionTitle: 'هم‌نوایی موسیقی و مترونوم وزن',
  litBpmLabel: 'تندای ریتم (BPM)',
  litTrackSelectLabel: 'قطعه موسیقی زمینه',
  litPlayBeatBtn: 'پخش ضرب عروضی',
  litStopBeatBtn: 'توقف ضرب',
  litPlayMusicBtn: 'پخش پیش‌نمایش موسیقی',
  litStopMusicBtn: 'توقف موسیقی',
  litSendToSingleWithMusicBtn: 'ارسال به نریشن با موسیقی پیشنهادی',
  litSendToDialogueBtn: 'ارسال به دیالوگ چندگوینده',
  litTrendSuggestBtn: 'پیشنهاد موضوعات ترند روز',
  litTrendSuggestLoading: 'در حال واکاوی ترندهای روز...',
  litTrendSectionTitle: 'پیشنهادهای هوشمند ترند و پربازدید ادبی',
  litTrendRefreshBtn: 'تازه‌سازی ایده‌ها',
  litTrendCloseBtn: 'بستن',
  litTrendGroundedBadge: 'مستند به جستجوی روز',
  litTrendRatioLabel: 'نسبت رشد',
  litTrendPeakSummary: 'موج بازتاب',
  litTrendSourcesUnit: 'منبع',
  footerCreatorLabel: 'سازنده : Dr.Hamid',
};

const EN_COPY: CopyStrings = {
  appName: 'Ava Narration Studio',
  appTagline: 'Bilingual Voice & Narration Production',
  heroTitle: 'Bilingual AI Text-to-Speech & Narration Studio',
  heroSubtitle:
    'Write Persian, English, or mixed scripts, run a complete Voice Coach audit, and render natural studio narration with synced documentary visuals.',
  studioCleanSubtitle: 'Unified workspace for single voiceovers, multi-speaker dialogue, literature & video',
  heroFeatureVoices: 'Studio Voice Quality',
  heroFeatureDialogue: 'Multi-Language Support',
  heroFeatureExport: 'Fast Clean Export',
  navStudio: 'Main Studio',
  navProjects: 'My Projects',
  navVoices: 'Voice Bank',
  navFavorites: 'Favorite Voices',
  navVisuals: 'Documentary Visuals',
  navVideoAudio: 'Video to Audio',
  navHistory: 'History',
  navReports: 'Reports & Stats',
  navHelp: 'Help & Status',
  navSettings: 'Advanced Settings',
  dashDocWizardTitle: 'Smart Doc Wizard',
  modeSingle: 'Single Narrator',
  modeDialogue: 'Multi-Speaker Dialogue',
  modeLiterary: 'Literary & Poetry Studio',
  generateBtn: 'Generate Narration',
  generatingBtn: 'Synthesizing Audio...',
  cancelGenerateBtn: 'Stop / Cancel',
  generateCancellingNotice: 'Stopping narration synthesis...',
  previewAudioBtn: 'Voice Preview',
  playAudio: 'Play Audio',
  pauseAudio: 'Pause Audio',
  downloadWavBtn: 'Download WAV',
  downloadMp3Btn: 'Download MP3',
  wordCountUnit: 'words',
  errorRecoveryHint: 'Please review your text or connection and try again.',
  customVoiceCloseBtn: 'Close',
  customVoiceTitle: 'Custom Voice Builder',
  customVoiceSubtitle: 'Record or upload a voice sample to analyze tone and save a reusable narrator.',
  customVoiceOpenBtn: 'Build Custom Voice',
  scriptTitle: 'Narration Script Input',
  scriptPlaceholder: 'Write your Persian, English, or bilingual narration script here...',
  scriptClearBtn: 'Clear',
  scriptSampleBtn: 'Load Sample',
  scriptUploadTxtBtn: 'Upload Text File',
  scriptImportUrlBtn: 'Import from URL',
  scriptImportUrlPlaceholder: 'Article URL (https://...)',
  scriptLangHintLabel: 'Script Language',
  hintAuto: 'Auto (Bilingual)',
  hintFa: 'Persian',
  hintEn: 'English',
  scriptDirectionLabel: 'Text Direction',
  dirAuto: 'Auto',
  dirRtl: 'RTL',
  dirLtr: 'LTR',
  paceLabel: 'Speaking Pace',
  toneLabel: 'Delivery Tone',
  voiceSelectLabel: 'Select Narrator',
  voicePreviewBtn: 'Listen Sample',
  voiceFilterAll: 'All Voices',
  voiceFilterFa: 'Persian',
  voiceFilterEn: 'English',
  voiceFilterBi: 'Bilingual',
  voiceSearchPlaceholder: 'Search voices by name or style...',
  voiceFavoriteAdd: 'Add to Favorites',
  voiceFavoriteRemove: 'Remove Favorite',
  dialogueTitle: 'Multi-Speaker Dialogue Director',
  dialogueSubtitle: 'Build natural 2-speaker or 3-speaker conversations with distinct voices.',
  dialogueTwoSpeakersBtn: '2 Speakers (A / B)',
  dialogueThreeSpeakersBtn: '3 Speakers (A / B / C)',
  dialogueSpeakerA: 'Speaker A',
  dialogueSpeakerB: 'Speaker B',
  dialogueSpeakerC: 'Speaker C',
  dialogueAddTurnBtn: 'Add Turn',
  dialogueAutoFormatBtn: 'Auto-Split Script into Turns',
  dialogueSampleBtn: 'Load Sample Dialogue',
  advisorTitle: 'Smart Directing Advisor',
  advisorSubtitle: 'Recommend ideal narrator, tone, pace, and background music for your script.',
  advisorAnalyzeBtn: 'Analyze & Suggest',
  advisorAnalyzingBtn: 'Analyzing...',
  advisorApplyBtn: 'Apply Suggestions',
  playerTitle: 'Master Audio Player & Pronunciation Editor',
  playerSubtitle: 'Audition parts, click any word to refine pronunciation, and export studio WAV/MP3.',
  playerEmptyTitle: 'No audio generated yet',
  playerEmptyBody: 'Enter your script, select a voice, and click Generate Narration.',
  playerConfirmDelete: 'Confirm Delete',
  playerRepairWordBtn: 'Fix Word Pronunciation',
  playerRepairPartBtn: 'Regenerate Part',
  bgmTitle: 'Background Music & Auto-Duck Mix',
  bgmSubtitle: 'Blend ambient music underneath your narration with smooth auto-ducking.',
  bgmEnableLabel: 'Include background music in mix',
  bgmTrackLabel: 'Background Track',
  bgmVolumeLabel: 'Music Volume',
  bgmDuckLabel: 'Speech Ducking',
  bgmMixDownloadBtn: 'Download Final Mixed Track',
  coachTitle: 'AI Voice Coach & Script Director',
  coachSubtitle:
    'Complete spelling, ZWNJ, grammar, syllabic breakdown, breath pacing, 2-minute vocal warm-up, and live acoustic delivery diagnostics.',
  warmupLaunchBtn: '2-Min Vocal & Breath Warm-Up',
  complexityModeLabel: 'Workspace Mode',
  complexityBeginner: 'Focused Mode',
  complexityBeginnerHint: 'Clean controls for fast voiceovers and documentaries',
  complexityAdvanced: 'Pro Director Mode',
  complexityAdvancedHint: 'Full access to timeline tables, harakat marks & granular tweaks',
  fontSizeLabel: 'Font Size',
  fontSizeStandard: 'Standard',
  fontSizeLarge: 'Large',
  fontSizeXLarge: 'Extra Large',
  themeLabel: 'Studio Color Theme',
  settingsTitle: 'Studio Workspace Settings',
  settingsSubtitle: 'Configure language, palette theme, font scale, and playback behavior.',
  settingsSectionAppearance: 'Appearance & Readability',
  settingsSectionWorkspace: 'Workspace & Editor',
  settingsSectionAudio: 'Audio & Auto-Play',
  settingsUiLanguageLabel: 'Interface Language',
  settingsDirectionLabel: 'Default Script Direction',
  settingsAutoPlayLabel: 'Auto-Play After Synthesis',
  settingsAutoPlayDesc: 'Play narration immediately once synthesis finishes.',
  settingsResetBtn: 'Reset Defaults',
  settingsDoneBtn: 'Save & Close',
  projectsTitle: 'Saved Projects',
  projectsSubtitle: 'Reopen your saved scripts, dialogue turns, and narrator casts anytime.',
  projectsSaveCurrentBtn: 'Save Current Project',
  projectsSearchPlaceholder: 'Search saved projects...',
  projectsEmptyTitle: 'No saved projects yet',
  projectsEmptyBody: 'Save your current workspace above so you can return to it later.',
  projectsLoadBtn: 'Open in Studio',
  projectsDeleteBtn: 'Delete',
  reportsTitle: 'Production Analytics',
  reportsSubtitle: 'Real metrics computed strictly from your recorded sessions and projects.',
  reportsEmptyNotice: 'Generate your first narration to view real audio duration and narrator stats.',
  helpTitle: 'Help & Server Status',
  helpSubtitle: 'Frequently asked questions and live synthesis engine status.',
  helpServerStatusLabel: 'Synthesis Engine Status',
  helpConnected: 'Connected & Ready',
  helpNotConfigured: 'Server API Key Not Configured',
  studioHistoryTitle: 'Quick Session History',
  studioHistorySubtitle: 'Recent generated tracks with instant script restore and download',
  studioHistoryViewAll: 'View All History',
  studioHistoryRestoreScript: 'Restore Script',
  historyDrawerOpenBtn: 'Open Drawer',
  historyDrawerCloseBtn: 'Close Drawer',
  historyDelete: 'Delete',
  historyEmptyBody: 'No narration tracks have been generated in this session yet.',
  historyTitle: 'Complete Narration Archive',
  historySubtitle: 'Replay, restore scripts, or download WAV/MP3 files from all past runs.',
  historyClearAll: 'Clear All History',
  videoAudioTitle: 'Video-to-Audio Extractor',
  videoAudioSubtitle: 'Extract clean WAV audio from any video/audio file or build a custom narrator voice.',
  wizardStep1Label: '1. Topic & Time',
  wizardStep2Label: '2. Script & Cast',
  wizardStep3Label: '3. Visuals & Video',
  docStage1Badge: 'Stage 1 · Documentary Topic & Time Filter',
  docStage1Title: 'Pick or Search Documentary Topics, Year Bounds & Script Structure',
  docStage1Subtitle:
    'Compare real relative trend metrics, filter by historical era or exact year span, and compose segmented 2-minute production chapters.',
  docStage1LiveNewsBtn: 'Live News Today',
  docStage1TrendingLiveBtn: 'Trending Stories Today',
  docStage1Refresh5Btn: 'Refresh 5 Topics',
  docStage1SelectedLabel: 'Selected Topic:',
  docCatNews: 'News & Tech',
  docCatHistorical: 'Historical Archives',
  docCatTrending: 'Web Trends & Mysteries',
  docCatCrime: 'True Crime Dossier',
  docCatUfo: 'Unexplained & UAP',
  docNewsFocusAll: 'All News',
  docNewsFocusGlobal: 'Global & Geopolitics',
  docNewsFocusScience: 'Science & Space',
  docNewsFocusTech: 'Tech & Cyber',
  docHistFocusAll: 'All Eras',
  docHistFocusAncient: 'Ancient Civilizations',
  docHistFocusColdWar: 'Cold War & Modern',
  docHistFocusExpedition: 'Lost Expeditions',
  docTrendFocusAll: 'All Trends',
  docTrendFocusAiPrivacy: 'AI & Privacy',
  docTrendFocusHiddenEconomy: 'Hidden Economy',
  docTrendFocusInternetMystery: 'Internet Mysteries',
  docUfoFocusAll: 'All Cases',
  docUfoFocusDeclassified: 'Declassified Files',
  docUfoFocusMassSighting: 'Mass Sightings',
  docUfoFocusRadar: 'Radar & Sonar',
  docTimeFilterLabel: 'Era & Year Filter',
  docTimeAll: 'All Years',
  docTimeRecent: 'Live & Trending Now',
  docTime2025_2026: '2025 – 2026',
  docTime2020_2024: '2020 – 2024',
  docTime2000_2019: '2000 – 2019',
  docTime1950_1999: '1950 – 1999',
  docTime1900_1949: '1900 – 1949',
  docTimeAncient: 'Pre-1900 / Ancient',
  docTimeCustomBtn: 'Custom Year Range',
  docYearFromPlaceholder: 'From year (e.g. 1979)',
  docYearToPlaceholder: 'To year (e.g. 2026)',
  docTimeApplyFetchBtn: 'Fetch Topics in This Span',
  docTimeResetBtn: 'Reset Time',
  docClearTimeBtn: 'Clear Time Filter',
  docClearTopicBtn: 'Clear Topic',
  docClearAllBtn: 'Reset All',
  docTimeNoLocalMatchTitle: 'No preloaded topic matches this exact time span.',
  docTimeNoLocalMatchHint: 'Click Fetch Topics in This Span to look up real cases from that era.',
  docFiltersToggleBtn: 'Era & Time Filters',
  docSearchPlaceholder: 'Search any topic (e.g. Persepolis, Deep Ocean, AI Security...)',
  docSearchBtn: 'Search',
  docSearchingBtn: 'Searching...',
  docSearchClearReset: 'Clear Search',
  docSearchResultsFor: 'Search results for:',
  docBestPickBannerTitle: 'Highest Trend Pick',
  docSelectBestPickBtn: 'Select Topic',
  docTrendScoreLabel: 'Trend Score',
  docTrendMultiplierLabel: 'Growth Ratio',
  docTrendRatioLabel: 'Relative Ratio',
  docTrendPeakLabel: 'Coverage Wave',
  docTrendSourcesUnit: 'sources',
  docGroundedSourcesLabel: 'Grounded Web Sources:',
  docCustomTopicPlaceholder: 'Enter any custom documentary subject or choose one above...',
  docDurationLabel: 'Target Duration (Minutes)',
  docFormatLabel: 'Narration Format',
  docFormatSingle: 'Single Narrator',
  docFormatDialogue: 'Two-Speaker Dialogue',
  docFormatThreeSpeaker: 'Three-Speaker Panel',
  docBuildScriptBtn: 'Build Documentary Script',
  docBuildingScript: 'Writing chapter-by-chapter script...',
  docResumeChaptersBtn: 'Resume Remaining Chapters',
  docSequentialPlanTitle: 'Chapter-by-Chapter Production Plan (<=2 min per part)',
  docSequentialPlanHint: 'Each segment is synthesized seamlessly and stitched into one continuous narration.',
  docSequentialPartsBadge: '2-Minute Production Chapters',
  docStorySummaryLabel: 'Final Production Script Ready for Studio',
  docUseCleanScriptBtn: 'Send to Single Narrator',
  docTransferDialogueBtn: 'Send to Dialogue Cast',
  docTopicHistoryBtn: 'Topic Archive',
  docTopicHistoryTitle: 'Saved Documentary Topics & Plans',
  docTopicHistoryEmpty: 'No archived documentary topics yet.',
  docTopicHistoryHasPlan: 'Includes full script',
  docTopicHistoryRestoreBtn: 'Restore',
  docTopicHistorySaveBtn: 'Save to Archive',
  docTopicHistorySavedMsg: 'Saved!',
  docTopicHistoryClearAll: 'Clear Archive',
  timelineSectionTitle: 'Audio-Synced Scene Timeline Table (Optional)',
  timelineSectionSubtitle: 'Extract timed beats from speech or script and sync visual cues per second.',
  timelineExtractBtn: 'Auto-Extract Timeline Table',
  timelineExtractingBtn: 'Analyzing Audio & Script...',
  timelineGenerateFromTableBtn: 'Generate Scenes from Table',
  timelineColSeconds: 'Span (sec)',
  timelineColAudioEvent: 'Spoken Beat',
  timelineColVisualSfx: 'Visual & SFX Cue',
  timelineAuditionSliceBtn: 'Audition Slice',
  timelineAddRowBtn: 'Add Row',
  timelineApplyToScenesBtn: 'Apply Table to Scenes',
  timelineEmptyHint: 'Click Auto-Extract Timeline Table for granular second-by-second scene control.',
  visualsBeginnerGuide:
    'Generate your narration audio first, then build matched documentary visuals in a single click and export video synced to your chosen speed.',
  visualsTitle: 'Documentary Visuals & HD Video Studio',
  visualsSubtitle: 'Choose visual style, attach archival photos, pick playback speed, and export synced HD video.',
  visualsNeedsAudioNote: 'No audio track yet — generate your narration in the Main Studio for exact audio-video sync.',
  visualsGenerateBtn: 'Generate Visual Scenes',
  visualsGenerating: 'Composing Scenes & Fetching Photos...',
  visualsSurfaceLabel: 'Visual Style & Template',
  visualsSurfaceMapBoard: 'Evidence Map',
  visualsSurfacePaperPress: 'Archival Press',
  visualsSurfaceScrapbook: 'Dossier Scrapbook',
  visualsSurfaceChalk: 'Dark Chalkboard',
  visualsSurfaceDigital: 'Digital Coda',
  visualsSurfaceMuseum: 'Museum Exhibit',
  visualsSurfaceNoir: 'Cinema Noir',
  visualsSurfaceMagazine: 'Modern Magazine',
  visualsEmptyTitle: 'No visual storyboard yet',
  visualsEmptyBody: 'Prepare your script and click Generate Visual Scenes to compose rich 16:9 HD scenes.',
  visualsPlaySyncedBtn: 'Play Synced Preview',
  visualsPauseSyncedBtn: 'Pause Synced Preview',
  visualsResyncNowBtn: 'Sync Scenes to Audio',
  visualsRefreshRealPhotosBtn: 'Fetch Real Archival Photos',
  visualsPlaybackRateLabel: 'Audio & Video Speed',
  visualsExportVideoBtn: 'Export Speed-Synced Video',
  visualsExportingVideo: 'Rendering Video',
  visualsSearchPhotoBtn: 'Search Photo',
  visualsPhotoSearchPlaceholder: 'Search archival photography...',
  visualsUploadPhotoBtn: 'Upload Image',
  visualsClearPhotoBtn: 'Clear Image',
  visualsDeleteSceneBtn: 'Delete Scene',
  visualsDownloadPngBtn: 'Download 1080p PNG',
  visualsSceneStartLabel: 'Start sec',
  visualsSceneEndLabel: 'End sec',
  litStudioTitle: 'Literary, Poetry & Recitation Studio',
  litStudioSubtitle:
    'Compose classical Persian & English poetry, literary prose, allegories, and stage dialogue with meter scansion, harakat vocalization, live beat metronome, and companion music.',
  litCatPoetry: 'Poetry & Classical Verse',
  litCatProse: 'Literary Prose',
  litCatStory: 'Short Story & Parable',
  litCatDialogue: 'Literary Dialogue',
  litLangLabel: 'Language',
  litFormLabel: 'Literary Form',
  litMeterLabel: 'Meter / Rhythm',
  litMeterAuto: 'Auto-match meter',
  litMeterGuideBtn: 'Scansion Guide',
  litMeterPatternLabel: 'Meter Foot Pattern:',
  litMeterScansionLabel: 'Scansion Sample:',
  litFormArchitectureTitle: 'Structural Blueprint',
  litFormRhymeLabel: 'Rhyme Pattern:',
  litFormMeterPairingLabel: 'Classic Meter:',
  litFormMeterLockedBadge: 'Locked to Classical Meter',
  litFormApplyMeterBtn: 'Apply Form Meter',
  litMuseLabel: 'Literary Influence / Muse (Optional)',
  litCustomMusePlaceholder: 'Enter poet or author style (e.g. Hafez, Rumi, Borges...)',
  litTopicLabel: 'Theme, Motif, or Opening Image',
  litTopicPlaceholder: 'Describe your theme or pick a trending literary spark...',
  litLengthLabel: 'Work Length',
  litLengthShort: 'Concise',
  litLengthMedium: 'Standard',
  litLengthLong: 'Extended',
  litHarakatLabel: 'Harakat & Vocalization Level',
  litHarakatNone: 'Clean Script',
  litHarakatEzafe: 'Ezafe & Key Marks',
  litHarakatFull: 'Full Recitation Marks',
  litSpeakersLabel: 'Dialogue Cast Count',
  litComposeBtn: 'Compose Literary Piece',
  litComposingBtn: 'Composing Manuscript...',
  litPolishHarakatBtn: 'Refine Harakat & Scansion',
  litPolishingHarakatBtn: 'Refining Prosody...',
  litCopyBtn: 'Copy Text',
  litCopiedMsg: 'Copied!',
  litCopyTranslationBtn: 'Copy Persian Translation',
  litCopiedTranslationMsg: 'Translation Copied!',
  litTranslationFaTitle: 'Companion Persian Literary Translation',
  litPersianCompanionBadge: 'Bilingual Companion',
  litReadingNoteLabel: 'Performance Note:',
  litViewEditBtn: 'Edit Manuscript',
  litViewEditorialBtn: 'Editorial View',
  litGeneratedBlueprintLabel: 'Prosody & Form Blueprint',
  litRhythmSectionTitle: 'Companion Music & Live Beat Metronome',
  litBpmLabel: 'Tempo (BPM)',
  litTrackSelectLabel: 'Companion Score',
  litPlayBeatBtn: 'Play Meter Pulse',
  litStopBeatBtn: 'Stop Pulse',
  litPlayMusicBtn: 'Preview Music',
  litStopMusicBtn: 'Stop Music',
  litSendToSingleWithMusicBtn: 'Send to Studio with Music',
  litSendToDialogueBtn: 'Send to Dialogue Studio',
  litTrendSuggestBtn: 'Trending Literary Ideas',
  litTrendSuggestLoading: 'Discovering Trends...',
  litTrendSectionTitle: 'Grounded Trending Literary Topics',
  litTrendRefreshBtn: 'Refresh Ideas',
  litTrendCloseBtn: 'Close',
  litTrendGroundedBadge: 'Web Grounded',
  litTrendRatioLabel: 'Ratio',
  litTrendPeakSummary: 'Coverage',
  litTrendSourcesUnit: 'sources',
  footerCreatorLabel: 'سازنده : Dr.Hamid',
};

export const COPY: Record<UiLanguage, CopyStrings> = {
  fa: FA_COPY,
  en: EN_COPY,
};
