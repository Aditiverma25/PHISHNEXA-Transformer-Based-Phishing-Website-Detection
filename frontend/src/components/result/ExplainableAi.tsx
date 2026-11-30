import { Sparkles, Sliders, ArrowDownRight, CheckCircle2 } from "lucide-react";
import type {
  CounterfactualItem,
  FeatureAttributionItem,
  TokenAttentionItem,
  ThreatIndicatorItem,
  URLAnatomy,
  HomoglyphAnalysis,
  PredictionType,
} from "@/types";
import { useMemo } from "react";

interface ExplainableAiProps {
  counterfactuals: CounterfactualItem[];
  featureAttributions?: FeatureAttributionItem[];
  tokens?: TokenAttentionItem[];
  indicators?: ThreatIndicatorItem[];
  anatomy?: URLAnatomy;
  homoglyphAnalysis?: HomoglyphAnalysis;
  prediction?: PredictionType;
}

function clamp(val: number, min = 0, max = 100): number {
  return Math.round(Math.max(min, Math.min(max, val)));
}

export function ExplainableAi({
  counterfactuals,
  featureAttributions,
  tokens,
  indicators,
  anatomy,
  homoglyphAnalysis,
  prediction,
}: ExplainableAiProps) {
  const featureWeights = useMemo(() => {
    // Prefer backend-computed feature attributions from the actual analysis pipeline
    if (featureAttributions && featureAttributions.length > 0) {
      return featureAttributions.map((item) => ({
        label: item.label,
        pct: clamp(item.pct),
        desc: item.desc,
      }));
    }

    // Deterministic fallback matching backend formulas for older/cached scan records
    // 1. Transformer Contextual Token Attention
    let tokenAttentionPct = 0;
    if (tokens && tokens.length > 0) {
      const totalAttn = tokens.reduce((s, t) => s + t.attention_weight, 0);
      const highRiskAttn = tokens
        .filter(
          (t) =>
            t.is_suspicious ||
            t.token.toLowerCase() === "http" ||
            t.token === "@" ||
            t.token === "%"
        )
        .reduce((s, t) => s + t.attention_weight, 0);
      const attnShare = totalAttn > 0 ? highRiskAttn / totalAttn : 0;
      tokenAttentionPct = clamp(Math.min(1, attnShare * 1.4) * 100);
    }

    // 2. Targeted Brand Impersonation Proximity
    let brandPct = 0;
    if (homoglyphAnalysis?.impersonated_brand) {
      brandPct = clamp(homoglyphAnalysis.similarity_score * 100);
    }

    // 3. Punycode & Homoglyph Anomaly
    let punycodePct = 0;
    if (homoglyphAnalysis?.has_homoglyphs) {
      punycodePct = clamp(75 + homoglyphAnalysis.similarity_score * 25);
    } else if (homoglyphAnalysis?.is_punycode) {
      punycodePct = homoglyphAnalysis.impersonated_brand ? 85 : 60;
    }

    // 4. Subdomain Depth & Path Obfuscation
    let subdomainPct = 0;
    if (anatomy) {
      const rawSub = anatomy.subdomain || "";
      const subLabels = rawSub
        .split(".")
        .filter((s) => Boolean(s) && s !== "(None)");
      const effectiveDepth =
        subLabels.length === 1 && subLabels[0] === "www" ? 0 : subLabels.length;
      const subdomainScore = Math.min(1, effectiveDepth / 3) * 55;
      const excessPathScore =
        Math.min(1, Math.max(0, anatomy.path_length - 20) / 60) * 25;
      const queryObfuscation =
        Math.min(1, Math.max(0, anatomy.num_params - 1) / 4) * 10;
      subdomainPct = clamp(subdomainScore + excessPathScore + queryObfuscation);
      if (indicators?.some((i) => i.id === "userinfo_deception")) {
        subdomainPct = clamp(subdomainPct + 20);
      }
    }

    // 5. Lexical & Character Entropy
    let entropyPct = 0;
    if (anatomy) {
      const entropy = anatomy.entropy || 0;
      const excessEntropy =
        Math.min(1, Math.max(0, (entropy - 3.95) / (4.85 - 3.95))) * 55;
      const hostHyphens = ((anatomy.host || "").match(/-/g) || []).length;
      const hostHyphensScore = Math.min(1, hostHyphens / 3) * 25;
      const rawUrl = anatomy.full_url || "";
      const nonStdChars = (rawUrl.match(/[@%=?&;$!*+]/g) || []).length;
      const excessDigits = Math.max(0, (anatomy.digits_count || 0) - 4);
      const charAnomaly =
        Math.min(1, (nonStdChars + excessDigits * 0.5) / 6) * 20;
      entropyPct = clamp(excessEntropy + hostHyphensScore + charAnomaly);
    }

    return [
      {
        label: "Transformer Contextual Token Attention",
        pct: tokenAttentionPct,
        desc: "Suspicious token attention share & ML probability",
      },
      {
        label: "Targeted Brand Impersonation Proximity",
        pct: brandPct,
        desc: "Unauthorized brand similarity vs trusted roots",
      },
      {
        label: "Punycode & Homoglyph Anomaly",
        pct: punycodePct,
        desc: "Lookalike Unicode glyph & IDN (xn--) detection",
      },
      {
        label: "Subdomain Depth & Path Obfuscation",
        pct: subdomainPct,
        desc: "Hierarchy nesting, userinfo (@) & query depth",
      },
      {
        label: "Lexical & Character Entropy",
        pct: entropyPct,
        desc: "Excess Shannon entropy above URL baseline & symbol density",
      },
    ];
  }, [featureAttributions, tokens, indicators, anatomy, homoglyphAnalysis]);

  // Detect "all clear" state: legitimate URL with no anomalies detected in any dimension
  const allClear = prediction === "LEGITIMATE" && featureWeights.every((f) => f.pct === 0);

  return (
    <div
      data-testid="explainable-ai-card"
      className="bg-[#393E46] border border-[#4A515A] rounded-2xl p-6 shadow-xl space-y-6"
    >
      <div className="flex items-center justify-between pb-3 border-b border-[#4A515A]">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-[#00ADB5]" />
          <div>
            <h3 className="text-base font-bold text-[#EEEEEE]">
              Explainable AI: Why was this classified this way?
            </h3>
            <p className="text-xs text-[#A8B0B8]">
              Interpretable feature attribution & counterfactual security reasoning.
            </p>
          </div>
        </div>
        <span className="text-[11px] font-mono bg-[#0B3B40] text-[#00ADB5] px-2.5 py-1 rounded-xl border border-[#00ADB5]/30">
          Tree-Path Attribution + Heuristics
        </span>
      </div>

      {/* Feature Attribution Horizontal Bars */}
      <div className="space-y-3">
        <h4 className="text-xs uppercase font-mono font-semibold text-[#A8B0B8] tracking-wider">
          Top Model Attribution Factors
        </h4>

        {allClear ? (
          /* All-clear state: legitimate URL with zero anomalies in every dimension */
          <div className="bg-[#0B3B40]/60 border border-[#22C55E]/30 rounded-xl p-4 space-y-2">
            <div className="flex items-center gap-2 text-[#22C55E]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span className="text-sm font-bold">Zero Anomalies Detected Across All Dimensions</span>
            </div>
            <p className="text-[11px] text-[#A8B0B8] leading-relaxed">
              The model found no suspicious token patterns, brand impersonation, homoglyph encoding, abnormal subdomain
              depth, or excess lexical entropy in this URL. All five attribution factors scored 0 — consistent with the
              LEGITIMATE classification.
            </p>
            <div className="grid grid-cols-1 gap-1.5 pt-1">
              {featureWeights.map((f, idx) => (
                <div key={idx} className="flex items-center justify-between text-[11px]">
                  <span className="text-[#A8B0B8]">{f.label}</span>
                  <span className="font-mono text-[#22C55E] font-semibold">✓ 0% — Clean</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {featureWeights.map((f, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#EEEEEE] font-medium">{f.label}</span>
                  <span className="font-mono text-[#00ADB5] font-bold">{f.pct}%</span>
                </div>
                <div className="w-full bg-[#2B3139] h-2 rounded-full overflow-hidden border border-[#4A515A]">
                  <div
                    className="bg-gradient-to-r from-[#00ADB5] to-[#19C3CC] h-full rounded-full transition-all duration-700"
                    style={{ width: `${f.pct}%` }}
                  />
                </div>
                <div className="text-[10px] text-[#A8B0B8]">{f.desc}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Counterfactuals Section */}
      <div className="pt-3 border-t border-[#4A515A] space-y-3">
        <h4 className="text-xs uppercase font-mono font-semibold text-[#A8B0B8] tracking-wider flex items-center gap-1.5">
          <Sliders className="w-3.5 h-3.5 text-[#00ADB5]" />
          <span>Counterfactual Analysis ("What Would Lower Risk?")</span>
        </h4>

        <div className="space-y-2">
          {counterfactuals.map((cf, idx) => (
            <div
              key={idx}
              className="bg-[#2B3139] border border-[#4A515A] rounded-xl p-3 text-xs space-y-1"
            >
              <div className="flex items-center justify-between font-mono">
                <span className="font-bold text-[#EEEEEE]">{cf.factor}</span>
                <span className="text-[#22C55E] bg-[#22C55E]/10 px-2 py-0.5 rounded border border-[#22C55E]/30 flex items-center gap-1">
                  <ArrowDownRight className="w-3.5 h-3.5" />
                  <span>
                    {cf.original_risk !== undefined && cf.modified_risk !== undefined && cf.delta_risk !== 0
                      ? `${cf.original_risk} → ${cf.modified_risk} (${cf.delta_risk} pts)`
                      : `${cf.delta_risk}% Risk Score`}
                  </span>
                </span>
              </div>
              <p className="text-[#A8B0B8] text-[11px] leading-relaxed">
                {cf.explanation}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
