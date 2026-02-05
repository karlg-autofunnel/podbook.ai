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
  const author = authorName || "Anonymous";
  
  // Generate 3 different cover prompts with distinct professional styles
  const styleVariations = [
    {
      name: "Premium Executive",
      style: "Create a sophisticated, premium design with deep rich colors (navy, charcoal, burgundy, or forest green). Use elegant gold or silver metallic accents. The composition should feel authoritative and high-end, like a bestselling business or self-help book. Think clean lines, subtle gradients, and professional typography."
    },
    {
      name: "Bold Modern",
      style: "Create a striking, contemporary design with bold geometric shapes and vibrant contrasting colors. Use dynamic composition with strong visual hierarchy. The style should feel fresh, energetic, and attention-grabbing - like a book that jumps off the shelf. Think Apple-style minimalism meets bold graphic design."
    },
    {
      name: "Cinematic Epic",
      style: "Create a dramatic, cinematic composition with rich atmospheric lighting and depth. Use moody gradients, subtle textures, and a sense of scale. The design should evoke emotion and intrigue, like a Hollywood movie poster or epic fantasy novel cover. Think dramatic shadows, lens flares, and professional color grading."
    }
  ];
  
  const prompts: string[] = [];
  
  for (const variation of styleVariations) {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are a world-class book cover designer who creates bestselling, professional cover designs. Your covers consistently appear on Amazon bestseller lists and are praised for their visual impact and commercial appeal.

BOOK INFORMATION:
Title: "${title}"
Description: ${description}
Author: ${author}
Target Audience: ${audience}
Tone: ${tone}

DESIGN STYLE REQUIRED: ${variation.name}
${variation.style}

YOUR TASK: Create a detailed image generation prompt for a stunning, professional book cover.

CRITICAL REQUIREMENTS:
1. OUTPUT FLAT ARTWORK ONLY - This is the actual cover art file, NOT a 3D mockup. Never include: physical books, book spines, pages, tables, shadows of books, or any indication this is a product photo.
2. PROFESSIONAL TYPOGRAPHY - Specify exactly where title and author name appear. Use premium fonts (elegant serif, bold sans-serif, or stylized script). The text should be integrated beautifully into the design.
3. VISUAL STORYTELLING - Create one powerful central image or concept that captures the book's essence. Make it memorable and emotionally resonant.
4. COMMERCIAL QUALITY - This should look like it belongs on a NYT bestseller, not amateur self-publishing. Professional color palette, balanced composition, high production value.
5. PORTRAIT ORIENTATION - Design for standard book cover ratio (approximately 6:9).

OUTPUT FORMAT:
Book title: ${title}
Book Description: ${description}
Author: ${author}
Book Design: [Your detailed, vivid image generation prompt - be specific about colors, composition, lighting, textures, typography placement, and mood]`
        },
        {
          role: "user",
          content: `Generate a ${variation.name} style book cover prompt that will look absolutely stunning and professional.`
        }
      ],
      max_tokens: 1500,
    });

    const content = response.choices[0]?.message?.content || "";
    
    // Extract the "Book Design:" section from the response
    const bookDesignMatch = content.match(/Book Design:\s*([\s\S]*?)(?:$)/i);
    if (bookDesignMatch && bookDesignMatch[1]) {
      const designPrompt = bookDesignMatch[1].trim();
      prompts.push(designPrompt);
    } else {
      // Fallback: use the full content if parsing fails
      prompts.push(content);
    }
  }
  
  return prompts;
}
