import { GoogleGenAI, Type } from "@google/genai";
import { Section } from '../types';

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

const MODEL_FAST = 'gemini-2.5-flash';
const MODEL_REASONING = 'gemini-2.5-flash';

/**
 * Generates a structured outline for an academic paper based on a topic.
 */
export const generateOutline = async (topic: string): Promise<{ title: string; sections: Omit<Section, 'content' | 'status'>[] }> => {
  const response = await ai.models.generateContent({
    model: MODEL_REASONING,
    contents: `Create a detailed academic outline for an undergraduate research paper **in Turkish** on the topic: "${topic}".
    The outline should be logical, coherent, and follow standard academic structure (Introduction, Lit Review, Methodology, etc. but with Turkish titles).
    
    Ensure all titles and descriptions are in **Turkish**.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: "A creative and academic title for the paper in Turkish" },
          sections: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING, description: "Unique identifier (e.g., 'sec-1')" },
                title: { type: Type.STRING, description: "Section title in Turkish" },
                description: { type: Type.STRING, description: "Brief description of what this section should cover in Turkish" }
              },
              required: ["id", "title", "description"]
            }
          }
        },
        required: ["title", "sections"]
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("Yapay zekadan yanıt alınamadı");
  return JSON.parse(text);
};

/**
 * Generates a plan for a new section based on user instruction and current outline.
 */
export const createNewSection = async (
  instruction: string,
  currentSections: Section[]
): Promise<{ title: string; description: string; insertAfterId: string | null }> => {
  const prompt = `
    Task: Specify a new academic paper section based on the user's instruction. The user input is likely in Turkish.
    User Instruction: "${instruction}"
    Current Outline: ${JSON.stringify(currentSections.map(s => ({id: s.id, title: s.title})))}
    
    Determine:
    1. The title and description of the new section **in Turkish**.
    2. Where to insert it. Return the ID of the section AFTER which this new section should be placed. Return null to place it at the very beginning.
    
    Output JSON ONLY.
  `;

  const response = await ai.models.generateContent({
    model: MODEL_FAST,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          insertAfterId: { type: Type.STRING, nullable: true }
        },
        required: ["title", "description"]
      }
    }
  });
  
  return JSON.parse(response.text || '{}');
};

/**
 * Streams the content generation for a specific section.
 */
export const streamSectionContent = async (
  section: Section,
  paperTitle: string,
  previousContext: string,
  fullOutline: Section[],
  onChunk: (text: string) => void
): Promise<string> => {
  
  const outlineSummary = fullOutline.map(s => `- ${s.title}: ${s.description}`).join('\n');

  const prompt = `
    Task: Write the full content for the section titled "${section.title}" for the academic paper "${paperTitle}".
    
    Section Description: ${section.description}
    
    Global Paper Structure (Reference for coherence):
    ${outlineSummary}

    Immediate Previous Context (To ensure flow):
    ${previousContext ? previousContext : "This is the first section."}
    
    Guidelines:
    - **Language: TURKISH**.
    - Target Audience: Undergraduate academic level (Lisans düzeyi).
    - Tone: Formal, objective, analytical (Akademik dil).
    - Format: Use Markdown. Use paragraphs, bullet points where appropriate. Do NOT include the section title in the output.
    - Length: Comprehensive but concise (approx. 300-500 words).
    - Ensure smooth transitions from the previous content and foreshadow upcoming sections if necessary.
  `;

  const responseStream = await ai.models.generateContentStream({
    model: MODEL_FAST,
    contents: prompt,
  });

  let fullText = '';
  for await (const chunk of responseStream) {
    const text = chunk.text;
    if (text) {
      fullText += text;
      onChunk(fullText);
    }
  }
  return fullText;
};

/**
 * Modifies existing content based on a user command.
 */
export const modifySectionContent = async (
  currentContent: string,
  instruction: string,
  sectionTitle: string
): Promise<string> => {
  const prompt = `
    Task: Rewrite the following academic text for section "${sectionTitle}" based on the user's instruction.
    
    User Instruction: "${instruction}"
    
    Original Text:
    ${currentContent}
    
    Output ONLY the rewritten text in Markdown. **Language must be Turkish.** Maintain academic tone.
  `;

  const response = await ai.models.generateContent({
    model: MODEL_FAST,
    contents: prompt,
  });

  return response.text || currentContent;
};

/**
 * Parses a natural language command to determine intent.
 */
export const determineIntent = async (command: string, currentSections: Section[]): Promise<any> => {
    const prompt = `
    Analyze the user command (which is likely in Turkish): "${command}"
    Context: The user is editing an academic paper.
    Available Sections: ${JSON.stringify(currentSections.map(s => ({id: s.id, title: s.title})))}

    Determine if the user wants to:
    1. "modify_section" (rewrite, shorten, expand, or edit a SPECIFIC existing section)
    2. "generate_section" (write/generate content for a specific existing section that is currently empty)
    3. "add_section" (add a NEW section to the outline that doesn't exist yet)
    4. "chat" (general question)

    Return JSON: { type: "modify_section" | "generate_section" | "add_section" | "chat", targetSectionId: string | null, details: string }
    `;
    
    const response = await ai.models.generateContent({
        model: MODEL_FAST,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    type: { type: Type.STRING, enum: ["modify_section", "generate_section", "add_section", "chat"]},
                    targetSectionId: { type: Type.STRING, nullable: true },
                    details: { type: Type.STRING }
                }
            }
        }
    });
    
    return JSON.parse(response.text || '{}');
}