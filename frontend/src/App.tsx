import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  Check,
  ClipboardCopy,
  FileJson,
  Github,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import { OPEN_SOURCE_MODELS, PATIENT_STARTERS, type PatientStarter } from "./data/presets";
import type { ConsultResponsePayload, MedicalRecord, UiChatMessage } from "./types";

const MODEL_OPTIONS = [
  { id: "@cf/meta/llama-4-scout-17b-16e-instruct", label: "Llama 4 Scout 17B · 极速临床推荐" },
  { id: "@cf/meta/llama-3.3-70b-instruct-fp8-fast", label: "Llama 3.3 70B FP8 · 深度推理" },
  { id: "@cf/mistralai/mistral-small-3.1-24b-instruct", label: "Mistral Small 3.1 24B" },
  { id: "@cf/meta/llama-3.1-8b-instruct-fast", label: "Llama 3.1 8B · 超低延迟" },
];

type RightTab = "record" | "models";

function formatRecordForEmr(rec: MedicalRecord, age: string, sex: string, known: string): string {
  const lines = [
    "【诊前预问诊结构化病历草稿 · 供接诊医生参考（非最终诊断）】",
    `患者信息：${sex || "未知"} / ${age || "未知"} | 已知基础病：${known || "未填"}`,
    `分诊风险：${rec.triage_label} | 建议科室：${rec.recommended_department}`,
    rec.red_flags.length ? `⚠ 红旗警报：${rec.red_flags.join("；")}` : "",
    "",
    `【主诉】${rec.chief_complaint}`,
    `【现病史】${rec.hpi_narrative}`,
    "",
    "【OPQRST 结构化要素】",
    `- 起病 (Onset)：${rec.hpi_opqrst.onset}`,
    `- 诱因与缓解 (Provocation/Palliation)：${rec.hpi_opqrst.provocation_palliation}`,
    `- 性质 (Quality)：${rec.hpi_opqrst.quality}`,
    `- 部位与放射 (Radiation)：${rec.hpi_opqrst.radiation}`,
    `- 严重程度 (Severity)：${rec.hpi_opqrst.severity}`,
    `- 持续与节律 (Timing)：${rec.hpi_opqrst.timing}`,
    `- 关键阳性：${rec.hpi_opqrst.pertinent_positives.join("、") || "无"}`,
    `- 关键阴性排除：${rec.hpi_opqrst.pertinent_negatives.join("、") || "待补充"}`,
    "",
    `【既往史】${rec.pmh_meds_allergies.past_history}`,
    `【用药史】${rec.pmh_meds_allergies.medications}`,
    `【过敏史】${rec.pmh_meds_allergies.allergies}`,
    "",
    "【供医生参考的鉴别思路】",
    ...rec.differential_reference.map((d) => `- ${d.condition}（${d.likelihood}）：${d.rationale}`),
    "",
    `【建议完善初筛检查】${rec.suggested_workup.join("、")}`,
  ];
  return lines.filter((l) => l !== undefined).join("\n");
}

