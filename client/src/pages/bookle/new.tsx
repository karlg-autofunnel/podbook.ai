import { useState } from "react";
import { useLocation, Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { 
  ArrowLeft, 
  ArrowRight, 
  Loader2, 
  Rocket, 
  Plus,
  GripVertical,
  MoreVertical,
  ChevronDown,
  ChevronUp,
  Trash2,
  Pencil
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
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { writingTones } from "@shared/schema";

const step1Schema = z.object({
  title: z.string().min(1, "Title is required").max(150, "Title must be 150 characters or less"),
  description: z.string().min(1, "Description is required").max(2000, "Description must be 2000 characters or less"),
});

const step2Schema = z.object({
  audience: z.string().min(1, "Please describe your audience"),
  tone: z.string().min(1, "Please select a tone"),
  customTone: z.string().optional(),
  structurePreferences: z.string().optional(),
});

type Step1Form = z.infer<typeof step1Schema>;
type Step2Form = z.infer<typeof step2Schema>;

interface Chapter {
  id: string;
  chapterNumber: number;
  title: string;
  notes: string;
  isExpanded: boolean;
}

export default function NewBookPage() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<Partial<Step1Form & Step2Form>>({});
  const [chapters, setChapters] = useState<Chapter[]>([
    { id: "1", chapterNumber: 1, title: "Introduction", notes: "", isExpanded: false },
    { id: "2", chapterNumber: 2, title: "Chapter 1: Getting Started", notes: "", isExpanded: false },
    { id: "3", chapterNumber: 3, title: "Chapter 2: Core Concepts", notes: "", isExpanded: false },
    { id: "4", chapterNumber: 4, title: "Chapter 3: Advanced Topics", notes: "", isExpanded: false },
    { id: "5", chapterNumber: 5, title: "Conclusion", notes: "", isExpanded: false },
  ]);
  const { toast } = useToast();

  const { data: user } = useQuery<{ creditsRemaining: number }>({
    queryKey: ["/api/user/profile"],
  });

  const step1Form = useForm<Step1Form>({
    resolver: zodResolver(step1Schema),
    defaultValues: {
      title: formData.title || "",
      description: formData.description || "",
    },
  });

  const step2Form = useForm<Step2Form>({
    resolver: zodResolver(step2Schema),
    defaultValues: {
      audience: formData.audience || "",
      tone: formData.tone || "Professional",
      customTone: formData.customTone || "",
      structurePreferences: formData.structurePreferences || "",
    },
  });

  const selectedTone = step2Form.watch("tone");

  const generateMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/books", {
        ...formData,
        tone: selectedTone === "Custom" ? step2Form.getValues("customTone") : selectedTone,
        chapters: chapters.map((ch, idx) => ({
          chapterNumber: idx + 1,
          title: ch.title,
          userNotes: ch.notes,
          displayOrder: idx + 1,
        })),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/books"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Book created!", description: "Your book is being generated." });
      setLocation("/bookle");
    },
    onError: (error: Error) => {
      toast({
        title: "Generation failed",
        description: error.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleStep1Submit = (data: Step1Form) => {
    setFormData((prev) => ({ ...prev, ...data }));
    setStep(2);
  };

  const handleStep2Submit = (data: Step2Form) => {
    setFormData((prev) => ({ ...prev, ...data }));
    setStep(3);
  };

  const handleGenerate = () => {
    generateMutation.mutate();
  };

  const addChapter = () => {
    const newChapter: Chapter = {
      id: Date.now().toString(),
      chapterNumber: chapters.length + 1,
      title: `Chapter ${chapters.length + 1}`,
      notes: "",
      isExpanded: true,
    };
    setChapters([...chapters, newChapter]);
  };

  const updateChapter = (id: string, updates: Partial<Chapter>) => {
    setChapters(chapters.map((ch) => (ch.id === id ? { ...ch, ...updates } : ch)));
  };

  const deleteChapter = (id: string) => {
    setChapters(chapters.filter((ch) => ch.id !== id).map((ch, idx) => ({ ...ch, chapterNumber: idx + 1 })));
  };

  const moveChapter = (id: string, direction: "up" | "down") => {
    const index = chapters.findIndex((ch) => ch.id === id);
    if ((direction === "up" && index === 0) || (direction === "down" && index === chapters.length - 1)) return;
    const newChapters = [...chapters];
    const swapIndex = direction === "up" ? index - 1 : index + 1;
    [newChapters[index], newChapters[swapIndex]] = [newChapters[swapIndex], newChapters[index]];
    setChapters(newChapters.map((ch, idx) => ({ ...ch, chapterNumber: idx + 1 })));
  };

  const toggleChapter = (id: string) => {
    updateChapter(id, { isExpanded: !chapters.find((ch) => ch.id === id)?.isExpanded });
  };

  return (
    <div className="max-w-3xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Create New Book</h1>
        <p className="text-muted-foreground mt-1">
          Step {step} of 3: {step === 1 ? "Tell Us About Your Book" : step === 2 ? "Audience & Structure" : "Review & Generate"}
        </p>
        <Progress value={(step / 3) * 100} className="mt-4" />
      </div>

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

                <div className="flex justify-end gap-3">
                  <Link href="/bookle">
                    <Button type="button" variant="outline" data-testid="button-cancel">
                      Cancel
                    </Button>
                  </Link>
                  <Button type="submit" data-testid="button-next">
                    Next
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle>Audience & Structure</CardTitle>
            <CardDescription>Define who your book is for and how it should be written</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...step2Form}>
              <form onSubmit={step2Form.handleSubmit(handleStep2Submit)} className="space-y-6">
                <FormField
                  control={step2Form.control}
                  name="audience"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Who is your audience?</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Describe your target readers..."
                          className="min-h-[100px] resize-none"
                          data-testid="input-audience"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={step2Form.control}
                  name="tone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Writing Tone</FormLabel>
                      <FormControl>
                        <RadioGroup
                          value={field.value}
                          onValueChange={field.onChange}
                          className="grid grid-cols-2 md:grid-cols-3 gap-3"
                        >
                          {writingTones.map((tone) => (
                            <div key={tone} className="flex items-center">
                              <RadioGroupItem value={tone} id={tone} className="peer sr-only" />
                              <Label
                                htmlFor={tone}
                                className="flex items-center justify-center w-full px-3 py-2 border rounded-md cursor-pointer peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 hover-elevate transition-all-smooth"
                                data-testid={`radio-tone-${tone.toLowerCase()}`}
                              >
                                {tone}
                              </Label>
                            </div>
                          ))}
                        </RadioGroup>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {selectedTone === "Custom" && (
                  <FormField
                    control={step2Form.control}
                    name="customTone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Describe your custom tone</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="e.g., Friendly but authoritative with a touch of humor"
                            data-testid="input-custom-tone"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                <FormField
                  control={step2Form.control}
                  name="structurePreferences"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Structure Preferences (Optional)</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Describe how you'd like your book structured... (e.g., number of chapters, specific topics to cover)"
                          className="min-h-[100px] resize-none"
                          data-testid="input-structure"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-between gap-3">
                  <Button type="button" variant="outline" onClick={() => setStep(1)} data-testid="button-back">
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back
                  </Button>
                  <div className="flex gap-3">
                    <Link href="/bookle">
                      <Button type="button" variant="outline" data-testid="button-cancel">
                        Cancel
                      </Button>
                    </Link>
                    <Button type="submit" data-testid="button-next">
                      Next
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      )}

      {step === 3 && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Chapter Overview</CardTitle>
                  <CardDescription>Review and customize your chapters</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={addChapter} data-testid="button-add-chapter">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Chapter
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {chapters.map((chapter, index) => (
                <Collapsible key={chapter.id} open={chapter.isExpanded} onOpenChange={() => toggleChapter(chapter.id)}>
                  <div className="border rounded-lg overflow-hidden">
                    <div className="flex items-center gap-2 p-3 bg-muted/30">
                      <GripVertical className="w-4 h-4 text-muted-foreground cursor-grab" />
                      <CollapsibleTrigger className="flex-1 flex items-center gap-2 text-left">
                        <span className="font-medium text-sm">
                          {chapter.chapterNumber}. {chapter.title}
                        </span>
                        {chapter.isExpanded ? (
                          <ChevronUp className="w-4 h-4 text-muted-foreground" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-muted-foreground" />
                        )}
                      </CollapsibleTrigger>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8" data-testid={`button-chapter-menu-${index}`}>
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => updateChapter(chapter.id, { isExpanded: true })}>
                            <Pencil className="w-4 h-4 mr-2" />
                            Edit chapter title
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => moveChapter(chapter.id, "up")} 
                            disabled={index === 0}
                          >
                            <ChevronUp className="w-4 h-4 mr-2" />
                            Move up
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => moveChapter(chapter.id, "down")} 
                            disabled={index === chapters.length - 1}
                          >
                            <ChevronDown className="w-4 h-4 mr-2" />
                            Move down
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => deleteChapter(chapter.id)}
                            className="text-destructive"
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Delete chapter
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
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
                          <Label className="text-sm">Notes & Guidance</Label>
                          <Textarea
                            value={chapter.notes}
                            onChange={(e) => updateChapter(chapter.id, { notes: e.target.value })}
                            placeholder="Add specific content requests or guidance for this chapter..."
                            className="mt-1 min-h-[80px] resize-none"
                            data-testid={`input-chapter-notes-${index}`}
                          />
                        </div>
                      </div>
                    </CollapsibleContent>
                  </div>
                </Collapsible>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">
                This will use <span className="font-semibold text-foreground">10 credits</span>. 
                You have <span className="font-semibold text-primary">{user?.creditsRemaining || 0} credits</span> remaining.
              </p>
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
                onClick={handleGenerate} 
                disabled={generateMutation.isPending}
                data-testid="button-generate"
              >
                {generateMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Rocket className="w-4 h-4 mr-2" />
                    Generate Book
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
