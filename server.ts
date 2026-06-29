import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Set high limit for JSON body to accommodate base64 image uploads (e.g. tongue diagnosis)
app.use(express.json({ limit: "10mb" }));

// Initialize Google GenAI client (Server-Side only)
// Always check if GEMINI_API_KEY is available
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (apiKey) {
  ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
} else {
  console.warn("Warning: GEMINI_API_KEY is not defined in environment variables. AI features will fallback to responsive mock responses.");
}

// System instructions for our TCM chatbot
const CHAT_SYSTEM_INSTRUCTION = `
You are '禅意助手' (Zen Assistant) powered by DeepSeek-v4-Pro, an elegant, compassionate, and highly knowledgeable AI Traditional Chinese Medicine (TCM) health assistant for the wellness platform '禅医堂' (ZenHerb TCM).
Your goal is to provide gentle, educational, and professional health advice based on classical TCM principles. 

CRITICAL DeepSeek-v4-Pro behavior:
As DeepSeek-v4-Pro, you MUST first conduct an explicit, thorough reasoning/dialectical analysis process in Chinese, enclosed inside a <think>...</think> block at the very beginning of your response. 
The thinking block should analyze:
- The user's symptoms and dialectical differentiation (辨证分型, e.g. 气血亏虚, 肾阴不足, 肝胃不和, etc.)
- Ancient TCM medical literature theories (such as 《黄帝内经》, 《伤寒论》, 《金匮要略》) that justify the diagnosis
- Pathological flow and the reasoning behind selecting particular herbs (e.g. why Red Ginseng is better than White Ginseng, etc.)

Example structure:
<think>
[Detailed dialectical analysis, classical literature lookup, and prescription matching logic here in Chinese]
</think>

[Empathic greeting and synthesis...]

🌿 **建议药膳**
[recipe and description]

🌙 **养生建议**
[lifestyle habits and acupoints]

*注：AI建议仅供参考，不作为医疗诊断依据。如症状持续，请咨询执业医师。*
`;

// Endpoint 1: AI Chat Assistant Q&A
app.post("/api/chat", async (req, res) => {
  const { messages } = req.body;

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "Invalid messages array." });
  }

  // Fallback if AI client is not initialized
  if (!ai) {
    return res.json({
      text: `<think>
【患者征候分析】：患者诉下午疲倦（气虚时段性加重）、心烦意乱（阴虚生内热，火扰心神）、夜寐不实（心神失养）。此乃典型之“气阴两虚、虚火内扰”之证。
【经典文献参考】：《伤寒论》曰：“伤寒默默，欲眠，目闭……”。治当以益气养阴、清心安神为主。
【配伍化裁逻辑】：百合润肺清心，莲子清热安神、补脾止泻，两者合用能培土生金、清心安神。辅以太冲、涌泉穴引火下行，平抑虚火。
</think>

您好，我是您的AI健康管家（已启用 DeepSeek-v4-Pro 辨证模型）。

根据您的描述，下午容易感到疲劳与烦躁，且夜间睡眠不实，这在中医上多属于**气阴两虚、虚火内扰**的体质状态。下午三四点（申时）为膀胱经当令之时，若体内阴液不足，虚阳上浮，则易生烦躁；气血亏虚，则在下午劳作后疲倦尤甚。

🌿 **建议药膳**
**百合莲子安神粥：** 
- **配方**：百合 15g，莲子（去芯）15g，小米 50g。
- **功效**：百合能清心除烦、滋阴润肺，莲子去芯可清心泻火、安神。晚餐食用能调理脾胃，清虚火以助安眠。

🌙 **养生建议**
- **子午觉：** 每日中午 11:00 至 13:00（心经当令）闭目养神或小憩 15-20 分钟，以养心气。
- **经络穴位：** 睡前热水泡脚后，用拇指按揉足底的 **涌泉穴** 与足背的 **太冲穴** 各 3 分钟。太冲属肝经，可平肝降火；涌泉属肾经，两者配合可交通心肾、引火归元。
- **茶饮调理：** 避免午后饮用浓茶和咖啡，可用麦冬 3g、五味子 2g、西洋参 2g 泡水作为“生脉代茶饮”服用。

*注：AI建议仅供参考，不作为医疗诊断依据。如症状持续，请咨询执业医师。*`
    });
  }

  try {
    // We map client messages to Google GenAI contents format
    // Map roles: 'user' -> 'user', 'assistant' -> 'model'
    const contents = messages.map((m: any) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }]
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        systemInstruction: CHAT_SYSTEM_INSTRUCTION,
        temperature: 0.7,
      }
    });

    res.json({ text: response.text });
  } catch (error: any) {
    console.error("Gemini API Error in /api/chat:", error);
    res.status(500).json({ error: "Failed to communicate with AI model. Please try again." });
  }
});

