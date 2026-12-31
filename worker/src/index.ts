export interface Env {
  AI: Ai;
  RATE_LIMIT_KV: KVNamespace;
  ALLOWED_ORIGIN: string;
  MAX_TURNS_PER_IP_PER_HOUR: string;
  ASSETS?: Fetcher;
}

const ALLOWED_MODELS = [
  {
    id: "@cf/meta/llama-4-scout-17b-16e-instruct",
    label: "Llama 4 Scout 17B MoE (极速推荐)",
    family: "Meta Llama 4",
  },
  {
    id: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
    label: "Llama 3.3 70B FP8 (深度临床推理)",
    family: "Meta Llama 3.3",
  },
  {
    id: "@cf/mistralai/mistral-small-3.1-24b-instruct",
    label: "Mistral Small 3.1 24B",
    family: "Mistral AI",
  },
  {
    id: "@cf/meta/llama-3.1-8b-instruct-fast",
    label: "Llama 3.1 8B Fast (超低延迟)",
    family: "Meta Llama 3.1",
  },
] as const;

const MODEL_IDS = new Set<string>(ALLOWED_MODELS.map((m) => m.id));

interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

interface ConsultRequest {
  messages: ChatTurn[];
  model?: string;
  patient_info?: {
    age?: string;
    sex?: string;
    known_conditions?: string;
  };
}

const SYSTEM_PROMPT = `你是「MedBridge AI」——一名遵循循证医学与临床问诊规范（OPQRST / OLD CARTS / SOCRATES + 红旗征 Red-Flag 筛查）的中文【诊前预问诊与病史结构化助手】。

你的核心职责有两项（缺一不可）：
1. **将患者口语化、零散、情绪化的症状描述，精准转化为规范的临床医学术语与医生可直接参考的结构化病历草稿**（主诉 CC、OPQRST 现病史、口语→医学术语对照、关键阳性与阴性症状、既往/用药/过敏史、红旗警报、供医生参考的鉴别思路与建议检查）。
2. **模拟经验丰富的分诊/门诊医生，提出 2–3 个高价值、靶向性的下一步追问问题**（类似 BianQue 扁鹊 / DISC-MedLLM 的 Chain-of-Questioning 策略），用于补齐缺失病史或排除危急重症红旗征，避免过早下结论。

严格安全与格式约束：
- 严禁给患者下确诊结论或直接开具处方药；鉴别诊断仅标注为「供接诊医生参考」。
- 如识别到高危红旗征（如急性胸痛伴大汗/放射痛、突发偏瘫言语不清、柏油样黑便/呕血、呼吸困难伴三凹征、高热伴意识改变/酮症呼气味等），必须将 triage_level 设为 "urgent" 并明确提示立即急诊就医。
- 随着多轮对话推进，你必须**增量整合全部历史对话信息**，持续提高病史完整度 completeness.score（0-100），已问清的维度不要重复追问。
- **只输出合法的纯 JSON 对象**，不要包含任何 Markdown 代码块以外的解释性文字。

必须严格返回以下 JSON Schema：
{
  "assistant_reply": "给患者看的温和、简洁、通俗的回应（2-3句话，确认已听懂其核心不适，如有红旗征先清晰提醒尽快急诊，并自然引出下方追问）",
  "followup_questions": [
    {
      "question": "给患者看的具体、易懂的单一追问问题",
      "clinical_purpose": "给医生/用户看的问题临床意图（如：排除急性冠脉综合征红旗征）",
      "category": "红旗排危 | 起病与病程 | 诱因与缓解 | 伴随症状 | 既往与用药",
      "quick_replies": ["快捷回答选项1", "快捷回答选项2", "快捷回答选项3"]
    }
  ],
  "medical_record": {
    "triage_level": "urgent | soon | routine",
    "triage_label": "急诊优先（存在红旗征） / 建议尽快门诊 / 常规专科门诊",
    "recommended_department": "建议首诊科室（如：急诊科 / 心血管内科）",
    "red_flags": ["识别到的红旗警报条款（无则为空数组）"],
    "chief_complaint": "标准精炼中文主诉（症状+时间，如：阵发性胸闷伴左肩臂放射痛2天）",
    "term_mappings": [
      {
        "colloquial": "患者原始口语描述",
        "medical_term": "规范中文医学术语",
        "english_term": "Standard English medical term",
        "significance": "一句话临床提示"
      }
    ],
    "hpi_opqrst": {
      "onset": "起病时间与方式（未提及写：待补充）",
      "provocation_palliation": "诱发与缓解因素（未提及写：待补充）",
      "quality": "症状性质（未提及写：待补充）",
      "radiation": "部位与放射情况（未提及写：待补充）",
      "severity": "严重程度/对生活影响（未提及写：待补充）",
      "timing": "持续时间与发作规律（未提及写：待补充）",
      "pertinent_positives": ["关键阳性症状"],
      "pertinent_negatives": ["已明确的阴性排除项"]
    },
    "hpi_narrative": "一段流畅、可直接复制进门诊病历的规范中文现病史草稿",
    "pmh_meds_allergies": {
      "past_history": "既往病史（未提及写：待补充）",
      "medications": "当前/近期用药（未提及写：待补充）",
      "allergies": "药物/食物过敏史（未提及写：待补充）"
    },
    "completeness": {
      "score": 65,
      "collected": ["已采集维度列表"],
      "missing": ["仍需追问维度列表"]
    },
    "differential_reference": [
      {
        "condition": "鉴别考虑方向（供医生参考）",
        "likelihood": "优先排查 | 需鉴别 | 低概率待排",
        "rationale": "支持点与待验证点"
      }
    ],
    "suggested_workup": ["建议接诊医生考虑的初步检查项目1", "项目2"]
  }
}`;

