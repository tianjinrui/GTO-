import { GoogleGenAI, Type } from "@google/genai";
import { GameState, GtoAdvice } from "../types";
import { formatCard } from "./pokerEngine";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function getGtoAdvice(state: GameState, playerAction: { action: string, amount?: number }): Promise<GtoAdvice> {
  const prompt = `
    你是一位世界级的 GTO (博弈论最优) 扑克教练。
    请分析以下德州扑克局面并评价玩家的决策。
    
    背景信息:
    - 玩家位置: ${state.players[state.activePlayerIndex].position}
    - 参与人数: 5人局
    - 轮次: ${state.street}
    - 玩家底牌: ${state.playerHoleCards.map(formatCard).join(', ')}
    - 公共牌: ${state.board.map(formatCard).join(', ')}
    - 底池: ${state.pot}
    - 当前需跟注金额: ${state.currentBet}
    - 玩家筹码: ${state.players.find(p => p.isUser)?.stack}
    - 场上选手状态: ${state.players.map(p => `${p.position}(${p.isFolded ? '已弃牌' : '在手'})`).join(', ')}
    - 历史记录: ${JSON.stringify(state.history)}
    
    玩家的决策:
    - 动作: ${playerAction.action}
    - 金额: ${playerAction.amount || 0}
    
    请基于 GTO 原则评估此决策。
    提供最佳 GTO 动作、对玩家移动的评价以及详细的中文解释。
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          bestAction: { type: Type.STRING, description: "最优 GTO 动作 (fold, check, call, bet, raise)" },
          bestAmount: { type: Type.NUMBER, description: "最优下注/加注尺寸" },
          evaluation: { 
            type: Type.STRING, 
            enum: ["excellent", "good", "mediocre", "blunder"],
            description: "玩家决策的评价" 
          },
          explanation: { type: Type.STRING, description: "GTO 策略背后的详细中文推理" },
          strategy: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                action: { type: Type.STRING },
                frequency: { type: Type.NUMBER, description: "频率百分比 (0-100)" }
              }
            }
          }
        },
        required: ["bestAction", "evaluation", "explanation", "strategy"]
      }
    }
  });

  try {
    return JSON.parse(response.text) as GtoAdvice;
  } catch (e) {
    console.error("Failed to parse GTO advice", e);
    return {
      bestAction: 'check',
      evaluation: 'mediocre',
      explanation: "Error analyzing the hand. Please try again.",
      strategy: []
    };
  }
}
