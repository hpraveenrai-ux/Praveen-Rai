import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const studyAssistantModel = "gemini-3-flash-preview";

function cleanJSON(text: string) {
  try {
    // Remove markdown code blocks if present
    const cleaned = text.replace(/```json\n?|```/g, '').trim();
    return JSON.parse(cleaned);
  } catch (e) {
    console.error("Failed to parse AI response as JSON:", text);
    throw new Error("Invalid AI response format");
  }
}

export async function generateStudyContent(topic: string, language: string = 'English') {
  const response = await ai.models.generateContent({
    model: studyAssistantModel,
    contents: `You are an expert academic tutor. Generate comprehensive, high-quality study material for the topic: "${topic}" in ${language}. 
    
    The response must be a valid JSON object with the following structure:
    {
      "explanation": "A simple, clear explanation in easy language",
      "summary": "A concise 2-3 sentence summary",
      "notes": "Detailed structured notes using Markdown formatting (headings, bold text, lists)",
      "keyPoints": ["Point 1", "Point 2", ...],
      "examples": ["Real-life example 1", "Real-life example 2", ...]
    }
    
    Ensure the content is accurate, educational, and well-formatted.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          explanation: { type: Type.STRING },
          summary: { type: Type.STRING },
          notes: { type: Type.STRING },
          keyPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
          examples: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: ["explanation", "summary", "notes", "keyPoints", "examples"]
      }
    }
  });
  return cleanJSON(response.text);
}

export async function generateQuiz(topic: string, content: string) {
  const response = await ai.models.generateContent({
    model: studyAssistantModel,
    contents: `Generate a challenging but fair quiz based on the following content for the topic "${topic}":
    ${content}
    
    Include exactly 10 questions.
    Mix of types: MCQs (4 options), True/False, and Fill in the blanks (short, specific answers).
    
    The response must be a valid JSON array of objects:
    [
      {
        "question": "The question text",
        "type": "mcq" | "true_false" | "fill_blank",
        "options": ["Option A", "Option B", "Option C", "Option D"], // Only for mcq
        "answer": "The correct answer (must match one of the options for mcq, or be 'True'/'False' for true_false)",
        "explanation": "Why this is the correct answer",
        "difficulty": "Easy" | "Medium" | "Hard"
      }
    ]`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            type: { type: Type.STRING, enum: ["mcq", "true_false", "fill_blank"] },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            answer: { type: Type.STRING },
            explanation: { type: Type.STRING },
            difficulty: { type: Type.STRING, enum: ["Easy", "Medium", "Hard"] }
          },
          required: ["question", "type", "answer", "explanation", "difficulty"]
        }
      }
    }
  });
  return cleanJSON(response.text);
}

export async function generateFlashcards(topic: string, content: string) {
  const response = await ai.models.generateContent({
    model: studyAssistantModel,
    contents: `Generate 10 high-impact flashcards for the topic "${topic}" based on this content:
    ${content}
    
    Each flashcard should have a 'front' (concept or question) and a 'back' (definition or answer).
    Keep them concise and effective for active recall.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            front: { type: Type.STRING },
            back: { type: Type.STRING }
          },
          required: ["front", "back"]
        }
      }
    }
  });
  return cleanJSON(response.text);
}

export async function generateMindMap(topic: string, content: string) {
  const response = await ai.models.generateContent({
    model: studyAssistantModel,
    contents: `Create a hierarchical mind map structure for "${topic}" based on:
    ${content}
    
    The structure should be a deeply nested JSON object:
    {
      "name": "Main Topic",
      "children": [
        {
          "name": "Subtopic 1",
          "children": [{ "name": "Detail 1" }, { "name": "Detail 2" }]
        }
      ]
    }`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          children: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                children: { type: Type.ARRAY, items: { type: Type.OBJECT } }
              },
              required: ["name"]
            }
          }
        },
        required: ["name", "children"]
      }
    }
  });
  return cleanJSON(response.text);
}
