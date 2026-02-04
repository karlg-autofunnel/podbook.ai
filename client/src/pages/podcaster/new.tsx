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
  Pencil,
  Music,
  User,
  Star,
  Play,
  Check
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { coverStyles, episodeTones, musicStyles, presetVoices } from "@shared/schema";

const step1Schema = z.object({
  podcastName: z.string().min(1, "Podcast name is required"),
  hostName: z.string().min(1, "Host name is required"),
  coverStyle: z.string().min(1, "Please select a cover style"),
});

const step2Schema = z.object({
  episodeName: z.string().min(1, "Episode name is required"),
  episodeTone: z.string().min(1, "Please select a tone"),
  customTone: z.string().optional(),
  episodeDescription: z.string().min(1, "Please describe your episode"),
});

type Step1Form = z.infer<typeof step1Schema>;
type Step2Form = z.infer<typeof step2Schema>;

interface Section {
  id: string;
  sectionNumber: number;
  title: string;
  notes: string;
  isExpanded: boolean;
}

export default function NewPodcastPage() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<Partial<Step1Form & Step2Form>>({});
  const [selectedMusicStyle, setSelectedMusicStyle] = useState<string>("");
  const [selectedTrack, setSelectedTrack] = useState<string>("");
  const [selectedVoice, setSelectedVoice] = useState<string>("");
  const [sections, setSections] = useState<Section[]>([
    { id: "1", sectionNumber: 1, title: "Introduction", notes: "", isExpanded: false },
    { id: "2", sectionNumber: 2, title: "Main Topic", notes: "", isExpanded: false },
    { id: "3", sectionNumber: 3, title: "Key Insights", notes: "", isExpanded: false },
    { id: "4", sectionNumber: 4, title: "Conclusion", notes: "", isExpanded: false },
  ]);
  const { toast } = useToast();

  const { data: user } = useQuery<{ creditsRemaining: number }>({
    queryKey: ["/api/user/profile"],
  });

  const step1Form = useForm<Step1Form>({
    resolver: zodResolver(step1Schema),
    defaultValues: {
      podcastName: formData.podcastName || "",
      hostName: formData.hostName || "",
      coverStyle: formData.coverStyle || "",
    },
  });

  const step2Form = useForm<Step2Form>({
    resolver: zodResolver(step2Schema),
    defaultValues: {
      episodeName: formData.episodeName || "",
      episodeTone: formData.episodeTone || "Professional",
      customTone: formData.customTone || "",
      episodeDescription: formData.episodeDescription || "",
    },
  });

  const selectedEpisodeTone = step2Form.watch("episodeTone");

  const generateMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/podcasts", {
        name: formData.podcastName,
        hostName: formData.hostName,
        coverStyle: formData.coverStyle,
        episode: {
          name: formData.episodeName,
          tone: selectedEpisodeTone === "Custom" ? step2Form.getValues("customTone") : selectedEpisodeTone,
          description: formData.episodeDescription,
          musicStyle: selectedMusicStyle,
          musicTrackId: selectedTrack,
          voiceId: selectedVoice,
          sections: sections.map((s, idx) => ({
            sectionNumber: idx + 1,
            title: s.title,
            userNotes: s.notes,
            displayOrder: idx + 1,
          })),
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/podcasts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Podcast created!", description: "Your episode is being generated." });
      setLocation("/podcaster");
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

  const addSection = () => {
    const newSection: Section = {
      id: Date.now().toString(),
      sectionNumber: sections.length + 1,
      title: `Section ${sections.length + 1}`,
      notes: "",
      isExpanded: true,
    };
    setSections([...sections, newSection]);
  };

  const updateSection = (id: string, updates: Partial<Section>) => {
    setSections(sections.map((s) => (s.id === id ? { ...s, ...updates } : s)));
  };

  const deleteSection = (id: string) => {
    setSections(sections.filter((s) => s.id !== id).map((s, idx) => ({ ...s, sectionNumber: idx + 1 })));
  };

  const moveSection = (id: string, direction: "up" | "down") => {
    const index = sections.findIndex((s) => s.id === id);
    if ((direction === "up" && index === 0) || (direction === "down" && index === sections.length - 1)) return;
    const newSections = [...sections];
    const swapIndex = direction === "up" ? index - 1 : index + 1;
    [newSections[index], newSections[swapIndex]] = [newSections[swapIndex], newSections[index]];
    setSections(newSections.map((s, idx) => ({ ...s, sectionNumber: idx + 1 })));
  };

  const toggleSection = (id: string) => {
    updateSection(id, { isExpanded: !sections.find((s) => s.id === id)?.isExpanded });
  };

  const getStepTitle = () => {
    switch (step) {
      case 1: return "Basic Details";
      case 2: return "Episode Details";
      case 3: return "Choose Your Music";
      case 4: return "Choose Your Voice";
      case 5: return "Episode Structure";
      default: return "";
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Create New Podcast</h1>
        <p className="text-muted-foreground mt-1">
          Step {step} of 5: {getStepTitle()}
        </p>
        <Progress value={(step / 5) * 100} className="mt-4" />
      </div>

      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Basic Details</CardTitle>
            <CardDescription>Tell us about your podcast</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...step1Form}>
              <form onSubmit={step1Form.handleSubmit(handleStep1Submit)} className="space-y-6">
                <FormField
                  control={step1Form.control}
                  name="podcastName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Podcast Name</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Enter your podcast name" 
                          data-testid="input-podcast-name"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={step1Form.control}
                  name="hostName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Host Name</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Enter the host's name" 
                          data-testid="input-host-name"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={step1Form.control}
                  name="coverStyle"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cover Design Style</FormLabel>
                      <FormControl>
                        <RadioGroup
                          value={field.value}
                          onValueChange={field.onChange}
                          className="grid grid-cols-3 md:grid-cols-4 gap-3"
                        >
                          {coverStyles.map((style) => (
                            <div key={style} className="flex items-center">
                              <RadioGroupItem value={style} id={style} className="peer sr-only" />
                              <Label
                                htmlFor={style}
                                className="flex items-center justify-center w-full px-3 py-3 border rounded-md cursor-pointer text-center text-sm peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 hover-elevate transition-all-smooth"
                                data-testid={`radio-style-${style.toLowerCase().replace(/\s+/g, '-')}`}
                              >
                                {style}
                              </Label>
                            </div>
                          ))}
                        </RadioGroup>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end gap-3">
                  <Link href="/podcaster">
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
            <CardTitle>Episode Details</CardTitle>
            <CardDescription>Tell us about your first episode</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...step2Form}>
              <form onSubmit={step2Form.handleSubmit(handleStep2Submit)} className="space-y-6">
                <FormField
                  control={step2Form.control}
                  name="episodeName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Episode Name</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Enter episode name" 
                          data-testid="input-episode-name"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={step2Form.control}
                  name="episodeTone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Episode Tone</FormLabel>
                      <FormControl>
                        <RadioGroup
                          value={field.value}
                          onValueChange={field.onChange}
                          className="grid grid-cols-2 md:grid-cols-3 gap-3"
                        >
                          {episodeTones.map((tone) => (
                            <div key={tone} className="flex items-center">
                              <RadioGroupItem value={tone} id={`ep-${tone}`} className="peer sr-only" />
                              <Label
                                htmlFor={`ep-${tone}`}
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

                {selectedEpisodeTone === "Custom" && (
                  <FormField
                    control={step2Form.control}
                    name="customTone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Describe your custom tone</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="e.g., Energetic and conversational with storytelling elements"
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
                  name="episodeDescription"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Episode Description</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="What is this episode about?"
                          className="min-h-[120px] resize-none"
                          data-testid="input-episode-description"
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
                    <Link href="/podcaster">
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
              <CardTitle>Choose Your Music</CardTitle>
              <CardDescription>Select a music style for your podcast</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 border-2 border-dashed rounded-lg bg-muted/30 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
                    <Star className="w-5 h-5 text-amber-500" />
                  </div>
                  <div>
                    <p className="font-medium">Custom (upload your own)</p>
                    <p className="text-sm text-muted-foreground">Requires Plus/Pro</p>
                  </div>
                </div>
                <Badge variant="secondary">Coming Soon</Badge>
              </div>

              <div className="grid grid-cols-3 md:grid-cols-5 gap-3">
                {musicStyles.map((style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => setSelectedMusicStyle(style)}
                    className={`p-4 border rounded-lg text-center hover-elevate transition-all-smooth ${
                      selectedMusicStyle === style
                        ? "border-primary bg-primary/5"
                        : ""
                    }`}
                    data-testid={`button-music-${style.toLowerCase()}`}
                  >
                    <Music className="w-6 h-6 mx-auto mb-2 text-secondary" />
                    <span className="text-sm font-medium">{style}</span>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-between gap-3">
            <Button variant="outline" onClick={() => setStep(2)} data-testid="button-back">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <div className="flex gap-3">
              <Link href="/podcaster">
                <Button variant="outline" data-testid="button-cancel">
                  Cancel
                </Button>
              </Link>
              <Button 
                onClick={() => setStep(4)} 
                disabled={!selectedMusicStyle}
                data-testid="button-next"
              >
                Next
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Choose Your Voice</CardTitle>
              <CardDescription>Select a voice for your podcast</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 border-2 border-violet-500/20 rounded-lg bg-gradient-to-r from-violet-500/5 to-purple-600/5">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                    <Star className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold">ADD YOUR OWN VOICE</p>
                      <Badge className="bg-primary/10 text-primary">$19/mo</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">Clone your voice for a personalized podcast</p>
                  </div>
                  <Button variant="outline" size="sm" disabled>
                    <Plus className="w-4 h-4 mr-1" />
                    Add Your Voice
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-2">Requires Plus or Pro subscription</p>
              </div>

              <div className="relative py-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-card px-3 text-sm text-muted-foreground">OR CHOOSE A PRESET VOICE</span>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {presetVoices.map((voice) => (
                  <button
                    key={voice}
                    type="button"
                    onClick={() => setSelectedVoice(voice)}
                    className={`p-4 border rounded-lg text-center hover-elevate transition-all-smooth ${
                      selectedVoice === voice
                        ? "border-primary bg-primary/5"
                        : ""
                    }`}
                    data-testid={`button-voice-${voice.toLowerCase()}`}
                  >
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-violet-500/20 to-purple-600/20 flex items-center justify-center mx-auto mb-2">
                      <User className="w-6 h-6 text-foreground/60" />
                    </div>
                    <span className="font-medium">{voice}</span>
                    <div className="flex items-center justify-center gap-2 mt-2">
                      <Button variant="ghost" size="sm" className="h-7 text-xs">
                        <Play className="w-3 h-3 mr-1" />
                        Preview
                      </Button>
                    </div>
                    {selectedVoice === voice && (
                      <div className="absolute top-2 right-2">
                        <Check className="w-4 h-4 text-primary" />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-between gap-3">
            <Button variant="outline" onClick={() => setStep(3)} data-testid="button-back">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <div className="flex gap-3">
              <Link href="/podcaster">
                <Button variant="outline" data-testid="button-cancel">
                  Cancel
                </Button>
              </Link>
              <Button 
                onClick={() => setStep(5)} 
                disabled={!selectedVoice}
                data-testid="button-next"
              >
                Next
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {step === 5 && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Episode Sections</CardTitle>
                  <CardDescription>Review and customize your episode structure</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={addSection} data-testid="button-add-section">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Section
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {sections.map((section, index) => (
                <Collapsible key={section.id} open={section.isExpanded} onOpenChange={() => toggleSection(section.id)}>
                  <div className="border rounded-lg overflow-hidden">
                    <div className="flex items-center gap-2 p-3 bg-muted/30">
                      <GripVertical className="w-4 h-4 text-muted-foreground cursor-grab" />
                      <CollapsibleTrigger className="flex-1 flex items-center gap-2 text-left">
                        <span className="font-medium text-sm">
                          {section.sectionNumber}. {section.title}
                        </span>
                        {section.isExpanded ? (
                          <ChevronUp className="w-4 h-4 text-muted-foreground" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-muted-foreground" />
                        )}
                      </CollapsibleTrigger>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8" data-testid={`button-section-menu-${index}`}>
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => updateSection(section.id, { isExpanded: true })}>
                            <Pencil className="w-4 h-4 mr-2" />
                            Edit section title
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => moveSection(section.id, "up")} 
                            disabled={index === 0}
                          >
                            <ChevronUp className="w-4 h-4 mr-2" />
                            Move up
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => moveSection(section.id, "down")} 
                            disabled={index === sections.length - 1}
                          >
                            <ChevronDown className="w-4 h-4 mr-2" />
                            Move down
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => deleteSection(section.id)}
                            className="text-destructive"
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Delete section
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <CollapsibleContent>
                      <div className="p-4 space-y-3 border-t">
                        <div>
                          <Label className="text-sm">Section Title</Label>
                          <Input
                            value={section.title}
                            onChange={(e) => updateSection(section.id, { title: e.target.value })}
                            className="mt-1"
                            data-testid={`input-section-title-${index}`}
                          />
                        </div>
                        <div>
                          <Label className="text-sm">Notes & Guidance</Label>
                          <Textarea
                            value={section.notes}
                            onChange={(e) => updateSection(section.id, { notes: e.target.value })}
                            placeholder="Add specific content requests or guidance for this section..."
                            className="mt-1 min-h-[80px] resize-none"
                            data-testid={`input-section-notes-${index}`}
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
                This will use <span className="font-semibold text-foreground">15 credits</span>. 
                You have <span className="font-semibold text-primary">{user?.creditsRemaining || 0} credits</span> remaining.
              </p>
            </CardContent>
          </Card>

          <div className="flex justify-between gap-3">
            <Button variant="outline" onClick={() => setStep(4)} data-testid="button-back">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <div className="flex gap-3">
              <Link href="/podcaster">
                <Button variant="outline" data-testid="button-cancel">
                  Cancel
                </Button>
              </Link>
              <Button 
                onClick={handleGenerate} 
                disabled={generateMutation.isPending}
                className="bg-secondary text-secondary-foreground hover:bg-secondary/90"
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
                    Generate Episode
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
