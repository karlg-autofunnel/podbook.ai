import { GoogleGenerativeAI, HarmBlockThreshold, HarmCategory } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

const safetySettings = [
  {
    category: HarmCategory.HARM_CATEGORY_HARASSMENT,
    threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
  },
  {
    category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
    threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
  },
  {
    category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
    threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
  },
  {
    category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
    threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
  },
];

export async function generateBookCover(
  prompt: string,
  bookTitle: string,
  authorName: string
): Promise<{ imageData: string } | null> {
  try {
    const model = genAI.getGenerativeModel({
      model: "gemini-2.0-flash-exp-image-generation",
      safetySettings,
    });

    const enhancedPrompt = `Create a professional book cover design with the following specifications:
${prompt}

MUST INCLUDE:
- Book title: "${bookTitle}" prominently displayed
- Author name: "${authorName || 'Anonymous'}"
- Portrait orientation (book cover shape, 2:3 aspect ratio)
- Clean, readable typography
- Professional publication quality
- Flat 2D design (NOT a 3D book mockup)

Style: High-quality digital illustration suitable for book publishing.`;

    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: enhancedPrompt }] }],
      generationConfig: {
        responseModalities: ["image", "text"],
      } as any,
    });

    const response = result.response;
    const parts = response.candidates?.[0]?.content?.parts;

    if (parts) {
      for (const part of parts) {
        if ((part as any).inlineData) {
          const inlineData = (part as any).inlineData;
          return {
            imageData: `data:${inlineData.mimeType};base64,${inlineData.data}`,
          };
        }
      }
    }

    return null;
  } catch (error) {
    console.error("Gemini image generation error:", error);
    return null;
  }
}

export async function generateMultipleCovers(
  prompts: string[],
  bookTitle: string,
  authorName: string
): Promise<Array<{ optionNumber: number; imageData: string | null; promptUsed: string }>> {
  const results = await Promise.all(
    prompts.map(async (prompt, index) => {
      try {
        const result = await generateBookCover(prompt, bookTitle, authorName);
        return {
          optionNumber: index + 1,
          imageData: result?.imageData || null,
          promptUsed: prompt,
        };
      } catch (error) {
        console.error(`Cover generation failed for option ${index + 1}:`, error);
        return {
          optionNumber: index + 1,
          imageData: null,
          promptUsed: prompt,
        };
      }
    })
  );

  return results;
}
