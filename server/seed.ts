import { db } from "./db";
import { users, books, bookChapters, podcasts, episodes, episodeSections, voices, musicTracks } from "@shared/schema";
import { sql } from "drizzle-orm";

export async function seedDatabase() {
  try {
    // Check if we already have data
    const existingUsers = await db.select().from(users).limit(1);
    if (existingUsers.length > 0) {
      console.log("Database already seeded, skipping...");
      return;
    }

    console.log("Seeding database...");

    // Create demo user
    const [demoUser] = await db.insert(users).values({
      name: "Alex Thompson",
      email: "demo@podbook.ai",
      password: "demo123",
      planType: "plus",
      creditsRemaining: 85,
    }).returning();

    // Create preset voices
    const voiceData = [
      { name: "Alexandra", isPreset: true, avatarUrl: null },
      { name: "Brad", isPreset: true, avatarUrl: null },
      { name: "Kelsey", isPreset: true, avatarUrl: null },
      { name: "Page", isPreset: true, avatarUrl: null },
      { name: "Bell", isPreset: true, avatarUrl: null },
      { name: "Eve", isPreset: true, avatarUrl: null },
    ];
    await db.insert(voices).values(voiceData);

    // Create sample music tracks
    const trackData = [
      { name: "Morning Drive", description: "Upbeat and motivating", styleCategory: "Energetic", durationSeconds: 180 },
      { name: "Ocean Breeze", description: "Calm and soothing", styleCategory: "Relaxed", durationSeconds: 200 },
      { name: "City Lights", description: "Modern and vibrant", styleCategory: "Vibrant", durationSeconds: 175 },
      { name: "Midnight Jazz", description: "Smooth and sophisticated", styleCategory: "Smooth", durationSeconds: 210 },
      { name: "Epic Journey", description: "Grand and inspiring", styleCategory: "Cinematic", durationSeconds: 240 },
      { name: "Dreamscape", description: "Ethereal and floating", styleCategory: "Dreamy", durationSeconds: 190 },
      { name: "Power Move", description: "Bold and confident", styleCategory: "Powerful", durationSeconds: 165 },
      { name: "Soul Connection", description: "Deep and emotional", styleCategory: "Soulful", durationSeconds: 220 },
    ];
    await db.insert(musicTracks).values(trackData);

    // Create sample books (2 books with cover images)
    const [book1] = await db.insert(books).values({
      userId: demoUser.id,
      title: "The Art of Productivity",
      description: "A comprehensive guide to maximizing your daily output and achieving your goals.",
      audience: "Professionals and entrepreneurs looking to improve their efficiency",
      tone: "Professional",
      status: "complete",
      coverImageUrl: "/images/book-productivity.jpg",
    }).returning();

    const [book2] = await db.insert(books).values({
      userId: demoUser.id,
      title: "Digital Marketing Mastery",
      description: "Learn the secrets of successful online marketing campaigns.",
      audience: "Small business owners and marketing professionals",
      tone: "Conversational",
      status: "complete",
      coverImageUrl: "/images/book-marketing.jpg",
    }).returning();

    // Create chapters for first book
    await db.insert(bookChapters).values([
      { bookId: book1.id, chapterNumber: 1, title: "Introduction to Productivity", displayOrder: 1 },
      { bookId: book1.id, chapterNumber: 2, title: "Time Management Fundamentals", displayOrder: 2 },
      { bookId: book1.id, chapterNumber: 3, title: "Building Powerful Habits", displayOrder: 3 },
      { bookId: book1.id, chapterNumber: 4, title: "Tools and Systems", displayOrder: 4 },
      { bookId: book1.id, chapterNumber: 5, title: "Conclusion", displayOrder: 5 },
    ]);

    // Create chapters for second book
    await db.insert(bookChapters).values([
      { bookId: book2.id, chapterNumber: 1, title: "Marketing Fundamentals", displayOrder: 1 },
      { bookId: book2.id, chapterNumber: 2, title: "Social Media Strategy", displayOrder: 2 },
      { bookId: book2.id, chapterNumber: 3, title: "Content Creation", displayOrder: 3 },
      { bookId: book2.id, chapterNumber: 4, title: "Analytics & Optimization", displayOrder: 4 },
    ]);

    // Create sample podcasts (2 podcasts with cover images)
    const [podcast1] = await db.insert(podcasts).values({
      userId: demoUser.id,
      name: "Tech Talk Weekly",
      hostName: "Alex Thompson",
      coverStyle: "Minimalist",
      episodeCount: 2,
      coverImageUrl: "/images/podcast-tech.jpg",
    }).returning();

    const [podcast2] = await db.insert(podcasts).values({
      userId: demoUser.id,
      name: "Entrepreneurship Unplugged",
      hostName: "Alex Thompson",
      coverStyle: "Neon",
      episodeCount: 1,
      coverImageUrl: "/images/podcast-entrepreneur.jpg",
    }).returning();

    // Create episodes for first podcast
    const [episode1] = await db.insert(episodes).values({
      podcastId: podcast1.id,
      name: "The Future of AI",
      tone: "Educational",
      description: "Exploring how artificial intelligence is transforming industries",
      musicStyle: "Cinematic",
      voiceId: "Alexandra",
      status: "complete",
    }).returning();

    const [episode2] = await db.insert(episodes).values({
      podcastId: podcast1.id,
      name: "Remote Work Revolution",
      tone: "Conversational",
      description: "How companies are adapting to the new normal",
      musicStyle: "Relaxed",
      voiceId: "Brad",
      status: "complete",
    }).returning();

    // Create episode sections
    await db.insert(episodeSections).values([
      { episodeId: episode1.id, sectionNumber: 1, title: "Introduction", displayOrder: 1 },
      { episodeId: episode1.id, sectionNumber: 2, title: "AI in Healthcare", displayOrder: 2 },
      { episodeId: episode1.id, sectionNumber: 3, title: "AI in Finance", displayOrder: 3 },
      { episodeId: episode1.id, sectionNumber: 4, title: "Conclusion", displayOrder: 4 },
    ]);

    // Create episode for second podcast
    const [episode3] = await db.insert(episodes).values({
      podcastId: podcast2.id,
      name: "Starting from Zero",
      tone: "Motivational",
      description: "How to build a business with no capital",
      musicStyle: "Uplifting",
      voiceId: "Kelsey",
      status: "complete",
    }).returning();

    await db.insert(episodeSections).values([
      { episodeId: episode3.id, sectionNumber: 1, title: "The Mindset Shift", displayOrder: 1 },
      { episodeId: episode3.id, sectionNumber: 2, title: "Finding Your Niche", displayOrder: 2 },
      { episodeId: episode3.id, sectionNumber: 3, title: "Building the MVP", displayOrder: 3 },
    ]);

    console.log("Database seeded successfully!");
  } catch (error) {
    console.error("Error seeding database:", error);
  }
}
