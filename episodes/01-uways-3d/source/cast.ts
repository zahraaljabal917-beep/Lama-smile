// @ts-nocheck
// حكايات هدهود · ep.1 · THE CAST: 7th-century Yemen and Hijaz. 2-4 big saturated shapes each; warm skin tones.
// Uways and Umar are FACELESS (head wrapped in cloth: `faceless`), and are mostly seen from behind.
const base = (skin, o) => ({ stripeA: "#fff", stripeB: "#fff", bandana: "#fff", dots: "#fff", skin, skinShade: [0.8, 0.72, 0.8], ...o });
const robe = (c, belt, cloak, inner) => [{ t: "plain", color: c }, ...(cloak ? [{ t: "open", s0: 0, s1: 1.28, a0: 0.25, a1: 0.35, inner: inner ?? c }] : []), { t: "band", s0: 0.3, s1: 0.42, color: belt }];
const smile = { eyes: "O", mouth: "smile", eyesY: 0.02 };
export const CAST = {
  uways: { style: base("#c98a5a", { faceless: "#e6d5b4", clothes: [{ t: "plain", color: "#cfb185" }, { t: "band", s0: 0.3, s1: 0.4, color: "#7a4a22" }, { t: "tail", ang: 0.4, s0: 0.0, s1: 0.4, width: 0.18, color: "#7a4a22" }],
    hat: { t: "turban", color: "#efe2c6" }, coatTail: { color: "#a77a4a", lining: "#8a5e34", length: 1.0 } }), face: { eyes: "blank", mouth: "line" } },
  umar: { style: base("#b07446", { faceless: "#efe6d4", size: 1.12, width: 1.1, clothes: robe("#f4ecdc", "#3a2412", true, "#f4ecdc").map((l, i) => i === 0 ? { t: "plain", color: "#5a3a22" } : l),
    hat: { t: "turban", color: "#f6f0e2" }, coatTail: { color: "#5a3a22", lining: "#3e2614", length: 1.05 } }), face: { eyes: "blank", mouth: "line" } },
  mother: { style: base("#d9a172", { clothes: [{ t: "plain", color: "#6a2a8a" }, { t: "band", s0: 0.3, s1: 0.38, color: "#ffc21f" }], hat: { t: "hood", color: "#7a3296", trim: "#ffc21f" }, coatTail: { color: "#6a2a8a", length: 1.05 } }),
    face: { eyes: "O", mouth: "smile", brows: { ang: 0.12, height: 0.03 }, eyesY: 0.03 }, faceHappy: { eyes: "arc", mouth: "laugh", mouthOpen: 0.5, brows: { ang: 0.16, height: 0.05 }, eyesY: 0.03 } },
  villA: { style: base("#b07446", { clothes: robe("#f3ead8", "#d8401a", true, "#f3ead8").map((l, i) => i === 0 ? { t: "plain", color: "#1f4fc0" } : l), hat: { t: "turban", color: "#f6efe0" }, mark: { t: "mustache" }, coatTail: { color: "#1f4fc0", length: 0.95 } }),
    face: { eyes: "moon", lid: 0.5, mouth: "smile", eyesY: 0.03 }, faceLaugh: { eyes: "arc", mouth: "laugh", mouthOpen: 0.8, brows: { ang: 0.16, height: 0.05 }, eyesY: 0.03 } },
  villB: { style: base("#c98a5a", { clothes: robe("#e8a51a", "#1f2a6a"), hat: { t: "turban", color: "#d8401a" }, mark: { t: "mustache" }, coatTail: { color: "#a0521c", length: 0.9 } }), face: { eyes: "O", mouth: "laugh", mouthOpen: 0.6, eyesY: 0.02 } },
  villC: { style: base("#9a6038", { clothes: robe("#f3ead8", "#2e8a3a"), hat: { t: "turban", color: "#2e8a3a" }, coatTail: { color: "#f3ead8", length: 0.95 } }), face: { eyes: "moon", lid: 0.4, mouth: "smile", eyesY: 0.03 } },
  kidA: { style: base("#d9a172", { size: 0.78, clothes: [{ t: "plain", color: "#ffc21f" }, { t: "band", s0: 0.3, s1: 0.4, color: "#1f5ae0" }], hat: null, hair: { color: "#1c100a", theta: 0.62, spikes: 7, amp: 0.06, tufts: 3 } }),
    face: { eyes: "O", mouth: "smile", eyesY: 0.0 }, faceGrin: { eyes: "arc", mouth: "laugh", mouthOpen: 0.9, brows: { ang: 0.18, height: 0.06 } } },
  kidB: { style: base("#c98a5a", { size: 0.74, clothes: [{ t: "plain", color: "#1f5ae0" }, { t: "band", s0: 0.3, s1: 0.38, color: "#ffc21f" }], hat: { t: "hood", color: "#ff6a1e", trim: "#ffc21f" }, coatTail: { color: "#1f5ae0", length: 0.8 } }),
    face: { eyes: "O", mouth: "smile", eyesY: 0.02 }, faceGrin: { eyes: "arc", mouth: "laugh", mouthOpen: 0.8, brows: { ang: 0.18, height: 0.06 } } },
  medinaA: { style: base("#b07446", { clothes: robe("#f3ead8", "#8a4a1c", true, "#f3ead8").map((l, i) => i === 0 ? { t: "plain", color: "#a8321c" } : l), hat: { t: "turban", color: "#f6efe0" }, mark: { t: "mustache" }, coatTail: { color: "#a8321c", length: 0.95 } }), face: smile },
  medinaB: { style: base("#c98a5a", { clothes: robe("#2e8a3a", "#ffc21f"), hat: { t: "turban", color: "#f6efe0" }, coatTail: { color: "#1d6a2a", length: 0.95 } }), face: { eyes: "moon", lid: 0.45, mouth: "smile", eyesY: 0.03 } },
  caravanA: { style: base("#9a6038", { clothes: robe("#d8401a", "#ffc21f"), hat: { t: "turban", color: "#1f2a6a" }, mark: { t: "mustache" }, coatTail: { color: "#8a2a12", length: 0.95 } }), face: smile, faceSurprised: { eyes: "O", mouth: "o", brows: { ang: 0.1, height: 0.08 }, eyesY: 0.02 } },
  caravanB: { style: base("#b07446", { clothes: robe("#1f5ae0", "#f3ead8"), hat: { t: "turban", color: "#f6efe0" }, coatTail: { color: "#163f9e", length: 0.95 } }), face: { eyes: "moon", lid: 0.5, mouth: "smile", eyesY: 0.03 } },
  caravanC: { style: base("#c98a5a", { clothes: robe("#e8a51a", "#5a2a0a"), hat: { t: "turban", color: "#d8401a" }, coatTail: { color: "#b07a12", length: 0.9 } }), face: { eyes: "O", mouth: "smile", eyesY: 0.02 } },
};