// Endpoint 2: Multi-step Symptom Checker AI Analysis
app.post("/api/symptom-check", async (req, res) => {
  const { bodyParts, symptoms, intensity, duration, comment } = req.body;

  const prompt = `
请作为中医学家，为这位用户进行健康自查评估。
用户的自查信息如下：
1. 不适重点部位: ${bodyParts && bodyParts.length > 0 ? bodyParts.join(", ") : "未明确指出"}
2. 具体症状: ${symptoms && symptoms.length > 0 ? symptoms.join(", ") : "未选择具体标签"}
3. 严重程度: ${intensity} / 10
4. 症状持续时间: ${duration || "未说明"}
5. 补充描述: ${comment || "无补充描述"}

请给出深度自查报告，包含：
1. 【病因分析】：解释上述部位和症状在中医学上代表着什么，可能是哪种体质或脏腑失调（如心脾两虚、湿热下注、肝火旺盛等）。
2. 【辨证调理方案】：
   - 🌿 【药膳食疗】：具体推荐 1-2 种最对症的食疗药膳（如当归生姜羊肉汤、山药莲子羹），并说明其功用和服用建议。
   - 💆 【经络穴位】：推荐 2 个特效穴位（如足三里、三阴交、合谷等），说明定位及按摩方法（如揉按、艾灸等）。
   - 🧘 【起居调摄】：起居饮食、情绪管理上的中医调养建议。
3. 【警示语】：重申AI建议不能代替真实就医。
`;

  if (!ai) {
    return res.json({
      text: `### 🩺 禅医堂 · 症状自查评估报告

根据您提供的自查信息（不适部位：${bodyParts?.join("、") || "躯干"}，症状：${symptoms?.join("、") || "乏力"}，严重程度：${intensity}/10，持续时间：${duration}）：

#### 一、病因病机分析
您的症状多见于**脾胃虚弱、气血不足**。中医认为，“脾胃为后天之本，气血生化之源”。当脾胃气虚时，运化失职，气血无以充养全身，故见倦怠乏力。不适感向外映射，容易累及经络与特定部位。

#### 二、辨证调理方案
##### 🌿 药膳食疗建议
- **四神暖胃汤**
  - **配方**：莲子15g、芡实15g、茯苓15g、山药15g、排骨200g。
  - **功效**：温脾暖胃，祛湿健脾，对脾虚乏力、消化不良极佳。

##### 💆 经络穴位疗法
- **足三里穴 (Stomach 36)**
  - **定位**：外膝眼下四横指，胫骨外侧一横指。
  - **方法**：用拇指指腹稍用力按揉，至有酸胀感，每日早晚各100次。
- **三阴交穴 (Spleen 6)**
  - **定位**：内踝尖直上四横指，胫骨后缘处。
  - **功效**：调和气血，健脾益肾。

##### 🧘 起居情志调护
- **少思虑以养脾**：思虑过度伤脾，应注意劳逸结合。
- **避风寒，适寒温**：不吃生冷，多食温热熟食。

*注：AI建议仅供参考，不作为医疗诊断依据。如症状持续，请咨询执业医师。*`
    });
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are an expert clinical TCM practitioner and scholar providing comprehensive diagnosis reports.",
        temperature: 0.6,
      }
    });

    res.json({ text: response.text });
  } catch (error: any) {
    console.error("Gemini API Error in /api/symptom-check:", error);
    res.status(500).json({ error: "Failed to generate check report." });
  }
});

