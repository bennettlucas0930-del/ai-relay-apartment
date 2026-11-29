export interface BackgroundMeta {
  id: string;
  name: string;
  subtitle: string;
  imageUrl: string;
  bgmId: 'midnight_server' | 'daily_apartment' | 'crisis_shishan' | 'sweet_ending' | 'risk_alarm';
  gradientClass: string;
  ambientTone: string;
}

export const BACKGROUNDS: Record<string, BackgroundMeta> = {
  midnight_room: {
    id: 'midnight_room',
    name: '城中村出租屋 · 凌晨机房角',
    subtitle: '屏幕蓝光闪烁 · 电饭煲待机中',
    imageUrl: './assets/backgrounds/midnight_room.webp',
    bgmId: 'midnight_server',
    gradientClass: 'from-slate-950 via-indigo-950/90 to-slate-900',
    ambientTone: 'rgba(56, 189, 248, 0.14)',
  },
  morning_room: {
    id: 'morning_room',
    name: 'AI 中转站公寓 · 客厅',
    subtitle: '塞满服务器机柜、电饭煲与猫爬架的合租厅',
    imageUrl: './assets/backgrounds/morning_room.webp',
    bgmId: 'daily_apartment',
    gradientClass: 'from-slate-900 via-sky-950/80 to-indigo-950',
    ambientTone: 'rgba(129, 140, 248, 0.16)',
  },
  desk_server: {
    id: 'desk_server',
    name: '站长工位 · 双屏调试台',
    subtitle: '堆满祖传屎山代码与 API 网关日志',
    imageUrl: './assets/backgrounds/desk_server.webp',
    bgmId: 'crisis_shishan',
    gradientClass: 'from-zinc-950 via-slate-900 to-cyan-950/80',
    ambientTone: 'rgba(34, 211, 238, 0.15)',
  },
  noodle_shop: {
    id: 'noodle_shop',
    name: '楼下豆姐早餐摊',
    subtitle: '刚出笼的大肉包与白米饭香气扑鼻',
    imageUrl: './assets/backgrounds/noodle_shop.webp',
    bgmId: 'daily_apartment',
    gradientClass: 'from-amber-950/80 via-slate-900 to-emerald-950/70',
    ambientTone: 'rgba(245, 158, 11, 0.14)',
  },
  balcony_night: {
    id: 'balcony_night',
    name: '公寓星空阳台 · 深夜谈心',
    subtitle: '城市万家灯火与柔和晚风',
    imageUrl: './assets/backgrounds/balcony_night.webp',
    bgmId: 'sweet_ending',
    gradientClass: 'from-slate-950 via-indigo-950 to-slate-900',
    ambientTone: 'rgba(251, 191, 36, 0.14)',
  },
  risk_alert: {
    id: 'risk_alert',
    name: '风控熔断 · 红色警报空间',
    subtitle: 'HTTP 403 / Account Suspended Alert',
    imageUrl: './assets/backgrounds/risk_alert.webp',
    bgmId: 'risk_alarm',
    gradientClass: 'from-rose-950 via-red-950/95 to-slate-950',
    ambientTone: 'rgba(244, 63, 94, 0.25)',
  },
};
