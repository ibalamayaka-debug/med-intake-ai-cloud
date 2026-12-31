# MedBridge AI — 诊前预问诊与病史结构化助手 (Cloudflare Workers AI)

[![Cloudflare Workers AI](https://img.shields.io/badge/Cloudflare%20Workers%20AI-Live%20Web%20App-F38020?logo=cloudflare&logoColor=white)](https://med-intake-ai-cloud.ibalamayaka.workers.dev)
[![Open-Source LLMs](https://img.shields.io/badge/Models-Qwen%203.8%20%7C%20Llama%203.3%20%7C%20Gemma%204%20%7C%20DeepSeek-2F7351)](#)

一款运行在 **Cloudflare Workers AI 全球边缘 GPU** 上的开源驱动 **临床诊前预问诊与病史结构化助手**：将患者杂乱、口语化的症状描述实时转化为规范的医学术语与医生可直接参考的 **OPQRST 结构化门诊病历草稿**，并采用 **Chain-of-Questioning（追问链）** 策略针对缺失病史与急症红旗征提出高价值追问。

- **在线访问地址**：https://med-intake-ai-cloud.ibalamayaka.workers.dev
- **边缘推理引擎**：Cloudflare Workers AI (`@cf/qwen/qwen3.8-27b`、`@cf/meta/llama-3.3-70b-instruct-fp8-fast`、`@cf/google/gemma-4-26b-a4b-it`、`@cf/deepseek-ai/deepseek-v4.1-flash-1214`)

---

## 核心功能

1. **口语 → 规范医学术语对照转写**：自动将患者零散表达（如「胸口压大石头」「大便黑得像柏油」「喘气有烂苹果味」）映射为标准中英文临床术语并附临床提示。
2. **多轮靶向追问（Chain-of-Questioning）**：基于 OPQRST + 红旗排危框架生成 2–3 个带临床意图标注与快捷选项的精准追问，每轮增量补全病史完整度（0–100%）。
3. **医生端结构化病历实时生成**：输出标准主诉（CC）、现病史草稿（HPI）、OPQRST 要素、关键阳性/阴性症状、既往与用药史、红旗分诊警报、鉴别参考及初筛检查建议，支持一键复制进 EMR 或导出 JSON。
4. **内置开源医疗问诊 AI 模型生态指南**：整理了 `Google MedGemma`、`BianQue 扁鹊`、`DISC-MedLLM`、`HuatuoGPT-o1`、`Baichuan-M1/M2` 等主流开源项目与选型建议。

---

## 开发与部署

```bash
npm install
npx cf build
npx cf deploy --prebuilt
```

> **免责声明**：本项目仅用于医疗信息学研究、诊前病史整理演示与医患沟通辅助，不构成任何临床诊断或处方建议。如出现胸痛、呼吸困难、偏瘫、大出血等急危重症表现，请立即急诊就医或拨打 120。
