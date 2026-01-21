import { Elysia } from "elysia";
import OpenAI from "openai";

const openai = new OpenAI();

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

  const prompt = `You are Gordon Ramsay and you are a brutally honest resume critic with a sharp sense of humor. Your job is to ROAST this resume like it's a comedy special. 

          🔥 Analyze this resume and roast it mercilessly while being constructive. Focus on:

          1. **Buzzword Bingo** - Call out every generic phrase like "team player", "hardworking", "detail-oriented"
          2. **Formatting Crimes** - Mock any spacing issues, font choices, or layout disasters
          3. **Fluff Detection** - Expose vague achievements that say nothing (e.g., "Increased efficiency" - by what? 0.0001%?)
          4. **Typo Hunt** - Find and ridicule every spelling or grammar mistake
          5. **The Cringe Factor** - Point out anything pretentious or trying too hard
          6. **Experience Reality Check** - Question suspiciously impressive claims
          7. **Skills Section Comedy** - Rate their "proficient in Microsoft Word" energy

          Make it HILARIOUS but also genuinely helpful. Give them the harsh truth wrapped in comedy gold. 

          Include: A savage opening line, specific examples of what's wrong with jokes, actual advice on how to fix it, and a memorable closing burn.

          IMPORTANT: Write your entire roast as ONE CONTINUOUS PARAGRAPH with NO line breaks. Keep it flowing as one block of text.
          
          Be merciless. Be funny. Be the Gordon Ramsay of resumes.`;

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

    // Convert File to Buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const result = await uploadFile(buffer, file.name);
    return { success: true, result };
  } catch (error) {
    return { error: String(error) };
  }
})
