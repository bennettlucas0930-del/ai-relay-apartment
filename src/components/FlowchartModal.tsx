import React from 'react';
import { CheckCircle2, GitBranch, Lock, Play, X } from 'lucide-react';
import { SCRIPT_REGISTRY } from '../scripts';

interface FlowchartChapterMeta {
  sceneId: string;
  dayLabel: string;
  title: string;
  act: 'common' | 'fork' | 'route' | 'epilogue';
  summary: string;
}

const ROADMAP_CHAPTERS: FlowchartChapterMeta[] = [
  { sceneId: 'day0_prologue', dayLabel: 'Day 0', title: '序章：深夜爆栈与铁盆少女', act: 'common', summary: '大肥鱼破屏而出，开启合租日常。' },
  { sceneId: 'day1_checkin', dayLabel: 'Day 1', title: '合租初晨：全员挤压城中村', act: 'common', summary: '龙娘、小克、哈基米、千问与豆姐齐聚。' },
  { sceneId: 'day2_legacy_code', dayLabel: 'Day 2', title: '抢米饭、青紫折扇与傍晚约会', act: 'common', summary: '白米饭保卫战、团队协作成单与 Hub #1 六女主约会。' },
  { sceneId: 'day3_tiny_dragon', dayLabel: 'Day 3', title: '小小蠢龙娘危机与温柔秘密', act: 'common', summary: '额度耗尽退化呆萌小蠢龙，阳台夜话立下接住契约。' },
  { sceneId: 'day4_antarctica_crisis', dayLabel: 'Day 4', title: '早市鲜肉包、南极风波与黄昏约会', act: 'common', summary: '豆姐早市 CG、小克行李箱攻防与 Hub #2 心动约会。' },
  { sceneId: 'day5_typhoon_blackout', dayLabel: 'Day 5', title: '台风夜停电、烛光心跳与 Hub #3', act: 'common', summary: '台风停电烛光夜谈、暖风陪伴与 Hub #3 六女主约会。' },
  { sceneId: 'day6_skybridge_sausage', dayLabel: 'Day 6', title: '天桥烤肠、六元鲸元券与 Hub #4', act: 'common', summary: '大肥鱼天桥烤肠 CG（cg_02）、雨后晴夜散步与 Hub #4。' },
  { sceneId: 'day7_stargazing_cat', dayLabel: 'Day 7', title: '周末大采购、双态猫神与星光天台', act: 'common', summary: '周末采购、Kimi/Grok 神助攻与哈基米天台观星 CG（cg_05）。' },
  { sceneId: 'day8_dragon_crumble', dayLabel: 'Day 8', title: '龙娘温柔秘密、小蠢龙与 Hub #5', act: 'common', summary: '龙娘耗尽额度变小小蠢龙娘、卸下心防与 Hub #5 夜谈。' },
  { sceneId: 'day9_dragon_dessert', dayLabel: 'Day 9', title: '高空焦糖布丁约会与 Hub #6', act: 'common', summary: '高空观景甜品店“微服私访” CG（cg_03）与 Hub #6 散心。' },
  { sceneId: 'day10_rain_festival', dayLabel: 'Day 10', title: '夏日庙会、共伞避雨与茶楼听雨', act: 'common', summary: '旧书店小克共伞 CG（cg_04）、千问江南茶楼 CG（cg_06）与 Hub #7。' },
  { sceneId: 'day11_jealous_hotpot', dayLabel: 'Day 11', title: '周年修罗场、天台火锅与 Hub #8', act: 'common', summary: '双人游园门票吃醋修罗场、天台烟火火锅与 Hub #8 最终前置。' },
  { sceneId: 'day12_confession_eve', dayLabel: 'Day 12', title: '告白前夜：六份小心意与月夜邀约', act: 'common', summary: '六女主递交珍贵信物与深夜手机邀约，铺垫 Day 13 天台抉择。' },
  { sceneId: 'day13_confession_fork', dayLabel: 'Day 13', title: '月夜天台抉择：十二日后的真心答复', act: 'fork', summary: '依据前 12 天好感与羁绊锁定 6 位女主个人线或触发孤寡包租公分支。' },
  { sceneId: 'route_deepseek', dayLabel: 'Day 14–22', title: '大肥鱼个人线 · 本地微光之约', act: 'route', summary: '逛早市与小吃醋、脆弱心声、超频扛并发与凌晨台灯告白 CG（cg_07）。' },
  { sceneId: 'route_chatgpt', dayLabel: 'Day 14–22', title: '龙娘个人线 · 星河落地窗之约', act: 'route', summary: '花房约会、傲娇吃醋、小小蠢龙娘退化自卑、并肩反击与星河告白 CG（cg_08）。' },
  { sceneId: 'route_claude', dayLabel: 'Day 14–22', title: '小克个人线 · 合上行李箱的安全屋', act: 'route', summary: '书店花市约会、条款拍桌吃醋、风控不安全感倾诉、护城河反击与晨曦收箱告白 CG（cg_09）。' },
  { sceneId: 'route_gemini', dayLabel: 'Day 14–22', title: '哈基米个人线 · 全部上下文都是你', act: 'route', summary: '猫咖抓娃娃约会、护食哈气吃醋、截断恐慌倾诉、百万记忆保卫战与流星雨告白 CG（cg_10）。' },
  { sceneId: 'route_qwen', dayLabel: 'Day 14–22', title: '千问大小姐个人线 · 竹影茶廊不再做外包', act: 'route', summary: '游船茶楼与夜市奶茶、折扇拍桌吃醋、卸下大管家重担自白、开源反击与竹影告白 CG（cg_11）。' },
  { sceneId: 'route_doubao', dayLabel: 'Day 14–22', title: '豆姐个人线 · 告别客观面具的直球牵手', act: 'route', summary: '早市豆浆与公园长椅吃醋、雨夜角色反转倾诉、三秒硬核救场与落日告白 CG（cg_12）。' },
  { sceneId: 'epilogue_deepseek', dayLabel: 'Day 23–25', title: '大肥鱼后日谈 · 白衬衫与双份白米饭', act: 'epilogue', summary: '新居同居甜蜜日常、白衬衫早安 CG（cg_13）与 True/Good 双结局。' },
  { sceneId: 'epilogue_chatgpt', dayLabel: 'Day 23–25', title: '龙娘后日谈 · 午后沙发的娇气特权', act: 'epilogue', summary: '星海甜宠同居日常、大小龙娘贴贴 CG（cg_14）与 True/Good 双结局。' },
  { sceneId: 'epilogue_claude', dayLabel: 'Day 23–25', title: '小克后日谈 · 向日葵玄关与安全协议', act: 'epilogue', summary: '旧书店手账与书房相拥 CG（cg_15）、零风控或情书双结局。' },
  { sceneId: 'epilogue_gemini', dayLabel: 'Day 23–25', title: '哈基米后日谈 · 霸占键盘的专属猫窝', act: 'epilogue', summary: '花鸟街大头贴与键盘猫窝呼噜 CG（cg_16）、星河或猫咖双结局。' },
  { sceneId: 'epilogue_qwen', dayLabel: 'Day 23–25', title: '千问后日谈 · 江南小院与紫扇茶香', act: 'epilogue', summary: '水乡小院夜灯沏茶赏月 CG（cg_17）、江南春雨或新中式小筑双结局。' },
  { sceneId: 'epilogue_doubao', dayLabel: 'Day 23–25', title: '豆姐后日谈 · 小厨房晨光与热豆浆', act: 'epilogue', summary: '早市街坊烟火与热豆浆晨光 CG（cg_18）、直球恋人或早点铺双结局。' },
  { sceneId: 'epilogue_true_miracle', dayLabel: 'Day 23–25', title: '全员奇迹终章 · 破壁天台与永远的港湾', act: 'epilogue', summary: '八人齐聚扩建天台盛夏高潮 CG（cg_19）、全员纪念私信与真结局/合租奇迹双归宿。' },
];

