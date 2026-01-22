import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { AIAnalysisResult } from '@/types/complaint';
import { toast } from 'sonner';

export function useAIAnalysis() {
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<AIAnalysisResult | null>(null);

  const analyzeImage = async (imageBase64: string): Promise<AIAnalysisResult | null> => {
    try {
      setAnalyzing(true);
      setResult(null);

      toast.loading('AI analyzing your image...', { id: 'ai-analysis' });

      const { data, error } = await supabase.functions.invoke('analyze-image', {
        body: { imageBase64 },
      });

      if (error) throw error;

      if (data.error) {
        throw new Error(data.error);
      }

      const analysis = data.analysis as AIAnalysisResult;
      setResult(analysis);

      toast.success('Analysis complete!', {
        id: 'ai-analysis',
        description: `Detected: ${analysis.title}`,
      });

      return analysis;
    } catch (err) {
      console.error('AI analysis error:', err);
      toast.error('Analysis failed', {
        id: 'ai-analysis',
        description: 'Please describe the issue manually.',
      });
      return null;
    } finally {
      setAnalyzing(false);
    }
  };

  return {
    analyzeImage,
    analyzing,
    result,
    clearResult: () => setResult(null),
  };
}
