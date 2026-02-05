import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Users table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  planType: text("plan_type").notNull().default("free"),
  creditsRemaining: integer("credits_remaining").notNull().default(20),
  creditsResetDate: timestamp("credits_reset_date").notNull().default(sql`NOW() + INTERVAL '30 days'`),
  createdAt: timestamp("created_at").notNull().default(sql`NOW()`),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  creditsResetDate: true,
});
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Books table
export const books = pgTable("books", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  description: text("description").notNull(),
  audience: text("audience"),
  tone: text("tone"),
  customTonePrompt: text("custom_tone_prompt"),
  structurePreferences: text("structure_preferences"),
  status: text("status").notNull().default("draft"),
  coverImageUrl: text("cover_image_url"),
  selectedCoverOption: integer("selected_cover_option"),
  writingSamplesAnalyzed: boolean("writing_samples_analyzed").notNull().default(false),
  writingStyleAnalysis: text("writing_style_analysis"),
  styleTemplate: text("style_template").notNull().default("modern"),
  textSize: text("text_size").notNull().default("medium"),
  authorName: text("author_name"),
  currentStep: integer("current_step").notNull().default(1),
  createdAt: timestamp("created_at").notNull().default(sql`NOW()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`NOW()`),
});

export const insertBookSchema = createInsertSchema(books).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertBook = z.infer<typeof insertBookSchema>;
export type Book = typeof books.$inferSelect;

// Book Chapters table
export const bookChapters = pgTable("book_chapters", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  bookId: varchar("book_id").notNull().references(() => books.id),
  chapterNumber: integer("chapter_number").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  userNotes: text("user_notes"),
  generatedContent: text("generated_content"),
  synopsis: text("synopsis"),
  status: text("status").notNull().default("pending"),
  displayOrder: integer("display_order").notNull(),
  createdAt: timestamp("created_at").notNull().default(sql`NOW()`),
});

export const insertBookChapterSchema = createInsertSchema(bookChapters).omit({
  id: true,
  createdAt: true,
});
export type InsertBookChapter = z.infer<typeof insertBookChapterSchema>;
export type BookChapter = typeof bookChapters.$inferSelect;

// Book Covers table
export const bookCovers = pgTable("book_covers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  bookId: varchar("book_id").notNull().references(() => books.id),
  optionNumber: integer("option_number").notNull(),
  imageUrl: text("image_url"),
  imageData: text("image_data"),
  promptUsed: text("prompt_used"),
  createdAt: timestamp("created_at").notNull().default(sql`NOW()`),
});

export const insertBookCoverSchema = createInsertSchema(bookCovers).omit({
  id: true,
  createdAt: true,
});
export type InsertBookCover = z.infer<typeof insertBookCoverSchema>;
export type BookCover = typeof bookCovers.$inferSelect;

// Writing Samples table
export const writingSamples = pgTable("writing_samples", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  bookId: varchar("book_id").notNull().references(() => books.id),
  fileName: text("file_name").notNull(),
  fileSize: integer("file_size").notNull(),
  extractedText: text("extracted_text"),
  analysisComplete: boolean("analysis_complete").notNull().default(false),
  createdAt: timestamp("created_at").notNull().default(sql`NOW()`),
});

export const insertWritingSampleSchema = createInsertSchema(writingSamples).omit({
  id: true,
  createdAt: true,
});
export type InsertWritingSample = z.infer<typeof insertWritingSampleSchema>;
export type WritingSample = typeof writingSamples.$inferSelect;

// Podcasts table
export const podcasts = pgTable("podcasts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  hostName: text("host_name").notNull(),
  coverStyle: text("cover_style"),
  coverImageUrl: text("cover_image_url"),
  episodeCount: integer("episode_count").notNull().default(0),
  createdAt: timestamp("created_at").notNull().default(sql`NOW()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`NOW()`),
});

export const insertPodcastSchema = createInsertSchema(podcasts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  episodeCount: true,
});
export type InsertPodcast = z.infer<typeof insertPodcastSchema>;
export type Podcast = typeof podcasts.$inferSelect;

