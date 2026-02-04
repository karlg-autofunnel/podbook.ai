import { useState } from "react";
import { Search, BookOpen, Mic, CreditCard, Users, Headphones, HelpCircle, MessageCircle, ExternalLink } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const topics = [
  {
    title: "Getting Started",
    icon: BookOpen,
    color: "text-primary",
    bgColor: "bg-primary/10",
    articles: [
      { title: "Welcome to Podbook.ai", content: "Podbook.ai is your all-in-one platform for creating AI-generated books and podcasts. Get started by exploring the Dashboard and creating your first content." },
      { title: "Understanding Credits", content: "Credits are used to generate content. Books cost 10 credits, while podcast episodes cost 15 credits. Check your remaining credits in the sidebar or Settings." },
      { title: "Navigating the Platform", content: "Use the sidebar to access Bookle (for books) and Podcaster (for podcasts). The Dashboard shows your latest content at a glance." },
    ]
  },
  {
    title: "Creating Books",
    icon: BookOpen,
    color: "text-indigo-500",
    bgColor: "bg-indigo-500/10",
    articles: [
      { title: "Book Creation Process", content: "Creating a book involves 3 steps: defining your book details, specifying your audience and tone, and reviewing chapters before generation." },
      { title: "Customizing Chapters", content: "You can add, remove, reorder, and add notes to chapters. Notes help guide the AI to create content that matches your vision." },
      { title: "Book Tones Explained", content: "Choose from Professional, Conversational, Academic, and more. Each tone affects how your book is written - from formal to casual." },
    ]
  },
  {
    title: "Creating Podcasts",
    icon: Mic,
    color: "text-secondary",
    bgColor: "bg-secondary/10",
    articles: [
      { title: "Podcast Creation Process", content: "Creating a podcast involves 5 steps: basic details, episode information, music selection, voice selection, and section structure." },
      { title: "Selecting Music", content: "Choose from various music styles like Energetic, Cinematic, or Relaxed. Each style sets a different mood for your podcast." },
      { title: "Voice Options", content: "Choose from preset voices or add your own custom voice (Plus/Pro plans). Custom voices create a more personalized experience." },
    ]
  },
  {
    title: "Managing Credits",
    icon: CreditCard,
    color: "text-amber-500",
    bgColor: "bg-amber-500/10",
    articles: [
      { title: "Credit Costs", content: "Books cost 10 credits each. Podcast episodes cost 15 credits each. Credits reset monthly based on your billing cycle." },
      { title: "Running Low on Credits", content: "If you're running low, consider upgrading your plan. Plus gives you 150 credits/month, while Pro offers unlimited credits." },
      { title: "Credit Refunds", content: "If generation fails, your credits are automatically refunded. Contact support if you experience issues." },
    ]
  },
  {
    title: "Custom Voices",
    icon: Headphones,
    color: "text-purple-500",
    bgColor: "bg-purple-500/10",
    articles: [
      { title: "Adding Custom Voices", content: "Custom voices are available for Plus and Pro subscribers at $19/month per voice. Upload at least 1 minute of clear audio." },
      { title: "Voice Requirements", content: "Upload MP3, WAV, or M4A files under 50MB. Clear speech without background noise works best for voice cloning." },
      { title: "Voice Processing Time", content: "Voice processing typically takes a few minutes. You'll be notified when your voice is ready to use." },
    ]
  },
  {
    title: "Billing and Plans",
    icon: Users,
    color: "text-rose-500",
    bgColor: "bg-rose-500/10",
    articles: [
      { title: "Available Plans", content: "Free ($0) - 20 credits/month. Plus ($49) - 150 credits/month + premium features. Pro ($300) - Unlimited credits + dedicated support." },
      { title: "Upgrading Your Plan", content: "Upgrade anytime from Settings > Change Plan. New credits are added immediately upon upgrade." },
      { title: "Canceling Subscription", content: "Cancel anytime from Settings > Billing. You'll retain access until the end of your billing period." },
    ]
  },
];

