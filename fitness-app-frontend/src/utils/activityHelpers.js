export const ACTIVITY_OPTIONS = [
  { value: "RUNNING", label: "Running" },
  { value: "WALKING", label: "Walking" },
  { value: "CYCLING", label: "Cycling" },
  { value: "SWIMMING", label: "Swimming" },
  { value: "WEIGHT_TRAINING", label: "Weight Training" },
  { value: "YOGA", label: "Yoga" },
  { value: "HIIT", label: "HIIT" },
  { value: "CARDIO", label: "Cardio" },
  { value: "STRETCHING", label: "Stretching" },
  { value: "OTHER", label: "Other" },
];

const ACTIVITY_STYLES = {
  RUNNING: { label: "Running", color: "#d97706", bg: "#fef3c7" },
  WALKING: { label: "Walking", color: "#059669", bg: "#d1fae5" },
  CYCLING: { label: "Cycling", color: "#0284c7", bg: "#e0f2fe" },
  SWIMMING: { label: "Swimming", color: "#2563eb", bg: "#dbeafe" },
  WEIGHT_TRAINING: { label: "Weight Training", color: "#7c3aed", bg: "#ede9fe" },
  YOGA: { label: "Yoga", color: "#db2777", bg: "#fce7f3" },
  HIIT: { label: "HIIT", color: "#dc2626", bg: "#fee2e2" },
  CARDIO: { label: "Cardio", color: "#ea580c", bg: "#ffedd5" },
  STRETCHING: { label: "Stretching", color: "#0d9488", bg: "#ccfbf1" },
  OTHER: { label: "Other", color: "#475569", bg: "#e2e8f0" },
};

export function getActivityMeta(type) {
  return (
    ACTIVITY_STYLES[type] || {
      label: type || "Activity",
      color: "#0d9488",
      bg: "#ccfbf1",
    }
  );
}

export function formatActivityDate(value) {
  if (!value) return "Just now";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function parseAnalysisSections(text) {
  if (!text || typeof text !== "string") return [];
  const labelPattern = /^(Overall|Pace|Heart Rate|Calories):\s*/;
  const blocks = text
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  return blocks.map((block) => {
    const match = block.match(labelPattern);
    if (match) {
      return {
        title: match[1],
        content: block.slice(match[0].length).trim(),
      };
    }
    return {
      title: "Summary",
      content: block,
    };
  });
}
