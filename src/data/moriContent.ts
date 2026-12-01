export type ToneId = 'moss' | 'mineral' | 'linen';

export interface ToneMeta {
  id: ToneId;
  name: string;
  note: string;
  swatch: string;
}

export const FABRIC_TONES: ToneMeta[] = [
  {
    id: 'moss',
    name: '霧松綠',
    note: '深綠重磅亞麻搭配透光白紗，沉穩收斂室內光影。',
    swatch: '#3D5740',
  },
  {
    id: 'mineral',
    name: '礦物灰',
    note: '低彩度石材灰調，減少大面窗景的視覺干擾。',
    swatch: '#636B67',
  },
  {
    id: 'linen',
    name: '原色亞麻',
    note: '自然暖灰亞麻織紋，保留午後柔和漫射感。',
    swatch: '#B9B3A6',
  },
];

export interface ShowcaseStage {
  src: string;
  alt: string;
  label: string;
  title: string;
  sub: string;
}

export const assetPath = (relativePath: string): string =>
  `${import.meta.env.BASE_URL}${relativePath.replace(/^\/+/, '')}`;

export const SHOWCASE_STAGES: ShowcaseStage[] = [
  {
    src: assetPath('assets/mori/bedroom-curtains.webp'),
    alt: '炭灰遮光簾與白紗簾搭配的現代臥室',
    label: '01 · 臥室遮光',
    title: '靜謐睡眠空間',
    sub: '層次遮光與柔化晨光，讓房間回到安穩節奏',
  },
  {
    src: assetPath('assets/mori/project-linen-curtain.webp'),
    alt: '亞麻窗簾在午後光線下的垂墜與皺褶',
    label: '02 · 亞麻垂墜',
    title: '柔和午後漫射',
    sub: '自然亞麻的垂墜與皺褶，減輕西曬與直光刺眼感',
  },
  {
    src: assetPath('assets/mori/project-sheer-window.webp'),
    alt: '白紗與深色窗簾在窗邊形成的層次',
    label: '03 · 雙層過渡',
    title: '深簾與白紗之間',
    sub: '依時段自由切換透景與隱私，保留一層呼吸過渡',
  },
  {
    src: assetPath('assets/mori/project-window-blinds.webp'),
    alt: '光線透過窗邊織品形成的細節',
    label: '04 · 織品光影',
    title: '落在織品上的光',
    sub: '光線經過布料折射的細微層次，決定空間的安靜程度',
  },
];

export const PROCESS_STEPS = [
  {
    num: '01',
    title: '現場丈量與採光觀察',
    desc: '確認窗型、開口方向、早晚日照角度與實際生活動線，而非只看平面圖。',
  },
  {
    num: '02',
    title: '材質提案與色彩校準',
    desc: '在現場真實光線下比對布料垂度、透光率與軌道細節，避免色溫落差。',
  },
  {
    num: '03',
    title: '訂製安裝與最後整理',
    desc: '完成軌道隱藏、高度微調與整燙掛裝，交付可自然融入日常的完成度。',
  },
];

export const TRADE_PRINCIPLES = [
  {
    num: '01',
    title: 'Evidence first',
    desc: '已知資料與未知資料清楚分開；現場尚未確認的項目維持 unknown，不用推測補齊。',
  },
  {
    num: '02',
    title: 'Human confirmed',
    desc: '價格、交期、付款與任何服務承諾，始終保留人工覆核與現場最終確認。',
  },
  {
    num: '03',
    title: 'Traceable by design',
    desc: '從材質來源、規格記錄到每次提案版本調整，保留可回看、可理解的決策脈絡。',
  },
];

export const BRIEF_ROOMS = ['客廳', '主臥', '兒童房', '商業空間'] as const;

export const BRIEF_PRIORITIES = [
  '西曬與眩光',
  '隱私',
  '睡眠遮光',
  '空間氣氛',
  '好清潔與耐用',
  '隔音與安定感',
] as const;

export const BRIEF_TIMELINES = [
  '正在規劃裝修',
  '即將入住',
  '已入住，想改善',
] as const;

export const BRIEF_WINDOWS = [
  '尚未確認',
  '1–2 扇',
  '3–5 扇',
  '6 扇以上',
] as const;

export const BRIEF_MOODS = [
  '尚未確認',
  '安靜自然',
  '溫暖柔和',
  '俐落現代',
] as const;
