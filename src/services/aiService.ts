import { GoogleGenAI } from "@google/genai";

const getAIClient = () => {
  const customKey = localStorage.getItem('CUSTOM_GEMINI_API_KEY');
  const apiKey = customKey || process.env.GEMINI_API_KEY; // For production / real usage
  return new GoogleGenAI({ apiKey: apiKey || '' });
};

export const geocodeCities = async (cities: string[]): Promise<{lat: number, lng: number}[]> => {
  const ai = getAIClient();
  const prompt = `Provide the lat and lng coordinates for the following cities in China. Return a JSON array in the exact same order as the input cities. Input cities: ${cities.join(', ')}`;
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              lat: { type: "NUMBER" },
              lng: { type: "NUMBER" }
            },
            required: ["lat", "lng"]
          }
        }
      }
    });
    if (!response.text) throw new Error("Empty response");
    const json = JSON.parse(response.text);
    return json;
  } catch (error) {
    console.error("Geocoding Error:", error);
    return [];
  }
};

export interface AITravelPlan {
  markdownDesc: string;
  mapPoints: {
    name: string;
    type: 'city' | 'attraction';
    lat: number;
    lng: number;
  }[];
}

export const generateTravelPlanStream = async (
  departure: string, 
  destinations: string[] | string,
  onChunk: (text: string) => void
): Promise<AITravelPlan> => {
  const ai = getAIClient();
  
  const destArray = Array.isArray(destinations) ? destinations : destinations.split('、');
  const isMultiDest = destArray.length > 1;
  const routeDescription = isMultiDest
    ? `从【${departure}】出发，依次前往【${destArray.join('】 -> 【')}】的多城市连线火车出行方案。你需要为每一段分段行程提供规划，并最终汇总整个连线行程的总览。`
    : `从【${departure}】到【${destArray[0]}】的火车出行方案。`;

  const prompt = `模拟请求12306的火车车票信息，帮我出具${routeDescription}请包含可能的中转、预计时间、预估费用。
此外，请针对每个游玩城市提供：
- **推荐游玩时间**（例如：建议游玩2天）
- **必打卡的游玩地点/景点**（列出3-5个最值得去的景点）

必须严格提供以下三种模式的详细交通及总体方案（若是多城市连线，请针对整个全程给出整体的三种模式）：
1. **最省钱**（如：普速列车硬座、硬卧或更便宜的班次，追求极致低价）
2. **性价比出行**（如：高铁动车二等座，兼顾时间和价格）
3. **最豪华出行**（如：高铁商务座、高级软卧，体验优先）

对于每种模式，请列出行车部分：
- 路线及车次建议（多城市连线需分段列出每段的推荐车次类型或路线，如有中转请说明）
- 各分段耗时及预估总耗时
- 各分段费用及预估总费用（人民币）
- 方案点评（结合交通和上面建议的游玩时间，给出一个简短的整体行程点评）

请直接使用markdown格式返回结果，使用清晰的列表或表格排版，不要有多余的寒暄。
在你的所有markdown排版内容输出完毕后，请在末尾加上一个包含地图坐标的JSON代码块，格式必须如下：
\`\`\`json
{
  "mapPoints": [
    { "name": "地点名称", "type": "city", "lat": 39.9, "lng": 116.4 }
  ]
}
\`\`\`
地点类型只能是 'city' 或 'attraction'。注意除了最后的JSON代码块外，不要包含其他无关的JSON代码。`;
  
  try {
    const responseStream = await ai.models.generateContentStream({
      model: "gemini-3.1-pro-preview",
      contents: prompt,
    });

    let fullText = '';
    for await (const chunk of responseStream) {
      if (chunk.text) {
        fullText += chunk.text;
        const displayString = fullText.split('```json')[0].trim();
        onChunk(displayString);
      }
    }

    let mapPoints: any[] = [];
    const jsonMatch = fullText.match(/```json\n([\s\S]*?)(\n```|$)/);
    if (jsonMatch && jsonMatch[1]) {
      try {
        const parsed = JSON.parse(jsonMatch[1]);
        mapPoints = parsed.mapPoints || [];
      } catch (e) {
        console.error("Failed to parse map points JSON", e);
      }
    }

    return {
      markdownDesc: fullText.split('```json')[0].trim(),
      mapPoints
    };
  } catch (error) {
    console.error("AI Travel Plan Error:", error);
    throw new Error('AI生成计划失败，请稍后再试或检查环境变量设置。');
  }
};
