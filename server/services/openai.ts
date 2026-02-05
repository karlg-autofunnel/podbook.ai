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
  
  // Generate 3 different cover prompts with style variations
  const styleVariations = [
    "", // Base prompt as-is
    " Use a minimalist style with bold colors.",
    " Use a dramatic, cinematic style with rich details."
  ];
  
  const prompts: string[] = [];
  
  for (const styleAppend of styleVariations) {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `Role: You are an expert AI Art Director and Book Cover Designer.

Input Data:
Book Title: ${title}
Book Description: ${description}
Author: ${author}

Task: Based strictly on the input data above, write a highly detailed text-to-image prompt that will generate the perfect book cover.

Critical Constraints (Must Follow):
- NO BOOKS: The resulting image prompt must describe the artwork only (flat, 2D). It must explicitly forbid showing a physical book, a spine, pages, or a table. We want the raw cover file, not a product mockup.
- Typography: Describe where the Title and Author Name should appear and the font style (e.g., "Bold serif font at the top," "Handwritten script at the bottom").
- Visuals: Extract the core themes from the Book Description to create a single, striking central image.
- Format: The output must be a single paragraph optimized for image generators like Midjourney or DALL-E 3.

Output Format: Please output the response in exactly this format:
Book title: [Repeat Title]
Book Description: [Repeat Description]
Author: [Repeat Author]
Book Design: [Write the optimized image generation prompt here]`
        },
        {
          role: "user",
          content: `Generate a book cover prompt for the book described above.${styleAppend}`
        }
      ],
      max_tokens: 1500,
    });

    const content = response.choices[0]?.message?.content || "";
    
    // Extract the "Book Design:" section from the response
    const bookDesignMatch = content.match(/Book Design:\s*([\s\S]*?)(?:$)/i);
    if (bookDesignMatch && bookDesignMatch[1]) {
      let designPrompt = bookDesignMatch[1].trim();
      // Append the style variation if not already in the prompt
      if (styleAppend && !designPrompt.includes(styleAppend.trim())) {
        designPrompt += styleAppend;
      }
      prompts.push(designPrompt);
    } else {
      // Fallback: use the full content if parsing fails
      prompts.push(content + styleAppend);
    }
  }
  
  return prompts;
}
