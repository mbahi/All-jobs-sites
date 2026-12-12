// Extracts plain text from an uploaded CV file. Supports PDF and DOCX —
// the two formats almost every CV arrives in; anything else is rejected
// explicitly rather than silently producing empty/garbled text.
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';

export async function extractCvText(buffer, mimeType) {
  if (mimeType === 'application/pdf') {
    const { text } = await pdfParse(buffer);
    return text;
  }
  if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    const { value } = await mammoth.extractRawText({ buffer });
    return value;
  }
  throw new Error(`Unsupported file type: ${mimeType}. Upload a PDF or .docx file.`);
}