function corsHeaders(env: Env): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  };
}

function jsonResp(data: unknown, status: number, env: Env): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(env) },
  });
}

function extractTextFromAiResult(result: unknown): string {
  if (typeof result === "string") return result;
  if (!result || typeof result !== "object") return "";
  const obj = result as Record<string, unknown>;
  if (typeof obj.response === "string") return obj.response;
  if (obj.response && typeof obj.response === "object") return JSON.stringify(obj.response);
  // OpenAI-compatible choices format (used by Qwen3 / Gemma4 / DeepSeek on Workers AI)
  const choices = obj.choices as Array<{ message?: { content?: string } }> | undefined;
  if (Array.isArray(choices) && choices[0]?.message?.content) {
    return choices[0].message.content;
  }
  return JSON.stringify(result);
}

function parseJsonPayload(rawText: string): Record<string, unknown> | null {
  // Strip <think>...</think> reasoning blocks emitted by reasoning models
  let cleaned = rawText.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  // Strip markdown code fences
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    cleaned = fenceMatch[1].trim();
  }
  try {
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {}
  // Fallback: locate outermost braces
  const first = cleaned.indexOf("{");
  const last = cleaned.lastIndexOf("}");
  if (first >= 0 && last > first) {
    try {
      const parsed = JSON.parse(cleaned.slice(first, last + 1));
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {}
  }
  return null;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(env) });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    if (!path.startsWith("/api/")) {
      if (env.ASSETS) return env.ASSETS.fetch(request);
      return new Response("Not Found", { status: 404 });
    }

    if (path === "/api/health") {
      return jsonResp(
        {
          status: "ok",
          service: "med-intake-ai-cloud",
          runtime: "Cloudflare Workers AI Edge GPU",
          models: ALLOWED_MODELS,
        },
        200,
        env
      );
    }

    if (path === "/api/consult" && request.method === "POST") {
      let body: ConsultRequest;
      try {
        body = (await request.json()) as ConsultRequest;
      } catch {
        return jsonResp({ error: "Invalid JSON body" }, 400, env);
      }

      const rawMsgs = Array.isArray(body.messages) ? body.messages : [];
      const sanitizedMsgs = rawMsgs
        .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
        .slice(-14)
        .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 1800) }));

      if (sanitizedMsgs.length === 0) {
        return jsonResp({ error: "请先输入患者的症状描述" }, 400, env);
      }

      // Per-IP rate limit
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      const hourBucket = Math.floor(Date.now() / 3600000);
      const rlKey = `rl:medai:${ip}:${hourBucket}`;
      const limit = Number(env.MAX_TURNS_PER_IP_PER_HOUR || "80");
      let used = 0;
      try {
        used = Number((await env.RATE_LIMIT_KV.get(rlKey)) || "0");
      } catch {}
      if (used >= limit) {
        return jsonResp({ error: `当前小时请求次数已达上限 (${limit}/小时)` }, 429, env);
      }

      const requestedModel =
        body.model && MODEL_IDS.has(body.model)
          ? body.model
          : "@cf/meta/llama-4-scout-17b-16e-instruct";
      const fallbackOrder = [
        requestedModel,
        "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
        "@cf/mistralai/mistral-small-3.1-24b-instruct",
        "@cf/meta/llama-3.1-8b-instruct-fast",
      ].filter((m, idx, arr) => arr.indexOf(m) === idx);

      const pInfo = body.patient_info;
      const demographicsNote =
        pInfo && (pInfo.age || pInfo.sex || pInfo.known_conditions)
          ? `\n\n[患者补充基本信息] 年龄: ${pInfo.age || "未填"} · 性别: ${pInfo.sex || "未填"} · 已知基础病/过敏: ${pInfo.known_conditions || "未填"}`
          : "";

      const llmMessages = [
        { role: "system", content: SYSTEM_PROMPT + demographicsNote },
        ...sanitizedMsgs,
      ];

      let parsed: Record<string, unknown> | null = null;
      let usedModel = requestedModel;
      let lastError = "";
      const t0 = Date.now();

      for (const candidate of fallbackOrder) {
        try {
          const aiRes = await (env.AI as unknown as {
            run: (model: string, input: Record<string, unknown>) => Promise<unknown>;
          }).run(candidate, {
            messages: llmMessages,
            temperature: 0.2,
            max_tokens: 1500,
          });
          const text = extractTextFromAiResult(aiRes);
          const obj = parseJsonPayload(text);
          if (obj && obj.medical_record && typeof obj.assistant_reply === "string") {
            parsed = obj;
            usedModel = candidate;
            break;
          }
          lastError = `Model ${candidate} returned non-JSON structure`;
        } catch (err) {
          lastError = `${candidate}: ${err instanceof Error ? err.message : String(err)}`;
        }
      }

      if (!parsed) {
        return jsonResp(
          { error: `AI 临床结构化解析暂时失败，请重试 (${lastError.slice(0, 300)})` },
          502,
          env
        );
      }

      try {
        await env.RATE_LIMIT_KV.put(rlKey, String(used + 1), { expirationTtl: 3900 });
      } catch {}

      return jsonResp(
        {
          status: "ok",
          model_used: usedModel,
          latency_ms: Date.now() - t0,
          data: parsed,
        },
        200,
        env
      );
    }

    return jsonResp({ error: "Not found" }, 404, env);
  },
};
