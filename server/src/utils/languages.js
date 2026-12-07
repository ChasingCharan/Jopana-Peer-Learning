export const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "hi", label: "Hindi" },
  { code: "mr", label: "Marathi" },
  { code: "bn", label: "Bengali" },
  { code: "ta", label: "Tamil" },
  { code: "te", label: "Telugu" },
];
export const LANGUAGE_CODES = LANGUAGES.map((l) => l.code);
export const languageName = (code) => LANGUAGES.find((l) => l.code === code)?.label ?? code;
