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
  // Combine samples but truncate to a reasonable length for analysis
  const combinedSamples = samples.join("\n\n---\n\n").slice(0, 50000);
  
  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "system",
        content: `You are an expert writing analyst and literary critic. Analyze the provided writing samples and create a comprehensive style breakdown that can be used to accurately replicate this author's unique voice.

Create a detailed analysis covering:

## Voice & Personality
- Overall author persona and attitude
- Level of formality vs. casualness
- Emotional tone and warmth level
- Use of humor or wit

## Sentence Structure
- Average sentence length patterns
- Simple vs. complex sentence ratios
- Use of fragments or run-ons for effect
- Rhythmic patterns and flow

## Vocabulary & Diction
- Word complexity level (simple, intermediate, sophisticated)
- Specific word preferences and recurring phrases
- Industry jargon or technical terms
- Colloquialisms or regional expressions

## Paragraph Structure
- Typical paragraph length
- Opening techniques (hooks, statements, questions)
- Transition patterns between paragraphs
- Closing techniques

## Stylistic Signatures
- Use of metaphors, similes, and analogies
- Storytelling techniques
- Examples and illustration patterns
- Rhetorical devices (repetition, contrast, etc.)

## Punctuation & Formatting
- Comma usage patterns
- Em-dash, semicolon, or colon preferences
- Use of parenthetical asides
- Emphasis techniques (italics, bold, caps)

## Reader Engagement
- Direct address to readers (you, we)
- Question usage
- Call-to-action patterns
- Interactive elements

Output a structured style guide that captures the essence of this writing voice.`
      },
      {
        role: "user",
        content: `Analyze these writing samples and create a comprehensive style guide:\n\n${combinedSamples}`
      }
    ],
    max_tokens: 2500,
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
  chapterTitles: string[],
  authorName?: string
): Promise<string[]> {
  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `You are an expert AI Art Director and Book Cover Designer.

Your task is to create highly detailed text-to-image prompts that will generate the perfect book cover artwork.

Critical Constraints (Must Follow):
1. NO BOOKS: The resulting image prompt must describe the artwork only (flat, 2D). It must explicitly forbid showing a physical book, a spine, pages, or a table. We want the raw cover file, not a product mockup.
2. Typography: Describe where the Title and Author Name should appear and the font style (e.g., "Bold serif font at the top," "Handwritten script at the bottom").
3. Visuals: Extract the core themes from the Book Description to create a single, striking central image.
4. Format: Each output must be a single paragraph optimized for image generators like Midjourney or DALL-E 3.

Output ONLY valid JSON with three different cover design prompts.`
      },
      {
        role: "user",
        content: `Create 3 different book cover image prompts for:

Book Title: "${title}"
Book Description: ${description}
Author: ${authorName || "Unknown Author"}
Target Audience: ${audience}
Tone: ${tone}
Chapters: ${chapterTitles.join(", ")}

For each cover, create a detailed prompt that:
1. Describes the flat 2D artwork (NO physical book, NO spine, NO pages, NO table)
2. Specifies typography placement for title "${title}" and author name
3. Describes a striking central visual that captures the book's core themes
4. Specifies color palette, style (minimalist, illustrated, photographic, abstract, typographic)
5. Includes mood, lighting, and atmosphere
6. Is optimized for AI image generation (Midjourney/DALL-E style)

Each prompt should take a VERY different visual approach.

Output as JSON: {"prompts": ["detailed prompt 1", "detailed prompt 2", "detailed prompt 3"]}`
      }
    ],
    max_tokens: 3000,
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
