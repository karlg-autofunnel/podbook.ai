import { useState, useEffect, useCallback } from "react";
import { useLocation, Link, useParams } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Save,
  Download,
  Image,
  ArrowLeft,
  Loader2,
  Check,
  BookOpen,
  RefreshCw,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Book, BookChapter, BookCover } from "@shared/schema";

const styleTemplates = [
  { value: "classic", label: "Classic", font: "Georgia, serif", headingFont: "Georgia, serif" },
  { value: "modern", label: "Modern", font: "Inter, sans-serif", headingFont: "Inter, sans-serif" },
  { value: "elegant", label: "Elegant", font: "Palatino, serif", headingFont: "Palatino, serif" },
  { value: "minimal", label: "Minimal", font: "system-ui, sans-serif", headingFont: "system-ui, sans-serif" },
];

const textSizes = [
  { value: "small", label: "Small", multiplier: 0.85 },
  { value: "medium", label: "Medium", multiplier: 1 },
  { value: "large", label: "Large", multiplier: 1.2 },
];

interface BookWithChapters extends Book {
  chapters: BookChapter[];
}

export default function BookEditorPage() {
  const params = useParams<{ id: string }>();
  const bookId = params.id;
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const [styleTemplate, setStyleTemplate] = useState("modern");
  const [textSize, setTextSize] = useState("medium");
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "unsaved">("saved");
  const [editingChapterId, setEditingChapterId] = useState<string | null>(null);
  const [editedContent, setEditedContent] = useState<Record<string, string>>({});
  const [showCoverModal, setShowCoverModal] = useState(false);
  const [selectedCoverOption, setSelectedCoverOption] = useState<number | null>(null);

  const { data: book, isLoading: bookLoading, refetch: refetchBook } = useQuery<BookWithChapters>({
    queryKey: ["/api/books", bookId],
    refetchInterval: (query) => {
      const bookData = query.state.data;
      if (bookData?.status === "generating") return 3000;
      return false;
    },
  });

  const { data: covers } = useQuery<BookCover[]>({
    queryKey: ["/api/books", bookId, "covers"],
  });

  useEffect(() => {
    if (book) {
      setStyleTemplate(book.styleTemplate || "modern");
      setTextSize(book.textSize || "medium");
      setSelectedCoverOption(book.selectedCoverOption || null);
    }
  }, [book]);

  const updateSettingsMutation = useMutation({
    mutationFn: async (settings: { styleTemplate?: string; textSize?: string }) => {
      return apiRequest("PUT", `/api/books/${bookId}/settings`, settings);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/books", bookId] });
    },
  });

  const updateChapterMutation = useMutation({
    mutationFn: async ({ chapterId, content }: { chapterId: string; content: string }) => {
      return apiRequest("PUT", `/api/chapters/${chapterId}/content`, { generatedContent: content });
    },
    onSuccess: () => {
      setSaveStatus("saved");
      queryClient.invalidateQueries({ queryKey: ["/api/books", bookId] });
    },
  });

  const selectCoverMutation = useMutation({
    mutationFn: async (optionNumber: number) => {
      return apiRequest("POST", `/api/books/${bookId}/select-cover`, { optionNumber });
    },
    onSuccess: () => {
      setShowCoverModal(false);
      queryClient.invalidateQueries({ queryKey: ["/api/books", bookId] });
      toast({ title: "Cover updated!" });
    },
  });

  const regenerateChapterMutation = useMutation({
    mutationFn: async (chapterId: string) => {
      return apiRequest("POST", `/api/chapters/${chapterId}/generate`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/books", bookId] });
      toast({ title: "Chapter regenerated!" });
    },
  });

  const handleStyleChange = (value: string) => {
    setStyleTemplate(value);
    updateSettingsMutation.mutate({ styleTemplate: value });
  };

  const handleSizeChange = (value: string) => {
    setTextSize(value);
    updateSettingsMutation.mutate({ textSize: value });
  };

  const handleContentEdit = (chapterId: string, content: string) => {
    setEditedContent(prev => ({ ...prev, [chapterId]: content }));
    setSaveStatus("unsaved");
  };

  const handleSave = async () => {
    setSaveStatus("saving");
    try {
      const entries = Object.entries(editedContent);
      for (const [chapterId, content] of entries) {
        await updateChapterMutation.mutateAsync({ chapterId, content });
      }
      setEditedContent({});
      setSaveStatus("saved");
      toast({ title: "Changes saved!" });
    } catch (error) {
      setSaveStatus("unsaved");
      toast({ title: "Failed to save changes", variant: "destructive" });
    }
  };

  const scrollToChapter = (chapterId: string) => {
    const element = document.getElementById(`chapter-${chapterId}`);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const getStyleConfig = () => {
    const template = styleTemplates.find(t => t.value === styleTemplate) || styleTemplates[1];
    const size = textSizes.find(s => s.value === textSize) || textSizes[1];
    return { template, size };
  };

  const { template, size } = getStyleConfig();

  const handleExport = async (format: string) => {
    if (!book) return;
    
    toast({ title: `Preparing ${format.toUpperCase()} export...` });
    
    try {
      const response = await fetch(`/api/books/${bookId}/export`, {
        credentials: 'include',
      });
      const exportData = await response.json();
      
      if (format === 'txt') {
        // Plain text export
        let content = `${exportData.title}\n`;
        content += `by ${exportData.author}\n\n`;
        content += `${'='.repeat(50)}\n\n`;
        
        for (const chapter of exportData.chapters) {
          content += `Chapter ${chapter.number}: ${chapter.title}\n\n`;
          content += `${chapter.content}\n\n`;
          content += `${'-'.repeat(30)}\n\n`;
        }
        
        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${exportData.title.replace(/[^a-z0-9]/gi, '_')}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        toast({ title: `Book exported as TXT successfully!` });
      } else if (format === 'html') {
        // HTML export with styling
        let html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${exportData.title}</title>
  <style>
    body { font-family: Georgia, serif; max-width: 800px; margin: 0 auto; padding: 40px; line-height: 1.8; }
    h1 { text-align: center; margin-bottom: 10px; }
    .author { text-align: center; color: #666; margin-bottom: 40px; }
    h2 { margin-top: 40px; border-bottom: 1px solid #ddd; padding-bottom: 10px; }
    p { text-indent: 1.5em; margin: 0 0 1em 0; }
  </style>
</head>
<body>
  <h1>${exportData.title}</h1>
  <p class="author">by ${exportData.author}</p>
`;
        
        for (const chapter of exportData.chapters) {
          html += `  <h2>Chapter ${chapter.number}: ${chapter.title}</h2>\n`;
          const paragraphs = chapter.content.split('\n\n').filter((p: string) => p.trim());
          for (const para of paragraphs) {
            html += `  <p>${para.replace(/\n/g, '<br>')}</p>\n`;
          }
        }
        
        html += `</body>\n</html>`;
        
        const blob = new Blob([html], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${exportData.title.replace(/[^a-z0-9]/gi, '_')}.html`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        toast({ title: `Book exported as HTML successfully!` });
      } else {
        // For PDF/EPUB/DOCX, show instruction
        toast({ 
          title: `${format.toUpperCase()} Export`,
          description: "Use the HTML export and convert it using a document converter for best results.",
        });
      }
    } catch (error) {
      toast({ 
        title: "Export failed", 
        description: "Please try again",
        variant: "destructive" 
      });
    }
  };

  if (bookLoading) {
    return (
      <div className="flex h-screen">
        <div className="w-64 border-r p-4 space-y-4">
          <Skeleton className="aspect-[2/3] w-full" />
          <Skeleton className="h-6 w-3/4" />
          {[1, 2, 3, 4, 5].map(i => (
            <Skeleton key={i} className="h-8 w-full" />
          ))}
        </div>
        <div className="flex-1 p-8">
          <Skeleton className="h-10 w-full mb-4" />
          <Skeleton className="h-96 w-full" />
        </div>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <BookOpen className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
          <h2 className="text-xl font-semibold mb-2">Book not found</h2>
          <Link href="/bookle">
            <Button>Back to Library</Button>
          </Link>
        </div>
      </div>
    );
  }

  const completedChapters = book.chapters.filter(ch => ch.status === "complete");
  const generatingChapter = book.chapters.find(ch => ch.status === "generating");
  const pendingChapters = book.chapters.filter(ch => ch.status === "pending");

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Left Sidebar - Chapter Navigation */}
      <div className="w-64 border-r flex flex-col bg-muted/30">
        <div className="p-4">
          <Link href="/bookle">
            <Button variant="ghost" size="sm" className="mb-4" data-testid="button-back-to-library">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Library
            </Button>
          </Link>
          
          {/* Cover thumbnail */}
          <div 
            className="aspect-[2/3] rounded-lg overflow-hidden bg-gradient-to-br from-primary/20 to-primary/5 mb-4 cursor-pointer hover:ring-2 hover:ring-primary/50 transition-all"
            onClick={() => setShowCoverModal(true)}
          >
            {book.coverImageUrl ? (
              <img src={book.coverImageUrl} alt={book.title} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <BookOpen className="w-8 h-8 text-primary/40" />
              </div>
            )}
          </div>
          
          <h2 className="font-semibold text-sm truncate" title={book.title}>{book.title}</h2>
          <p className="text-xs text-muted-foreground">{book.authorName || "Anonymous"}</p>
        </div>
        
        <Separator />
        
        <ScrollArea className="flex-1 p-4">
          <div className="space-y-1">
            {book.chapters.map((chapter) => (
              <button
                key={chapter.id}
                onClick={() => chapter.status === "complete" && scrollToChapter(chapter.id)}
                disabled={chapter.status !== "complete"}
                className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors flex items-center gap-2 ${
                  chapter.status === "complete"
                    ? "hover:bg-muted cursor-pointer"
                    : chapter.status === "generating"
                    ? "text-primary"
                    : "text-muted-foreground cursor-not-allowed"
                }`}
                data-testid={`button-chapter-nav-${chapter.chapterNumber}`}
              >
                {chapter.status === "generating" && (
                  <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                )}
                {chapter.status === "complete" && (
                  <Check className="w-3 h-3 shrink-0 text-emerald-500" />
                )}
                <span className="truncate">
                  Ch. {chapter.chapterNumber}: {chapter.title}
                </span>
              </button>
            ))}
          </div>
        </ScrollArea>

        {book.status === "generating" && (
          <div className="p-4 border-t bg-primary/5">
            <div className="flex items-center gap-2 text-sm text-primary">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Generating chapters...</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {completedChapters.length} of {book.chapters.length} complete
            </p>
          </div>
        )}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Toolbar */}
        <div className="border-b p-3 flex items-center justify-between gap-4 bg-background">
          <div className="flex items-center gap-3">
            <Select value={styleTemplate} onValueChange={handleStyleChange}>
              <SelectTrigger className="w-32" data-testid="select-style">
                <SelectValue placeholder="Style" />
              </SelectTrigger>
              <SelectContent>
                {styleTemplates.map(t => (
                  <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={textSize} onValueChange={handleSizeChange}>
              <SelectTrigger className="w-28" data-testid="select-size">
                <SelectValue placeholder="Size" />
              </SelectTrigger>
              <SelectContent>
                {textSizes.map(s => (
                  <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">
              {saveStatus === "saved" && "Saved"}
              {saveStatus === "saving" && "Saving..."}
              {saveStatus === "unsaved" && "Unsaved changes"}
            </span>

            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleSave}
              disabled={saveStatus !== "unsaved" || updateChapterMutation.isPending}
              data-testid="button-save"
            >
              {updateChapterMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              Save
            </Button>

            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setShowCoverModal(true)}
              data-testid="button-change-cover"
            >
              <Image className="w-4 h-4 mr-2" />
              Change Cover
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" data-testid="button-export">
                  <Download className="w-4 h-4 mr-2" />
                  Export
                  <ChevronDown className="w-4 h-4 ml-2" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => handleExport("txt")}>
                  Export as Text (.txt)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleExport("html")}>
                  Export as HTML
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Book Content */}
        <ScrollArea className="flex-1">
          <div 
            className="max-w-3xl mx-auto p-8"
            style={{ fontFamily: template.font }}
          >
            {/* Cover Image */}
            {book.coverImageUrl && (
              <div className="mb-12">
                <img 
                  src={book.coverImageUrl} 
                  alt={book.title}
                  className="w-full max-w-md mx-auto rounded-lg shadow-lg"
                />
              </div>
            )}

            {/* Title Page */}
            <div className="text-center mb-16 py-12">
              <h1 
                className="font-bold mb-4"
                style={{ 
                  fontFamily: template.headingFont,
                  fontSize: `${2.5 * size.multiplier}rem`,
                }}
              >
                {book.title}
              </h1>
              <p 
                className="text-muted-foreground"
                style={{ fontSize: `${1.25 * size.multiplier}rem` }}
              >
                by {book.authorName || "Anonymous"}
              </p>
            </div>

            <Separator className="my-12" />

            {/* Chapters */}
            {book.chapters.map((chapter) => (
              <div key={chapter.id} id={`chapter-${chapter.id}`} className="mb-16">
                <div className="flex items-center justify-between mb-6">
                  <h2 
                    className="font-bold"
                    style={{ 
                      fontFamily: template.headingFont,
                      fontSize: `${1.75 * size.multiplier}rem`,
                    }}
                  >
                    Chapter {chapter.chapterNumber}: {chapter.title}
                  </h2>
                  {chapter.status === "complete" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => regenerateChapterMutation.mutate(chapter.id)}
                      disabled={regenerateChapterMutation.isPending}
                    >
                      <RefreshCw className={`w-4 h-4 ${regenerateChapterMutation.isPending ? 'animate-spin' : ''}`} />
                    </Button>
                  )}
                </div>

                {chapter.status === "complete" ? (
                  <div 
                    className="prose prose-lg max-w-none"
                    style={{ 
                      fontSize: `${1 * size.multiplier}rem`,
                      lineHeight: 1.8,
                    }}
                  >
                    {editingChapterId === chapter.id ? (
                      <textarea
                        value={editedContent[chapter.id] ?? chapter.generatedContent ?? ""}
                        onChange={(e) => handleContentEdit(chapter.id, e.target.value)}
                        onBlur={() => setEditingChapterId(null)}
                        className="w-full min-h-[400px] p-4 border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                        style={{ fontFamily: template.font }}
                        autoFocus
                      />
                    ) : (
                      <div 
                        onClick={() => setEditingChapterId(chapter.id)}
                        className="cursor-text whitespace-pre-wrap"
                      >
                        {editedContent[chapter.id] ?? chapter.generatedContent ?? "No content yet."}
                      </div>
                    )}
                  </div>
                ) : chapter.status === "generating" ? (
                  <div className="flex items-center gap-3 py-8 text-primary">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Generating Chapter {chapter.chapterNumber}...</span>
                  </div>
                ) : (
                  <div className="py-8 text-muted-foreground">
                    Waiting to generate...
                  </div>
                )}
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Change Cover Modal */}
      <Dialog open={showCoverModal} onOpenChange={setShowCoverModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Change Book Cover</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-3 gap-4 py-4">
            {covers?.map((cover) => (
              <button
                key={cover.id}
                onClick={() => setSelectedCoverOption(cover.optionNumber)}
                className={`relative aspect-[2/3] rounded-lg overflow-hidden border-2 transition-all ${
                  selectedCoverOption === cover.optionNumber
                    ? 'border-primary ring-2 ring-primary/20'
                    : 'border-muted hover:border-muted-foreground/50'
                }`}
              >
                {cover.imageData ? (
                  <img 
                    src={cover.imageData} 
                    alt={`Cover option ${cover.optionNumber}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                    <BookOpen className="w-8 h-8 text-primary/40" />
                  </div>
                )}
                {selectedCoverOption === cover.optionNumber && (
                  <div className="absolute top-2 right-2 w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                    <Check className="w-4 h-4 text-primary-foreground" />
                  </div>
                )}
                {book.selectedCoverOption === cover.optionNumber && (
                  <div className="absolute bottom-2 left-2 bg-black/60 text-white text-xs px-2 py-1 rounded">
                    Current
                  </div>
                )}
              </button>
            ))}
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setShowCoverModal(false)}>
              Cancel
            </Button>
            <Button 
              onClick={() => selectedCoverOption && selectCoverMutation.mutate(selectedCoverOption)}
              disabled={!selectedCoverOption || selectedCoverOption === book.selectedCoverOption || selectCoverMutation.isPending}
            >
              {selectCoverMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : null}
              Use This Cover
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