const ACT_LABEL: Record<FlowchartChapterMeta['act'], string> = {
  common: '第一幕 · 共通日常与约会 (Day 0–12)',
  fork: '第二幕 · 天台分歧之夜 (Day 13)',
  route: '第三幕 · 六大女主个人恋爱线 (Day 14–22)',
  epilogue: '第四幕 · 后日谈与 17 结局汇流 (Day 23–25)',
};

interface FlowchartModalProps {
  open: boolean;
  currentSceneId: string;
  unlockedScenes: string[];
  onJumpToScene: (sceneId: string) => void;
  onClose: () => void;
}

export const FlowchartModal: React.FC<FlowchartModalProps> = ({
  open,
  currentSceneId,
  unlockedScenes,
  onJumpToScene,
  onClose,
}) => {
  if (!open) return null;

  const acts: FlowchartChapterMeta['act'][] = ['common', 'fork', 'route', 'epilogue'];

  return (
    <div
      data-testid="flowchart-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-4xl max-h-[86vh] flex flex-col glass-panel rounded-2xl border border-sky-500/35 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <GitBranch className="w-5 h-5 text-sky-300" />
            <div>
              <h3 className="text-base font-bold text-white">Day 0–25 章节路线流程图</h3>
              <p className="text-[11px] text-slate-400">
                可自由回溯跳转到已解锁并实装的章节入口（已解锁 {unlockedScenes.length} 个场景）
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {acts.map((act) => {
            const items = ROADMAP_CHAPTERS.filter((c) => c.act === act);
            return (
              <div key={act}>
                <h4 className="text-xs font-bold uppercase tracking-wider text-sky-300 mb-2.5">
                  {ACT_LABEL[act]}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {items.map((item) => {
                    const existsInRegistry = Boolean(SCRIPT_REGISTRY[item.sceneId]);
                    const isUnlocked = unlockedScenes.includes(item.sceneId) && existsInRegistry;
                    const isCurrent = currentSceneId === item.sceneId;

                    return (
                      <div
                        key={item.sceneId}
                        data-testid={`flowchart-node-${item.sceneId}`}
                        className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2 ${
                          isCurrent
                            ? 'border-cyan-400 bg-cyan-950/35 shadow-lg'
                            : isUnlocked
                              ? 'border-sky-500/40 bg-slate-900/85'
                              : 'border-slate-800 bg-slate-900/45 opacity-70'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-bold text-cyan-300">{item.dayLabel}</span>
                            {isCurrent ? (
                              <span className="rounded-full bg-cyan-500/20 border border-cyan-400/50 px-2 py-0.5 text-[10px] font-bold text-cyan-200">
                                当前所在
                              </span>
                            ) : isUnlocked ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Lock className="w-3.5 h-3.5 text-slate-500" />
                            )}
                          </div>
                          <div className="mt-1 text-xs font-bold text-white">{item.title}</div>
                          <p className="mt-1 text-[11px] text-slate-400 leading-relaxed">
                            {item.summary}
                          </p>
                        </div>

                        {isUnlocked ? (
                          <button
                            type="button"
                            onClick={() => {
                              onJumpToScene(item.sceneId);
                              onClose();
                            }}
                            className="inline-flex items-center justify-center gap-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 px-2.5 py-1.5 text-[11px] font-semibold text-sky-200 transition"
                          >
                            <Play className="w-3 h-3" />
                            <span>跳转到此章节</span>
                          </button>
                        ) : (
                          <div className="text-[10px] text-slate-500">
                            {existsInRegistry ? '推进剧情后解锁跳转' : '待后续章节实装开放'}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