const faqs = [
  {
    question: "How long does it take to generate content?",
    answer: "Most books and podcast episodes are generated within 2-5 minutes. Complex content may take slightly longer."
  },
  {
    question: "Can I edit content after generation?",
    answer: "Yes! All generated content can be edited. You can modify text, reorder sections, and make any changes you need."
  },
  {
    question: "What happens if generation fails?",
    answer: "If generation fails, your credits are automatically refunded. You can try again or contact support for assistance."
  },
  {
    question: "Can I download my content?",
    answer: "Yes, you can download books as PDF and podcast episodes as MP3 files."
  },
  {
    question: "Is there a limit to how many books or podcasts I can create?",
    answer: "The only limit is your available credits. Pro plan users have unlimited credits and can create as much content as they want."
  },
];

export default function HelpCenterPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTopic, setSelectedTopic] = useState<typeof topics[0] | null>(null);

  const filteredTopics = topics.filter((topic) =>
    topic.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    topic.articles.some((article) =>
      article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      article.content.toLowerCase().includes(searchQuery.toLowerCase())
    )
  );

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-8">
      <div className="text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center mx-auto">
          <HelpCircle className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-3xl font-bold">Help Center</h1>
        <p className="text-muted-foreground max-w-lg mx-auto">
          Find answers to your questions and learn how to get the most out of Podbook.ai
        </p>
      </div>

      <div className="relative max-w-xl mx-auto">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
        <Input
          placeholder="Search for help..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-12 h-12 text-lg"
          data-testid="input-search-help"
        />
      </div>

      {selectedTopic ? (
        <div className="space-y-4">
          <Button 
            variant="ghost" 
            onClick={() => setSelectedTopic(null)}
            className="mb-2"
            data-testid="button-back-topics"
          >
            ← Back to Topics
          </Button>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg ${selectedTopic.bgColor} flex items-center justify-center`}>
                  <selectedTopic.icon className={`w-5 h-5 ${selectedTopic.color}`} />
                </div>
                <CardTitle>{selectedTopic.title}</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible className="w-full">
                {selectedTopic.articles.map((article, idx) => (
                  <AccordionItem key={idx} value={`article-${idx}`}>
                    <AccordionTrigger className="text-left" data-testid={`accordion-${idx}`}>
                      {article.title}
                    </AccordionTrigger>
                    <AccordionContent className="text-muted-foreground">
                      {article.content}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>
        </div>
      ) : (
        <>
          <section>
            <h2 className="text-lg font-semibold mb-4">Popular Topics</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredTopics.map((topic) => (
                <Card 
                  key={topic.title}
                  className="cursor-pointer hover-elevate transition-all-smooth"
                  onClick={() => setSelectedTopic(topic)}
                  data-testid={`card-topic-${topic.title.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  <CardContent className="p-6 flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-xl ${topic.bgColor} flex items-center justify-center shrink-0`}>
                      <topic.icon className={`w-6 h-6 ${topic.color}`} />
                    </div>
                    <div>
                      <h3 className="font-semibold">{topic.title}</h3>
                      <p className="text-sm text-muted-foreground">
                        {topic.articles.length} articles
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-lg font-semibold mb-4">Frequently Asked Questions</h2>
            <Card>
              <CardContent className="p-0">
                <Accordion type="single" collapsible className="w-full">
                  {faqs.map((faq, idx) => (
                    <AccordionItem key={idx} value={`faq-${idx}`} className="px-6">
                      <AccordionTrigger className="text-left" data-testid={`faq-${idx}`}>
                        {faq.question}
                      </AccordionTrigger>
                      <AccordionContent className="text-muted-foreground">
                        {faq.answer}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </CardContent>
            </Card>
          </section>
        </>
      )}

      <Card className="bg-gradient-to-r from-violet-500/5 to-purple-600/5 border-violet-500/20">
        <CardContent className="p-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
              <MessageCircle className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold">Can't find what you're looking for?</h3>
              <p className="text-sm text-muted-foreground">Our support team is here to help</p>
            </div>
          </div>
          <Button data-testid="button-contact-support">
            Contact Support
            <ExternalLink className="w-4 h-4 ml-2" />
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
