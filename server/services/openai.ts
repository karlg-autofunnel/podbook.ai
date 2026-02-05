import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface ChapterOutline {
  chapterNumber: number;
  title: string;
  description: string;
}

export interface GeneratedChapter {
  content: string;
  synopsis: string;
}

export async function analyzeWritingStyle(samples: string[]): Promise<string> {
  const combinedSamples = samples.join("\n\n---\n\n");
  
  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `You are an expert writing analyst. Analyze the provided writing samples and create a detailed style guide that captures:
- Sentence structure patterns (short/long, simple/complex)
- Vocabulary level and preferences
- Paragraph length tendencies
- Tone patterns (formal/informal, technical/conversational)
- Stylistic choices (use of metaphors, analogies, examples)
- Punctuation habits
- Voice (active/passive preferences)

Output a concise style guide that can be used to mimic this writing style.`
      },
      {
        role: "user",
        content: `Analyze these writing samples and create a style guide:\n\n${combinedSamples}`
      }
    ],
    max_tokens: 1500,
  });

  return response.choices[0]?.message?.content || "";
}

export async function generateChapterOutline(
  title: string,
  description: string,
  audience: string,
  tone: string,
  writingStyleAnalysis?: string
): Promise<ChapterOutline[]> {
  const styleContext = writingStyleAnalysis 
    ? `\n\nThe author's writing style analysis:\n${writingStyleAnalysis}` 
    : "";

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `You are an expert book outliner. Generate a structured chapter outline for a book. Each chapter should have a clear purpose and flow naturally from one to the next. Output ONLY valid JSON array with no additional text.`
      },
      {
        role: "user",
        content: `Create a chapter outline for this book:

Title: ${title}
Description: ${description}
Target Audience: ${audience}
Writing Tone: ${tone}${styleContext}

Generate 8-12 chapters with clear progression. Output as JSON array:
[{"chapterNumber": 1, "title": "Chapter Title", "description": "2-3 sentence description of what this chapter covers"}]`
      }
    ],
    max_tokens: 2000,
    response_format: { type: "json_object" },
  });

  const content = response.choices[0]?.message?.content || "{}";
  try {
    const parsed = JSON.parse(content);
    return parsed.chapters || parsed || [];
  } catch {
    return [];
  }
}

export async function generateChapterContent(
  bookContext: {
    title: string;
    authorName: string;
    description: string;
    audience: string;
    tone: string;
    writingStyleAnalysis?: string;
  },
  chapterTitle: string,
  chapterDescription: string,
  userNotes: string | null,
  previousSynopses: string[]
): Promise<GeneratedChapter> {
  const styleContext = bookContext.writingStyleAnalysis 
    ? `\n\nMatch this writing style:\n${bookContext.writingStyleAnalysis}` 
    : "";

  const previousContext = previousSynopses.length > 0
    ? `\n\nPrevious chapters summary (do not repeat information already covered):\n${previousSynopses.map((s, i) => `Chapter ${i + 1}: ${s}`).join("\n")}`
    : "";

  const notesContext = userNotes 
    ? `\n\nUser's specific guidance for this chapter:\n${userNotes}` 
    : "";

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `You are an expert author writing a book. Write engaging, well-structured chapter content that:
- Flows naturally and maintains reader interest
- Avoids repeating information from previous chapters
- Matches the specified tone and style
- Includes appropriate transitions and structure
- Is substantial enough to be a proper book chapter (1500-3000 words)${styleContext}`
      },
      {
        role: "user",
        content: `Write this chapter for the book:

Book Title: "${bookContext.title}"
Author: ${bookContext.authorName || "Unknown"}
Book Description: ${bookContext.description}
Target Audience: ${bookContext.audience}
Writing Tone: ${bookContext.tone}

Chapter: ${chapterTitle}
Chapter Focus: ${chapterDescription}${previousContext}${notesContext}

Write the full chapter content. Do not include the chapter title in your response - start directly with the chapter content.`
      }
    ],
    max_tokens: 4000,
  });

  const chapterContent = response.choices[0]?.message?.content || "";

  const synopsisResponse = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: "Create a brief 3-4 sentence synopsis of this chapter content. Focus on key points, events, or information covered."
      },
      {
        role: "user",
        content: `Chapter Title: ${chapterTitle}\n\nContent:\n${chapterContent}`
      }
    ],
    max_tokens: 300,
  });

  return {
    content: chapterContent,
    synopsis: synopsisResponse.choices[0]?.message?.content || "",
  };
}

export async function generateCoverPrompts(
  title: string,
  description: string,
  audience: string,
  tone: string,
  chapterTitles: string[]
): Promise<string[]> {
  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `You are an expert book cover designer. Generate three distinctly different book cover concepts. Each should be unique in visual style but appropriate for the book. Output ONLY valid JSON.`
      },
      {
        role: "user",
        content: `Create 3 different book cover image prompts for:

Title: "${title}"
Description: ${description}
Target Audience: ${audience}
Tone: ${tone}
Chapters: ${chapterTitles.join(", ")}

For each cover, specify:
- Visual style (minimalist, illustrated, photographic, abstract, typographic)
- Color palette
- Key visual elements
- Mood/atmosphere

IMPORTANT RULES:
- Design as flat rectangular book covers (6:9 aspect ratio, portrait)
- Include prominent title and author name placement
- NO 3D book mockups or images of physical books
- NO "bestseller" badges or promotional text
- Professional, publication-ready quality
- Three VERY different visual approaches

Output as JSON: {"prompts": ["prompt1", "prompt2", "prompt3"]}`
      }
    ],
    max_tokens: 2000,
    response_format: { type: "json_object" },
  });

  const content = response.choices[0]?.message?.content || "{}";
  try {
    const parsed = JSON.parse(content);
    return parsed.prompts || [];
  } catch {
    return [];
  }
}
