import { useState, useCallback, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { 
  ArrowLeft, 
  ArrowRight, 
  Loader2, 
  Upload,
  X,
  FileText,
  Info,
  RefreshCw,
  Plus,
  GripVertical,
  Trash2,
  ChevronDown,
  ChevronUp,
  Check,
  BookOpen,
  Sparkles,
  ArrowUpDown,
  Lock,
  Crown
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { writingTones } from "@shared/schema";
import type { Book, BookChapter, BookCover, WritingSample } from "@shared/schema";

const step1Schema = z.object({
  title: z.string().min(1, "Title is required").max(150, "Title must be 150 characters or less"),
  description: z.string().min(1, "Description is required").max(2000, "Description must be 2000 characters or less"),
  audience: z.string().min(1, "Please describe your audience"),
  tone: z.string().min(1, "Please select a tone"),
  authorName: z.string().optional(),
});

type Step1Form = z.infer<typeof step1Schema>;

interface ChapterItem {
  id: string;
  chapterNumber: number;
  title: string;
  description: string;
  userNotes: string;
  isExpanded: boolean;
}

export default function NewBookPage() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState(1);
  const [bookId, setBookId] = useState<string | null>(null);
  const [chapters, setChapters] = useState<ChapterItem[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<WritingSample[]>([]);
  const [covers, setCovers] = useState<BookCover[]>([]);
  const [selectedCover, setSelectedCover] = useState<number | null>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [coversPreloading, setCoversPreloading] = useState(false);
  const [customTonePrompt, setCustomTonePrompt] = useState("");
  const { toast } = useToast();

  const { data: user } = useQuery<{ creditsRemaining: number }>({
    queryKey: ["/api/user/profile"],
  });

  const step1Form = useForm<Step1Form>({
    resolver: zodResolver(step1Schema),
    defaultValues: {
      title: "",
      description: "",
      audience: "",
      tone: "Professional",
      authorName: "",
    },
  });

  // Create book mutation - use "creating" status for books in the wizard
  const createBookMutation = useMutation({
    mutationFn: async (data: Step1Form) => {
      return apiRequest("POST", "/api/books", {
        ...data,
        customTonePrompt: data.tone === "Custom" ? customTonePrompt : undefined,
        status: "creating",
      });
    },
    onSuccess: async (response) => {
      const book = await response.json();
      setBookId(book.id);
      queryClient.invalidateQueries({ queryKey: ["/api/books"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create book",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Upload files mutation
  const uploadFilesMutation = useMutation({
    mutationFn: async (files: FileList) => {
      const formData = new FormData();
      Array.from(files).forEach(file => formData.append('files', file));
      const response = await fetch(`/api/books/${bookId}/writing-samples`, {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Upload failed');
      }
      return response.json();
    },
    onSuccess: (samples) => {
      setUploadedFiles(prev => [...prev, ...samples]);
    },
    onError: (error: Error) => {
      toast({ 
        title: "Upload failed", 
        description: error.message || "There was a problem processing your file. Please try a different file.",
        variant: "destructive" 
      });
    },
  });

  // Analyze style mutation
  const analyzeStyleMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/books/${bookId}/analyze-style`);
    },
    onSuccess: () => {
      toast({ title: "Writing style analyzed!" });
    },
  });

  // Generate outline mutation
  const generateOutlineMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/books/${bookId}/generate-outline`);
    },
    onSuccess: async (response) => {
      const generatedChapters = await response.json();
      setChapters(generatedChapters.map((ch: BookChapter, idx: number) => ({
        id: ch.id,
        chapterNumber: idx + 1,
        title: ch.title,
        description: ch.description || "",
        userNotes: ch.userNotes || "",
        isExpanded: idx === 0,
      })));
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to generate outline",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Generate covers mutation
  const generateCoversMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/books/${bookId}/generate-covers`);
    },
    onSuccess: async (response) => {
      const generatedCovers = await response.json();
      setCovers(generatedCovers);
      if (generatedCovers.length > 0) {
        setSelectedCover(1);
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to generate covers",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Select cover mutation
  const selectCoverMutation = useMutation({
    mutationFn: async (optionNumber: number) => {
      return apiRequest("POST", `/api/books/${bookId}/select-cover`, { optionNumber });
    },
  });

  // Start chapter generation mutation
  const startGenerationMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/books/${bookId}/generate-all-chapters`);
    },
    onSuccess: () => {
      toast({ title: "Book generation started!" });
      setLocation(`/bookle/edit/${bookId}`);
    },
  });

  // Update chapters mutation
  const updateChaptersMutation = useMutation({
    mutationFn: async (chaptersData: ChapterItem[]) => {
      return apiRequest("PUT", `/api/books/${bookId}/chapters`, {
        chapters: chaptersData.map(ch => ({
          title: ch.title,
          description: ch.description,
          userNotes: ch.userNotes,
        })),
      });
    },
  });

  const handleStep1Submit = async (data: Step1Form) => {
    try {
      await createBookMutation.mutateAsync(data);
      setStep(2);
    } catch (error) {
      // Error handled by mutation onError
    }
  };

  const handleStep2Next = async () => {
    if (!bookId) return;
    try {
      if (uploadedFiles.length > 0) {
        await analyzeStyleMutation.mutateAsync();
      }
      setStep(3);
      await generateOutlineMutation.mutateAsync();
    } catch (error) {
      toast({
        title: "Failed to proceed",
        description: "Please try again",
        variant: "destructive",
      });
    }
  };

  // Pre-generate covers when chapters are loaded
  useEffect(() => {
    if (step === 3 && chapters.length > 0 && bookId && covers.length === 0 && !coversPreloading && !generateCoversMutation.isPending) {
      setCoversPreloading(true);
      generateCoversMutation.mutate();
    }
  }, [step, chapters.length, bookId]);

  const handleStep3Next = async () => {
    if (!bookId || chapters.length === 0) return;
    try {
      await updateChaptersMutation.mutateAsync(chapters);
      setStep(4);
      // Only generate covers if not already pre-loaded
      if (covers.length === 0 && !generateCoversMutation.isPending) {
        await generateCoversMutation.mutateAsync();
      }
    } catch (error) {
      toast({
        title: "Failed to proceed",
        description: "Please try again",
        variant: "destructive",
      });
    }
  };

  const handleStep4Next = async () => {
    if (!bookId || !selectedCover) return;
    try {
      await selectCoverMutation.mutateAsync(selectedCover);
      await startGenerationMutation.mutateAsync();
    } catch (error) {
      toast({
        title: "Failed to start generation",
        description: "Please try again",
        variant: "destructive",
      });
    }
  };

  const [isDragOver, setIsDragOver] = useState(false);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      uploadFilesMutation.mutate(e.target.files);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      // Filter for accepted file types
      const validExtensions = ['.txt', '.doc', '.docx'];
      const validFiles: File[] = [];
      
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const ext = '.' + file.name.split('.').pop()?.toLowerCase();
        if (validExtensions.includes(ext)) {
          validFiles.push(file);
        }
      }
      
      if (validFiles.length === 0) {
        toast({
          title: "Invalid file type",
          description: "Please upload TXT, DOC, or DOCX files only.",
          variant: "destructive",
        });
        return;
      }

      // Create a DataTransfer object to convert array to FileList
      const dataTransfer = new DataTransfer();
      validFiles.forEach(file => dataTransfer.items.add(file));
      uploadFilesMutation.mutate(dataTransfer.files);
    }
  };

  const removeFile = (id: string) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== id));
  };

  const addChapter = () => {
    const newChapter: ChapterItem = {
      id: `new-${Date.now()}`,
      chapterNumber: chapters.length + 1,
      title: `Chapter ${chapters.length + 1}`,
      description: "",
      userNotes: "",
      isExpanded: true,
    };
    setChapters([...chapters, newChapter]);
  };

  const updateChapter = (id: string, updates: Partial<ChapterItem>) => {
    setChapters(chapters.map(ch => ch.id === id ? { ...ch, ...updates } : ch));
  };

  const deleteChapter = (id: string) => {
    setChapters(chapters.filter(ch => ch.id !== id).map((ch, idx) => ({ 
      ...ch, 
      chapterNumber: idx + 1 
    })));
  };

  const moveChapter = (id: string, direction: "up" | "down") => {
    const index = chapters.findIndex(ch => ch.id === id);
    if ((direction === "up" && index === 0) || (direction === "down" && index === chapters.length - 1)) return;
    const newChapters = [...chapters];
    const swapIndex = direction === "up" ? index - 1 : index + 1;
    [newChapters[index], newChapters[swapIndex]] = [newChapters[swapIndex], newChapters[index]];
    setChapters(newChapters.map((ch, idx) => ({ ...ch, chapterNumber: idx + 1 })));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Create New Book</h1>
        <p className="text-muted-foreground mt-1">
          Step {step} of 5: {
            step === 1 ? "Book Details" : 
            step === 2 ? "Your Writing Style" : 
            step === 3 ? "Review Your Chapters" :
            step === 4 ? "Choose Your Cover" :
            "Generating Your Book"
          }
        </p>
        <Progress value={(step / 5) * 100} className="mt-4" />
      </div>

      {/* Step 1: Book Details */}
      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Book Details</CardTitle>
            <CardDescription>Tell us about the book you want to create</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...step1Form}>
              <form onSubmit={step1Form.handleSubmit(handleStep1Submit)} className="space-y-6">
                <FormField
                  control={step1Form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Book Title</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Enter your book title" 
                          maxLength={150}
                          data-testid="input-book-title"
                          {...field} 
                        />
                      </FormControl>
                      <p className="text-xs text-muted-foreground text-right">{field.value.length}/150</p>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={step1Form.control}
                  name="authorName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Author Name</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Your name as the author" 
                          data-testid="input-author-name"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={step1Form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Book Description</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Describe what your book is about, its main themes, and key takeaways..."
                          className="min-h-[150px] resize-none"
                          maxLength={2000}
                          data-testid="input-book-description"
                          {...field}
                        />
                      </FormControl>
                      <p className="text-xs text-muted-foreground text-right">{field.value.length}/2000</p>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={step1Form.control}
                  name="audience"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Target Audience</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Describe your target readers..."
                          className="min-h-[80px] resize-none"
                          data-testid="input-audience"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={step1Form.control}
                  name="tone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Writing Tone</FormLabel>
                      <FormControl>
                        <div className="space-y-4">
                          <RadioGroup
                            value={field.value}
                            onValueChange={field.onChange}
                            className="grid grid-cols-2 md:grid-cols-3 gap-3"
                          >
                            <div className="flex items-center col-span-2 md:col-span-3">
                              <RadioGroupItem value="Custom" id="Custom" className="peer sr-only" />
                              <Label
                                htmlFor="Custom"
                                className="flex items-center justify-center w-full px-3 py-2 border rounded-md cursor-pointer peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 hover-elevate transition-all"
                                data-testid="radio-tone-custom"
                              >
                                <Sparkles className="w-4 h-4 mr-2" />
                                Custom
                              </Label>
                            </div>
                            {writingTones.filter(t => t !== "Custom").map((tone) => (
                              <div key={tone} className="flex items-center">
                                <RadioGroupItem value={tone} id={tone} className="peer sr-only" />
                                <Label
                                  htmlFor={tone}
                                  className="flex items-center justify-center w-full px-3 py-2 border rounded-md cursor-pointer peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 hover-elevate transition-all"
                                  data-testid={`radio-tone-${tone.toLowerCase()}`}
                                >
                                  {tone}
                                </Label>
                              </div>
                            ))}
                          </RadioGroup>
                          {field.value === "Custom" && (
                            <div className="space-y-2">
                              <Label htmlFor="customTonePrompt">Describe your desired writing style</Label>
                              <Textarea
                                id="customTonePrompt"
                                placeholder="e.g., Write in a warm, friendly tone with occasional humor. Use simple language that feels like a conversation with a trusted friend..."
                                value={customTonePrompt}
                                onChange={(e) => setCustomTonePrompt(e.target.value)}
                                className="min-h-[80px]"
                                data-testid="input-custom-tone"
                              />
                            </div>
                          )}
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end gap-3">
                  <Link href="/bookle">
                    <Button type="button" variant="outline" data-testid="button-cancel">
                      Cancel
                    </Button>
                  </Link>
                  <Button type="submit" disabled={createBookMutation.isPending} data-testid="button-next">
                    {createBookMutation.isPending ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : null}
                    Next
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      )}

      {/* Step 2: Writing Style */}
      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle>Your Writing Style</CardTitle>
            <CardDescription>
              Help us capture your unique voice. Upload samples of your writing and we'll analyze your style to make your book sound authentically you.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="bg-muted/50 rounded-lg p-4 flex items-start gap-3">
              <Info className="w-5 h-5 text-muted-foreground mt-0.5 shrink-0" />
              <p className="text-sm text-muted-foreground">
                This step is optional - skip if you'd like us to use a standard style based on your selected tone.
              </p>
            </div>

            <div 
              className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                isDragOver ? 'border-primary bg-primary/5' : 'border-muted-foreground/25'
              }`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              data-testid="dropzone-upload"
            >
              <Upload className={`w-10 h-10 mx-auto mb-4 ${isDragOver ? 'text-primary' : 'text-muted-foreground'}`} />
              <p className="mb-2 font-medium">
                {isDragOver ? 'Drop files here' : 'Upload Writing Samples'}
              </p>
              <p className="text-sm text-muted-foreground mb-4">
                Upload 1-5 samples of your previous writing. These could be blog posts, articles, chapters from other works, or any content that represents your writing style. Supported formats: DOCX, TXT (max 10MB each)
              </p>
              <input
                type="file"
                accept=".txt,.doc,.docx"
                multiple
                onChange={handleFileUpload}
                className="hidden"
                id="file-upload"
                disabled={uploadFilesMutation.isPending}
              />
              <label htmlFor="file-upload">
                <Button asChild disabled={uploadFilesMutation.isPending}>
                  <span data-testid="button-upload-files">
                    {uploadFilesMutation.isPending ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4 mr-2" />
                    )}
                    Choose Files
                  </span>
                </Button>
              </label>
            </div>

            {uploadedFiles.length > 0 && (
              <div className="space-y-2">
                <Label>Uploaded Files</Label>
                {uploadedFiles.map((file) => (
                  <div key={file.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                    <div className="flex items-center gap-3">
                      <FileText className="w-5 h-5 text-primary" />
                      <div>
                        <p className="font-medium text-sm">{file.fileName}</p>
                        <p className="text-xs text-muted-foreground">{formatFileSize(file.fileSize)}</p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeFile(file.id)}
                      data-testid={`button-remove-file-${file.id}`}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            <Collapsible>
              <CollapsibleTrigger className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
                <Info className="w-4 h-4" />
                What we analyze
                <ChevronDown className="w-4 h-4" />
              </CollapsibleTrigger>
              <CollapsibleContent className="pt-2">
                <p className="text-sm text-muted-foreground">
                  Our AI analyzes: sentence structure, vocabulary preferences, paragraph length, tone patterns, and stylistic choices to match your unique writing voice.
                </p>
              </CollapsibleContent>
            </Collapsible>

            <div className="flex justify-between gap-3">
              <Button variant="outline" onClick={() => setStep(1)} data-testid="button-back">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              <div className="flex gap-3">
                <Button 
                  variant="outline" 
                  onClick={async () => { 
                    if (!bookId) return;
                    setStep(3); 
                    try {
                      await generateOutlineMutation.mutateAsync();
                    } catch (error) {
                      toast({
                        title: "Failed to generate outline",
                        description: "Please try again",
                        variant: "destructive",
                      });
                    }
                  }}
                  disabled={!bookId || generateOutlineMutation.isPending}
                  data-testid="button-skip"
                >
                  Skip
                </Button>
                <Button 
                  onClick={handleStep2Next} 
                  disabled={!bookId || analyzeStyleMutation.isPending || generateOutlineMutation.isPending}
                  data-testid="button-next"
                >
                  {analyzeStyleMutation.isPending ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : null}
                  Next
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 3: Chapter Outline */}
      {step === 3 && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <CardTitle>Chapter Overview</CardTitle>
                  <CardDescription>Review and customize your AI-generated chapter outline</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => generateOutlineMutation.mutate()}
                    disabled={generateOutlineMutation.isPending}
                    data-testid="button-regenerate-outline"
                  >
                    <RefreshCw className={`w-4 h-4 mr-2 ${generateOutlineMutation.isPending ? 'animate-spin' : ''}`} />
                    Regenerate
                  </Button>
                  <Button variant="outline" size="sm" onClick={addChapter} data-testid="button-add-chapter">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Chapter
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {generateOutlineMutation.isPending ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-8 h-8 animate-spin text-primary mr-3" />
                    <span className="text-muted-foreground">Generating your chapter outline...</span>
                  </div>
                  {[1, 2, 3, 4, 5].map(i => (
                    <Skeleton key={i} className="h-14 w-full" />
                  ))}
                </div>
              ) : chapters.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No chapters yet. Click "Regenerate" to generate an outline.</p>
                </div>
              ) : (
                chapters.map((chapter, index) => (
                  <Collapsible 
                    key={chapter.id} 
                    open={chapter.isExpanded} 
                    onOpenChange={() => updateChapter(chapter.id, { isExpanded: !chapter.isExpanded })}
                  >
                    <div className="border rounded-lg overflow-hidden">
                      <div className="flex items-center gap-2 p-3 bg-muted/30">
                        <CollapsibleTrigger className="flex-1 flex items-center gap-3 text-left min-w-0 hover:bg-muted/50 rounded-md px-2 py-1 -mx-2 -my-1 transition-colors">
                          <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                            <span className="text-xs font-semibold text-primary">{chapter.chapterNumber}</span>
                          </div>
                          <span className="font-medium text-sm truncate flex-1">
                            {chapter.title}
                          </span>
                          <span className="text-xs text-muted-foreground shrink-0">
                            {chapter.isExpanded ? "Click to collapse" : "Click to edit"}
                          </span>
                          {chapter.isExpanded ? (
                            <ChevronUp className="w-4 h-4 text-primary shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
                          )}
                        </CollapsibleTrigger>
                        <div className="flex items-center gap-1 shrink-0 border-l pl-2 ml-1">
                          <div className="flex flex-col">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-5 w-6"
                              onClick={(e) => { e.stopPropagation(); moveChapter(chapter.id, "up"); }}
                              disabled={index === 0}
                              title="Move up"
                            >
                              <ChevronUp className="w-3 h-3" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-5 w-6"
                              onClick={(e) => { e.stopPropagation(); moveChapter(chapter.id, "down"); }}
                              disabled={index === chapters.length - 1}
                              title="Move down"
                            >
                              <ChevronDown className="w-3 h-3" />
                            </Button>
                          </div>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            onClick={(e) => { e.stopPropagation(); deleteChapter(chapter.id); }}
                            data-testid={`button-delete-chapter-${index}`}
                            title="Delete chapter"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                      {!chapter.isExpanded && chapter.description && (
                        <p className="px-3 pb-3 text-sm text-muted-foreground line-clamp-2">
                          {chapter.description}
                        </p>
                      )}
                      <CollapsibleContent>
                        <div className="p-4 space-y-3 border-t">
                          <div>
                            <Label className="text-sm">Chapter Title</Label>
                            <Input
                              value={chapter.title}
                              onChange={(e) => updateChapter(chapter.id, { title: e.target.value })}
                              className="mt-1"
                              data-testid={`input-chapter-title-${index}`}
                            />
                          </div>
                          <div>
                            <Label className="text-sm">Description</Label>
                            <Textarea
                              value={chapter.description}
                              onChange={(e) => updateChapter(chapter.id, { description: e.target.value })}
                              placeholder="Brief description of what this chapter covers..."
                              className="mt-1 min-h-[60px] resize-none"
                            />
                          </div>
                          <div>
                            <Label className="text-sm">Notes & Guidance (Optional)</Label>
                            <Textarea
                              value={chapter.userNotes}
                              onChange={(e) => updateChapter(chapter.id, { userNotes: e.target.value })}
                              placeholder="Add specific content requests or guidance for this chapter..."
                              className="mt-1 min-h-[80px] resize-none"
                              data-testid={`input-chapter-notes-${index}`}
                            />
                          </div>
                        </div>
                      </CollapsibleContent>
                    </div>
                  </Collapsible>
                ))
              )}
              {chapters.length > 0 && !generateOutlineMutation.isPending && (
                <div className="pt-4 border-t mt-4">
                  <Button 
                    variant="outline" 
                    className="w-full" 
                    onClick={addChapter}
                    data-testid="button-add-chapter-bottom"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Another Chapter
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="flex justify-between gap-3">
            <Button variant="outline" onClick={() => setStep(2)} data-testid="button-back">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <div className="flex gap-3">
              <Link href="/bookle">
                <Button variant="outline" data-testid="button-cancel">
                  Cancel
                </Button>
              </Link>
              <Button 
                onClick={handleStep3Next} 
                disabled={chapters.length === 0 || updateChaptersMutation.isPending}
                data-testid="button-next"
              >
                {updateChaptersMutation.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : null}
                Next
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Step 4: Cover Selection */}
      {step === 4 && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Choose Your Cover</CardTitle>
              <CardDescription>
                Select from three AI-generated cover designs for your book
              </CardDescription>
            </CardHeader>
            <CardContent>
              {generateCoversMutation.isPending ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-center py-4">
                    <Sparkles className="w-6 h-6 animate-pulse text-primary mr-3" />
                    <span className="text-muted-foreground">Creating your custom book covers...</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[1, 2, 3].map(i => (
                      <Skeleton key={i} className="aspect-[2/3] rounded-lg" />
                    ))}
                  </div>
                </div>
              ) : covers.length === 0 ? (
                <div className="text-center py-8">
                  <BookOpen className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                  <p className="text-muted-foreground mb-4">No covers generated yet</p>
                  <Button onClick={() => generateCoversMutation.mutate()} data-testid="button-generate-covers">
                    <Sparkles className="w-4 h-4 mr-2" />
                    Generate Covers
                  </Button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {covers.map((cover) => (
                      <button
                        key={cover.id}
                        onClick={() => setSelectedCover(cover.optionNumber)}
                        className={`relative aspect-[2/3] rounded-lg overflow-hidden border-2 transition-all ${
                          selectedCover === cover.optionNumber
                            ? 'border-primary ring-2 ring-primary/20'
                            : 'border-muted hover:border-muted-foreground/50'
                        }`}
                        data-testid={`button-cover-${cover.optionNumber}`}
                      >
                        {cover.imageData ? (
                          <img 
                            src={cover.imageData} 
                            alt={`Cover option ${cover.optionNumber}`}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                            <BookOpen className="w-12 h-12 text-primary/40" />
                          </div>
                        )}
                        {selectedCover === cover.optionNumber && (
                          <div className="absolute top-2 right-2 w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                            <Check className="w-4 h-4 text-primary-foreground" />
                          </div>
                        )}
                        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-3">
                          <span className="text-white text-sm font-medium">Option {cover.optionNumber}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                  <div className="flex justify-center mt-4">
                    <Button 
                      variant="outline" 
                      onClick={() => setShowUpgradeModal(true)}
                      disabled={generateCoversMutation.isPending}
                      data-testid="button-regenerate-covers"
                    >
                      <Lock className="w-4 h-4 mr-2" />
                      Generate New Options
                      <Crown className="w-3 h-3 ml-1.5 text-amber-500" />
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <div className="flex justify-between gap-3">
            <Button variant="outline" onClick={() => setStep(3)} data-testid="button-back">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <Button 
              onClick={handleStep4Next} 
              disabled={!selectedCover || selectCoverMutation.isPending || startGenerationMutation.isPending}
              data-testid="button-continue-to-editor"
            >
              {(selectCoverMutation.isPending || startGenerationMutation.isPending) ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : null}
              Continue to Editor
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>
      )}

      {/* Upgrade Modal */}
      <Dialog open={showUpgradeModal} onOpenChange={setShowUpgradeModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Crown className="w-5 h-5 text-amber-500" />
              Upgrade Your Plan
            </DialogTitle>
            <DialogDescription>
              Unlock unlimited cover regeneration and more premium features
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="border rounded-lg p-4 hover:border-primary transition-colors cursor-pointer">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold">Plus</h3>
                <span className="text-lg font-bold">$29<span className="text-sm font-normal text-muted-foreground">/month</span></span>
              </div>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-primary" />
                  Unlimited cover regeneration
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-primary" />
                  5 books per month
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-primary" />
                  Priority support
                </li>
              </ul>
              <Button className="w-full mt-3" data-testid="button-upgrade-plus">
                Upgrade to Plus
              </Button>
            </div>
            <div className="border-2 border-primary rounded-lg p-4 relative">
              <div className="absolute -top-2.5 left-4 bg-primary text-primary-foreground text-xs px-2 py-0.5 rounded">
                Best Value
              </div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold">Unlimited</h3>
                <span className="text-lg font-bold">$199<span className="text-sm font-normal text-muted-foreground">/month</span></span>
              </div>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-primary" />
                  Everything in Plus
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-primary" />
                  Unlimited books
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-primary" />
                  Advanced AI features
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-primary" />
                  White-label exports
                </li>
              </ul>
              <Button className="w-full mt-3" data-testid="button-upgrade-unlimited">
                Upgrade to Unlimited
              </Button>
            </div>
          </div>
          <DialogFooter>
            <p className="text-xs text-muted-foreground text-center w-full">
              You're currently on the Free plan
            </p>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
