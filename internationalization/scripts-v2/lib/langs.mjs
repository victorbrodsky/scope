// The 27 languages of the plan (English plus 26). One table drives the builder, the switcher and the translator prompts.
//   path       folder under https://samplesize.org/scope/ (the owner's choice: the two-letter code; Cantonese "yue")
//   htmlLang   <html lang> (BCP 47; screen readers and fonts read it)
//   hreflang   the value Google accepts (ISO 639-1 plus an optional script or region; "yue" is not ISO 639-1, so the Hong Kong page is zh-Hant)
//   numLocale  the locale of every number the page writes (SCOPE_NUM_LOCALE). Spanish uses es-MX: the decimal point the RAE/ASALE
//              Ortografia (2010) recommends and the digits of the English page, so no number changes shape between the two.
//              Locales with a decimal comma (de, fr, it, pt, ru, ...) need the input parser of the ticket before they are switched on.
//   variant    the written standard the translator is asked for
//   enName     the language's English name (prompts, reports)
//   latin      the Latin transliteration of the name, the sort key of every language list a reader sees (scope-fix:lang-order, owner #790,
//              2026-12-21): endonyms in the alphabetical order of their Latin transliteration, English not pinned, the same order on every
//              page and in every selector, as the EU Interinstitutional Style Guide 7.2.1 orders the choice of languages on a multilingual
//              website ("the Roman alphabetical order of the formal titles in their original written forms"; Greek as "elliniká") and as
//              English Wikipedia's interlanguage links were ordered until 2026 ("alphabetic": by the local name converted to Latin script,
//              e.g. 日本語 = Nihongo, Русский = Russkiy, 中文 = Zhongwen). Spanish sorts as "espanol" (the owner's list), not as the EU's
//              "castellano"; Arabic as "arabiyya" (the article al- ignored); the two Chinese pages as "zhongwen (jianti)" and "zhongwen (xianggang)".
export const LANGS = {
  en: { enName: 'English', name: 'English', latin: 'english', path: '', htmlLang: 'en', hreflang: 'en', ogLocale: 'en_US', dir: 'ltr', numLocale: 'en-US', script: 'Latn', variant: 'English' },
  es: { enName: 'Spanish', name: 'Español', latin: 'espanol', path: 'es/', htmlLang: 'es', hreflang: 'es', ogLocale: 'es_ES', dir: 'ltr', numLocale: 'es-MX', script: 'Latn', variant: 'neutral international Spanish (understood in Spain and Latin America; usted; no regional slang)' },
  de: { enName: 'German', name: 'Deutsch', latin: 'deutsch', path: 'de/', htmlLang: 'de', hreflang: 'de', ogLocale: 'de_DE', dir: 'ltr', numLocale: 'de-DE', script: 'Latn', variant: 'German (Germany), Sie-form' },
  ja: { enName: 'Japanese', name: '日本語', latin: 'nihongo', path: 'ja/', htmlLang: 'ja', hreflang: 'ja', ogLocale: 'ja_JP', dir: 'ltr', numLocale: 'ja-JP', script: 'Jpan', variant: 'Japanese, polite desu/masu style in sentences, plain style in labels' },
  fr: { enName: 'French', name: 'Français', latin: 'francais', path: 'fr/', htmlLang: 'fr', hreflang: 'fr', ogLocale: 'fr_FR', dir: 'ltr', numLocale: 'fr-FR', script: 'Latn', variant: 'French (France), vous-form' },
  // pt (owner, #790, 2026-12-21 and the 93.40 re-release): written in Brazilian Portuguese, <html lang="pt-BR">; hreflang "pt" (language
  // only), so search engines serve the page to every Portuguese reader (Brazil, Portugal, Angola, Mozambique), not to Brazil alone
  pt: { enName: 'Portuguese', name: 'Português', latin: 'portugues', path: 'pt/', htmlLang: 'pt-BR', hreflang: 'pt', ogLocale: 'pt_BR', dir: 'ltr', numLocale: 'pt-BR', script: 'Latn', variant: 'Brazilian Portuguese (pt-BR), formal-neutral "você" register of Brazilian medical and regulatory texts' },
  it: { enName: 'Italian', name: 'Italiano', latin: 'italiano', path: 'it/', htmlLang: 'it', hreflang: 'it', ogLocale: 'it_IT', dir: 'ltr', numLocale: 'it-IT', script: 'Latn', variant: 'Italian' },
  sv: { enName: 'Swedish', name: 'Svenska', latin: 'svenska', path: 'sv/', htmlLang: 'sv', hreflang: 'sv', ogLocale: 'sv_SE', dir: 'ltr', numLocale: 'sv-SE', script: 'Latn', variant: 'Swedish' },
  no: { enName: 'Norwegian', name: 'Norsk', latin: 'norsk', path: 'no/', htmlLang: 'no', hreflang: 'no', ogLocale: 'nb_NO', dir: 'ltr', numLocale: 'nb-NO', script: 'Latn', variant: 'Norwegian Bokmål' },
  nl: { enName: 'Dutch', name: 'Nederlands', latin: 'nederlands', path: 'nl/', htmlLang: 'nl', hreflang: 'nl', ogLocale: 'nl_NL', dir: 'ltr', numLocale: 'nl-NL', script: 'Latn', variant: 'Dutch (Netherlands)' },
  da: { enName: 'Danish', name: 'Dansk', latin: 'dansk', path: 'da/', htmlLang: 'da', hreflang: 'da', ogLocale: 'da_DK', dir: 'ltr', numLocale: 'da-DK', script: 'Latn', variant: 'Danish' },
  // he: numbers in the English format (0.95, 1,775: Israeli clinical and statistical texts print a decimal point and comma groups): no
  // numberFormat in the termbase; numLocale he-IL prints the same digits and separators and puts a left-to-right mark before a minus sign,
  // so a negative number reads correctly in right-to-left text
  he: { enName: 'Hebrew', name: 'עברית', latin: 'ivrit', path: 'he/', htmlLang: 'he', hreflang: 'he', ogLocale: 'he_IL', dir: 'rtl', numLocale: 'he-IL', script: 'Hebr', variant: 'Modern Hebrew' },
  // zh (owner, #790, 2026-12-21): lang="zh-Hans-CN" on the page; the name as the owner's list writes it (中文, Zhongwen); hreflang zh-Hans
  // (language plus script, which Google accepts: it serves Simplified Chinese readers in mainland China, Singapore and Malaysia; zh-CN would
  // name one region only)
  // With the Traditional-character page (yue) beside it, the two Chinese pages are named as the language lists of the major platforms name
  // them, 中文（简体） and 中文（香港）, and sort together at the end ("zhongwen (jianti)" before "zhongwen (xianggang)")
  zh: { enName: 'Chinese', name: '中文（简体）', latin: 'zhongwen (jianti)', path: 'zh/', htmlLang: 'zh-Hans-CN', hreflang: 'zh-Hans', ogLocale: 'zh_CN', dir: 'ltr', numLocale: 'zh-Hans-CN', script: 'Hans', variant: 'Mandarin Chinese in Simplified characters (mainland China usage)' },
  ms: { enName: 'Malay', name: 'Bahasa Melayu', latin: 'bahasa melayu', path: 'ms/', htmlLang: 'ms', hreflang: 'ms', ogLocale: 'ms_MY', dir: 'ltr', numLocale: 'ms-MY', script: 'Latn', variant: 'Malay (Malaysia)' },
  id: { enName: 'Indonesian', name: 'Bahasa Indonesia', latin: 'bahasa indonesia', path: 'id/', htmlLang: 'id', hreflang: 'id', ogLocale: 'id_ID', dir: 'ltr', numLocale: 'id-ID', script: 'Latn', variant: 'Indonesian' },
  th: { enName: 'Thai', name: 'ไทย', latin: 'thai', path: 'th/', htmlLang: 'th', hreflang: 'th', ogLocale: 'th_TH', dir: 'ltr', numLocale: 'th-TH', script: 'Thai', variant: 'Thai, polite formal register' },
  ru: { enName: 'Russian', name: 'Русский', latin: 'russkiy', path: 'ru/', htmlLang: 'ru', hreflang: 'ru', ogLocale: 'ru_RU', dir: 'ltr', numLocale: 'ru-RU', script: 'Cyrl', variant: 'Russian' },
  uk: { enName: 'Ukrainian', name: 'Українська', latin: 'ukrainska', path: 'uk/', htmlLang: 'uk', hreflang: 'uk', ogLocale: 'uk_UA', dir: 'ltr', numLocale: 'uk-UA', script: 'Cyrl', variant: 'Ukrainian' },
  ko: { enName: 'Korean', name: '한국어', latin: 'hangugeo', path: 'ko/', htmlLang: 'ko', hreflang: 'ko', ogLocale: 'ko_KR', dir: 'ltr', numLocale: 'ko-KR', script: 'Kore', variant: 'Korean: the plain declarative register (한다체) for methodology explanations, formulas and clinical definitions; polite forms (하십시오체) or noun endings (명사형 종결) for interactive prompts, instructions, buttons and labels (owner, #790)' },
  hi: { enName: 'Hindi', name: 'हिन्दी', latin: 'hindi', path: 'hi/', htmlLang: 'hi', hreflang: 'hi', ogLocale: 'hi_IN', dir: 'ltr', numLocale: 'en-US', script: 'Deva', variant: 'Hindi in Devanagari with Latin (international) digits; English technical terms where Indian medical usage keeps them' },
  ar: { enName: 'Arabic', name: 'العربية', latin: 'arabiyya', path: 'ar/', htmlLang: 'ar', hreflang: 'ar', ogLocale: 'ar_AR', dir: 'rtl', numLocale: 'ar-u-nu-latn', script: 'Arab', variant: 'Modern Standard Arabic (فصحى), formal impersonal register; Western (Latin) digits' },
  pl: { enName: 'Polish', name: 'Polski', latin: 'polski', path: 'pl/', htmlLang: 'pl', hreflang: 'pl', ogLocale: 'pl_PL', dir: 'ltr', numLocale: 'pl-PL', script: 'Latn', variant: 'Polish' },
  tr: { enName: 'Turkish', name: 'Türkçe', latin: 'turkce', path: 'tr/', htmlLang: 'tr', hreflang: 'tr', ogLocale: 'tr_TR', dir: 'ltr', numLocale: 'tr-TR', script: 'Latn', variant: 'Turkish' },
  fa: { enName: 'Persian', name: 'فارسی', latin: 'farsi', path: 'fa/', htmlLang: 'fa', hreflang: 'fa', ogLocale: 'fa_IR', dir: 'rtl', numLocale: 'fa-IR', script: 'Arab', variant: 'Persian (Iran)' },
  bn: { enName: 'Bengali', name: 'বাংলা', latin: 'bangla', path: 'bn/', htmlLang: 'bn', hreflang: 'bn', ogLocale: 'bn_BD', dir: 'ltr', numLocale: 'bn-BD', script: 'Beng', variant: 'Bengali (standard written; usable in Bangladesh and India)' },
  vi: { enName: 'Vietnamese', name: 'Tiếng Việt', latin: 'tieng viet', path: 'vi/', htmlLang: 'vi', hreflang: 'vi', ogLocale: 'vi_VN', dir: 'ltr', numLocale: 'vi-VN', script: 'Latn', variant: 'Vietnamese' },
  // yue (owner, #790): written as standard Chinese (書面語) for Hong Kong readers in Traditional characters, so <html lang="zh-Hant-HK">;
  // hreflang "zh-Hant" (language plus script, as zh-Hans for the Simplified page: it serves every Traditional-character reader, Hong Kong,
  // Macau and Taiwan, rather than the Simplified page); the folder and the pipeline keep the code "yue"; tourLang
  // "yue": the builder marks the page's tour loader (data-tour-lang) so its tour reads scope-tour.yue.json (a Cantonese reading), not the
  // Mandarin tour that the first subtag "zh" would choose
  yue: { enName: 'Chinese (Hong Kong, Traditional; Cantonese tour)', name: '中文（香港）', latin: 'zhongwen (xianggang)', path: 'yue/', htmlLang: 'zh-Hant-HK', tourLang: 'yue', hreflang: 'zh-Hant', ogLocale: 'zh_HK', dir: 'ltr', numLocale: 'zh-Hant-HK', script: 'Hant', variant: 'standard written Chinese (書面語) in Traditional characters as Hong Kong readers expect (Hong Kong usage: 軟件, 數據; 「」 quotation marks); not colloquial written Cantonese' },
};

// scope-fix:lang-order: the codes in the order every selector shows them (see "latin" above); the input order does not matter
export const langOrderKey = (c) => (LANGS[c] && LANGS[c].latin) || String(c);
export function orderLangs(codes) {
  return [...codes].sort((a, b) => { const x = langOrderKey(a), y = langOrderKey(b); return x < y ? -1 : x > y ? 1 : 0; });
}
