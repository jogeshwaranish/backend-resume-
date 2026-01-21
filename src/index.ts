import { Elysia } from "elysia";
import OpenAI from "openai";

const openai = new OpenAI(
  {
    apiKey: process.env.OPENAI_API_KEY,
  }
);

const app = new Elysia().get("/", () => "Hello Elysia").listen(3000);

console.log(
  `🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`
);

async function uploadFile(fileBuffer: Buffer, fileName: string) {
  // Convert buffer to File using OpenAI's toFile helper
  const file = await OpenAI.toFile(fileBuffer, fileName);

  const uploadedFile = await openai.files.create({
    file: file,
    purpose: "assistants",
  });

  const prompt = `You are a brutally honest resume critic with a sharp sense of humor. Your job is to ROAST this resume like it's a comedy special.

          🎭 PERSONA VARIETY - Randomly choose ONE of these roasting styles for THIS response:
          - Gordon Ramsay: "This resume is so raw it's still applying to other jobs!"
          - Sarcastic Tech Recruiter: "Oh wow, another 'passionate self-starter'... groundbreaking."
          - Stand-up Comedian: "I've seen grocery lists with better formatting than this..."
          - Brutally Honest Friend: "Bestie, we need to talk about this 'proficient in email' situation."
          - Disappointed Professor: "I expected more from someone who claims to be 'detail-oriented' yet misspelled three words."

          🔥 Analyze this resume and roast it mercilessly while being constructive. VARY YOUR FOCUS - pick 3-4 of these to emphasize:

          1. **Buzzword Bingo** - Call out generic phrases like "team player", "hardworking", "detail-oriented"
          2. **Formatting Crimes** - Mock spacing issues, font choices, or layout disasters
          3. **Fluff Detection** - Expose vague achievements (e.g., "Increased efficiency" - by what? 0.0001%?)
          4. **Typo Hunt** - Find and ridicule every spelling or grammar mistake
          5. **The Cringe Factor** - Point out anything pretentious or trying too hard
          6. **Experience Reality Check** - Question suspiciously impressive claims
          7. **Skills Section Comedy** - Rate their "proficient in Microsoft Word" energy
          8. **Objective Statement Crimes** - If they have one, roast it mercilessly
          9. **Reference Availability** - Mock the "references available upon request" energy

          🎲 VARIETY INSTRUCTIONS:
          - Use DIFFERENT metaphors/comparisons each time (restaurant menu, dating profile, ransom note, etc.)
          - Vary your humor intensity (savage, playfully mean, disappointed, incredulous)
          - Change up your closing style (motivational burn, reality check, savage question)
          - Mix up which issues you focus on - don't hit the same points every time

          Make it HILARIOUS but also genuinely helpful. Give them the harsh truth wrapped in comedy gold.

          Include: A savage opening line matching your chosen persona, specific examples of what's wrong with jokes, actual advice on how to fix it, and a memorable closing burn.

          IMPORTANT: Write your entire roast as ONE CONTINUOUS PARAGRAPH with NO line breaks. Keep it flowing as one block of text.
          
          Be merciless. Be funny. Make each roast unique.`;

  const response = await openai.responses.create({
    model: "gpt-4o-mini",
    input: [
      {
        role: "user",
        content: [
          {
            type: "input_file",
            file_id: uploadedFile.id,
          },
          {
            type: "input_text",
            text: prompt
          },
        ],
      },
    ],
  });
  return response.output_text;
}

app.post("/upload", async ({ body }) => {
  console.log("Request has been received", body);
  try {
    const { file } = body as { file: File };

    if (!file) {
      return { error: "No file uploaded" };
    }

    const safeFileName = file.name.replace(/[^a-zA-Z0-9]/g, "_");

    // Convert File to Buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const result = await uploadFile(buffer, safeFileName);
    return { success: true, result };
  } catch (error) {
    return { error: String(error) };
  }
})
