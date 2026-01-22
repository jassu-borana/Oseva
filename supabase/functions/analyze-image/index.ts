import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { imageBase64 } = await req.json();
    const NAGARSEVA_API_KEY = Deno.env.get('NAGARSEVA_API_KEY');
    
    if (!NAGARSEVA_API_KEY) {
      throw new Error('NAGARSEVA_API_KEY is not configured');
    }

    if (!imageBase64) {
      throw new Error('No image provided');
    }

    console.log("Analyzing image with Gemini Vision...");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${NAGARSEVA_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `You are an AI assistant for a civic complaint system in India. Analyze images and identify issues that need government attention.

Your task is to:
1. Identify the type of civic issue in the image
2. Determine the appropriate government department/sector
3. Generate a brief description of the problem
4. Assess urgency level (1-5, where 5 is most urgent)

Available sectors:
- police_station: Crime, law & order, accidents, illegal activities
- water_department: Water supply, drainage, sewage, water pollution
- electricity_board: Power outages, exposed wires, street lights, electrical hazards
- municipal_corporation: Garbage, cleanliness, building violations, public facilities
- road_transport: Road damage, traffic signals, potholes, road accidents
- health_department: Public health hazards, hospitals, disease outbreaks
- fire_department: Fire hazards, fire incidents, blocked fire exits
- circuit_house: Government building issues
- panchayat: Village-level issues
- education_department: School infrastructure, education facilities

Respond in JSON format:
{
  "sector": "one of the sectors above",
  "title": "Brief title (max 50 chars)",
  "description": "Detailed description of the issue (100-200 chars)",
  "urgency": 1-5,
  "detected_issues": ["list", "of", "issues", "found"]
}`
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Analyze this image and identify any civic issues that need government attention. Respond ONLY with valid JSON."
              },
              {
                type: "image_url",
                image_url: {
                  url: imageBase64.startsWith('data:') ? imageBase64 : `data:image/jpeg;base64,${imageBase64}`
                }
              }
            ]
          }
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited. Please try again in a moment." }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI usage limit reached. Please try again later." }), {
          status: 402,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";
    
    console.log("AI Response:", content);

    // Parse the JSON response from AI
    let analysis;
    try {
      // Remove markdown code blocks if present
      const cleanContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      analysis = JSON.parse(cleanContent);
    } catch (parseError) {
      console.error("Failed to parse AI response:", parseError);
      // Fallback to a default analysis
      analysis = {
        sector: "municipal_corporation",
        title: "Civic Issue Detected",
        description: content.substring(0, 200),
        urgency: 3,
        detected_issues: ["Issue detected from image"]
      };
    }

    return new Response(JSON.stringify({ 
      success: true,
      analysis 
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error("Error in analyze-image function:", error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : "Unknown error" 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
