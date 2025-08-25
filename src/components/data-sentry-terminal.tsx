"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Terminal, ShieldCheck, AlertTriangle, ChevronRight, Bot, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardFooter } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

import { validateCredentials } from '@/ai/flows/validate-credentials';
import { aggregateData } from '@/ai/flows/aggregate-data';
import { generateReport } from '@/ai/flows/generate-report';

const formSchema = z.object({
  credential: z.string().min(1, { message: "Credential cannot be empty." }),
});

type OutputLine = {
  id: number;
  type: 'command' | 'info' | 'success' | 'error' | 'report' | 'component' | 'sources';
  content: React.ReactNode;
};

const DataStream = () => {
    const [text, setText] = useState('');
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/\\|<>*&^%$#@!';

    useEffect(() => {
        let animationFrameId: number;
        const updateText = () => {
            let randomString = '';
            for (let i = 0; i < 50; i++) {
                randomString += chars.charAt(Math.floor(Math.random() * chars.length));
            }
            setText(randomString);
            animationFrameId = requestAnimationFrame(updateText);
        };
        animationFrameId = requestAnimationFrame(updateText);
        return () => cancelAnimationFrame(animationFrameId);
    }, []);

    return <span className="text-primary/20 font-mono text-xs break-all">{text}</span>;
}

export function DataSentryTerminal() {
  const [outputLines, setOutputLines] = useState<OutputLine[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const outputRef = useRef<HTMLDivElement>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      credential: "",
    },
  });

  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [outputLines]);
  
  const addLine = useCallback((line: Omit<OutputLine, 'id'>, delay = 50) => {
    setTimeout(() => {
        setOutputLines(prev => [...prev, { ...line, id: prev.length }]);
    }, delay)
  }, []);

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    setIsLoading(true);
    setOutputLines([]);

    addLine({ type: 'command', content: `ds-scan ${values.credential}` });

    try {
        await new Promise(resolve => setTimeout(resolve, 200));
        addLine({ type: 'info', content: 'Connecting to DataSentry servers...' });
        await new Promise(resolve => setTimeout(resolve, 500));
        addLine({ type: 'info', content: 'Validating credential format...' });
        
        const { isValid, reason } = await validateCredentials({ credential: values.credential });

        if (!isValid) {
            addLine({ type: 'error', content: `Validation failed: ${reason}`});
            setIsLoading(false);
            return;
        }

        addLine({ type: 'success', content: 'Credential format valid.'});
        await new Promise(resolve => setTimeout(resolve, 200));
        addLine({ type: 'info', content: 'Initiating data aggregation from public sources...'});
        addLine({ type: 'component', content: <DataStream /> });

        const aggregationResult = await aggregateData({ credential: values.credential });
        
        addLine({ type: 'success', content: 'Data aggregation complete.' });
        await new Promise(resolve => setTimeout(resolve, 200));
        addLine({ type: 'info', content: 'Generating final security report...' });

        const reportResult = await generateReport({ findings: aggregationResult.summary });

        addLine({ type: 'report', content: reportResult.report });

        if (aggregationResult.sources && aggregationResult.sources.length > 0) {
            addLine({ type: 'sources', content: aggregationResult.sources });
        }
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
        addLine({ type: 'error', content: `Critical Error: ${errorMessage}`});
        toast({
            variant: "destructive",
            title: "Scan Failed",
            description: errorMessage,
        });
    } finally {
        setIsLoading(false);
    }
  };

  const getLineClass = (type: OutputLine['type']) => {
    switch (type) {
        case 'command': return 'text-accent';
        case 'success': return 'text-primary';
        case 'error': return 'text-destructive';
        case 'report': return 'text-foreground';
        default: return 'text-muted-foreground';
    }
  }

  const getLineIcon = (type: OutputLine['type']) => {
    switch (type) {
        case 'command': return <ChevronRight className="h-4 w-4 shrink-0" />;
        case 'success': return <ShieldCheck className="h-4 w-4 text-primary shrink-0" />;
        case 'error': return <AlertTriangle className="h-4 w-4 text-destructive shrink-0" />;
        case 'report': return <Bot className="h-4 w-4 text-accent shrink-0" />;
        default: return <div className="w-4 shrink-0" />;
    }
  }

  return (
    <Card className="w-full max-w-4xl font-code shadow-2xl shadow-primary/10 border-primary/20">
      <CardHeader className="flex flex-row items-center justify-between p-3 border-b border-primary/20">
        <div className="flex items-center gap-2">
          <Terminal className="w-5 h-5 text-primary" />
          <h2 className="text-base font-bold tracking-widest">DATASENTRY_TERMINAL</h2>
        </div>
        <div className="flex gap-1.5">
          <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
          <div className="w-3 h-3 rounded-full bg-green-400"></div>
          <div className="w-3 h-3 rounded-full bg-red-400"></div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div ref={outputRef} className="h-[50vh] overflow-y-auto p-4 text-sm">
            {outputLines.map(line => (
                <div key={line.id} className={cn("flex items-start gap-2 mb-2", getLineClass(line.type))}>
                    {getLineIcon(line.type)}
                    {line.type === 'report' ? (
                        <div className="flex-1">
                            <h3 className="text-accent font-bold mb-2 text-lg">SECURITY REPORT</h3>
                            <pre className="whitespace-pre-wrap font-code text-sm leading-relaxed">{line.content}</pre>
                        </div>
                    ) : line.type === 'sources' && Array.isArray(line.content) ? (
                        <div className="flex-1">
                           <h3 className="text-accent font-bold mb-2 text-lg">DATA SOURCES</h3>
                           <ul className="list-disc pl-5">
                            {line.content.map((src, i) => (
                                <li key={i}><a href={src} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">{src}</a></li>
                            ))}
                           </ul>
                        </div>
                    ) : (
                        <div className="flex-1 break-words">{line.content}</div>
                    )}
                </div>
            ))}
            {outputLines.length === 0 && (
                <div className="text-muted-foreground">
                    <p>DataSentry v1.0.0</p>
                    <p>Ready for input. Enter an email or phone number to scan.</p>
                </div>
            )}
        </div>
        <div className="border-t border-primary/20 p-2">
            <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex items-center gap-2">
                <label htmlFor="credential-input" className="text-accent font-bold"><ChevronRight className="inline-block h-4 w-4" /> ds-scan</label>
                <FormField
                    control={form.control}
                    name="credential"
                    render={({ field }) => (
                    <FormItem className="flex-1">
                        <FormControl>
                        <Input
                            id="credential-input"
                            autoComplete="off"
                            placeholder="user@example.com or phone number"
                            className="bg-transparent border-none focus-visible:ring-0 focus-visible:ring-offset-0 text-base"
                            {...field}
                            disabled={isLoading}
                        />
                        </FormControl>
                    </FormItem>
                    )}
                />
                <Button type="submit" variant="ghost" size="sm" disabled={isLoading}>
                    {isLoading ? <Loader2 className="animate-spin" /> : "Initiate"}
                </Button>
            </form>
            </Form>
        </div>
      </CardContent>
      <CardFooter className="p-2 text-xs text-muted-foreground border-t border-primary/20">
        <p>Status: {isLoading ? <span className="text-primary">PROCESSING...</span> : <span className="text-green-400">IDLE</span>}</p>
      </CardFooter>
    </Card>
  );
}