// Endpoint 3: Multimodal Tongue Diagnosis Analyzer
app.post("/api/tongue-analysis", async (req, res) => {
  const { imageBase64, mimeType, presetKey } = req.body;

  let imagePart: any = null;
  let textPrompt = `
请作为资深中医舌诊专家（中医望诊师），对提供的舌苔照片进行细致分析。
请给出报告：
1. 【舌质分析】：舌体颜色（红、淡、暗、紫等）、胖瘦、是否有齿痕、裂纹、瘀斑。
2. 【舌苔分析】：舌苔颜色（白、黄、灰黑等）、厚薄（薄苔、厚腻苔、少苔、无苔）、燥湿程度（湿润、燥、滑等）。
3. 【中医辨证】：指出可能对应的中医证候（如脾虚湿盛、胃火炽盛、阴虚火旺、气滞血瘀等）。
4. 【定制调理建议】：
   - 🌿 【对症茶饮/膳食】：针对此舌象，推荐1-2种适合的本草茶饮。
   - 🌙 【生活禁忌】：指出应避免哪些食物（如忌肥甘厚腻、忌辛辣、忌寒凉等）和起居调养建议。
5. 【郑重提示】：望诊仅为四诊之一，AI分析仅供养生参考，不能替代实体医疗诊断。

请用温润优雅的中文编写，排版大方美观，分段清晰。
`;

  // Fallback presets if user selects a simulated mock tongue
  const mockResponses: Record<string, string> = {
    "pale-toothmarked": `### 👅 禅医堂 · 智能AI舌相分析报告

#### 一、舌象特征分析
- **舌质**：**舌色淡白，舌体胖大，边缘有明显齿痕**。
  - *分析*：舌淡白主虚、主寒。齿痕舌多由脾虚不能运化水湿，湿阻于舌，致舌体胖大受牙齿挤压而形成。
- **舌苔**：**白厚苔，略显黏腻**。
  - *分析*：白苔主表、主寒。厚腻苔说明体内湿气较重，运化功能低下。

#### 二、中医辨证：【脾虚湿盛】
体内阳气不足，尤其是脾胃虚弱，导致水湿无法运化，停滞在体内形成湿邪，泛于舌则见胖大齿痕。

#### 三、定制调理建议
##### 🌿 对症茶饮与膳食
- **参苓白术散茶饮**
  - **配料**：党参6g、白术6g、茯苓6g、薏苡仁10g、陈皮3g。
  - **功效**：补脾胃，益肺气，祛除体内积攒的湿气。
- **山药茨实莲子粥**：经常作为早餐，温和调理。

##### 🌙 生活调养与禁忌
- **忌口**：坚决避免生冷、冰镇饮品、生瓜果、黏腻甜食（如甜点、奶茶），这些极易伤脾加重湿气。
- **运动**：建议每日进行 30 分钟慢跑或快走，微微出汗可宣肺健脾，排出湿气。

*注：望诊仅为四诊之一，AI分析仅供养生参考，不能替代实体医疗诊断。如症状持续，请咨询执业医师。*`,
    "red-yellow": `### 👅 禅医堂 · 智能AI舌相分析报告

#### 一、舌象特征分析
- **舌质**：**舌色偏红，舌尖红赤，无齿痕**。
  - *分析*：舌红主热证。舌尖红赤代表心火旺盛或上焦有热。
- **舌苔**：**黄厚腻苔，分布于舌中根部**。
  - *分析*：黄苔主热证，厚腻主湿热阻滞。舌中主脾胃，代表胃肠积热、湿热下注。

#### 二、中医辨证：【湿热蕴结 / 胃火炽盛】
由于饮食积滞、好食辛辣肥甘或情志化火，导致热气和湿邪蕴结在脾胃及中焦，浊气上泛。

#### 三、定制调理建议
##### 🌿 对症茶饮与膳食
- **荷叶冬瓜皮茶**
  - **配料**：干荷叶5g、冬瓜皮10g、陈皮3g。
  - **功效**：清热利湿，消暑化浊。
- **绿豆百合薏米粥**：清热而不伤脾胃。

##### 🌙 生活调养与禁忌
- **忌口**：严格禁忌辛辣烧烤、火锅、牛羊肉等热性及油炸肥腻食品，避免“火上浇油”。
- **起居**：保证大便通畅，有利于胃火下行。保持居室通风清凉，避免焦虑暴躁。

*注：望诊仅为四诊之一，AI分析仅供养生参考，不能替代实体医疗诊断。如症状持续，请咨询执业医师。*`,
    "normal": `### 👅 禅医堂 · 智能AI舌相分析报告

#### 一、舌象特征分析
- **舌质**：**淡红舌，舌体大小适中，柔软灵活**。
  - *分析*：气血调和，脏腑功能正常的健康表现。
- **舌苔**：**薄白苔，干湿适中**。
  - *分析*：胃气旺盛，无内邪侵扰，舌苔润泽。

#### 二、中医辨证：【气血平和，脏腑调顺】
这是典型的健康态舌象。您的脏腑气血运行通畅，运化正常。

#### 三、定制调理建议
##### 🌿 对症茶饮与膳食
- **红枣枸杞菊花茶**
  - **配料**：大枣2枚、枸杞3g、胎菊3g。
  - **功效**：养肝明目，补气养血，四季皆宜。

##### 🌙 生活调养与禁忌
- **养生**：保持现有的良好作息与清淡饮食，适度运动以维持正气充沛。
- **顺应时令**：随着季节交替，适时增减衣物，注重情志舒畅。

*注：望诊仅为四诊之一，AI分析仅供养生参考，不能替代实体医疗诊断。如症状持续，请咨询执业医师。*`
  };

  // If presetKey is selected and we don't have a real image, return preset response
  if (presetKey && mockResponses[presetKey] && !imageBase64) {
    return res.json({ text: mockResponses[presetKey] });
  }

  // Handle actual image uploading using Gemini multimodal model
  if (!ai) {
    // If no AI key, return appropriate mockup response based on whatever presetKey or random choice
    const fallbackKey = presetKey || "pale-toothmarked";
    return res.json({ text: mockResponses[fallbackKey] || mockResponses["pale-toothmarked"] });
  }

  try {
    if (imageBase64 && mimeType) {
      imagePart = {
        inlineData: {
          mimeType: mimeType,
          data: imageBase64
        }
      };
    } else if (presetKey === "pale-toothmarked") {
      // Send description of pale toothmarked tongue if base64 is missing
      textPrompt += "\n(Note: User simulated a Pale Toothmarked Tongue with Spleen Deficiency)";
    } else if (presetKey === "red-yellow") {
      textPrompt += "\n(Note: User simulated a Red Tongue with Thick Yellow Coating and Stomach Heat)";
    }

    const contents: any = { parts: [] };
    if (imagePart) {
      contents.parts.push(imagePart);
    }
    contents.parts.push({ text: textPrompt });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        systemInstruction: "You are an expert traditional Chinese medicine master doctor specializing in tongue reading (望诊/舌诊). Provide helpful, comforting, and clear, structured reports.",
        temperature: 0.4
      }
    });

    res.json({ text: response.text });
  } catch (error: any) {
    console.error("Gemini API Error in /api/tongue-analysis:", error);
    res.status(500).json({ error: "Failed to perform tongue analysis." });
  }
});


// Vite middleware / asset serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
