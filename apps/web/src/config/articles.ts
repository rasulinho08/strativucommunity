/**
 * A selection of articles written by community members, shown on the home page until the
 * content hub exists. Titles and names are the authors' own: keep them in the original
 * language (`lang` marks it for screen readers and hyphenation) and don't translate them.
 * `topic` is a short label for the card. There are no links yet: add a `url` field once the
 * full texts are published.
 */
export interface Article {
  author: string;
  title: string;
  lang: 'az' | 'en';
  topic: string;
}

export const articles: readonly Article[] = [
  {
    author: 'Nihad Taghiyev',
    topic: 'IT Business Analysis',
    lang: 'az',
    title:
      'Niyə yalnız Software Development bəs etmir və IT Biznes Analitikası (IT Business Analysis) nədir?',
  },
  {
    author: 'Nihad Taghiyev',
    topic: 'Community',
    lang: 'az',
    title: 'Community nədir? İnsanları bir araya gətirmək, yoxsa birlikdə dəyər yaratmaq?',
  },
  { author: 'Daryanur Huseynov', topic: 'Risk', lang: 'en', title: 'Risk = Control?' },
  {
    author: 'Daryanur Huseynov',
    topic: 'Product',
    lang: 'az',
    title: 'İdeya çoxdur, bəs məhsul?',
  },
  {
    author: 'Aykhan Karimli',
    topic: 'DevOps',
    lang: 'az',
    title: 'Terminaldan bloqa: DevOps-u niyə seçdim',
  },
  {
    author: 'Aykhan Karimli',
    topic: 'Architecture',
    lang: 'az',
    title: 'Terminaldan Bloqa #2: Sadəcə “İşləyən” Sistemlərdən Dayanıqlı Arxitekturaya',
  },
  {
    author: 'Vugar Gurbanli',
    topic: 'Startup',
    lang: 'az',
    title: 'Startup qurduqca dəyişən düşüncələrim: First Sell, Then Build',
  },
  {
    author: 'Vugar Gurbanli',
    topic: 'Entrepreneurship',
    lang: 'az',
    title:
      'Tələbəlik dövründə sahibkarlığın gücü: Sən sadəcə startup qurmursan, özünü inşa edirsən',
  },
  {
    author: 'Fateh Umarov',
    topic: 'Automation',
    lang: 'az',
    title: 'n8n necə işləyir? Avtomatlaşdırmanın arxa planı',
  },
  {
    author: 'Fateh Umarov',
    topic: 'AI',
    lang: 'az',
    title: 'AI və Proqramlaşdırma: Kod yazmaq asanlaşdı, bəs real məhsul hazırlamaq?',
  },
  {
    author: 'Narmin Guliyeva',
    topic: 'GRC',
    lang: 'en',
    title: 'GRC: More Than Just Governance, Risk, and Compliance',
  },
  {
    author: 'Narmin Guliyeva',
    topic: 'Audit',
    lang: 'az',
    title: 'Auditin Əsasları — Daxili Audit, IT və İnformasiya Təhlükəsizliyi',
  },
  {
    author: 'Turan Huseynli',
    topic: 'Software Engineering',
    lang: 'en',
    title: 'Flawed Timer Logic in Systems',
  },
  {
    author: 'Rasul Mamishov',
    topic: 'Web Security',
    lang: 'en',
    title: 'Why Do Applications Use Local Storage, and Is It Actually Secure?',
  },
  {
    author: 'Rasul Mamishov',
    topic: 'AI Agents',
    lang: 'en',
    title: 'How Did I Move From Copy-Pasting ZIP Files to Collaborating With AI Agents?',
  },
] as const;