export default function App() {
  const [model, setModel] = useState<string>(MODEL_OPTIONS[0].id);
  const [age, setAge] = useState<string>("");
  const [sex, setSex] = useState<string>("");
  const [known, setKnown] = useState<string>("");
  const [input, setInput] = useState<string>("");

  const [messages, setMessages] = useState<UiChatMessage[]>([]);
  const [record, setRecord] = useState<MedicalRecord | null>(null);
  const [busy, setBusy] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [rightTab, setRightTab] = useState<RightTab>("record");
  const [copied, setCopied] = useState<boolean>(false);

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  const sendMessage = async (
    text: string,
    overrideDemo?: { age: string; sex: string; known: string },
    resetHistory = false
  ) => {
    const trimmed = text.trim();
    if (!trimmed || busy) return;

    setErrorMsg(null);
    const baseMsgs = resetHistory ? [] : messages;
    const userMsg: UiChatMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      content: trimmed,
    };
    const nextHistory = [...baseMsgs, userMsg];
    setMessages(nextHistory);
    setInput("");
    setBusy(true);
    setRightTab("record");

    const demo = overrideDemo ?? { age, sex, known };

    try {
      const apiMessages = nextHistory.map((m) => ({
        role: m.role,
        content: m.content,
      }));
      const res = await fetch("/api/consult", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          messages: apiMessages,
          patient_info: {
            age: demo.age,
            sex: demo.sex,
            known_conditions: demo.known,
          },
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        model_used?: string;
        latency_ms?: number;
        data?: ConsultResponsePayload;
      };
      if (!res.ok || !json.data) {
        throw new Error(json.error || `请求失败 (${res.status})`);
      }

      const payload = json.data;
      const aiMsg: UiChatMessage = {
        id: `a_${Date.now()}`,
        role: "assistant",
        content: payload.assistant_reply,
        followups: payload.followup_questions || [],
        modelUsed: json.model_used,
        latencyMs: json.latency_ms,
      };
      setMessages((prev) => [...prev, aiMsg]);
      if (payload.medical_record) {
        setRecord(payload.medical_record);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleStartPreset = (starter: PatientStarter) => {
    setAge(starter.age);
    setSex(starter.sex);
    setKnown(starter.known);
    setRecord(null);
    sendMessage(starter.text, { age: starter.age, sex: starter.sex, known: starter.known }, true);
  };

  const handleReset = () => {
    setMessages([]);
    setRecord(null);
    setErrorMsg(null);
    setInput("");
  };

  const handleCopyEmr = async () => {
    if (!record) return;
    await navigator.clipboard.writeText(formatRecordForEmr(record, age, sex, known));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadJson = () => {
    if (!record) return;
    const blob = new Blob([JSON.stringify({ patient: { age, sex, known }, medical_record: record }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `medbridge_intake_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="app-shell">
      {/* Top Bar */}
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">
            <Stethoscope size={20} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="brand-title">
              <span>MedBridge AI</span>
              <span className="pill pill-amber">口语 → 规范医学病历</span>
              <span className="pill pill-forest">靶向追问 · OPQRST</span>
            </div>
            <div className="brand-sub">
              开源驱动的诊前预问诊与病史结构化助手 · Cloudflare Workers AI Edge GPU 实时推理
            </div>
          </div>
        </div>

        <div className="topbar-right">
          <select
            className="select-input"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            title="切换 Cloudflare Workers AI 开源推理模型"
          >
            {MODEL_OPTIONS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
          <button className="btn" onClick={handleReset} title="清空对话重新开始">
            <RotateCcw size={13} /> 新问诊
          </button>
          <a
            className="btn"
            href="https://github.com/ibalamayaka-debug/med-intake-ai-cloud"
            target="_blank"
            rel="noreferrer"
          >
            <Github size={14} /> GitHub
          </a>
        </div>
      </header>

      {/* Main 2-Pane Clinical Workbench */}
      <main className="workbench">
        {/* LEFT PANE: Patient Messy Description & Targeted Follow-Up Chat */}
        <section className="pane-left">
          <div className="pane-header">
            <span className="pane-title">
              <Sparkles size={14} color="#fb923c" /> 患者端：口语自由倾诉 & 靶向追问
            </span>
            <span className="pill pill-forest">多轮增量采集</span>
          </div>

          {/* Optional Patient Demographics */}
          <div className="demo-bar">
            <input
              className="text-input"
              style={{ width: 82 }}
              placeholder="年龄(如58岁)"
              value={age}
              onChange={(e) => setAge(e.target.value)}
            />
            <select className="select-input" style={{ width: 76 }} value={sex} onChange={(e) => setSex(e.target.value)}>
              <option value="">性别</option>
              <option value="男">男</option>
              <option value="女">女</option>
            </select>
            <input
              className="text-input"
              style={{ flex: 1, minWidth: 140 }}
              placeholder="已知基础病 / 近期用药 / 过敏史（可选）"
              value={known}
              onChange={(e) => setKnown(e.target.value)}
            />
          </div>

          {/* Chat Thread or Starter Gallery */}
          <div className="chat-scroll">
            {messages.length === 0 ? (
              <div>
                <div className="card" style={{ marginBottom: 10 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: "#fed7aa", marginBottom: 5 }}>
                    直接用大白话、碎碎念描述不舒服的地方，AI 会帮你整理成医生一眼看懂的专业病历
                  </div>
                  <p style={{ fontSize: 12, color: "var(--text-muted)", lineHeight: 1.55 }}>
                    右侧会实时生成「口语→医学术语对照」「标准主诉与 OPQRST 现病史」「红旗急症警报」，同时 AI 会像门诊医生一样针对缺失的关键信息提出 2–3 个高价值追问（点下方典型口语案例可一键体验）：
                  </p>
                </div>

                <div className="starter-grid">
                  {PATIENT_STARTERS.map((s) => (
                    <button key={s.id} className="starter-card" onClick={() => handleStartPreset(s)}>
                      <div className="starter-title">
                        <span>{s.title}</span>
                        <span className="pill pill-amber">{s.deptHint}</span>
                      </div>
                      <div className="starter-quote">“{s.text}”</div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className="msg-row">
                  {m.role === "user" ? (
                    <div className="msg-user">{m.content}</div>
                  ) : (
                    <div className="msg-assistant">
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: "#65b388" }}>MedBridge 预问诊助手</span>
                        {m.modelUsed && (
                          <span className="pill">
                            {m.modelUsed.split("/").pop()} · {((m.latencyMs || 0) / 1000).toFixed(1)}s
                          </span>
                        )}
                      </div>
                      <div>{m.content}</div>

                      {m.followups && m.followups.length > 0 && (
                        <div className="followup-list">
                          {m.followups.map((fq, idx) => {
                            const isRed = fq.category.includes("红旗");
                            return (
                              <div key={idx} className={`followup-box ${isRed ? "redflag" : ""}`}>
                                <div className="followup-head">
                                  <span className={`pill ${isRed ? "pill-coral" : "pill-forest"}`}>
                                    追问 {idx + 1} · {fq.category}
                                  </span>
                                </div>
                                <div className="followup-q">{fq.question}</div>
                                <div className="followup-purpose">临床提问意图：{fq.clinical_purpose}</div>
                                {fq.quick_replies && fq.quick_replies.length > 0 && (
                                  <div className="quick-chips">
                                    {fq.quick_replies.map((qr, qi) => (
                                      <button
                                        key={qi}
                                        className="chip-btn"
                                        disabled={busy}
                                        onClick={() => sendMessage(`关于「${fq.question}」：${qr}`)}
                                      >
                                        {qr}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}

            {busy && (
              <div className="msg-assistant" style={{ display: "flex", alignItems: "center", gap: 9 }}>
                <span className="spinner-inline" />
                <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>
                  正在进行医学术语规范化转写、红旗征筛查与靶向追问生成...
                </span>
              </div>
            )}

            {errorMsg && <div className="error-banner">{errorMsg}</div>}
            <div ref={chatEndRef} />
          </div>

          {/* Input Composer */}
          <div className="composer">
            <div className="composer-row">
              <textarea
                className="composer-textarea"
                placeholder="用自然口语描述哪里不舒服、什么时候开始的、吃过什么药，或回答上方追问...（Enter 发送，Shift+Enter 换行）"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage(input);
                  }
                }}
              />
              <button
                className="btn btn-primary"
                style={{ height: 46, padding: "0 16px" }}
                disabled={busy || !input.trim()}
                onClick={() => sendMessage(input)}
              >
                <Send size={14} /> 发送
              </button>
            </div>
            <div className="disclaimer-bar">
              <span>⚠ 本工具仅作诊前病史整理与问诊参考，不构成医疗诊断或处方；急重症请立即拨打 120 或急诊就医。</span>
            </div>
          </div>
        </section>

        {/* RIGHT PANE: Doctor-Facing Structured Medical Record & Open-Source Model Guide */}
        <section className="pane-right">
          <div className="pane-header">
            <div className="right-tabs">
              <button
                className={`tab-pill ${rightTab === "record" ? "active" : ""}`}
                onClick={() => setRightTab("record")}
              >
                医生端结构化病历
              </button>
              <button
                className={`tab-pill ${rightTab === "models" ? "active" : ""}`}
                onClick={() => setRightTab("models")}
              >
                <BookOpen size={12} style={{ marginRight: 4, verticalAlign: "-2px" }} />
                开源医疗问诊 AI 生态
              </button>
            </div>
            {rightTab === "record" && record && (
              <div style={{ display: "flex", gap: 6 }}>
                <button className="btn" onClick={handleCopyEmr}>
                  {copied ? <Check size={13} color="#65b388" /> : <ClipboardCopy size={13} />}
                  {copied ? "已复制" : "复制病历"}
                </button>
                <button className="btn" onClick={handleDownloadJson} title="导出结构化 JSON">
                  <FileJson size={13} /> JSON
                </button>
              </div>
            )}
          </div>

          <div className="right-scroll">
            {rightTab === "models" ? (
              <div>
                <div className="card" style={{ marginBottom: 10 }}>
                  <div className="card-title">开源医疗预问诊与追问模型全景</div>
                  <p style={{ fontSize: 12, color: "var(--text-muted)", lineHeight: 1.58 }}>
                    将患者杂乱口语转化为规范医学病历并主动靶向追问，在医学 NLP 中称为{" "}
                    <strong style={{ color: "#fed7aa" }}>Clinical History-Taking & Pre-Consultation（诊前预问诊）</strong>
                    。目前学术与开源界已有多款成熟模型，重点解决通用大模型「过早下结论、不会像医生一样分步追问」的问题：
                  </p>
                </div>
                {OPEN_SOURCE_MODELS.map((m) => (
                  <div key={m.name} className="model-card">
                    <h4>
                      <span>{m.name}</span>
                      <span className="pill pill-forest">{m.badge}</span>
                    </h4>
                    <div style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "#fdba74", marginBottom: 5 }}>
                      {m.org} · {m.params} · {m.specialty}
                    </div>
                    <p>{m.strengths}</p>
                    <a
                      href={m.repoUrl}
                      target="_blank"
                      rel="noreferrer"
                      style={{ fontSize: 11.5, color: "#65b388", textDecoration: "none", fontFamily: "var(--font-mono)" }}
                    >
                      → 查看模型/仓库：{m.repoUrl}
                    </a>
                  </div>
                ))}
              </div>
            ) : !record ? (
              <div className="card" style={{ textAlign: "center", padding: "36px 20px" }}>
                <Stethoscope size={32} color="#fb923c" style={{ marginBottom: 10, opacity: 0.85 }} />
                <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 6 }}>等待患者输入症状描述</div>
                <p style={{ fontSize: 12, color: "var(--text-muted)", lineHeight: 1.6, maxWidth: 380, margin: "0 auto" }}>
                  在左侧输入口语描述或点击任意典型病例，右侧将实时输出：分诊红旗警报、口语→专业医学术语对照表、规范中文主诉与 OPQRST 现病史、完整度评分以及供接诊医生参考的鉴别检查清单。
                </p>
              </div>
            ) : (
              <>
                {/* 1. Red-Flag Triage Banner */}
                <div className={`triage-banner triage-${record.triage_level}`}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span style={{ fontWeight: 700, fontSize: 13, display: "flex", alignItems: "center", gap: 6 }}>
                      {record.triage_level === "urgent" ? (
                        <ShieldAlert size={16} color="#fb7185" />
                      ) : (
                        <AlertTriangle size={15} color="#fb923c" />
                      )}
                      {record.triage_label}
                    </span>
                    <span className="pill pill-amber">建议科室：{record.recommended_department}</span>
                  </div>
                  {record.red_flags && record.red_flags.length > 0 && (
                    <div style={{ fontSize: 12, color: "#fecdd3", lineHeight: 1.5 }}>
                      <strong>识别到红旗征：</strong>
                      {record.red_flags.join("；")}
                    </div>
                  )}
                </div>

                {/* 2. History Completeness Meter */}
                <div className="card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span className="card-title" style={{ marginBottom: 0 }}>
                      病史采集完整度 (OPQRST + 既往史)
                    </span>
                    <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700, fontSize: 13, color: "#65b388" }}>
                      {record.completeness?.score ?? 0}%
                    </span>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${Math.max(5, Math.min(100, record.completeness?.score ?? 0))}%` }}
                    />
                  </div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", fontSize: 10.5 }}>
                    {(record.completeness?.collected || []).map((c, i) => (
                      <span key={`c-${i}`} className="pill pill-forest">
                        ✓ {c}
                      </span>
                    ))}
                    {(record.completeness?.missing || []).map((m, i) => (
                      <span key={`m-${i}`} className="pill pill-amber">
                        待追问: {m}
                      </span>
                    ))}
                  </div>
                </div>

                {/* 3. Chief Complaint & Doctor-Ready Narrative HPI */}
                <div className="card">
                  <div className="card-title">规范主诉 (CC) & 现病史草稿 (HPI)</div>
                  <div
                    style={{
                      background: "rgba(251, 146, 60, 0.12)",
                      border: "1px solid rgba(251, 146, 60, 0.35)",
                      borderRadius: 8,
                      padding: "8px 10px",
                      fontSize: 13.5,
                      fontWeight: 700,
                      color: "#fff7ed",
                      marginBottom: 9,
                    }}
                  >
                    主诉：{record.chief_complaint}
                  </div>
                  <p style={{ fontSize: 12.5, lineHeight: 1.65, color: "#f3dfd0" }}>{record.hpi_narrative}</p>
                </div>

                {/* 4. Colloquial -> Medical Terminology Translation Table */}
                {record.term_mappings && record.term_mappings.length > 0 && (
                  <div className="card">
                    <div className="card-title">患者口语 → 规范医学术语转写对照</div>
                    <table className="term-table">
                      <thead>
                        <tr>
                          <th>患者原始口语</th>
                          <th>规范医学术语</th>
                          <th>临床提示</th>
                        </tr>
                      </thead>
                      <tbody>
                        {record.term_mappings.map((tm, i) => (
                          <tr key={i}>
                            <td style={{ color: "var(--text-muted)" }}>“{tm.colloquial}”</td>
                            <td>
                              <div style={{ fontWeight: 700, color: "#fed7aa" }}>{tm.medical_term}</div>
                              <div style={{ fontSize: 10.5, fontFamily: "var(--font-mono)", color: "#65b388" }}>
                                {tm.english_term}
                              </div>
                            </td>
                            <td style={{ color: "#e7d5c8", fontSize: 11.5 }}>{tm.significance}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* 5. Structured OPQRST & Pertinent Positives/Negatives */}
                <div className="card">
                  <div className="card-title">OPQRST 结构化现病史要素</div>
                  <div className="opqrst-grid">
                    <div className="opqrst-cell">
                      <div className="opqrst-k">O · 起病 (Onset)</div>
                      <div className="opqrst-v">{record.hpi_opqrst.onset}</div>
                    </div>
                    <div className="opqrst-cell">
                      <div className="opqrst-k">P · 诱因/缓解 (Provocation)</div>
                      <div className="opqrst-v">{record.hpi_opqrst.provocation_palliation}</div>
                    </div>
                    <div className="opqrst-cell">
                      <div className="opqrst-k">Q · 性质 (Quality)</div>
                      <div className="opqrst-v">{record.hpi_opqrst.quality}</div>
                    </div>
                    <div className="opqrst-cell">
                      <div className="opqrst-k">R · 部位/放射 (Radiation)</div>
                      <div className="opqrst-v">{record.hpi_opqrst.radiation}</div>
                    </div>
                    <div className="opqrst-cell">
                      <div className="opqrst-k">S · 严重程度 (Severity)</div>
                      <div className="opqrst-v">{record.hpi_opqrst.severity}</div>
                    </div>
                    <div className="opqrst-cell">
                      <div className="opqrst-k">T · 持续与节律 (Timing)</div>
                      <div className="opqrst-v">{record.hpi_opqrst.timing}</div>
                    </div>
                  </div>
                  <div style={{ marginTop: 9, fontSize: 11.5, display: "flex", flexDirection: "column", gap: 4 }}>
                    <div>
                      <strong style={{ color: "#fb923c" }}>关键阳性症状：</strong>
                      {(record.hpi_opqrst.pertinent_positives || []).join("、") || "—"}
                    </div>
                    <div>
                      <strong style={{ color: "#65b388" }}>已排除阴性项：</strong>
                      {(record.hpi_opqrst.pertinent_negatives || []).join("、") || "待补充"}
                    </div>
                    <div>
                      <strong style={{ color: "#facc15" }}>既往/用药/过敏：</strong>
                      {record.pmh_meds_allergies.past_history} ｜ 用药：{record.pmh_meds_allergies.medications} ｜ 过敏：
                      {record.pmh_meds_allergies.allergies}
                    </div>
                  </div>
                </div>

                {/* 6. Differential Considerations & Suggested Workup (Doctor Reference Only) */}
                <div className="card">
                  <div className="card-title">鉴别诊断参考 & 建议初筛检查（仅限接诊医生参考）</div>
                  {(record.differential_reference || []).map((d, i) => (
                    <div key={i} className="diff-item">
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 3 }}>
                        <strong style={{ fontSize: 12.5, color: "#fff7ed" }}>{d.condition}</strong>
                        <span className={`pill ${d.likelihood.includes("优先") ? "pill-coral" : "pill-amber"}`}>
                          {d.likelihood}
                        </span>
                      </div>
                      <div style={{ fontSize: 11.5, color: "var(--text-muted)", lineHeight: 1.48 }}>{d.rationale}</div>
                    </div>
                  ))}
                  {record.suggested_workup && record.suggested_workup.length > 0 && (
                    <div style={{ marginTop: 8, display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: "#65b388" }}>建议初筛检查：</span>
                      {record.suggested_workup.map((w, i) => (
                        <span key={i} className="pill pill-forest">
                          {w}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
