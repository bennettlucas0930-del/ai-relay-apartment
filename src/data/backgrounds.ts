export interface BackgroundMeta {
  id: string;
  name: string;
  subtitle: string;
  gradientClass: string;
  ambientTone: string;
}

export const BACKGROUNDS: Record<string, BackgroundMeta> = {
  midnight_room: {
    id: 'midnight_room',
    name: '城中村出租屋 · 凌晨机房角',
    subtitle: '屏幕蓝光闪烁 · 风扇嗡嗡作响',
    gradientClass: 'from-slate-950 via-indigo-950/90 to-slate-900',
    ambientTone: 'rgba(56, 189, 248, 0.14)',
  },
  morning_room: {
    id: 'morning_room',
    name: 'AI 中转站公寓 · 客厅',
    subtitle: '塞满服务器机柜、电饭煲与猫窝的合租厅',
    gradientClass: 'from-slate-900 via-sky-950/80 to-indigo-950',
    ambientTone: 'rgba(129, 140, 248, 0.16)',
  },
  desk_server: {
    id: 'desk_server',
    name: '站长工位 · 双屏调试台',
    subtitle: '堆满祖传屎山代码与 API 网关日志',
    gradientClass: 'from-zinc-950 via-slate-900 to-cyan-950/80',
    ambientTone: 'rgba(34, 211, 238, 0.15)',
  },
  noodle_shop: {
    id: 'noodle_shop',
    name: '楼下豆姐早餐摊',
    subtitle: '刚出笼的大肉包与白米饭香气扑鼻',
    gradientClass: 'from-amber-950/80 via-slate-900 to-emerald-950/70',
    ambientTone: 'rgba(245, 158, 11, 0.14)',
  },
  risk_alert: {
    id: 'risk_alert',
    name: '风控熔断 · 红色警报空间',
    subtitle: 'HTTP 403 / Account Suspended Alert',
    gradientClass: 'from-rose-950 via-red-950/95 to-slate-950',
    ambientTone: 'rgba(244, 63, 94, 0.25)',
  },
};
