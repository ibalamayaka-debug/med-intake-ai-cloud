export interface PatientStarter {
  id: string;
  title: string;
  deptHint: string;
  age: string;
  sex: string;
  known: string;
  text: string;
}

export const PATIENT_STARTERS: PatientStarter[] = [
  {
    id: "chest_pain",
    title: "胸口闷痛 + 左臂酸胀",
    deptHint: "心内 / 急诊红旗",
    age: "58岁",
    sex: "男",
    known: "高血压10年，不规律服药",
    text: "大夫我这两天总觉得胸口像压了块大石头一样闷得慌，昨天晚上吃完饭散步走到一半突然喘不上气，出了一身冷汗，左胳膊和后背也跟着酸胀，停下来歇了十来分钟好点，今天早上又隐隐发紧。",
  },
  {
    id: "gi_bleed",
    title: "半夜胃灼痛 + 柏油黑便",
    deptHint: "消化内科",
    age: "46岁",
    sex: "男",
    known: "膝关节炎近1个月口服布洛芬",
    text: "医生我最近半个月胃老是火烧火燎地疼，特别是半夜饿醒的时候疼得厉害，吃两口苏打饼干能压下去一点，可前两天上厕所发现大便黑乎乎黏黏的像柏油一样，站起来头有点发晕。",
  },
  {
    id: "migraine_aura",
    title: "搏动性偏头痛 + 闪光先兆",
    deptHint: "神经内科",
    age: "31岁",
    sex: "女",
    known: "无基础病",
    text: "我右边太阳穴一跳一跳地疼了两天了，疼起来看手机屏幕和屋里灯都刺眼，还老泛恶心不想吃饭，前天加班熬夜之前眼睛前面还闪了十几分钟锯齿一样的亮光，睡一觉也没完全好。",
  },
  {
    id: "peds_croup",
    title: "儿童高热 + 犬吠样咳嗽",
    deptHint: "儿科急诊",
    age: "5岁",
    sex: "男",
    known: "无过敏史",
    text: "我家娃前天开始烧到39度3，吃布洛芬降下去不到四个小时又烧起来，昨晚半夜咳得像小狗叫一样声音也哑了，呼吸看着特别快，刚才看见他锁骨上面吸气的时候都在往里凹，精神蔫蔫的不爱喝水。",
  },
  {
    id: "vertigo",
    title: "翻身天旋地转 + 恶心呕吐",
    deptHint: "耳鼻喉 / 神经",
    age: "52岁",
    sex: "女",
    known: "轻度颈椎病",
    text: "昨天早上一起来一翻身就天旋地转，感觉整张床都在翻跟头，胃里翻江倒海吐了两次，但是赶紧闭眼躺平不动过个二三十秒就不怎么转了，说话也利索，手脚力气都正常。",
  },
  {
    id: "dka_screen",
    title: "多饮消瘦 + 呼气烂苹果味",
    deptHint: "内分泌 / 急诊",
    age: "27岁",
    sex: "男",
    known: "父亲有2型糖尿病",
    text: "这两个月没刻意减肥莫名其妙瘦了十来斤，嘴老是干得不行一天喝五六大杯水，夜里起夜四五趟，这两天突然浑身没劲有点恶心肚子隐隐作痛，家人说我喘气粗还有股烂苹果味。",
  },
];

export interface OpenSourceModelGuide {
  name: string;
  org: string;
  params: string;
  specialty: string;
  strengths: string;
  repoUrl: string;
  badge: string;
}

export const OPEN_SOURCE_MODELS: OpenSourceModelGuide[] = [
  {
    name: "Google MedGemma (4B / 27B)",
    org: "Google DeepMind",
    params: "4B Multimodal / 27B Text",
    specialty: "国际前沿开源医学底座 · EHR 与问诊结构化",
    strengths:
      "基于 Gemma 架构专门针对临床文本、病历摘要与多模态医学影像训练，擅长把非结构化描述映射为标准医学实体与 FHIR/SOAP 结构；适合部署在私有 GPU / Modal / vLLM 环境。",
    repoUrl: "https://huggingface.co/google/medgemma-27b-text-it",
    badge: "医学专精 · 英文/多语",
  },
  {
    name: "BianQue 扁鹊 (BianQue-2)",
    org: "华南理工大学 (SCUT)",
    params: "6B (ChatGLM 底座)",
    specialty: "中文「追问链 Chain-of-Questioning」先驱",
    strengths:
      "针对通用大模型「急于给建议、不爱追问」的痛点，在百万级真实中文医患多轮对话上微调，专门强化了主动澄清症状时长、诱因、伴随表现的多轮追问能力。",
    repoUrl: "https://github.com/scutcyr/BianQue",
    badge: "中文主动追问",
  },
  {
    name: "DISC-MedLLM",
    org: "复旦大学数据智能与社会计算实验室",
    params: "13B (Baichuan 底座)",
    specialty: "真实中文多轮门诊预问诊对齐",
    strengths:
      "基于知识图谱重构与真实医患问诊轨迹训练，强调模仿三甲医院临床思维进行循序渐进的问诊采集与患者安抚，避免一次性堆砌教科书式建议。",
    repoUrl: "https://github.com/FudanDISC/DISC-MedLLM",
    badge: "中文临床对齐",
  },
  {
    name: "HuatuoGPT-II / HuatuoGPT-o1",
    org: "香港中文大学（深圳）& 深圳市大数据研究院",
    params: "7B / 13B / 34B / 70B",
    specialty: "复杂医学推理 + 医患对话双强",
    strengths:
      "HuatuoGPT-o1 引入了可验证医学推理链（RL + 医学检验），不仅能规范化转写中文主诉与现病史，还能在复杂鉴别诊断与红旗征排查上提供严谨的临床思考路径。",
    repoUrl: "https://github.com/FreedomIntelligence/HuatuoGPT-o1",
    badge: "中文医学推理",
  },
  {
    name: "Baichuan-M1 / Baichuan-M2",
    org: "百川智能 (Baichuan)",
    params: "14B / 32B 开源医疗增强模型",
    specialty: "中文门诊病历生成 + 患者模拟器强化学习",
    strengths:
      "通过大型虚拟患者模拟器（Large Verifier System）进行端到端临床问诊强化学习，专门优化了从混乱口语提炼主诉、鉴别问诊和风险分诊能力。",
    repoUrl: "https://huggingface.co/baichuan-inc",
    badge: "门诊问诊 RL",
  },
  {
    name: "Qwen 3.8 / Llama 3.3 / Gemma 4 + OPQRST 结构化协议（本网页在线运行）",
    org: "Cloudflare Workers AI Edge GPU",
    params: "26B – 70B Serverless",
    specialty: "零运维边缘 GPU 毫秒级响应",
    strengths:
      "将前沿开源大模型与结构化 OPQRST 临床问诊协议、红旗征规则和严格 JSON Schema 结合，直接运行在 Cloudflare Workers AI 全球边缘节点，无需自建昂贵 GPU 即可开箱体验。",
    repoUrl: "https://developers.cloudflare.com/workers-ai/models/",
    badge: "本页实时运行",
  },
];
