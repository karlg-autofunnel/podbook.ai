import { 
  type User, type InsertUser, users,
  type Book, type InsertBook, books,
  type BookChapter, type InsertBookChapter, bookChapters,
  type BookCover, type InsertBookCover, bookCovers,
  type WritingSample, type InsertWritingSample, writingSamples,
  type Podcast, type InsertPodcast, podcasts,
  type Episode, type InsertEpisode, episodes,
  type EpisodeSection, type InsertEpisodeSection, episodeSections,
  type MusicTrack, type InsertMusicTrack, musicTracks,
  type Voice, type InsertVoice, voices,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, sql, and } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User | undefined>;

  // Books
  getBooks(userId: string): Promise<Book[]>;
  getBook(id: string): Promise<Book | undefined>;
  createBook(book: InsertBook): Promise<Book>;
  updateBook(id: string, updates: Partial<Book>): Promise<Book | undefined>;
  deleteBook(id: string): Promise<void>;

  // Book Chapters
  getBookChapters(bookId: string): Promise<BookChapter[]>;
  getBookChapter(id: string): Promise<BookChapter | undefined>;
  createBookChapter(chapter: InsertBookChapter): Promise<BookChapter>;
  createBookChapters(chapters: InsertBookChapter[]): Promise<BookChapter[]>;
  updateBookChapter(id: string, updates: Partial<BookChapter>): Promise<BookChapter | undefined>;
  deleteBookChapter(id: string): Promise<void>;
  deleteBookChaptersByBookId(bookId: string): Promise<void>;

  // Book Covers
  getBookCovers(bookId: string): Promise<BookCover[]>;
  createBookCover(cover: InsertBookCover): Promise<BookCover>;
  createBookCovers(covers: InsertBookCover[]): Promise<BookCover[]>;
  deleteBookCovers(bookId: string): Promise<void>;

  // Writing Samples
  getWritingSamples(bookId: string): Promise<WritingSample[]>;
  createWritingSample(sample: InsertWritingSample): Promise<WritingSample>;
  updateWritingSample(id: string, updates: Partial<WritingSample>): Promise<WritingSample | undefined>;
  deleteWritingSample(id: string): Promise<void>;
  deleteWritingSamplesByBookId(bookId: string): Promise<void>;

  // Podcasts
  getPodcasts(userId: string): Promise<Podcast[]>;
  getPodcast(id: string): Promise<Podcast | undefined>;
  createPodcast(podcast: InsertPodcast): Promise<Podcast>;
  updatePodcast(id: string, updates: Partial<Podcast>): Promise<Podcast | undefined>;
  deletePodcast(id: string): Promise<void>;

  // Episodes
  getEpisodes(podcastId: string): Promise<Episode[]>;
  getEpisode(id: string): Promise<Episode | undefined>;
  createEpisode(episode: InsertEpisode): Promise<Episode>;
  updateEpisode(id: string, updates: Partial<Episode>): Promise<Episode | undefined>;
  deleteEpisode(id: string): Promise<void>;

  // Episode Sections
  getEpisodeSections(episodeId: string): Promise<EpisodeSection[]>;
  createEpisodeSection(section: InsertEpisodeSection): Promise<EpisodeSection>;
  createEpisodeSections(sections: InsertEpisodeSection[]): Promise<EpisodeSection[]>;
  updateEpisodeSection(id: string, updates: Partial<EpisodeSection>): Promise<EpisodeSection | undefined>;
  deleteEpisodeSection(id: string): Promise<void>;

  // Music Tracks
  getMusicTracks(): Promise<MusicTrack[]>;
  getMusicTracksByStyle(style: string): Promise<MusicTrack[]>;

  // Voices
  getVoices(): Promise<Voice[]>;
  getPresetVoices(): Promise<Voice[]>;
  getUserVoices(userId: string): Promise<Voice[]>;

  // Stats
  getUserStats(userId: string): Promise<{ booksCreated: number; podcastsCreated: number; episodesCreated: number }>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const [user] = await db.update(users).set(updates).where(eq(users.id, id)).returning();
    return user;
  }

  // Books
  async getBooks(userId: string): Promise<Book[]> {
    return db.select().from(books).where(eq(books.userId, userId)).orderBy(desc(books.updatedAt));
  }

  async getBook(id: string): Promise<Book | undefined> {
    const [book] = await db.select().from(books).where(eq(books.id, id));
    return book;
  }

  async createBook(book: InsertBook): Promise<Book> {
    const [newBook] = await db.insert(books).values(book).returning();
    return newBook;
  }

  async updateBook(id: string, updates: Partial<Book>): Promise<Book | undefined> {
    const [book] = await db.update(books).set({ ...updates, updatedAt: new Date() }).where(eq(books.id, id)).returning();
    return book;
  }

  async deleteBook(id: string): Promise<void> {
    await db.delete(bookChapters).where(eq(bookChapters.bookId, id));
    await db.delete(books).where(eq(books.id, id));
  }

  // Book Chapters
  async getBookChapters(bookId: string): Promise<BookChapter[]> {
    return db.select().from(bookChapters).where(eq(bookChapters.bookId, bookId)).orderBy(bookChapters.displayOrder);
  }

  async createBookChapter(chapter: InsertBookChapter): Promise<BookChapter> {
    const [newChapter] = await db.insert(bookChapters).values(chapter).returning();
    return newChapter;
  }

  async createBookChapters(chapters: InsertBookChapter[]): Promise<BookChapter[]> {
    if (chapters.length === 0) return [];
    return db.insert(bookChapters).values(chapters).returning();
  }

  async updateBookChapter(id: string, updates: Partial<BookChapter>): Promise<BookChapter | undefined> {
    const [chapter] = await db.update(bookChapters).set(updates).where(eq(bookChapters.id, id)).returning();
    return chapter;
  }

  async deleteBookChapter(id: string): Promise<void> {
    await db.delete(bookChapters).where(eq(bookChapters.id, id));
  }

  async deleteBookChaptersByBookId(bookId: string): Promise<void> {
    await db.delete(bookChapters).where(eq(bookChapters.bookId, bookId));
  }

  async getBookChapter(id: string): Promise<BookChapter | undefined> {
    const [chapter] = await db.select().from(bookChapters).where(eq(bookChapters.id, id));
    return chapter;
  }

  // Book Covers
  async getBookCovers(bookId: string): Promise<BookCover[]> {
    return db.select().from(bookCovers).where(eq(bookCovers.bookId, bookId)).orderBy(bookCovers.optionNumber);
  }

  async createBookCover(cover: InsertBookCover): Promise<BookCover> {
    const [newCover] = await db.insert(bookCovers).values(cover).returning();
    return newCover;
  }

  async createBookCovers(covers: InsertBookCover[]): Promise<BookCover[]> {
    if (covers.length === 0) return [];
    return db.insert(bookCovers).values(covers).returning();
  }

  async deleteBookCovers(bookId: string): Promise<void> {
    await db.delete(bookCovers).where(eq(bookCovers.bookId, bookId));
  }

  // Writing Samples
  async getWritingSamples(bookId: string): Promise<WritingSample[]> {
    return db.select().from(writingSamples).where(eq(writingSamples.bookId, bookId));
  }

  async createWritingSample(sample: InsertWritingSample): Promise<WritingSample> {
    const [newSample] = await db.insert(writingSamples).values(sample).returning();
    return newSample;
  }

  async updateWritingSample(id: string, updates: Partial<WritingSample>): Promise<WritingSample | undefined> {
    const [sample] = await db.update(writingSamples).set(updates).where(eq(writingSamples.id, id)).returning();
    return sample;
  }

  async deleteWritingSample(id: string): Promise<void> {
    await db.delete(writingSamples).where(eq(writingSamples.id, id));
  }

  async deleteWritingSamplesByBookId(bookId: string): Promise<void> {
    await db.delete(writingSamples).where(eq(writingSamples.bookId, bookId));
  }

  // Podcasts
  async getPodcasts(userId: string): Promise<Podcast[]> {
    return db.select().from(podcasts).where(eq(podcasts.userId, userId)).orderBy(desc(podcasts.updatedAt));
  }

  async getPodcast(id: string): Promise<Podcast | undefined> {
    const [podcast] = await db.select().from(podcasts).where(eq(podcasts.id, id));
    return podcast;
  }

  async createPodcast(podcast: InsertPodcast): Promise<Podcast> {
    const [newPodcast] = await db.insert(podcasts).values(podcast).returning();
    return newPodcast;
  }

  async updatePodcast(id: string, updates: Partial<Podcast>): Promise<Podcast | undefined> {
    const [podcast] = await db.update(podcasts).set({ ...updates, updatedAt: new Date() }).where(eq(podcasts.id, id)).returning();
    return podcast;
  }

  async deletePodcast(id: string): Promise<void> {
    const podcastEpisodes = await this.getEpisodes(id);
    for (const episode of podcastEpisodes) {
      await db.delete(episodeSections).where(eq(episodeSections.episodeId, episode.id));
    }
    await db.delete(episodes).where(eq(episodes.podcastId, id));
    await db.delete(podcasts).where(eq(podcasts.id, id));
  }

  // Episodes
  async getEpisodes(podcastId: string): Promise<Episode[]> {
    return db.select().from(episodes).where(eq(episodes.podcastId, podcastId)).orderBy(desc(episodes.createdAt));
  }

  async getEpisode(id: string): Promise<Episode | undefined> {
    const [episode] = await db.select().from(episodes).where(eq(episodes.id, id));
    return episode;
  }

  async createEpisode(episode: InsertEpisode): Promise<Episode> {
    const [newEpisode] = await db.insert(episodes).values(episode).returning();
    // Update podcast episode count
    await db.update(podcasts)
      .set({ episodeCount: sql`${podcasts.episodeCount} + 1`, updatedAt: new Date() })
      .where(eq(podcasts.id, episode.podcastId));
    return newEpisode;
  }

  async updateEpisode(id: string, updates: Partial<Episode>): Promise<Episode | undefined> {
    const [episode] = await db.update(episodes).set({ ...updates, updatedAt: new Date() }).where(eq(episodes.id, id)).returning();
    return episode;
  }

  async deleteEpisode(id: string): Promise<void> {
    const episode = await this.getEpisode(id);
    if (episode) {
      await db.delete(episodeSections).where(eq(episodeSections.episodeId, id));
      await db.delete(episodes).where(eq(episodes.id, id));
      await db.update(podcasts)
        .set({ episodeCount: sql`${podcasts.episodeCount} - 1` })
        .where(eq(podcasts.id, episode.podcastId));
    }
  }

  // Episode Sections
  async getEpisodeSections(episodeId: string): Promise<EpisodeSection[]> {
    return db.select().from(episodeSections).where(eq(episodeSections.episodeId, episodeId)).orderBy(episodeSections.displayOrder);
  }

  async createEpisodeSection(section: InsertEpisodeSection): Promise<EpisodeSection> {
    const [newSection] = await db.insert(episodeSections).values(section).returning();
    return newSection;
  }

  async createEpisodeSections(sections: InsertEpisodeSection[]): Promise<EpisodeSection[]> {
    if (sections.length === 0) return [];
    return db.insert(episodeSections).values(sections).returning();
  }

  async updateEpisodeSection(id: string, updates: Partial<EpisodeSection>): Promise<EpisodeSection | undefined> {
    const [section] = await db.update(episodeSections).set(updates).where(eq(episodeSections.id, id)).returning();
    return section;
  }

  async deleteEpisodeSection(id: string): Promise<void> {
    await db.delete(episodeSections).where(eq(episodeSections.id, id));
  }

  // Music Tracks
  async getMusicTracks(): Promise<MusicTrack[]> {
    return db.select().from(musicTracks);
  }

  async getMusicTracksByStyle(style: string): Promise<MusicTrack[]> {
    return db.select().from(musicTracks).where(eq(musicTracks.styleCategory, style));
  }

  // Voices
  async getVoices(): Promise<Voice[]> {
    return db.select().from(voices);
  }

  async getPresetVoices(): Promise<Voice[]> {
    return db.select().from(voices).where(eq(voices.isPreset, true));
  }

  async getUserVoices(userId: string): Promise<Voice[]> {
    return db.select().from(voices).where(and(eq(voices.userId, userId), eq(voices.isPreset, false)));
  }

  // Stats
  async getUserStats(userId: string): Promise<{ booksCreated: number; podcastsCreated: number; episodesCreated: number }> {
    const userBooks = await db.select().from(books).where(eq(books.userId, userId));
    const userPodcasts = await db.select().from(podcasts).where(eq(podcasts.userId, userId));
    
    let episodesCreated = 0;
    for (const podcast of userPodcasts) {
      const podcastEpisodes = await this.getEpisodes(podcast.id);
      episodesCreated += podcastEpisodes.length;
    }

    return {
      booksCreated: userBooks.length,
      podcastsCreated: userPodcasts.length,
      episodesCreated,
    };
  }
}

export const storage = new DatabaseStorage();