// Episodes table
export const episodes = pgTable("episodes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  podcastId: varchar("podcast_id").notNull().references(() => podcasts.id),
  name: text("name").notNull(),
  tone: text("tone"),
  description: text("description"),
  musicStyle: text("music_style"),
  musicTrackId: varchar("music_track_id"),
  voiceId: varchar("voice_id"),
  status: text("status").notNull().default("draft"),
  audioUrl: text("audio_url"),
  createdAt: timestamp("created_at").notNull().default(sql`NOW()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`NOW()`),
});

export const insertEpisodeSchema = createInsertSchema(episodes).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertEpisode = z.infer<typeof insertEpisodeSchema>;
export type Episode = typeof episodes.$inferSelect;

// Episode Sections table
export const episodeSections = pgTable("episode_sections", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  episodeId: varchar("episode_id").notNull().references(() => episodes.id),
  sectionNumber: integer("section_number").notNull(),
  title: text("title").notNull(),
  userNotes: text("user_notes"),
  generatedContent: text("generated_content"),
  displayOrder: integer("display_order").notNull(),
  createdAt: timestamp("created_at").notNull().default(sql`NOW()`),
});

export const insertEpisodeSectionSchema = createInsertSchema(episodeSections).omit({
  id: true,
  createdAt: true,
});
export type InsertEpisodeSection = z.infer<typeof insertEpisodeSectionSchema>;
export type EpisodeSection = typeof episodeSections.$inferSelect;

// Music Tracks table
export const musicTracks = pgTable("music_tracks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  styleCategory: text("style_category").notNull(),
  audioUrl: text("audio_url"),
  durationSeconds: integer("duration_seconds"),
  createdAt: timestamp("created_at").notNull().default(sql`NOW()`),
});

export const insertMusicTrackSchema = createInsertSchema(musicTracks).omit({
  id: true,
  createdAt: true,
});
export type InsertMusicTrack = z.infer<typeof insertMusicTrackSchema>;
export type MusicTrack = typeof musicTracks.$inferSelect;

// Voices table
export const voices = pgTable("voices", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  isPreset: boolean("is_preset").notNull().default(true),
  userId: varchar("user_id"),
  sampleAudioUrl: text("sample_audio_url"),
  avatarUrl: text("avatar_url"),
  createdAt: timestamp("created_at").notNull().default(sql`NOW()`),
});

export const insertVoiceSchema = createInsertSchema(voices).omit({
  id: true,
  createdAt: true,
});
export type InsertVoice = z.infer<typeof insertVoiceSchema>;
export type Voice = typeof voices.$inferSelect;

// Type for music styles
export const musicStyles = [
  "Energetic", "Slow", "Uplifting", "Rhythmic", "Smooth",
  "Atmospheric", "Dreamy", "Cinematic", "Relaxed", "Vibrant",
  "Flowing", "Intense", "Soulful", "Powerful", "Gritty"
] as const;
export type MusicStyle = typeof musicStyles[number];

// Type for cover design styles
export const coverStyles = [
  "Custom", "Organic", "Noir", "Comic Book", "Vintage Newspaper",
  "Retro 80s", "Graffiti", "Pop Art", "Minimalist", "Neon",
  "Watercolor", "Abstract", "Geometric", "Photographic", "Illustration", "Typography"
] as const;
export type CoverStyle = typeof coverStyles[number];

// Type for writing tones
export const writingTones = [
  "Custom", "Professional", "Semi-Professional", "Relaxed", "Technical",
  "Conversational", "Academic", "Inspirational", "Humorous"
] as const;
export type WritingTone = typeof writingTones[number];

// Type for episode tones
export const episodeTones = [
  "Custom", "Professional", "Semi-Professional", "Casual", "Friendly",
  "Inspirational", "Educational", "Entertaining", "Informative", "Motivational", "Storytelling"
] as const;
export type EpisodeTone = typeof episodeTones[number];

// Plan types
export const planTypes = ["free", "plus", "pro"] as const;
export type PlanType = typeof planTypes[number];

// Preset voices
export const presetVoices = ["Alexandra", "Brad", "Kelsey", "Page", "Bell", "Eve"] as const;
export type PresetVoice = typeof presetVoices[number];
