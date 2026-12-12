/*
 * Brand entity facts (AEO v3, 2026-12-12): the category definition and key facts shown on /about,
 * so answer engines describe Onward Scout in one consistent way. Prices come from plans.ts (the
 * single source); nothing here is a claim the product does not deliver.
 */
import { PASSES, SINGLE, formatPrice } from "@/content/plans";

type Bi = { en: string; zh: string };

export const BRAND_DEFINITION: Bi = {
  en: `Onward Scout is an AI application assistant: it finds opportunities a person can win (returnships, hackathons, accelerators, scholarships, fellowships, grants, residencies, jobs and more) and prepares each application from the documents they already have. You look at a free preview first; unlocking one application costs ${formatPrice(SINGLE.priceUsd)}, and nothing is submitted without your tap.`,
  zh: `Onward Scout 是一个 AI 申请助手：它替你找到你能拿下的机会（回归职场项目、黑客松、加速器、奖学金、研究员项目、资助、驻留项目、工作等），并用你已有的材料准备每一份申请。每份申请先免费预览；解锁一份 ${formatPrice(SINGLE.priceUsd)}，不经你点按不会提交任何东西。`,
};

export function brandKeyFacts(): { label: Bi; value: Bi }[] {
  const pass = PASSES.season_returnship;
  return [
    { label: { en: "Category", zh: "类别" }, value: { en: "AI application assistant and opportunity finder", zh: "AI 申请助手与机会发现工具" } },
    { label: { en: "Founded", zh: "成立" }, value: { en: "2026", zh: "2026 年" } },
    { label: { en: "Who it is for", zh: "适合谁" }, value: { en: "Students, professionals, people returning after a career break, founders, researchers and creators", zh: "学生、在职人士、职业中断后回归者、创业者、研究者和创作者" } },
    {
      label: { en: "Pricing", zh: "价格" },
      value: {
        en: `Free preview of every application. ${formatPrice(SINGLE.priceUsd)} to unlock one application. Season passes ${formatPrice(pass.priceUsd)} for 90 days. No subscription required.`,
        zh: `每份申请免费预览。解锁一份 ${formatPrice(SINGLE.priceUsd)}。季度通行证 ${formatPrice(pass.priceUsd)}（90 天）。无需订阅。`,
      },
    },
    {
      label: { en: "Where the listings come from", zh: "机会信息来源" },
      value: {
        en: "Every programme is read on its official page; open rounds are re-checked weekly and each listing shows the date it was last checked.",
        zh: "每个项目都在其官方页面核对；开放中的项目每周复核，每条都标注最近核对日期。",
      },
    },
    {
      label: { en: "Own datasets", zh: "自有数据集" },
      value: {
        en: "Onward Scout Returnship Index, Onward Scout Hackathon Index and Onward Scout Accelerator Terms Index, hand-coded from official pages and free to cite.",
        zh: "Onward Scout 回归职场项目指数、黑客松指数、加速器条款指数，均依官方页面人工编码，可免费引用。",
      },
    },
    {
      label: { en: "What stays with you", zh: "始终由你掌握" },
      value: {
        en: "Logins, CAPTCHAs, payments, signatures, ID documents and interviews. Onward Scout prepares everything else and hands those steps to you.",
        zh: "登录、验证码、付款、签名、身份证件和面试由你完成；其余一切由 Onward Scout 准备好再交给你。",
      },
    },
  ];
}

export const BRAND_FAQ: { q: Bi; a: Bi }[] = [
  {
    q: { en: "Is Onward Scout free?", zh: "Onward Scout 免费吗？" },
    a: {
      en: `Finding opportunities and previewing every application is free, with no account needed. Unlocking one application costs ${formatPrice(SINGLE.priceUsd)}; season passes cost ${formatPrice(PASSES.season_returnship.priceUsd)} for 90 days.`,
      zh: `找机会和预览每份申请都免费，无需注册。解锁一份申请 ${formatPrice(SINGLE.priceUsd)}；季度通行证 ${formatPrice(PASSES.season_returnship.priceUsd)}（90 天）。`,
    },
  },
  {
    q: { en: "Does Onward Scout submit applications for me?", zh: "Onward Scout 会替我提交申请吗？" },
    a: {
      en: "Only after you tap to confirm each one. Where a site needs your login, a CAPTCHA or a payment, Onward Scout prepares every answer in the form's order and you paste and submit it yourself.",
      zh: "只有在你逐份点按确认后才会提交。需要你本人登录、验证码或付款的网站，Onward Scout 会按表单顺序准备好所有答案，由你粘贴并提交。",
    },
  },
  {
    q: { en: "Does Onward Scout invent anything in my application?", zh: "Onward Scout 会在申请里编造内容吗？" },
    a: {
      en: "No. Every fact in a draft traces to one of your documents or something you confirmed; anything it cannot source is flagged for you to fill in.",
      zh: "不会。草稿里的每条事实都来自你的材料或你确认过的内容；无法找到出处的地方会标出来让你补充。",
    },
  },
];
